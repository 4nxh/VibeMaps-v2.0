// Server-side Currents proxy. NEWS_API_KEY is read only here and sent
// as an Authorization header, never to the browser or in a URL.
// News is state level only, with India fallback.
const STATES = new Set([
  'andhra pradesh','arunachal pradesh','assam','bihar','chhattisgarh','goa',
  'gujarat','haryana','himachal pradesh','jharkhand','karnataka','kerala',
  'madhya pradesh','maharashtra','manipur','meghalaya','mizoram','nagaland',
  'odisha','punjab','rajasthan','sikkim','tamil nadu','telangana','tripura',
  'uttar pradesh','uttarakhand','west bengal','andaman and nicobar islands',
  'chandigarh','dadra and nagar haveli and daman and diu','delhi',
  'jammu and kashmir','ladakh','lakshadweep','puducherry','india',
]);
const cache=new Map(); const TTL=3600000;
const title=s=>s.replace(/\b(?!and\b)\w/g,c=>c.toUpperCase());
function sourceName(a){
  if(a.author) return String(a.author).slice(0,80);
  try{return new URL(a.url).hostname.replace(/^www\./,'');}catch{return 'Currents';}
}
async function fetchArticles(state,key,latest=false){
  const ck=(latest?'latest:':'')+state.toLowerCase(), hit=cache.get(ck);
  if(hit&&Date.now()-hit.t<TTL) return {articles:hit.articles,upstreamStatus:200};
  const url=latest
    ? 'https://api.currentsapi.services/v1/latest-news?language=en&page_size=10'
    : `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent(state)}&language=en&page_size=10`;
  const r=await fetch(url,{headers:{Authorization:`Bearer ${key}`,'User-Agent':'VibeMaps/1.0 (+https://vibe-maps-v2-0.vercel.app)'},signal:AbortSignal.timeout(10000)});
  if(!r.ok) return {articles:[],upstreamStatus:r.status};
  const d=await r.json();
  const list=Array.isArray(d.news)?d.news:Array.isArray(d.articles)?d.articles:[];
  const articles=list.filter(a=>a&&a.title&&a.url).slice(0,10).map(a=>({
    source:{id:null,name:sourceName(a)}, author:a.author||null,
    title:String(a.title), description:a.description||null, url:String(a.url),
    urlToImage:a.image&&a.image!=='None'?a.image:null,
    publishedAt:a.published||a.publishedAt||new Date().toISOString(),
    content:a.description||null,
  }));
  if(articles.length) cache.set(ck,{t:Date.now(),articles});
  return {articles,upstreamStatus:r.status};
}
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const raw=String(req.query.state||'').trim().slice(0,60);
  const requestedState=STATES.has(raw.toLowerCase())?title(raw.toLowerCase()):'India';
  const key=String(process.env.NEWS_API_KEY||'').trim().replace(/^["']|["']$/g,'').replace(/^Bearer\s+/i,'').trim();
  if(!key){res.setHeader('Cache-Control','no-store');return res.status(200).json({status:'ok',state:requestedState,requestedState,articles:[],upstreamStatus:0,diagnostic:'key_missing'});}
  try{
    let out=await fetchArticles(requestedState,key); let state=requestedState;
    const upstreamStatuses=[out.upstreamStatus];
    if(!out.articles.length&&requestedState!=='India'){out=await fetchArticles('India',key);upstreamStatuses.push(out.upstreamStatus);state='India';}
    if(!out.articles.length){out=await fetchArticles('India',key,true);upstreamStatuses.push(out.upstreamStatus);state='India';}
    res.setHeader('Cache-Control',out.articles.length?'s-maxage=3600, stale-while-revalidate=600':'no-store');
    return res.status(200).json({status:'ok',state,requestedState,articles:out.articles,upstreamStatus:out.upstreamStatus,upstreamStatuses});
  }catch(e){res.setHeader('Cache-Control','no-store');return res.status(200).json({status:'ok',state:requestedState,requestedState,articles:[],upstreamStatus:0,diagnostic:String(e&&e.name||'fetch_error')});}
}
