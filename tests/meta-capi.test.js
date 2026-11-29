import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { buildPurchaseEvent, sendPurchase, metaNotes } from '../api/_lib/metaCapi.js';

const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');
const consentNotes = { meta_consent: '1', meta_fbp: 'fb.1.123.456', meta_fbc: 'fb.1.123.abc', meta_url: 'https://www.kore360.in/education/clarity-call', meta_ip: '1.2.3.4', meta_ua: 'UA' };

beforeEach(() => { delete process.env.META_CAPI_TOKEN; delete process.env.META_TEST_EVENT_CODE; });

test('Purchase uses the amount actually paid, INR, and a transaction-based event_id', () => {
  const e = buildPurchaseEvent({ holdId: 'h1', amountPaise: '149900', email: ' Test@Example.com ', phone: '+91 90000 00000', notes: consentNotes, eventTime: 1 });
  assert.equal(e.event_name, 'Purchase');
  assert.equal(e.event_id, 'purchase_h1');
  assert.equal(e.custom_data.value, 1499);
  assert.equal(e.custom_data.currency, 'INR');
  assert.equal(e.user_data.em[0], sha('test@example.com'));
  assert.equal(e.user_data.ph[0], sha('919000000000'));
  assert.equal(e.user_data.fbp, 'fb.1.123.456');
  assert.equal(e.action_source, 'website');
});

test('no token or no marketing consent → nothing is sent', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return { ok: true }; };
  assert.equal((await sendPurchase({ holdId: 'h1', amountPaise: 99900, notes: consentNotes, fetchImpl })).reason, 'no_token');
  process.env.META_CAPI_TOKEN = 'secret';
  assert.equal((await sendPurchase({ holdId: 'h1', amountPaise: 99900, notes: { meta_consent: '0' }, fetchImpl })).reason, 'no_consent');
  assert.equal((await sendPurchase({ holdId: 'h1', amountPaise: 99900, notes: {}, fetchImpl })).reason, 'no_consent');
  assert.equal(calls, 0);
});

test('with token + consent: one POST to the dataset, test code honoured, failures never throw', async () => {
  process.env.META_CAPI_TOKEN = 'secret';
  process.env.META_TEST_EVENT_CODE = 'TEST123';
  const seen = [];
  const ok = await sendPurchase({ holdId: 'h9', amountPaise: 99900, email: 'a@b.co', phone: '9000000000', notes: consentNotes, fetchImpl: async (url, opts) => { seen.push({ url, body: JSON.parse(opts.body) }); return { ok: true }; } });
  assert.equal(ok.sent, true);
  assert.match(seen[0].url, /graph\.facebook\.com\/v\d+\.\d+\/4142540449382264\/events\?access_token=secret/);
  assert.equal(seen[0].body.test_event_code, 'TEST123');
  assert.equal(seen[0].body.data[0].custom_data.value, 999);
  const fail = await sendPurchase({ holdId: 'h9', amountPaise: 99900, notes: consentNotes, fetchImpl: async () => { throw new Error('down'); } });
  assert.equal(fail.sent, false);
});

test('notes carry consent only when the browser said yes', () => {
  const req = { headers: { 'x-forwarded-for': '5.6.7.8, 10.0.0.1', 'user-agent': 'UA' } };
  assert.deepEqual(metaNotes({ consent: false }, req), { meta_consent: '0' });
  assert.deepEqual(metaNotes(undefined, req), { meta_consent: '0' });
  const n = metaNotes({ consent: true, fbp: 'fb.1.x', fbc: '', url: 'https://www.kore360.in/education/clarity-call' }, req);
  assert.equal(n.meta_consent, '1');
  assert.equal(n.meta_ip, '5.6.7.8');
  assert.ok(Object.values(n).every((v) => typeof v === 'string' && v.length <= 256));
});
