import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.EBOOK_TOKEN_SECRET = 'test-secret';
process.env.EBOOK_DRIVE_URL = 'https://drive.google.com/file/d/TEST/view';
const { default: handler } = await import('../api/ebook-read.js');
const { createEbookToken } = await import('../api/_lib/ebookToken.js');

async function open(token) {
  const out = { headers: {} };
  const res = {
    setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
    status(s) { out.status = s; return this; },
    send(b) { out.body = b; return this; },
    json(b) { out.body = b; return this; },
    end() { return this; },
  };
  await handler({ method: 'GET', query: { token } }, res);
  return out;
}

const token = createEbookToken({ name: 'A', email: 'a@example.com', holdId: 'h1' });

test('a buyer link redirects to the Drive PDF', async () => {
  const r = await open(token);
  assert.equal(r.status, 302);
  assert.equal(r.headers.location, process.env.EBOOK_DRIVE_URL);
});

test('missing, cut-off or forged links never reveal the Drive address', async () => {
  for (const bad of [undefined, '', token.slice(0, -5), `${token}x`]) {
    const r = await open(bad);
    assert.equal(r.status, 403);
    assert.equal(r.headers.location, undefined);
    assert.ok(!r.body.includes('drive.google.com'));
  }
});

test('only a Google Drive address is accepted', async () => {
  process.env.EBOOK_DRIVE_URL = 'https://example.com/book.pdf';
  assert.equal((await open(token)).status, 500);
  process.env.EBOOK_DRIVE_URL = 'https://drive.google.com/file/d/TEST/view';
});
