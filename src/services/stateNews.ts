// News is fetched at state level: small towns rarely have their own
// coverage, so a city selection maps to its state, with India as fallback.

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
] as const;

const CITY_TO_STATE: Record<string, string> = {
  delhi: 'Delhi', 'new delhi': 'Delhi',
  mumbai: 'Maharashtra', pune: 'Maharashtra', nagpur: 'Maharashtra',
  nashik: 'Maharashtra', thane: 'Maharashtra', aurangabad: 'Maharashtra',
  bangalore: 'Karnataka', bengaluru: 'Karnataka', mysore: 'Karnataka',
  mysuru: 'Karnataka', mangalore: 'Karnataka', hubli: 'Karnataka',
  hyderabad: 'Telangana', warangal: 'Telangana',
  chennai: 'Tamil Nadu', coimbatore: 'Tamil Nadu', madurai: 'Tamil Nadu',
  kolkata: 'West Bengal', howrah: 'West Bengal', darjeeling: 'West Bengal',
  ahmedabad: 'Gujarat', surat: 'Gujarat', vadodara: 'Gujarat', rajkot: 'Gujarat',
  jaipur: 'Rajasthan', jodhpur: 'Rajasthan', udaipur: 'Rajasthan', kota: 'Rajasthan',
  lucknow: 'Uttar Pradesh', kanpur: 'Uttar Pradesh', noida: 'Uttar Pradesh',
  'greater noida': 'Uttar Pradesh', ghaziabad: 'Uttar Pradesh', agra: 'Uttar Pradesh',
  varanasi: 'Uttar Pradesh', meerut: 'Uttar Pradesh', prayagraj: 'Uttar Pradesh',
  allahabad: 'Uttar Pradesh', bareilly: 'Uttar Pradesh', aligarh: 'Uttar Pradesh',
  gorakhpur: 'Uttar Pradesh', jhansi: 'Uttar Pradesh', mathura: 'Uttar Pradesh',
  gurgaon: 'Haryana', gurugram: 'Haryana', faridabad: 'Haryana',
  rohtak: 'Haryana', karnal: 'Haryana', panipat: 'Haryana', ambala: 'Haryana',
  hisar: 'Haryana', sonipat: 'Haryana', panchkula: 'Haryana',
  chandigarh: 'Chandigarh', mohali: 'Punjab', ludhiana: 'Punjab',
  amritsar: 'Punjab', jalandhar: 'Punjab', patiala: 'Punjab',
  shimla: 'Himachal Pradesh', dharamshala: 'Himachal Pradesh', manali: 'Himachal Pradesh',
  dehradun: 'Uttarakhand', haridwar: 'Uttarakhand', rishikesh: 'Uttarakhand',
  nainital: 'Uttarakhand',
  indore: 'Madhya Pradesh', bhopal: 'Madhya Pradesh', jabalpur: 'Madhya Pradesh',
  gwalior: 'Madhya Pradesh', ujjain: 'Madhya Pradesh',
  patna: 'Bihar', gaya: 'Bihar', muzaffarpur: 'Bihar',
  ranchi: 'Jharkhand', jamshedpur: 'Jharkhand', dhanbad: 'Jharkhand',
  bhubaneswar: 'Odisha', cuttack: 'Odisha', puri: 'Odisha',
  guwahati: 'Assam', shillong: 'Meghalaya', imphal: 'Manipur',
  aizawl: 'Mizoram', kohima: 'Nagaland', agartala: 'Tripura',
  itanagar: 'Arunachal Pradesh', gangtok: 'Sikkim',
  raipur: 'Chhattisgarh', bhilai: 'Chhattisgarh',
  thiruvananthapuram: 'Kerala', kochi: 'Kerala', kozhikode: 'Kerala',
  vijayawada: 'Andhra Pradesh', visakhapatnam: 'Andhra Pradesh',
  vizag: 'Andhra Pradesh', tirupati: 'Andhra Pradesh', guntur: 'Andhra Pradesh',
  panaji: 'Goa', goa: 'Goa', srinagar: 'Jammu and Kashmir', jammu: 'Jammu and Kashmir',
  leh: 'Ladakh', puducherry: 'Puducherry', pondicherry: 'Puducherry',
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Resolve the state whose news should be shown for a selected place.
 *  `hint` may be a state name or a full geocoder place_name such as
 *  "Sankhol, Haryana, India". Falls back to India. */
export function resolveNewsState(placeName: string, hint?: string): string {
  for (const candidate of [hint, placeName]) {
    if (!candidate) continue;
    const parts = candidate.split(',').map(norm);
    for (const part of parts) {
      const state = INDIAN_STATES.find((s) => norm(s) === part);
      if (state) return state;
      if (CITY_TO_STATE[part]) return CITY_TO_STATE[part];
    }
    // Hint may contain a state name inside a longer string.
    const lower = norm(candidate);
    const embedded = INDIAN_STATES.find((s) => lower.includes(norm(s)));
    if (embedded) return embedded;
  }
  return 'India';
}

export interface NewsPlace { label: string; query: string; country: string; }
const FOREIGN: Record<string,[string,string]> = {
  'new york':['New York','United States'],'los angeles':['California','United States'],
  'san francisco':['California','United States'],'san diego':['California','United States'],
  'chicago':['Illinois','United States'],'houston':['Texas','United States'],
  'dallas':['Texas','United States'],'austin':['Texas','United States'],
  'seattle':['Washington','United States'],'boston':['Massachusetts','United States'],
  'miami':['Florida','United States'],'denver':['Colorado','United States'],
  'phoenix':['Arizona','United States'],'atlanta':['Georgia','United States'],
  'london':['England','United Kingdom'],'paris':['Ile-de-France','France'],
  'tokyo':['Tokyo','Japan'],'sydney':['New South Wales','Australia'],
  'melbourne':['Victoria','Australia'],'toronto':['Ontario','Canada'],
  'vancouver':['British Columbia','Canada'],'montreal':['Quebec','Canada'],
  'dubai':['Dubai','United Arab Emirates'],'singapore':['Singapore','Singapore'],
  'berlin':['Berlin','Germany'],'munich':['Bavaria','Germany'],
  'madrid':['Madrid','Spain'],'rome':['Lazio','Italy'],'amsterdam':['North Holland','Netherlands'],
  'hong kong':['Hong Kong','Hong Kong'],'bangkok':['Bangkok','Thailand'],
  'kuala lumpur':['Kuala Lumpur','Malaysia'],'jakarta':['Jakarta','Indonesia'],
  'seoul':['Seoul','South Korea'],'beijing':['Beijing','China'],'shanghai':['Shanghai','China'],
  'karachi':['Sindh','Pakistan'],'lahore':['Punjab','Pakistan'],'dhaka':['Dhaka','Bangladesh'],
  'kathmandu':['Bagmati','Nepal'],'colombo':['Western Province','Sri Lanka'],
  'auckland':['Auckland','New Zealand'],'cape town':['Western Cape','South Africa'],
  'cairo':['Cairo','Egypt'],'moscow':['Moscow','Russia'],'istanbul':['Istanbul','Turkey'],
  'zurich':['Zurich','Switzerland'],
};
/** Global news place: Indian places map to state; foreign places keep
 *  city + country from geocoder place_name, never India fallback. */
export function resolveNewsPlace(placeName: string, hint?: string): NewsPlace {
  const hintParts = (hint || '').split(',').map(p=>p.trim()).filter(Boolean);
  const last = hintParts[hintParts.length-1] || '';
  const isIndiaHint = /^(india|bharat)$/i.test(last);
  const foreignHint = hintParts.length >= 2 && !isIndiaHint;
  const indian = foreignHint ? 'India' : resolveNewsState(placeName, hint);
  if (!foreignHint && (indian !== 'India' || isIndiaHint)) {
    return { label: indian, query: indian==='India' ? 'India' : indian+' India', country: 'India' };
  }
  if (hintParts.length >= 3) {
    // Mapbox place_name: "City, Region, Country" -> region news worldwide
    const region = hintParts[hintParts.length-2];
    const country = last;
    return { label: region, query: `${region} ${country}`, country };
  }
  if (hintParts.length === 2) {
    const country = last;
    const known2 = FOREIGN[norm(hintParts[0])];
    if (known2) return { label: known2[0], query: `${known2[0]} ${country}`, country };
    return { label: hintParts[0], query: `${hintParts[0]} ${country}`, country };
  }
  const known = FOREIGN[norm(placeName.split(',')[0])];
  if (known) return { label: known[0], query: `${known[0]} ${known[1]}`, country: known[1] };
  const name = placeName.split(',')[0].trim();
  return { label: name, query: name, country: '' };
}
