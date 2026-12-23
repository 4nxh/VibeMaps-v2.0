const cache = new Map();
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q || !/^[\p{L}\p{N} .,'-]+$/u.test(q)) return res.status(400).json({ error: 'Invalid query' });
  const key = process.env.WEATHER_API_KEY || process.env.VITE_WEATHER_API_KEY;
  if (!key) return res.status(503).json({ error: 'Weather not configured' });
  const ck = q.toLowerCase(); const hit = cache.get(ck);
  if (hit && Date.now() - hit.t < 1800000) { res.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=300'); return res.status(200).json(hit.d); }
  try {
    const r = await fetch(`https://api.weatherapi.com/v1/current.json?key=${key}&q=${encodeURIComponent(q)}&aqi=yes`);
    if (!r.ok) return res.status(502).json({ error: 'Weather upstream error' });
    const d = await r.json(); cache.set(ck, { t: Date.now(), d });
    res.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=300');
    return res.status(200).json(d);
  } catch { return res.status(502).json({ error: 'Weather upstream error' }); }
}
