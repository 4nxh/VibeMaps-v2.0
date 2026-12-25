import { useMemo } from 'react';
import { CircleNotch as Loader2, Pulse } from '@phosphor-icons/react';
import { analyzeLocationSentiment } from '../lib/sentiment';
import { colors } from '../lib/vibes';
import type { FeedItem } from '../types/vibe';

interface Props {
  items: FeedItem[];
  location: string;
  region: string;
  isLoading: boolean;
}

export default function SentimentAnalyzerCard({ items, location, region, isLoading }: Props) {
  const analysis = useMemo(() => analyzeLocationSentiment(items), [items]);
  const percent = (count: number) => analysis ? Math.round((count / analysis.total) * 100) : 0;

  return (
    <section className="vm-sentiment" aria-label={`Sentiment analyzer for ${location}`}>
      <header>
        <div className="vm-sentiment-title">
          <span className="solid-icon" style={{ background: analysis?.color || '#0a84ff' }}>
            <Pulse size={18} weight="bold" />
          </span>
          <div className="min-w-0">
            <h2>Sentiment Analyzer</h2>
            <p className="vm-label truncate" title={`${location}, ${region}`}>{location} · {region}</p>
          </div>
        </div>
        {analysis && (
          <div className="vm-sentiment-score" style={{ color: analysis.color }}>
            <strong>{analysis.score}</strong><span>/100</span>
          </div>
        )}
      </header>

      {analysis ? <>
        <div className="vm-sentiment-summary">
          <span className="vibe-label" style={{ background: analysis.color }}>{analysis.label}</span>
          <span className="vm-label">Vibe score from {analysis.total} {analysis.total === 1 ? 'story' : 'stories'}</span>
        </div>

        <div
          className="vm-sentiment-meter"
          role="meter"
          aria-label="Vibe score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={analysis.score}
          aria-valuetext={`${analysis.score} out of 100, ${analysis.label}`}
        >
          <i style={{ left: `${analysis.score}%`, background: analysis.color }} />
        </div>
        <div className="vm-sentiment-scale" aria-hidden="true"><span>Heavy</span><span>Balanced</span><span>Peak</span></div>

        <div className="vm-sentiment-split" aria-label={`${percent(analysis.positive)} percent positive, ${percent(analysis.neutral)} percent neutral, ${percent(analysis.negative)} percent negative`}>
          <i className="is-positive" style={{ width: `${percent(analysis.positive)}%` }} />
          <i className="is-neutral" style={{ width: `${percent(analysis.neutral)}%` }} />
          <i className="is-negative" style={{ width: `${percent(analysis.negative)}%` }} />
        </div>
        <div className="vm-sentiment-legend">
          <span><i style={{ background: '#30d158' }} />Positive <strong>{percent(analysis.positive)}%</strong></span>
          <span><i style={{ background: '#8e8e93' }} />Neutral <strong>{percent(analysis.neutral)}%</strong></span>
          <span><i style={{ background: '#ff453a' }} />Negative <strong>{percent(analysis.negative)}%</strong></span>
        </div>

        <div className="vm-sentiment-details">
          <span>Dominant vibe<strong><i style={{ background: colors[analysis.dominantCategory] }} />{analysis.dominantCategory}</strong></span>
          <span>Confidence<strong>{analysis.confidence}</strong></span>
        </div>
        <p className="vm-sentiment-note">Live score from headline sentiment and story mix for this searched location.</p>
      </> : (
        <div className="vm-sentiment-empty" aria-live="polite">
          {isLoading ? <><Loader2 size={17} className="animate-spin" />Analyzing {location} sentiment…</>
            : `Sentiment is unavailable for ${location} until local stories load.`}
        </div>
      )}
    </section>
  );
}
