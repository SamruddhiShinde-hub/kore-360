// Where the e-book lives: a view-only PDF on Google Drive. This repo is
// public, so the Drive address must never be committed. It is kept in a small
// text file in the private Vercel Blob store (next to the PDF backup), read
// with BLOB_READ_WRITE_TOKEN. Setting EBOOK_DRIVE_URL in Vercel overrides it.
const LINK_PATH = '/config/ebook-drive-url.txt';
const CACHE_TTL_MS = 5 * 60 * 1000;
let cached = null; // { url, fetchedAt }

export function parseDriveUrl(value) {
  const url = new URL(String(value).trim());
  if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') throw new Error('E-book link is not a Google Drive link');
  return url.href;
}

export async function getEbookDriveUrl() {
  if (process.env.EBOOK_DRIVE_URL) return parseDriveUrl(process.env.EBOOK_DRIVE_URL);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.url;

  try {
    const store = process.env.EBOOK_BLOB_URL;
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!store || !token) throw new Error('EBOOK_BLOB_URL or BLOB_READ_WRITE_TOKEN is not configured');
    const res = await fetch(new URL(LINK_PATH, store), { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Failed to read the e-book link (${res.status})`);
    cached = { url: parseDriveUrl(await res.text()), fetchedAt: Date.now() };
  } catch (err) {
    // A storage hiccup shouldn't lock readers out while we know the last link.
    if (!cached) throw err;
    console.error('e-book link refresh failed, using the last known one', err);
  }
  return cached.url;
}
