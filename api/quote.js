import { quote, PRODUCTS } from './_lib/pricing.js';

// Authoritative price quote for display. Same function create-payment-link
// charges with, so what the buyer is shown is what Razorpay asks for.
export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { product, code } = req.query || {};
  if (!product || !PRODUCTS[product]) return res.status(400).json({ error: 'Invalid product' });
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ quote: quote({ productId: product, code }), serverTime: Date.now() });
}
