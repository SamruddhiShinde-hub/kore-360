import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

process.env.EBOOK_TOKEN_SECRET = 'test-secret';
const DRIVE = 'https://drive.google.com/file/d/example/view?usp=sharing';
const sent = [];
mock.module('../api/_lib/gmail.js', { namedExports: { sendNotifyEmail: async (m) => { sent.push(m); } } });
const ebook = await import('../api/_lib/ebook.js');
const buyer = { userName: 'Asha <b>', userEmail: 'buyer@example.com', holdId: 'h1' };

for (const fn of ['deliverEbookPurchase', 'deliverWebinarBonusEbook', 'deliverCouponBonusEbook']) {
  test(`${fn}: button opens Google Drive directly`, async () => {
    process.env.EBOOK_DRIVE_URL = DRIVE;
    sent.length = 0;
    await ebook[fn](buyer);
    assert.equal(sent[0].to, buyer.userEmail);
    assert.ok(sent[0].html.includes(`href="${DRIVE}"`));
    assert.ok(!sent[0].html.includes('token='));
    assert.ok(!sent[0].html.includes('Asha <b>'));
  });

  test(`${fn}: still delivers a working link if the Drive address is unavailable`, async () => {
    process.env.EBOOK_DRIVE_URL = 'not a url';
    sent.length = 0;
    await ebook[fn](buyer);
    assert.match(sent[0].html, /href="https:\/\/www\.kore360\.in\/education\/ebook\/read\?token=/);
  });
}
