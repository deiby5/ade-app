# GCP Production Runbook

Last verified: 2026-07-15

## Server

- Provider: Google Cloud Compute Engine
- VM name: `lpc-app-server`
- Zone: `us-central1-a`
- SSH user: `lifeofdeiby`
- OS: Ubuntu 24.04.4 LTS
- Architecture: `x86_64`
- Application directory: `/opt/fitness-app/app`
- SQLite directory: `/opt/fitness-app/data`
- SQLite database: `/opt/fitness-app/data/fitness.db`
- Node binary: `/usr/local/bin/node`
- Node version: `v24.18.0`
- npm binary: `/usr/local/bin/npm`
- npm version: `11.16.0`
- App port: `3000`, bound to `127.0.0.1` only
- Git remote: `https://github.com/deiby5/ade-app.git`
- Git branch: `main`

Connect with:

```bash
gcloud compute ssh lifeofdeiby@lpc-app-server --zone=us-central1-a
```

Verify access:

```bash
gcloud compute ssh lifeofdeiby@lpc-app-server \
  --zone=us-central1-a \
  --command='whoami && hostname && uname -m && cat /etc/os-release'
```

## Production Services

The app runs as the `fitnessapp` system user through systemd:

```ini
[Unit]
Description=Fitness App
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=fitnessapp
Group=fitnessapp
WorkingDirectory=/opt/fitness-app/app
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=DATABASE_PATH=/opt/fitness-app/data/fitness.db
ExecStart=/usr/local/bin/node /opt/fitness-app/app/server.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Useful service checks:

```bash
sudo systemctl status fitness-app --no-pager -l
sudo journalctl -u fitness-app -n 100 --no-pager
curl --fail http://127.0.0.1:3000/health
```

Restart the app after deployment or configuration changes:

```bash
sudo systemctl restart fitness-app
sudo systemctl is-active fitness-app
curl --fail http://127.0.0.1:3000/health
```

## SQLite Ownership

The app, data directory, database, and WAL files should be owned by `fitnessapp`.

Expected permissions:

```text
/opt/fitness-app/app                 fitnessapp:fitnessapp 755
/opt/fitness-app/data                fitnessapp:fitnessapp 750
/opt/fitness-app/data/fitness.db     fitnessapp:fitnessapp
/opt/fitness-app/data/fitness.db-wal fitnessapp:fitnessapp
/opt/fitness-app/data/fitness.db-shm fitnessapp:fitnessapp
```

Inspect before changing anything:

```bash
sudo stat -c '%n | %U:%G | %a | %A | size=%s' \
  /opt/fitness-app/app \
  /opt/fitness-app/data \
  /opt/fitness-app/data/fitness.db \
  /opt/fitness-app/data/fitness.db-wal \
  /opt/fitness-app/data/fitness.db-shm

sudo namei -l /opt/fitness-app/data/fitness.db
sudo ls -la /opt/fitness-app/data
```

Repair ownership if SQLite reports `SqliteError: unable to open database file`:

```bash
sudo chown -R fitnessapp:fitnessapp /opt/fitness-app/app /opt/fitness-app/data
sudo chmod 755 /opt/fitness-app/app
sudo chmod 750 /opt/fitness-app/data
```

Do not use `chmod 777`.

Manual SQLite/app test as the production user:

```bash
sudo -u fitnessapp env \
  DATABASE_PATH=/opt/fitness-app/data/fitness.db \
  /usr/local/bin/node /opt/fitness-app/app/server.js
```

In a separate SSH session:

```bash
curl --fail http://127.0.0.1:3000/health
```

Stop the manual process after testing. If the systemd service is enabled, prefer
using the service instead of leaving a manual process running.

## Caddy

Caddy is installed from Ubuntu apt and proxies public HTTP traffic to the local
Node process. Current `/etc/caddy/Caddyfile`:

```caddy
:80 {
	reverse_proxy 127.0.0.1:3000
}
```

Check Caddy:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl status caddy --no-pager -l
curl --fail http://127.0.0.1/health
```

The current config is HTTP-only because no domain name has been configured yet.
Once a domain points at the VM, replace `:80` with the domain name and reload
Caddy so it can manage HTTPS certificates.

## Network Safety

Port `3000` must stay local-only:

```bash
sudo ss -ltnp 'sport = :3000'
```

Expected listener:

```text
127.0.0.1:3000
```

Do not expose:

- Node app port `3000`
- SQLite or any database port

Only Caddy should listen publicly for web traffic. SSH should remain available.

Check listeners:

```bash
sudo ss -ltnp
```

Check UFW:

```bash
sudo ufw status verbose
```

## Deployment Notes

Use [Deployment Guide](deployment.md) for the full repeatable deploy flow.

Short version after pushing `main` to GitHub:

```bash
cd /opt/fitness-app/app
sudo -u fitnessapp git pull --ff-only
sudo -u fitnessapp env \
  HOME=/opt/fitness-app \
  PATH=/usr/local/bin:/usr/bin:/bin \
  npm_config_cache=/opt/fitness-app/.npm-cache \
  /usr/local/bin/npm ci --ignore-scripts
sudo -u fitnessapp env \
  HOME=/opt/fitness-app \
  PATH=/usr/local/bin:/usr/bin:/bin \
  npm_config_cache=/opt/fitness-app/.npm-cache \
  /usr/local/bin/npm run build
sudo -u fitnessapp env \
  HOME=/opt/fitness-app \
  PATH=/usr/local/bin:/usr/bin:/bin \
  npm_config_cache=/opt/fitness-app/.npm-cache \
  /usr/local/bin/npm prune --omit=dev --ignore-scripts
sudo chown -R fitnessapp:fitnessapp /opt/fitness-app/app /opt/fitness-app/data
sudo systemctl restart fitness-app
sudo systemctl is-active fitness-app
curl --fail http://127.0.0.1:3000/health
```

Production app files should remain owned by `fitnessapp`, and deployment
commands that touch the app checkout should run as `fitnessapp` where possible.
Check Caddy separately with `curl -i --max-time 5 http://127.0.0.1/health`;
depending on the active Caddy config, it may return either the app response or
an HTTP redirect.

Before changing infrastructure, avoid actions that could break access or expose
private services:

- Do not delete, stop, reboot, resize, or recreate the VM without explicit approval.
- Do not modify billing resources.
- Do not expose port `3000` publicly.
- Do not expose database ports.
- Preserve working SSH access.
