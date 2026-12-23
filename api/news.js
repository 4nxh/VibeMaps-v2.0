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
async function fetchArticles(state,key){
  const ck=state.toLowerCase(), hit=cache.get(ck);
  if(hit&&Date.now()-hit.t<TTL) return hit.articles;
  const keywords=state==='India'?'India':`${state} India`;
  const url=`https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent(keywords)}&language=en&country=IN&page_size=10`;
  const r=await fetch(url,{headers:{Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(10000)});
  if(!r.ok) return [];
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
  return articles;
}
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const raw=String(req.query.state||'').trim().slice(0,60);
  const requestedState=STATES.has(raw.toLowerCase())?title(raw.toLowerCase()):'India';
  const key=process.env.NEWS_API_KEY;
  res.setHeader('Cache-Control','s-maxage=3600, stale-while-revalidate=600');
  if(!key) return res.status(200).json({status:'ok',state:requestedState,requestedState,articles:[]});
  try{
    let articles=await fetchArticles(requestedState,key); let state=requestedState;
    if(!articles.length&&requestedState!=='India'){articles=await fetchArticles('India',key);state='India';}
    return res.status(200).json({status:'ok',state,requestedState,articles});
  }catch{return res.status(200).json({status:'ok',state:requestedState,requestedState,articles:[]});}
}
