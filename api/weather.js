// Server-side Open-Meteo proxy. No API key exists to leak.
// Prefer the coordinates selected on the map. Older clients can still send q,
// returning the shape the frontend already expects.
const cache=new Map(); const TTL=1800000;
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const reading = value => Number.isFinite(value) ? value : null;
const compass=deg=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(((num(deg)%360)+360)%360/22.5)%16];
// WMO weather_code -> [text, WeatherAPI-style code used by icon mapper]
const WMO={0:['Clear',1000],1:['Mainly clear',1003],2:['Partly cloudy',1003],3:['Overcast',1009],45:['Fog',1135],48:['Fog',1147],51:['Light drizzle',1153],53:['Drizzle',1153],55:['Dense drizzle',1153],56:['Freezing drizzle',1168],57:['Freezing drizzle',1171],61:['Light rain',1183],63:['Moderate rain',1189],65:['Heavy rain',1195],66:['Light freezing rain',1198],67:['Freezing rain',1201],71:['Light snow',1213],73:['Moderate snow',1219],75:['Heavy snow',1225],77:['Snow grains',1213],80:['Light rain shower',1240],81:['Rain shower',1243],82:['Violent rain shower',1246],85:['Light snow shower',1255],86:['Snow shower',1258],95:['Thunderstorm',1276],96:['Thunderstorm with hail',1276],99:['Thunderstorm with hail',1282]};
const epaIndex=aqi=>aqi<=50?1:aqi<=100?2:aqi<=150?3:aqi<=200?4:aqi<=300?5:6;
async function getJson(url){const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error('upstream');return r.json();}
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Method not allowed'});
  const {lat, lon} = req.query;
  const useCoordinates = lat !== undefined || lon !== undefined;
  const q = String(req.query.q || '').trim().slice(0,100);
  const name = String(req.query.name || '').trim().slice(0,120);
  const country = String(req.query.country || '').trim().slice(0,80);
  const valid = (value, limit) => typeof value === 'string' && value.trim() && Math.abs(Number(value)) <= limit;
  if (useCoordinates ? !valid(lat,90) || !valid(lon,180) : !q || !/^[\p{L}\p{N} .,'-]+$/u.test(q)) {
    return res.status(400).json({error:'Invalid query'});
  }
  const ck = useCoordinates ? JSON.stringify([lat,lon,name,country]) : q.toLowerCase();
  const hit = cache.get(ck);
  res.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=300');
  if(hit&&Date.now()-hit.t<TTL) return res.status(200).json(hit.d);
  try{
    let place = {name, country, latitude:Number(lat), longitude:Number(lon)};
    if (!useCoordinates) {
      const [placeName,countryHint] = q.split(',').map(s=>s.trim());
      const geo = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(placeName)}&count=5&language=en&format=json`);
      const results = Array.isArray(geo.results) ? geo.results : [];
      place = countryHint ? results.find(r => r.country?.toLowerCase() === countryHint.toLowerCase()) : results[0];
      if (!place) return res.status(404).json({error:'Location not found'});
    }
    const {latitude, longitude} = place;
    const cur='temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
    const [wx,aq]=await Promise.all([
      getJson(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=${cur}&hourly=visibility,uv_index&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`),
      getJson(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,uv_index&timezone=auto`).catch(()=>null),
    ]);
    const c=wx.current||{}, a=aq?.current||{};
    const times = wx.hourly?.time || [];
    const idx = times.findLastIndex(time => time <= c.time);
    const visibility = reading(wx.hourly?.visibility?.[idx]);
    const visKm = visibility == null ? null : Math.round(visibility / 100) / 10;
    const uv = reading(a.uv_index) ?? reading(wx.hourly?.uv_index?.[idx]);
    const aqi = reading(a.us_aqi);
    const [text,code]=WMO[c.weather_code]||['Clear',1000];
    const tempC=num(c.temperature_2m), feelsC=num(c.apparent_temperature,tempC);
    const d={
      location:{name:place.name,region:place.admin1||'',country:place.country||''},
      current:{
        high_c:reading(wx.daily?.temperature_2m_max?.[0]),low_c:reading(wx.daily?.temperature_2m_min?.[0]),
        temp_c:tempC,temp_f:tempC*9/5+32,is_day:num(c.is_day,1),
        condition:{text,icon:'',code},
        wind_kph:num(c.wind_speed_10m),wind_dir:compass(c.wind_direction_10m),
        pressure_mb:num(c.pressure_msl||c.surface_pressure),precip_mm:num(c.precipitation),
        humidity:num(c.relative_humidity_2m),cloud:num(c.cloud_cover),
        feelslike_c:feelsC,feelslike_f:feelsC*9/5+32,vis_km:visKm,uv,
        gust_kph:num(c.wind_gusts_10m),
        ...(aq?{air_quality:{
          co:reading(a.carbon_monoxide),no2:reading(a.nitrogen_dioxide),o3:reading(a.ozone),
          so2:reading(a.sulphur_dioxide),pm2_5:reading(a.pm2_5),pm10:reading(a.pm10),
          'us-epa-index':aqi == null ? null : epaIndex(aqi),'gb-defra-index':aqi == null ? null : epaIndex(aqi),
          us_aqi:aqi,
        }}:{}),
      },
    };
    if (cache.size >= 500) cache.delete(cache.keys().next().value);
    cache.set(ck,{t:Date.now(),d});
    return res.status(200).json(d);
  }catch{return res.status(502).json({error:'Weather upstream error'});}
}
