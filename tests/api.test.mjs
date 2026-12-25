// Run node --test from the repository root. No network calls or credentials required.
import test from 'node:test';
import assert from 'node:assert/strict';
import news from '../api/news.js';
import weather from '../api/weather.js';
import temperatures from '../api/temperatures.js';
delete process.env.NEWS_API_KEY;
async function call(fn,query) {
  return fn({method:'GET',query},{
    status(code){this.code=code;return this},
    setHeader(){},
    json(data){return {code:this.code,data}}
  });
}
test('A total provider outage is distinguishable from an empty feed', async t=>{
  t.mock.method(globalThis,'fetch', async()=>{throw Error('offline')});
  const {code,data}=await call(news,{place:'Delhi India',country:'India'});
  assert.equal(code,502);
  assert.equal(data.status,'error');
});
const item=(title,date,id)=>`<item><title>${title}</title><link>https://example.org/${id}</link><pubDate>${date}</pubDate></item>`;
test('A regional story survives a full page of newer world headlines',async t=>{
  const world=Array.from({length:20},(_,i)=>item('Other world event '+i,'2026-03-13',i)).join('');
  t.mock.method(globalThis,'fetch',async url=>new Response('<rss><channel>'+
    (String(url).includes('google')?item('Local Oregon news','2026-03-12','local'):String(url).includes('bbc')?world:'')+'</channel></rss>'));
  const {data}=await call(news,{place:'Oregon United States',country:'United States'});
  assert.equal(data.articles.length,20);
  assert.equal(data.articles[0].title,'Local Oregon news');
  assert.equal(data.articles[0].broaderCoverage,false);
  assert.equal(data.articles[1].broaderCoverage,true);
});
function forecast(t){
  t.mock.method(globalThis,'fetch',async url=>Response.json(
    String(url).includes('geocoding')?{results:[{name:'Paris',country:'France',latitude:48.8,longitude:2.35}]}:
    String(url).includes('air-quality')?{current:{us_aqi:null,pm2_5:null,uv_index:0}}:
    {current:{time:'2026-03-11T12:15',temperature_2m:17,weather_code:0},
     daily:{temperature_2m_max:[22],temperature_2m_min:[0]},
     hourly:{time:['2026-03-11T12:00','2026-03-11T13:00'],visibility:[2000,11000],uv_index:[0,4]}}));
}
test('A country mismatch cannot silently return a different country',async t=>{
  forecast(t);
  const {code,data}=await call(weather,{q:'Paris,United States'});
  assert.ok(code===404 || (code===200 && data.location.country==='United States'),JSON.stringify(data.location));
});
test('Missing AQI stays unavailable',async t=>{
  forecast(t);
  const {data}=await call(weather,{q:'Paris,France'});
  assert.ok(data.current.air_quality?.us_aqi==null,JSON.stringify(data.current.air_quality));
});
test('Visibility uses the current hour',async t=>{
  forecast(t);
  const {data}=await call(weather,{q:'Paris'});
  assert.equal(data.current.vis_km,2);
});
test('A valid zero UV index is preserved',async t=>{
  forecast(t);
  const {data}=await call(weather,{q:'Paris, France'});
  assert.equal(data.current.uv,0);
});

test('A successful empty feed is not an outage', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<rss><channel></channel></rss>'));
  const {code, data} = await call(news, {place:'Goa India', country:'India'});
  assert.equal(code, 200);
  assert.deepEqual(data.articles, []);
});

test('A provider failure still allows other regional results through', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (!url.includes('google')) throw Error('offline');
    return new Response(item('Ontario update', '2026-03-12', 'ontario'));
  });
  const {code, data} = await call(news, {place:'Ontario Canada', country:'Canada'});
  assert.equal(code, 200);
  assert.equal(data.articles[0].broaderCoverage, false);
});

test('Coordinates skip geocoding and keep same-name cities separate', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const target = new URL(url);
    calls.push([target.searchParams.get('latitude'), target.searchParams.get('longitude')]);
    return Response.json({current:{temperature_2m:20, us_aqi:0}});
  });
  for (const [lat, lon, country] of [['33.66','-95.55','United States'], ['48.86','2.35','France']]) {
    const {code, data} = await call(weather, {name:'Paris', lat, lon, country});
    assert.equal(code, 200);
    assert.equal(data.location.country, country);
    assert.equal(data.current.air_quality.us_aqi, 0);
    assert.deepEqual(calls.splice(0), [[lat,lon],[lat,lon]]);
  }
});

test('Bad or incomplete coordinates are rejected without upstream requests', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected'); });
  for (const query of [{lat:'20'}, {lat:'',lon:'0'}, {lat:'91',lon:'0'}, {lat:'22',lon:'181'}, {lat:'foo',lon:'0'}]) {
    assert.equal((await call(weather,query)).code, 400);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('Daily forecast includes highs and lows, including zero', async t => {
  forecast(t);
  const { data } = await call(weather, {q:'Paris'});
  assert.equal(data.current.high_c, 22);
  assert.equal(data.current.low_c, 0);
});

test('Landmark temperatures share one request and preserve unavailable readings', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    const params = new URL(url).searchParams;
    assert.equal(params.get('latitude'), '28.5,28.6');
    assert.equal(params.get('longitude'), '77.1,77.2');
    return Response.json([{current:{temperature_2m:0}}, {current:{}}]);
  });
  const {code, data} = await call(temperatures, {points:'28.5,77.1;28.6,77.2'});
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(code, 200);
  assert.deepEqual(data, [0,null]);
});

test('Landmark temperature requests reject bad coordinates and oversized batches', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw Error('unexpected'); });
  for (const points of ['', '91,5', '1,-181', '4,', '1,2;bad', Array(8).fill('1,2').join(';')]) {
    assert.equal((await call(temperatures, {points})).code, 400);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('Unavailable landmark forecasts return an error', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 503}));
  assert.equal((await call(temperatures, {points:'1,2'})).code, 502);
});

test('Maharashtra includes Pune stories with publisher enclosures and excludes partial words', async t => {
  const rss = item('Pune library opens', '2026-03-12', 'library').replace('</item>',
    '<enclosure type="image/jpeg" url="https://example.org/library.jpg?width=80&amp;height=60"/></item>') +
    item('Prune and punnet harvest', '2026-03-13', 'harvest');
  t.mock.method(globalThis, 'fetch', async url => new Response(url.includes('google') ? rss : ''));
  const {data} = await call(news, {place:'Maharashtra India', country:'India'});
  assert.deepEqual(data.articles.map(a => [a.title, a.broaderCoverage, a.urlToImage]), [
    ['Pune library opens', false, 'https://example.org/library.jpg?width=80&height=60'],
    ['Prune and punnet harvest', true, null],
  ]);
});

test('Only web article links and HTTPS publisher photos reach news clients', async t => {
  const rss = item('City report', '2026-03-12', 'valid').replace('</item>',
    '<media:thumbnail url="ftp://example.org/old.jpg"/></item>') +
    item('Other report', '2026-03-12', 'other').replace('https://example.org/other', 'ftp://example.org/other');
  t.mock.method(globalThis, 'fetch', async () => new Response(rss));
  const {data} = await call(news, {place:'Photo review'});
  assert.deepEqual(data.articles.map(a => [a.url, a.urlToImage]), [['https://example.org/valid', null]]);
});

test('A second feed can supply the photo for the same article URL', async t => {
  const story = item('Bhopal library opens', '2026-03-12', 'library-opening');
  t.mock.method(globalThis, 'fetch', async url => new Response(url.includes('google') ? story :
    story.replace('</item>', '<media:thumbnail url="https://example.org/photo.jpg"/></item>')));
  const {data} = await call(news, {place:'Madhya Pradesh India',country:'India'});
  assert.equal(data.articles.length, 1);
  assert.equal(data.articles[0].urlToImage, 'https://example.org/photo.jpg');
});

test('The regional page keeps a recent photographed local report among newer text-only results', async t => {
  const now = new Date();
  const textFeed = Array.from({length:22}, (_, i) => item('Mumbai update ' + i, now.toUTCString(), 'text-' + i)).join('');
  const photo = item('Mumbai transport update', new Date(+now - 3600000).toUTCString(), 'photo')
    .replace('</item>', '<media:thumbnail url="https://example.org/transport.jpg"/></item>');
  t.mock.method(globalThis, 'fetch', async url => new Response(
    url.includes('indianexpress.com/section/cities/mumbai/feed/') ? photo : url.includes('google') ? textFeed : ''));
  const {data} = await call(news, {state:'Maharashtra',country:'India'});
  assert.equal(data.articles.length, 20);
  assert.ok(data.articles.some(a => !a.broaderCoverage && a.urlToImage === 'https://example.org/transport.jpg'));
});

test('Frequently reused results are cached and the oldest entry is eventually evicted', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(item('Regional news','2026-03-12','news')));
  const first = {place:'Cache fixture 0'};
  await call(news, first);
  const initialCalls = fetch.mock.callCount();
  await call(news, first);
  assert.equal(fetch.mock.callCount(), initialCalls);
  for (let index = 1; index <= 128; index++) await call(news, {place:'Cache fixture ' + index});
  const before = fetch.mock.callCount();
  await call(news, first);
  assert.ok(fetch.mock.callCount() > before);
});
