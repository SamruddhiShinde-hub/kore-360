import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSiteUrl } from '../api/_lib/siteUrl.js';

test('buyer links always point at our own site', () => {
  for (const bad of [undefined, '', 'kore360.in', 'https://kore360.com', 'https://www.kore360.com/']) {
    if (bad === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = bad;
    assert.equal(getSiteUrl(), 'https://www.kore360.in');
  }
  process.env.SITE_URL = 'https://kore360.in/';
  assert.equal(getSiteUrl(), 'https://kore360.in');
});
