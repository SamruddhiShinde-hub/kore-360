import { computeSlotsDetailed } from './_lib/slots.js';
import { SESSIONS } from './_lib/config.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { sessionId, date } = req.query;
  if (!sessionId || !SESSIONS[sessionId]) return res.status(400).json({ error: 'Invalid or missing sessionId' });
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Invalid or missing date (expected YYYY-MM-DD)' });

  try {
    const detailed = await computeSlotsDetailed(sessionId, date);
    // `slots` stays available-only for back-compat; `bookedSlots` lets the
    // frontend show already-taken times instead of just hiding them.
    const slots = detailed.filter((s) => s.state === 'available').map((s) => s.time);
    const bookedSlots = detailed.filter((s) => s.state === 'booked').map((s) => s.time);
    const unavailableSlots = detailed.filter((s) => s.state === 'unavailable').map((s) => s.time);
    // Tells the frontend to skip the day/time picker and just show the one
    // slot as read-only (see SESSIONS[sessionId].fixedStart in config.js).
    res.status(200).json({ slots, bookedSlots, unavailableSlots, fixed: Boolean(SESSIONS[sessionId].fixedStart) });
  } catch (err) {
    console.error('availability error', err);
    res.status(500).json({ error: 'Failed to compute availability' });
  }
}
