// Fetch display temperatures for a group of nearby landmarks in one forecast request.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const points = String(req.query.points || '').split(';').map(pair => pair.split(','));
  if (points.length > 7 || points.some(pair => pair.length !== 2 || pair.some((v, i) =>
    !/^-?\d{1,3}(\.\d+)?$/.test(v) || Math.abs(Number(v)) > (i ? 180 : 90)))) {
    return res.status(400).json({ error: 'Invalid coordinates' });
  }
  const params = new URLSearchParams({
    latitude: points.map(p => p[0]).join(','),
    longitude: points.map(p => p[1]).join(','),
    current: 'temperature_2m',
  });
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error();
    const data = await response.json();
    const readings = Array.isArray(data) ? data : [data];
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=300');
    return res.status(200).json(readings.map(entry => entry.current?.temperature_2m ?? null));
  } catch {
    return res.status(502).json({error:'Forecast unavailable'});
  }
}
