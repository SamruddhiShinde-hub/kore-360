import crypto from 'crypto';
import { getSession, AVAILABILITY } from './_lib/config.js';
import { computeAvailableSlots } from './_lib/slots.js';
import { appendHold, findBookingByHoldId, updateBookingRow } from './_lib/sheet.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  return /^\+?[0-9]{7,15}$/.test(phone.replace(/[\s-]/g, ''));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { sessionId, slotStart, userName, userEmail, userPhone, replaceHoldId } = req.body || {};
  if (!sessionId) return res.status(400).json({ error: 'Missing sessionId' });
  if (!slotStart) return res.status(400).json({ error: 'Missing slotStart' });
  if (!userName || !userName.trim()) return res.status(400).json({ error: 'Missing userName' });
  if (!userEmail || !isValidEmail(userEmail)) return res.status(400).json({ error: 'Missing or invalid userEmail' });
  if (!userPhone || !isValidPhone(userPhone)) return res.status(400).json({ error: 'Missing or invalid phone number' });

  let session;
  try {
    session = getSession(sessionId);
  } catch {
    return res.status(400).json({ error: 'Invalid sessionId' });
  }

  try {
    // Retry from the same dialog (stale hold, price re-confirmation, network
    // error): release the buyer's own previous hold first so it doesn't block
    // the very slot they're re-holding. Only an unpaid hold with the same
    // email can be released — never a paid one, never someone else's.
    if (typeof replaceHoldId === 'string' && replaceHoldId) {
      const prev = await findBookingByHoldId(replaceHoldId);
      if (prev && prev.status === 'hold' && prev.userEmail.trim().toLowerCase() === userEmail.trim().toLowerCase()) {
        await updateBookingRow(prev._rowNumber, { status: 'released' });
      }
    }

    // Re-check the slot is still free right before locking it (closes the race window).
    const dateStr = new Date(slotStart).toLocaleDateString('en-CA', { timeZone: AVAILABILITY.timezone });
    const freeSlots = await computeAvailableSlots(sessionId, dateStr);
    if (!freeSlots.includes(new Date(slotStart).toISOString())) {
      return res.status(409).json({ code: 'slot_unavailable', error: 'That time was just taken. Your details are saved: pick another time to continue.' });
    }

    const holdId = crypto.randomUUID();
    const slotEnd = new Date(new Date(slotStart).getTime() + session.durationMinutes * 60 * 1000).toISOString();

    await appendHold({
      holdId,
      sessionId,
      sessionName: session.name,
      slotStart: new Date(slotStart).toISOString(),
      slotEnd,
      userName: userName.trim(),
      userEmail: userEmail.trim(),
      userPhone: userPhone.trim(),
    });

    res.status(200).json({ holdId, slotStart: new Date(slotStart).toISOString(), slotEnd, createdAt: Date.now() });
  } catch (err) {
    console.error('create-hold error', err);
    res.status(500).json({ error: 'Failed to hold slot' });
  }
}
