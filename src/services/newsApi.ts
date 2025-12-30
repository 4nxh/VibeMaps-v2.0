import { FeedItem, Sentiment } from '../types/vibe';

interface NewsArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}

// Simple sentiment analysis based on keywords
const analyzeSentiment = (text: string): { sentiment: Sentiment; score: number } => {
  const lowerText = text.toLowerCase();
  
  const positiveWords = [
    'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'positive',
    'success', 'win', 'victory', 'celebration', 'happy', 'joy', 'peace', 'growth',
    'improve', 'benefit', 'opportunity', 'breakthrough', 'achievement', 'innovation'
  ];
  
  const negativeWords = [
    'bad', 'terrible', 'awful', 'horrible', 'negative', 'fail', 'failure', 'lose',
    'loss', 'crisis', 'danger', 'threat', 'concern', 'worry', 'fear', 'attack',
    'violence', 'death', 'disaster', 'controversy', 'scandal', 'protest', 'decline'
  ];
  
  let positiveCount = 0;
  let negativeCount = 0;
  
  positiveWords.forEach(word => {
    if (lowerText.includes(word)) positiveCount++;
  });
  
  negativeWords.forEach(word => {
    if (lowerText.includes(word)) negativeCount++;
  });
  
  const totalWords = positiveCount + negativeCount;
  
  if (totalWords === 0) {
    return { sentiment: 'Neutral', score: 0 };
  }
  
  const score = (positiveCount - negativeCount) / totalWords;
  
  if (score > 0.2) {
    return { sentiment: 'Positive', score: Math.min(score, 1) };
  } else if (score < -0.2) {
    return { sentiment: 'Negative', score: Math.max(score, -1) };
  } else {
    return { sentiment: 'Neutral', score };
  }
};

export const fetchNewsForCity = async (
  cityName: string,
  apiKey: string
): Promise<FeedItem[]> => {
  if (!apiKey || apiKey === 'your_news_api_key_here') {
    console.warn('News API key not configured');
    return [];
  }

  try {
    // Fetch everything related to the city
    const query = encodeURIComponent(cityName);
    const url = `https://newsapi.org/v2/everything?q=${query}&sortBy=publishedAt&pageSize=10&apiKey=${apiKey}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 426) {
        console.warn('News API requires HTTPS upgrade');
        return [];
      }
      throw new Error(`News API error: ${response.status}`);
    }
    
    const data: NewsApiResponse = await response.json();
    
    if (data.status !== 'ok') {
      console.error('News API returned error status:', data);
      return [];
    }
    
    // Convert articles to FeedItems
    return data.articles
      .filter(article => article.title && article.title !== '[Removed]')
      .map(article => {
        const combinedText = `${article.title} ${article.description || ''} ${article.content || ''}`;
        const { sentiment, score } = analyzeSentiment(combinedText);
        
        return {
          id: `news-${article.url}`,
          source: 'News API' as const,
          author: article.source.name,
          content: article.title,
          timestamp: new Date(article.publishedAt),
          sentiment,
          sentimentScore: score,
          url: article.url,
          imageUrl: article.urlToImage || undefined
        };
      });
  } catch (error) {
    console.error('Error fetching news:', error);
    return [];
  }
};

export const fetchTopHeadlines = async (
  country: string = 'us',
  apiKey: string
): Promise<FeedItem[]> => {
  if (!apiKey || apiKey === 'your_news_api_key_here') {
    console.warn('News API key not configured');
    return [];
  }

  try {
    const url = `https://newsapi.org/v2/top-headlines?country=${country}&pageSize=10&apiKey=${apiKey}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      if (response.status === 426) {
        console.warn('News API requires HTTPS upgrade');
        return [];
      }
      throw new Error(`News API error: ${response.status}`);
    }
    
    const data: NewsApiResponse = await response.json();
    
    if (data.status !== 'ok') {
      console.error('News API returned error status:', data);
      return [];
    }
    
    // Convert articles to FeedItems
    return data.articles
      .filter(article => article.title && article.title !== '[Removed]')
      .map(article => {
        const combinedText = `${article.title} ${article.description || ''} ${article.content || ''}`;
        const { sentiment, score } = analyzeSentiment(combinedText);
        
        return {
          id: `news-${article.url}`,
          source: 'News API' as const,
          author: article.source.name,
          content: article.title,
          timestamp: new Date(article.publishedAt),
          sentiment,
          sentimentScore: score,
          url: article.url,
          imageUrl: article.urlToImage || undefined
        };
      });
  } catch (error) {
    console.error('Error fetching top headlines:', error);
    return [];
  }
};
