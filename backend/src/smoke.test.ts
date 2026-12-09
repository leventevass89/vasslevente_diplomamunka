import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

function requestJson(port: number, path: string, method = 'GET'): Promise<{ status: number; body: string }> {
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
  it('egeszsegugyi vegpont es vedett vegpont elutasitasa token nelkul', async () => {
    const testPort = 3999;
    process.env.PORT = String(testPort);
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-ci';
    process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/test_ci';

    await import('./server.js');

    // Varunk egy picit, amig az Express felall
    await new Promise((r) => setTimeout(r, 400));

    const health = await requestJson(testPort, '/api/health');
    assert.equal(health.status, 200);
    const parsed = JSON.parse(health.body);
    assert.equal(parsed.status, 'ok');

    const protectedTicket = await requestJson(testPort, '/api/jegyek/vasarlas', 'POST');
    assert.ok(protectedTicket.status === 401 || protectedTicket.status === 403);

    process.exit(0);
  });
});
