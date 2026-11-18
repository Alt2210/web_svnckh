import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EmailRequestGate } from '../src/lib/auth-email-gate.ts';
import { readableError } from '../src/lib/errors.ts';

function runtime() {
  let now = 1000, stored = 0;
  return {
    now: () => now, read: () => stored, write: (value) => { stored = value; }, notify: () => {},
    advance: (ms) => { now += ms; },
  };
}
test('auth errors distinguish project email quota, client traffic and unsupported mail delivery', () => {
  const email = readableError({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' });
  const request = readableError({ code: 'over_request_rate_limit', message: 'rate limit exceeded' });
  assert.match(email, /gửi email/); assert.doesNotMatch(email, /thao tác quá nhanh/);
  assert.match(request, /kết nối/); assert.notEqual(email, request);
  assert.match(readableError({ code: 'email_address_not_authorized', message: 'not authorized' }), /cấu hình email/);
  assert.match(readableError(new Error('Error sending confirmation email')), /Chưa gửi được email/);
  assert.match(readableError(new Error('Invalid login credentials')), /Email hoặc mật khẩu không đúng/);
});
test('concurrent submissions result in one email request; persisted pause survives route/tab reloads', async () => {
  const state = runtime(), gate = new EmailRequestGate(state);
  let finish, calls = 0;
  const first = gate.run(() => { calls++; return new Promise((resolve) => { finish = resolve; }); });
  await assert.rejects(() => gate.run(async () => { calls++; }), { code: 'auth_email_request_pending' });
  finish('sent'); assert.equal(await first, 'sent');
  const otherTab = new EmailRequestGate(state);
  await assert.rejects(() => otherTab.run(async () => { calls++; }), { code: 'client_email_cooldown' });
  assert.equal(calls, 1);
  state.advance(60001); await otherTab.run(async () => { calls++; });
  assert.equal(calls, 2);
});
test('server rate limits pause retries without hiding original error or promising quota reset', async () => {
  const state = runtime(), gate = new EmailRequestGate(state);
  const quota = Object.assign(new Error('email rate limit exceeded'), { code: 'over_email_send_rate_limit', status: 429 });
  await assert.rejects(() => gate.run(async () => { throw quota; }), (error) => error === quota);
  assert.equal(gate.getUntil(), 61000);
  await assert.rejects(() => gate.run(async () => {}), { code: 'client_email_cooldown' });
  state.advance(60001);
  await assert.rejects(() => gate.run(async () => { throw quota; }), (error) => error === quota);
});
test('validation failures can be corrected immediately and unavailable localStorage does not disable throttling', async () => {
  const state = runtime(), gate = new EmailRequestGate(state);
  await assert.rejects(() => gate.run(async () => { throw new Error('Invalid email'); }));
  assert.equal(gate.getUntil(), 0);
  const privateMode = new EmailRequestGate({ ...state, read: () => { throw new Error('blocked'); }, write: () => { throw new Error('blocked'); } });
  await privateMode.run(async () => {});
  await assert.rejects(() => privateMode.run(async () => {}), { code: 'client_email_cooldown' });
});
