import { verifyEbookToken } from './_lib/ebookToken.js';
import { getEbookDriveUrl } from './_lib/ebookSource.js';

function messagePage(title, text) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · KORE 360</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#000;color:#fff;font-family:Arial,sans-serif;text-align:center"><div style="max-width:380px;padding:24px"><h1 style="font-size:20px">${title}</h1><p style="font-size:15px;line-height:1.6;color:#ccc">${text}</p></div></body></html>`;
}

// The link in every e-book email: /education/ebook/read?token=… (rewritten
// here by vercel.json). Checks the buyer's signed token, then redirects to the
// view-only PDF on Google Drive. Runs entirely on the server, so it works on
// any phone, and links emailed before the move to Drive keep working.
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');

  const fail = (status, title, text) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(status).send(messagePage(title, text));
  };

  try {
    if (!verifyEbookToken(req.query.token)) {
      return fail(403, 'This link is incomplete', 'Please tap the “Read the e-book” button in your purchase email. If it still doesn’t open, reply to that email and we’ll help.');
    }
    res.setHeader('Location', await getEbookDriveUrl());
    return res.status(302).end();
  } catch (err) {
    console.error('ebook-read error', err);
    return fail(500, 'We couldn’t open the e-book', 'Please try again in a minute. If it still doesn’t open, reply to your purchase email and we’ll help.');
  }
}
