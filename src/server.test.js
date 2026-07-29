import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import serverModule from '../server';

const { createApp } = serverModule;

describe('production server', () => {
  it('keeps the health endpoint', async () => {
    const response = await request(createApp()).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ ok: true, service: 'ade-app' });
  });

  it('serves the SPA entry for direct React routes', async () => {
    const staticDir = mkdtempSync(join(tmpdir(), 'ade-app-test-'));
    writeFileSync(join(staticDir, 'index.html'), '<!doctype html><title>SPA shell</title>');
    const response = await request(createApp({ staticDir })).get('/client/client_maya');

    expect(response.status).toBe(200);
    expect(response.text).toContain('SPA shell');
  });
});
