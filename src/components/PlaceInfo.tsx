import type { FeedItem } from '../types/vibe';

export function PlaceInfo({name, region, items, pending, error}: {
  name: string; region: string; items: FeedItem[]; pending: boolean; error: boolean;
}) {
  const local = items.filter(item => !item.broaderCoverage);
  const counts = {Positive: 0, Neutral: 0, Negative: 0};
  let total = 0;
  for (const item of local) {
    counts[item.sentiment]++;
    total += item.sentimentScore;
  }
  const score = local.length ? Math.round(50 + 50 * total / local.length) : null;
  return <details className="vm-place-info">
    <summary>Place info · {name}</summary>
    {score === null ? <p>{pending ? 'Loading regional headlines…' : error ? 'Regional headlines are unavailable.' :
      'No regional headlines to score yet.'}</p> : <>
      <p><strong>News vibe score · {score}/100</strong></p>
      <p>Sentiment in {region} news · {local.length} {local.length === 1 ? 'story' : 'stories'}</p>
      <p>{counts.Positive} positive · {counts.Neutral} neutral · {counts.Negative} negative</p>
      <p>English keyword matches estimate the tone of regional reporting. Each story counts equally, with 50 for balanced tone.</p>
      {error && <p>Showing the last available headlines.</p>}
    </>}
  </details>;
}
