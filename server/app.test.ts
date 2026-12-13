import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app';
import { LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD } from './constants';
import { SCHEMA_STATEMENTS } from './db';

const secret = 'test-session-secret-value-32';

function app() {
  return createApp({ SESSION_SECRET: secret, NOTIFICATION_EMAIL: LOCAL_ADMIN_EMAIL });
}

test('schema statements are idempotent', () => {
  for (const statement of SCHEMA_STATEMENTS) {
    assert.match(statement, /IF NOT EXISTS/);
    assert.doesNotMatch(statement, /DROP /i);
  }
});

test('public bootstrap and admin login use Barry J Fogg data', async () => {
  const server = app();
  const health = await server.request('/api/health');
  const healthBody = (await health.json()) as { databaseMode: string };
  assert.equal(healthBody.databaseMode, 'local_preview_fallback');

  const bootstrap = await server.request('/api/public/bootstrap');
  const body = (await bootstrap.json()) as { settings: { legalName: string; email: string }; services: { name: string }[] };
  assert.match(body.settings.legalName, /Barry J Fogg/);
  assert.equal(body.settings.email, LOCAL_ADMIN_EMAIL);
  assert.ok(body.services.some((service) => service.name.includes('EV')));
  const encoded = JSON.stringify(body);
  assert.match(encoded, /SafeContractor/);
  assert.doesNotMatch(encoded, /Souderton|Pavior|Pennsylvania/);

  const denied = await server.request('/api/admin/overview');
  assert.equal(denied.status, 401);

  const login = await server.request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: LOCAL_ADMIN_EMAIL, password: LOCAL_ADMIN_PASSWORD }),
  });
  assert.equal(login.status, 200);
  const session = (await login.json()) as { token: string };
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${session.token}` };

  const settings = await server.request('/api/admin/settings', {
    method: 'PUT',
    headers,
    body: JSON.stringify({ heroHeadline: 'Certified electrical work,' }),
  });
  assert.equal(settings.status, 200);

  const again = await server.request('/api/public/bootstrap');
  const updated = (await again.json()) as { settings: { heroHeadline: string } };
  assert.equal(updated.settings.heroHeadline, 'Certified electrical work,');

  const enquiry = await server.request('/api/enquiries', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Jane',
      lastName: 'Miller',
      email: 'jane@example.com',
      phone: '0151 647 9955',
      street: '10 Church Road',
      city: 'Birkenhead',
      serviceCategory: 'Rewiring',
      serviceRequested: 'Consumer unit',
      preferredDate: '2026-12-20',
      message: 'The board trips when the kettle and the shower are on together.',
    }),
  });
  assert.equal(enquiry.status, 200);
  const saved = (await enquiry.json()) as { emailDelivery: { customerStatus: string } };
  assert.equal(saved.emailDelivery.customerStatus, 'logged_preview');

  const robots = await server.request('/robots.txt');
  assert.match(await robots.text(), /Disallow: \/admin/);
});
