// Server-side proxy: NEWS_API_KEY never reaches the browser.
const cache = new Map();
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const city = String(req.query.city || '').trim().slice(0, 80);
  if (!city || !/^[\p{L}\p{N} .,'-]+$/u.test(city)) return res.status(400).json({ error: 'Invalid city' });
  const key = process.env.NEWS_API_KEY || process.env.VITE_NEWS_API_KEY;
  if (!key) return res.status(200).json({ status: 'ok', articles: [] });
  const ck = city.toLowerCase();
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.t < 3600000) { res.setHeader('Cache-Control','s-maxage=3600, stale-while-revalidate=600'); return res.status(200).json(hit.d); }
  try {
    const r = await fetch(`https://newsapi.org/v2/everything?q=${encodeURIComponent(city)}&sortBy=publishedAt&pageSize=10&apiKey=${key}`);
    if (!r.ok) return res.status(200).json({ status: 'ok', articles: [] });
    const d = await r.json();
    const safe = { status: 'ok', articles: (d.articles || []).slice(0,10).map(a => ({ source:{name:a.source?.name||'News'}, title:a.title, description:a.description, url:a.url, urlToImage:a.urlToImage, publishedAt:a.publishedAt, content:a.content })) };
    cache.set(ck, { t: Date.now(), d: safe });
    res.setHeader('Cache-Control','s-maxage=3600, stale-while-revalidate=600');
    return res.status(200).json(safe);
  } catch { return res.status(200).json({ status: 'ok', articles: [] }); }
}
