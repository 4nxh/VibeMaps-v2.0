// Server-side news merge: Currents (key only here, Authorization header)
// + Google News RSS (India edition, state query) + BBC India RSS
// + Guardian India RSS. No X/Reddit scraping. Each source fails gracefully.
import { CITY_TO_STATE } from '../src/lib/indianCities.js';

const STATES = new Set([
  'andhra pradesh','arunachal pradesh','assam','bihar','chhattisgarh','goa',
  'gujarat','haryana','himachal pradesh','jharkhand','karnataka','kerala',
  'madhya pradesh','maharashtra','manipur','meghalaya','mizoram','nagaland',
  'odisha','punjab','rajasthan','sikkim','tamil nadu','telangana','tripura',
  'uttar pradesh','uttarakhand','west bengal','andaman and nicobar islands',
  'chandigarh','dadra and nagar haveli and daman and diu','delhi',
  'jammu and kashmir','ladakh','lakshadweep','puducherry','india',
]);
const cache = new Map(); const TTL = 3600000;
const MAX_CACHE_ENTRIES = 128;
const cityEditions = new Map(Object.entries({
  delhi:'delhi', maharashtra:'mumbai', karnataka:'bangalore',
  'uttar pradesh':'lucknow', 'tamil nadu':'chennai', 'west bengal':'kolkata',
  gujarat:'ahmedabad', chandigarh:'chandigarh',
}));
function publisherUrl(value, photo = false) {
  if (typeof value !== 'string' || value.length > 4096) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    if (url.protocol === 'https:' || (!photo && url.protocol === 'http:')) return url.href;
  } catch { /* An incomplete provider URL is unusable. */ }
  return null;
}
const UA = 'VibeMaps/1.0 (+https://vibe-maps-v2-0.vercel.app)';
const titleCase = s => s.replace(/\b(?!and\b)\w/g, c => c.toUpperCase());
const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')
  .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
  .replace(/&#(\d+);/g, (_,n)=> Number(n) <= 0x10ffff ? String.fromCodePoint(Number(n)) : '')
  .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const tag = (xml,name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`,'i'));
  return m ? decode(m[1]) : '';
};
function parseRss(xml, provider, fallbackSource){
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  return items.slice(0,25).map(item => {
    let headline = tag(item,'title');
    const url = publisherUrl(tag(item,'link'));
    let source = tag(item,'source') || fallbackSource;
    // Google News titles end with " - Publisher"
    if(provider==='Google News'){
      const cut = headline.lastIndexOf(' - ');
      if(cut > 20){ if(!source || source===fallbackSource) source = headline.slice(cut+3).trim(); headline = headline.slice(0,cut).trim(); }
    }
    const photo = rssPhoto(item);
    const date = tag(item,'pubDate') || tag(item,'dc:date');
    const published = date && !isNaN(Date.parse(date)) ? new Date(date).toISOString() : new Date().toISOString();
    return {
      source:{id:null,name:source||fallbackSource}, provider,
      author:source||fallbackSource, title:headline,
      description:tag(item,'description')||null, url,
      urlToImage:photo, publishedAt:published,
      content:tag(item,'description')||null,
    };
  }).filter(a=>a.title && a.url);
}
function rssPhoto(item) {
  for (const [, kind, attributes] of item.matchAll(/<(media:thumbnail|media:content|enclosure)\b([^>]*)>/gi)) {
    const attrs = Object.fromEntries(Array.from(attributes.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g),
      ([, name, , value]) => [name.toLowerCase(), value]));
    if (kind.toLowerCase() === 'enclosure' && !/^image\//i.test(attrs.type || '')) continue;
    if (attrs.type && !/^image\//i.test(attrs.type)) continue;
    if (attrs.medium && attrs.medium.toLowerCase() !== 'image') continue;
    const url = attrs.url && publisherUrl(decode(attrs.url), true);
    if (url) return url;
  }
  return null;
}
async function fetchRss(url, provider, fallbackSource){
  let r = await fetch(url,{headers:{'User-Agent':UA,Accept:'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(10000)});
  if(r.status===429 || r.status>=500){
    await new Promise(done=>setTimeout(done,900));
    r = await fetch(url,{headers:{'User-Agent':UA,Accept:'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(10000)});
  }
  if(!r.ok) throw new Error(provider+' '+r.status);
  return {provider,status:r.status,articles:parseRss(await r.text(),provider,fallbackSource)};
}
async function fetchCurrents(state,key){
  if(!key) return {provider:'Currents',status:0,articles:[]};
  const url = `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent(state)}&language=en&page_size=10`;
  const r = await fetch(url,{headers:{Authorization:`Bearer ${key}`,'User-Agent':UA},signal:AbortSignal.timeout(10000)});
  if(!r.ok) return {provider:'Currents',status:r.status,articles:[]};
  const d = await r.json();
  const list = Array.isArray(d.news)?d.news:Array.isArray(d.articles)?d.articles:[];
  const articles = list.filter(a=>a&&a.title&&a.url).slice(0,10).map(a=>{
    let name = a.author ? String(a.author).slice(0,80) : 'Currents';
    if(!a.author){ try{name=new URL(a.url).hostname.replace(/^www\./,'');}catch{} }
    return {source:{id:null,name},provider:'Currents',author:name,title:String(a.title),
      description:a.description||null,url:publisherUrl(a.url),
      urlToImage:publisherUrl(a.image, true),
      publishedAt:(()=>{const raw=String(a.published||a.publishedAt||'').trim();let d=new Date(raw);if(isNaN(d.getTime()))d=new Date(raw.replace(' ','T').replace(/\s*([+-]\d{2})(\d{2})$/,'$1:$2'));return isNaN(d.getTime())?new Date(0).toISOString():d.toISOString();})(),content:a.description||null};
  }).filter(article => article.url);
  return {provider:'Currents',status:r.status,articles};
}
const normTitle = s => s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const normUrl = s => { try{const u=new URL(s);return (u.hostname+u.pathname).replace(/\/$/,'').toLowerCase();}catch{return s.toLowerCase();} };
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const rawPlace = String(req.query.place||req.query.state||'').trim().slice(0,80).replace(/[^\p{L}\p{N} ,.'-]/gu,'');
  const rawCountry = String(req.query.country||'').trim().slice(0,60).replace(/[^\p{L} .'-]/gu,'');
  const isIndianState = STATES.has(rawPlace.toLowerCase());
  const country = rawCountry || (isIndianState || /india$/i.test(rawPlace) ? 'India' : '');
  const suffix = ' ' + country.toLowerCase();
  const requestedState = isIndianState ? titleCase(rawPlace.toLowerCase())
    : country && rawPlace.toLowerCase().endsWith(suffix) ? rawPlace.slice(0,-suffix.length)
    : rawPlace || 'India';
  const query = rawPlace || 'India';
  const hit = cache.get(query+'|'+country);
  if(hit && Date.now()-hit.t < TTL){
    res.setHeader('Cache-Control','s-maxage=3600, stale-while-revalidate=600');
    return res.status(200).json(hit.body);
  }
  const key = String(process.env.NEWS_API_KEY||'').trim().replace(/^["']|["']$/g,'').replace(/^Bearer\s+/i,'').trim();
  const q = encodeURIComponent(query);
  const EDITIONS = {'India':['en-IN','IN'],'United States':['en-US','US'],'United Kingdom':['en-GB','GB'],'Australia':['en-AU','AU'],'Canada':['en-CA','CA'],'United Arab Emirates':['en-AE','AE'],'Singapore':['en-SG','SG'],'Pakistan':['en-PK','PK'],'Bangladesh':['en-BD','BD'],'Nepal':['en-NP','NP'],'Sri Lanka':['en-LK','LK'],'New Zealand':['en-NZ','NZ'],'South Africa':['en-ZA','ZA'],'Ireland':['en-IE','IE'],'Philippines':['en-PH','PH'],'Malaysia':['en-MY','MY'],'Indonesia':['en-ID','ID'],'Hong Kong':['en-HK','HK']};
  const [hl,gl] = Object.hasOwn(EDITIONS, country) ? EDITIONS[country] : ['en-US','US'];
  const isIndia = country==='India';
  const jobs = [
    fetchCurrents(query,key),
    fetchRss(`https://news.google.com/rss/search?q=${q}&hl=${hl}&gl=${gl}&ceid=${gl}:en`,'Google News','Google News'),
    fetchRss(isIndia?'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml':'https://feeds.bbci.co.uk/news/world/rss.xml','BBC','BBC News'),
    fetchRss(isIndia?'https://www.theguardian.com/world/india/rss':'https://www.theguardian.com/world/rss','Guardian','The Guardian'),
  ];
  const providers = ['Currents','Google News','BBC','Guardian'];
  if (isIndia) {
    const city = cityEditions.get(requestedState.toLowerCase());
    const section = city ? 'cities/' + city : 'india';
    jobs.push(fetchRss('https://indianexpress.com/section/' + section + '/feed/', 'Indian Express', 'The Indian Express'));
    providers.push('Indian Express');
  }
  const settled = await Promise.allSettled(jobs);
  const sources = {}; const upstreamStatuses = [];
  let merged = [];
  settled.forEach((s,i)=>{
    const provider = providers[i];
    if(s.status==='fulfilled'){
      sources[provider] = s.value.articles.length;
      upstreamStatuses.push(s.value.status);
      merged.push(...s.value.articles);
    } else { sources[provider]=0; upstreamStatuses.push(0); }
  });
  if (!upstreamStatuses.some(status => status >= 200 && status < 300)) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({status:'error', error:'News providers unavailable'});
  }
  // Dedupe by normalized title or URL, keep first (Currents, then Google, BBC, Guardian)
  const seenT=new Set(), seenU=new Set(), byUrl=new Map();
  merged = merged.filter(a=>{
    const t=normTitle(a.title), u=normUrl(a.url);
    const previous = byUrl.get(a.url);
    if (previous) {
      previous.urlToImage ??= a.urlToImage;
      return false;
    }
    if (seenT.has(t) || seenU.has(u)) return false;
    seenT.add(t);
    seenU.add(u);
    byUrl.set(a.url, a);
    return true;
  });
  const words = value => ' ' + value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  const region = requestedState.toLowerCase();
  const names = [region];
  if (country.toLowerCase() === 'india') {
    for (const [city, state] of Object.entries(CITY_TO_STATE)) {
      if (state.toLowerCase() === region) names.push(city);
    }
  }
  const needles = names.map(words);
  const relevance = article => {
    const content = words(article.title + ' ' + (article.description || ''));
    return Number(needles.some(name => content.includes(name)));
  };
  merged.sort((a,b)=> relevance(b)-relevance(a) || (Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
  const page = merged.slice(0,20);
  const recentLocalPhoto = a => a.urlToImage && relevance(a) && Date.parse(a.publishedAt) >= Date.now() - 86400000;
  if (merged.length > page.length && !page.some(recentLocalPhoto)) {
    const photo = merged.slice(page.length).find(recentLocalPhoto);
    if (photo) page[page.length - 1] = photo;
  }
  const articles = page.map(a => ({ ...a, broaderCoverage: !relevance(a) }));
  const body = {status:'ok',state:requestedState,requestedState,place:requestedState,country,query,articles,
    sources,totalResults:articles.length,
    upstreamStatus:upstreamStatuses[0],upstreamStatuses};
  if (articles.length) {
    const cacheKey = query+'|'+country;
    cache.delete(cacheKey);
    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
    cache.set(cacheKey,{t:Date.now(),body});
  }
  res.setHeader('Cache-Control',articles.length?'s-maxage=3600, stale-while-revalidate=600':'no-store');
  return res.status(200).json(body);
}
