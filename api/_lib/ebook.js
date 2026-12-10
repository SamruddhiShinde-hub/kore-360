import { sendNotifyEmail } from './gmail.js';
import { createEbookToken } from './ebookToken.js';
import { getEbookDriveUrl } from './ebookSource.js';
import { getSiteUrl } from './siteUrl.js';

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// The button opens the view-only PDF on Google Drive directly. If the Drive
// address can't be read right now, fall back to the signed link on our own
// site (api/ebook-read.js), which looks it up when the buyer clicks, so a
// storage hiccup never blocks delivery.
// Replacing the PDF: upload it as a new version of the same Drive file. A new
// Drive address would not reach emails already sent.
async function readerUrl({ name, email, holdId }) {
  try {
    return await getEbookDriveUrl();
  } catch (err) {
    console.error('e-book Drive link unavailable, emailing the site link instead', err);
    const token = createEbookToken({ name, email, holdId });
    return `${getSiteUrl()}/education/ebook/read?token=${encodeURIComponent(token)}`;
  }
}

// Images must be absolute, public URLs. Don't rename or remove these two files
// in public/: emails already sent keep loading them.
const LOGO_URL = 'https://www.kore360.in/favicon.png';
const COVER_URL = 'https://www.kore360.in/education/ebook-card.webp';

// Shared layout for every e-book email. Tables and inline styles because
// email apps ignore most modern CSS. `intro` and `note` are trusted HTML.
function ebookEmailHtml({ userName, url, heading, intro, note }) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f4;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;">
<tr><td style="padding:16px 32px;"><img src="${LOGO_URL}" width="48" height="48" alt="KORE 360" style="display:block;border:0;"></td></tr>
<tr><td><img src="${COVER_URL}" width="560" alt="Behind the Field, by Krish Lalwani" style="display:block;width:100%;max-width:560px;height:auto;border:0;"></td></tr>
<tr><td style="padding:32px 32px 8px;font-size:24px;line-height:1.3;font-weight:bold;">${heading}</td></tr>
<tr><td style="padding:8px 32px 0;font-size:16px;line-height:1.6;">Hi ${escapeHtml(userName)},</td></tr>
<tr><td style="padding:12px 32px 0;font-size:16px;line-height:1.6;">${intro}</td></tr>
<tr><td style="padding:28px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#B71E60" style="background:#B71E60;border-radius:6px;"><a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">Read the e-book</a></td></tr></table></td></tr>
<tr><td style="padding:0 32px 28px;font-size:14px;line-height:1.6;color:#5b5b5b;">It opens as a view-only PDF on Google Drive, with no app or sign-in needed. Please don't share this link. ${note}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #e6e6e6;font-size:13px;line-height:1.6;color:#6e6e6e;">KORE 360 &nbsp;|&nbsp; <a href="https://www.kore360.in" style="color:#6e6e6e;">kore360.in</a></td></tr>
</table></td></tr></table>`;
}

function buyerEmailHtml(userName, url) {
  return ebookEmailHtml({
    userName,
    url,
    heading: 'Your e-book is ready',
    intro: "Thank you for buying <strong>Behind the Field</strong>, Krish Lalwani's complete playbook for breaking into sports management.",
    note: 'If you have any trouble, just reply to this email.',
  });
}

function webinarBonusEbookEmailHtml(userName, url) {
  return ebookEmailHtml({
    userName,
    url,
    heading: 'Your free e-book is ready',
    intro: "Thank you for registering for the Live Webinar. As promised, here is your free copy of Krish Lalwani's e-book, <strong>Behind the Field</strong>.",
    note: 'If you have any trouble, just reply to this email.',
  });
}

function couponBonusEbookEmailHtml(userName, url) {
  return ebookEmailHtml({
    userName,
    url,
    heading: 'Your free e-book is ready',
    intro: "Thank you for booking your Clarity Call with the Christmas offer. As promised, here is your free copy of Krish Lalwani's e-book, <strong>Behind the Field</strong>. Give it a read before your call; it'll help you get more out of it.",
    note: 'Your calendar invite with the Google Meet link comes separately. If you have any trouble opening the e-book, just reply to this email.',
  });
}

// Free e-book for Clarity Call buyers who paid with a bonusEbook coupon
// (XMAS50 — see api/_lib/pricing.js). Best-effort, like the webinar bonus.
export async function deliverCouponBonusEbook({ userName, userEmail, holdId }) {
  const url = await readerUrl({ name: userName, email: userEmail, holdId });
  await sendNotifyEmail({
    to: userEmail,
    subject: 'Your free e-book: Behind the Field',
    html: couponBonusEbookEmailHtml(userName, url),
  });
}

// Must be awaited before the booking is marked paid — this reader link IS
// the product, there's no fallback delivery path if sending it fails.
export async function deliverEbookPurchase({ userName, userEmail, holdId }) {
  const url = await readerUrl({ name: userName, email: userEmail, holdId });

  await sendNotifyEmail({
    to: userEmail,
    subject: 'Your e-book: Behind the Field',
    html: buyerEmailHtml(userName, url),
  });

  // Best-effort — the purchase already succeeded above, so a Gmail hiccup
  // here shouldn't cause a Razorpay retry (which would resend the link).
  try {
    await sendNotifyEmail({
      subject: `New e-book sale: ${userName}`,
      html: `<p>${escapeHtml(userName)} (${escapeHtml(userEmail)}) just bought the e-book.</p>`,
    });
  } catch (err) {
    console.error('failed to send ebook sale notify email', err);
  }
}

// The only app-sent email for a webinar booking — the join link now comes
// from the buyer's own dedicated Calendar invite (see createAttendeeEvent in
// calendar.js), not from here. Best-effort: the caller already has the
// booking confirmed, so a Gmail hiccup here shouldn't block or retry the
// webhook.
export async function deliverWebinarBonusEbook({ userName, userEmail, holdId }) {
  const url = await readerUrl({ name: userName, email: userEmail, holdId });

  await sendNotifyEmail({
    to: userEmail,
    subject: 'Your free e-book: Behind the Field',
    html: webinarBonusEbookEmailHtml(userName, url),
  });
}
