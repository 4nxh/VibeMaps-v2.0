export type Sentiment = 'Positive' | 'Neutral' | 'Negative';
export type NewsCategory = 'Calm' | 'Tense' | 'Business' | 'Tech' | 'Sports' | 'Culture' | 'Civic' | 'General';

export interface FeedItem {
  id: string;
  source: 'Local News' | 'News API';
  category?: NewsCategory;
  provider?: string;
  broaderCoverage?: boolean;
  author: string;
  content: string;
  timestamp: Date;
  sentiment: Sentiment;
  sentimentScore: number; // -1 to 1
  url?: string; // Optional URL for news articles
  imageUrl?: string; // Optional image URL for news articles
}

export interface CityVibe {
  name: string;
  id: string;
  vibeScore: number; // 0 to 100
  sentimentComponent: number;
  activityComponent: number;
  safetyComponent: number;
  coordinates: [number, number]; // [lat, lng]
  state?: string; // state used for news; weather stays city based
  trend: number[]; // Last 24 entries
}
