import type { FeedItem, NewsCategory } from '../types/vibe';

export interface SentimentAnalysis {
  score: number;
  label: string;
  color: string;
  positive: number;
  neutral: number;
  negative: number;
  total: number;
  dominantCategory: NewsCategory;
  confidence: 'High' | 'Medium' | 'Low';
}

const categorySignal: Record<NewsCategory, number> = {
  Calm: 0.32,
  Culture: 0.18,
  Sports: 0.14,
  Tech: 0.1,
  Business: 0.04,
  Civic: -0.03,
  General: 0,
  Tense: -0.38,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function analyzeLocationSentiment(items: FeedItem[]): SentimentAnalysis | null {
  const local = items.filter(item => !item.broaderCoverage);
  const stories = local.length >= 5 ? local : items;
  if (!stories.length) return null;

  const now = Date.now();
  let weightedSignal = 0;
  let totalWeight = 0;
  let positive = 0;
  let neutral = 0;
  let negative = 0;
  const categoryCounts = new Map<NewsCategory, number>();

  for (const item of stories) {
    const category = item.category || 'General';
    const signal = clamp(item.sentimentScore * 0.7 + categorySignal[category], -1, 1);
    const ageHours = item.timestamp.getTime() > 0
      ? Math.max(0, (now - item.timestamp.getTime()) / 3_600_000)
      : 72;
    const recencyWeight = Math.pow(0.5, ageHours / 48);
    const weight = recencyWeight * (item.broaderCoverage ? 0.65 : 1);

    weightedSignal += signal * weight;
    totalWeight += weight;
    if (signal > 0.12) positive += 1;
    else if (signal < -0.12) negative += 1;
    else neutral += 1;
    categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
  }

  const average = totalWeight ? weightedSignal / totalWeight : 0;
  const score = Math.round(clamp(50 + 50 * Math.tanh(average * 1.6), 0, 100));
  const dominantCategory = [...categoryCounts.entries()]
    .sort((a, b) => {
      if (a[0] === 'General' && b[0] !== 'General') return 1;
      if (b[0] === 'General' && a[0] !== 'General') return -1;
      return b[1] - a[1];
    })[0]?.[0] || 'General';

  const label = score >= 75 ? 'Peak vibe'
    : score >= 62 ? 'Positive'
    : score >= 45 ? 'Balanced'
    : score >= 32 ? 'Tense'
    : 'Heavy';
  const color = score >= 62 ? '#30d158'
    : score >= 45 ? '#64d2ff'
    : score >= 32 ? '#ff9f0a'
    : '#ff453a';

  return {
    score,
    label,
    color,
    positive,
    neutral,
    negative,
    total: stories.length,
    dominantCategory,
    confidence: stories.length >= 15 ? 'High' : stories.length >= 7 ? 'Medium' : 'Low',
  };
}
