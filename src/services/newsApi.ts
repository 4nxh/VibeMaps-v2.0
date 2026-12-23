import { FeedItem, NewsCategory } from '../types/vibe';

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
  provider?: string;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}


// Category is derived only from article words, no invented score.
const RULES: [NewsCategory, RegExp][] = [
  ['Tense', /\b(killed|dead|death|murder|crime|arrested|attack|blast|fire|accident|crash|flood|earthquake|storm|violence|clash|protest|riot|theft|robbery|fraud|scam|missing|injured|hospital|disease|outbreak|war|terror|shooting|collapse|landslide|drought|heatwave|pollution|hazardous|smog)\b/i],
  ['Sports', /\b(cricket|football|hockey|tennis|badminton|olympic|match|tournament|league|cup|goal|wicket|innings|champion|medal|athlete|stadium|ipl|world cup|grand prix|boxing|wrestling|kabaddi)\b/i],
  ['Tech', /\b(ai|artificial intelligence|software|app|startup|technology|digital|internet|smartphone|chip|semiconductor|cyber|data|robot|space|satellite|isro|electric vehicle|ev|battery|solar|innovation|gadget|computer)\b/i],
  ['Business', /\b(market|stocks|share|economy|business|trade|bank|finance|investment|company|profit|revenue|inflation|rupee|sensex|nifty|ipo|industry|factory|jobs|employment|export|import|price|tax|budget)\b/i],
  ['Culture', /\b(film|movie|music|festival|art|theatre|theater|book|author|heritage|temple|celebration|culture|dance|concert|exhibition|museum|cuisine|fashion|award)\b/i],
  ['Civic', /\b(government|minister|court|election|policy|parliament|assembly|municipal|police|law|bill|scheme|project|road|metro|railway|airport|school|university|hospital|water|power|development|authority|district|state government)\b/i],
  ['Calm', /\b(peace|relief|recovery|rescued|saved|success|win|wins|won|award|record|growth|improve|improved|launch|opened|inaugurated|celebration|happy|green|clean|restored|breakthrough|achievement)\b/i],
];
export const categorizeNews = (text: string): NewsCategory => {
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  return 'General';
};

// Legacy sentiment kept internal only, not displayed as a score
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

export const fetchNewsForState = async (stateName: string, country = ''): Promise<FeedItem[]> => {

  try {
    // News is state level, never town or city level
    const url = `/api/news?place=${encodeURIComponent(stateName)}${country ? `&country=${encodeURIComponent(country)}` : ''}`;
    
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
          timestamp: (() => { const d = new Date(String(article.publishedAt||'').replace(' ','T')); return isNaN(d.getTime()) ? new Date(0) : d; })(),
          sentiment,
          sentimentScore: score,
          category: categorizeNews(combinedText),
          provider: article.provider,
          url: article.url,
          imageUrl: article.urlToImage || undefined
        };
      });
  } catch (error) {
    console.error('Error fetching news:', error);
    return [];
  }
};


