// Server-side proxy: NEWS_API_KEY never reaches the browser.
// News is state level only. Unknown states and empty state results
// fall back to India news so the feed is never blank for small towns.
const STATES = new Set([
  'andhra pradesh', 'arunachal pradesh', 'assam', 'bihar', 'chhattisgarh',
  'goa', 'gujarat', 'haryana', 'himachal pradesh', 'jharkhand', 'karnataka',
  'kerala', 'madhya pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram',
  'nagaland', 'odisha', 'punjab', 'rajasthan', 'sikkim', 'tamil nadu',
  'telangana', 'tripura', 'uttar pradesh', 'uttarakhand', 'west bengal',
  'andaman and nicobar islands', 'chandigarh',
  'dadra and nagar haveli and daman and diu', 'delhi', 'jammu and kashmir',
  'ladakh', 'lakshadweep', 'puducherry', 'india',
]);

const cache = new Map();
const TTL = 3600000;

async function fetchArticles(query, key) {
  const ck = query.toLowerCase();
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.t < TTL) return hit.articles;
  const r = await fetch(
    `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&sortBy=publishedAt&pageSize=10&apiKey=${key}`
  );
  if (!r.ok) return [];
  const d = await r.json();
  const articles = (d.articles || []).slice(0, 10).map((a) => ({
    source: { name: a.source?.name || 'News' },
    title: a.title,
    description: a.description,
    url: a.url,
    urlToImage: a.urlToImage,
    publishedAt: a.publishedAt,
    content: a.content,
  }));
  if (articles.length) cache.set(ck, { t: Date.now(), articles });
  return articles;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const raw = String(req.query.state || '').trim().slice(0, 60);
  const requestedState = STATES.has(raw.toLowerCase())
    ? raw.toLowerCase().replace(/\b(?!and\b)\w/g, (c) => c.toUpperCase())
    : 'India';
  const key = process.env.NEWS_API_KEY || process.env.VITE_NEWS_API_KEY;
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');
  if (!key) {
    return res.status(200).json({ status: 'ok', state: requestedState, requestedState, articles: [] });
  }
  try {
    let articles = await fetchArticles(requestedState, key);
    let state = requestedState;
    if (!articles.length && requestedState !== 'India') {
      articles = await fetchArticles('India', key);
      state = 'India';
    }
    return res.status(200).json({ status: 'ok', state, requestedState, articles });
  } catch {
    return res.status(200).json({ status: 'ok', state: requestedState, requestedState, articles: [] });
  }
}
