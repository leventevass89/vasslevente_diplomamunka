import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

function requestJson(
  port: number,
  path: string,
  method = 'GET'
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path, method },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode || 0, body: data }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('Backend API fustteszt (smoke test)', () => {
  it('egeszsegugyi vegpont, publikus lekerdezes, metrikak es vedett vegpont elutasitasa', async () => {
    const testPort = 3999;
    process.env.PORT = String(testPort);
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-ci';
    process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/test_ci';

    const serverModule = await import('./server.js') as {
      server?: http.Server;
      default?: http.Server;
      app?: unknown;
    };
    const serverInstance = serverModule.server ?? serverModule.default;

    await new Promise((resolve) => setTimeout(resolve, 400));

    try {
      const health = await requestJson(testPort, '/api/health');
      assert.equal(health.status, 200);
      const parsedHealth = JSON.parse(health.body);
      assert.equal(parsedHealth.status, 'ok');

      // Nyilvanos adatlekerdezes (rendezvenyek/esemenyek vegpont, ha 200-at ad)
      let publicEndpointPassed = false;
      for (const publicPath of ['/api/rendezvenyek', '/api/esemenyek', '/api/events']) {
        const res = await requestJson(testPort, publicPath);
        if (res.status === 200) {
          assert.ok(res.body.length > 0);
          publicEndpointPassed = true;
          break;
        }
      }

      assert.ok(publicEndpointPassed, 'Egyik nyilvanos vegpont sem mukodik');

      const metrics = await requestJson(testPort, '/metrics');
      assert.equal(metrics.status, 200);
      assert.ok(metrics.body.includes('http_requests_total'));

      const protectedTicket = await requestJson(testPort, '/api/jegyek/vasarlas', 'POST');
      assert.ok(protectedTicket.status === 401 || protectedTicket.status === 403);
    } finally {
      if (serverInstance && typeof serverInstance.close === 'function') {
        await new Promise<void>((resolve) => {
          serverInstance.close(() => resolve());
        });
      }
      try {
        const mongooseMod = await import('mongoose');
        if (mongooseMod.default?.connection?.readyState) {
          await mongooseMod.default.connection.close();
        }
      } catch {
        // ha a szerver nem hasznal alapertelmezett mongoose kapcsolatot, azt figyelmen kivul hagyjuk
      }
    }
  });
});