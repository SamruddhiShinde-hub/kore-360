const LIVE_SITE = 'https://www.kore360.in';

// Base for links we send buyers (reading link, return from payment).
// kore360.com is NOT ours — it belongs to an unrelated company — so a missing,
// malformed or kore360.com SITE_URL falls back to the live site rather than
// sending a paying buyer (and their personal reading link) there.
export function getSiteUrl() {
  try {
    const url = new URL(process.env.SITE_URL);
    if (/^https?:$/.test(url.protocol) && !/(^|\.)kore360\.com$/i.test(url.hostname)) return url.origin;
  } catch { /* unset or malformed */ }
  return LIVE_SITE;
}
