import quoteHandler from './_lib/quoteHandler.js';
import orderStatusHandler from './_lib/orderStatusHandler.js';

// One function for both read-only checkout lookups, to stay within Vercel
// Hobby's 12-function limit:
//   GET /api/checkout?action=quote&product=clarity&code=…  → price quote
//   GET /api/checkout?action=status&holdId=…               → order status
export default function handler(req, res) {
  const action = req.query?.action;
  if (action === 'quote') return quoteHandler(req, res);
  if (action === 'status') return orderStatusHandler(req, res);
  return res.status(400).json({ error: 'Unknown action' });
}
