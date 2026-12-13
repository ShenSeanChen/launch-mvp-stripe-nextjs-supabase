import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { deliverEmail } from './emailService';

describe('deliverEmail (Sequenzy provider)', () => {
  const originalFetch = globalThis.fetch;
  const prevEnv = {
    EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
    SEQUENZY_API_KEY: process.env.SEQUENZY_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  };

  afterEach(() => {
    globalThis.fetch = originalFetch;
    for (const [key, val] of Object.entries(prevEnv)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
  });

  it('posts transactional payload to Sequenzy when EMAIL_PROVIDER=sequenzy', async () => {
    process.env.EMAIL_PROVIDER = 'sequenzy';
    process.env.SEQUENZY_API_KEY = 'seq_live_test';
    process.env.EMAIL_FROM = 'LaunchMVP <noreply@example.com>';

    let url = '';
    let init: RequestInit | undefined;
    globalThis.fetch = (async (input: string | URL | Request, opts?: RequestInit) => {
      url = String(input);
      init = opts;
      return new Response(JSON.stringify({ success: true, emailSendId: 'send_7' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const result = await deliverEmail({
      to: 'user@example.com',
      subject: 'Welcome',
      html: '<p>Hello</p>',
    });

    assert.equal(url, 'https://api.sequenzy.com/api/v1/transactional/send');
    assert.deepEqual(result, { success: true, emailId: 'send_7' });
    assert.equal(
      (init?.headers as Record<string, string> | undefined)?.Authorization,
      'Bearer seq_live_test'
    );
    assert.deepEqual(JSON.parse(String(init?.body)), {
      from: 'LaunchMVP <noreply@example.com>',
      to: 'user@example.com',
      subject: 'Welcome',
      body: '<p>Hello</p>',
    });
  });

  it('returns error without leaking API key on API failure', async () => {
    process.env.EMAIL_PROVIDER = 'sequenzy';
    process.env.SEQUENZY_API_KEY = 'seq_live_secret_value';

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: false, error: 'Invalid API key' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const result = await deliverEmail({
      to: 'user@example.com',
      subject: 'Welcome',
      html: '<p>Hello</p>',
    });

    assert.equal(result.success, false);
    assert.match(result.error || '', /401/);
    assert.ok(!(result.error || '').includes('seq_live_secret_value'));
  });
});
