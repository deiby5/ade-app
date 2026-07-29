# Deployment Guide

This app deploys by pushing `main` to GitHub, then pulling that commit on the
GCP VM and restarting the systemd service.

## Production Target

- VM: `lpc-app-server`
- Zone: `us-central1-a`
- SSH user: `lifeofdeiby`
- App directory: `/opt/fitness-app/app`
- Runtime user: `fitnessapp`
- Service: `fitness-app`
- Node: `/usr/local/bin/node`
- npm: `/usr/local/bin/npm`
- Local app port: `127.0.0.1:3000`
- Git remote: `https://github.com/deiby5/ade-app.git`
- Production branch: `main`

## Normal Deploy

From your local machine:

```bash
git status --short --branch
git add .
git commit -m "Describe the change"
git push
```

Then deploy on the server:

```bash
gcloud compute ssh lifeofdeiby@lpc-app-server --zone=us-central1-a
```

Inside the SSH session:

```bash
cd /opt/fitness-app/app

sudo -u fitnessapp git status --short --branch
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

sudo chown -R fitnessapp:fitnessapp /opt/fitness-app/app
sudo systemctl restart fitness-app
sudo systemctl is-active fitness-app

curl --fail http://127.0.0.1:3000/health
```

Expected health response:

```json
{"ok":true,"service":"ade-app","node":"v24.18.0"}
```

The `uptime` field may also appear and will vary.

## One-Line Remote Deploy

Use this from your local machine after pushing to GitHub:

```bash
gcloud compute ssh lifeofdeiby@lpc-app-server \
  --zone=us-central1-a \
  --command='set -e
cd /opt/fitness-app/app
sudo -u fitnessapp git status --short --branch
sudo -u fitnessapp git pull --ff-only
sudo -u fitnessapp env HOME=/opt/fitness-app PATH=/usr/local/bin:/usr/bin:/bin npm_config_cache=/opt/fitness-app/.npm-cache /usr/local/bin/npm ci --ignore-scripts
sudo -u fitnessapp env HOME=/opt/fitness-app PATH=/usr/local/bin:/usr/bin:/bin npm_config_cache=/opt/fitness-app/.npm-cache /usr/local/bin/npm run build
sudo -u fitnessapp env HOME=/opt/fitness-app PATH=/usr/local/bin:/usr/bin:/bin npm_config_cache=/opt/fitness-app/.npm-cache /usr/local/bin/npm prune --omit=dev --ignore-scripts
sudo chown -R fitnessapp:fitnessapp /opt/fitness-app/app
sudo systemctl restart fitness-app
sudo systemctl is-active fitness-app
curl --fail http://127.0.0.1:3000/health'
```

## Verification Checks

Check service status:

```bash
sudo systemctl status fitness-app --no-pager -l
```

Check recent logs:

```bash
sudo journalctl -u fitness-app -n 100 --no-pager
```

Check the app listener:

```bash
sudo ss -ltnp 'sport = :3000'
```

Expected listener:

```text
127.0.0.1:3000
```

Check the deployed commit:

```bash
sudo -u fitnessapp git -C /opt/fitness-app/app status --short --branch
sudo -u fitnessapp git -C /opt/fitness-app/app log --oneline -1
```

Check Caddy separately:

```bash
curl -i --max-time 5 http://127.0.0.1/health
```

The local Node health check on `127.0.0.1:3000` is the required deploy success
check. The Caddy check may return either the app response or an HTTP redirect,
depending on the active Caddy config.

## First-Time Git Setup

The server is already configured as a Git checkout. Only use this section when
rebuilding the app directory from scratch.

Back up the existing app files first:

```bash
stamp=$(date -u +%Y%m%dT%H%M%SZ)
backup=/opt/fitness-app/backups/app-before-git-$stamp.tgz

sudo mkdir -p /opt/fitness-app/backups
sudo tar -czf "$backup" -C /opt/fitness-app/app package.json package-lock.json server.js
sudo chown fitnessapp:fitnessapp "$backup"
echo "$backup"
```

Initialize and connect the app directory:

```bash
sudo -u fitnessapp git -C /opt/fitness-app/app init -b main
sudo -u fitnessapp git -C /opt/fitness-app/app remote add origin https://github.com/deiby5/ade-app.git
sudo -u fitnessapp git -C /opt/fitness-app/app fetch origin main
sudo -u fitnessapp git -C /opt/fitness-app/app reset --hard origin/main
sudo -u fitnessapp git -C /opt/fitness-app/app branch --set-upstream-to=origin/main main
```

Then run the normal deploy steps from `npm ci` onward.

## npm Repair

Production should have npm installed at `/usr/local/bin/npm`.

Check:

```bash
/usr/local/bin/node --version
/usr/local/bin/npm --version
```

If `/usr/local/bin/npm` is missing but `/usr/local/bin/node` exists, install npm
from the matching official Node release:

```bash
node_version=$(/usr/local/bin/node --version)
node_semver=${node_version#v}
arch=$(uname -m)

case "$arch" in
  x86_64) node_arch=x64 ;;
  aarch64) node_arch=arm64 ;;
  *) echo "Unsupported architecture: $arch" >&2; exit 1 ;;
esac

base="node-v${node_semver}-linux-${node_arch}"
url="https://nodejs.org/dist/v${node_semver}/${base}.tar.xz"
tmpdir=$(mktemp -d)

curl -fsSLo "$tmpdir/node.tar.xz" "$url"
tar -xJf "$tmpdir/node.tar.xz" -C "$tmpdir"
test -x "$tmpdir/$base/bin/npm"

sudo mkdir -p /usr/local/lib/node_modules
sudo cp -a "$tmpdir/$base/lib/node_modules/npm" /usr/local/lib/node_modules/
sudo ln -sfn ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm
sudo ln -sfn ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

if [ -d "$tmpdir/$base/lib/node_modules/corepack" ]; then
  sudo cp -a "$tmpdir/$base/lib/node_modules/corepack" /usr/local/lib/node_modules/
  sudo ln -sfn ../lib/node_modules/corepack/dist/corepack.js /usr/local/bin/corepack
fi

/usr/local/bin/node --version
/usr/local/bin/npm --version
```

After npm is repaired, rerun the normal deploy from `npm ci`.

## Safety Notes

- Use `git pull --ff-only` so production never creates merge commits.
- Run Git and npm as `fitnessapp`, not as root.
- Keep the app bound to `127.0.0.1:3000`; Caddy is the public entry point.
- Do not expose port `3000` publicly.
- Do not use `chmod 777`.
- Restart only `fitness-app` for app deploys.
