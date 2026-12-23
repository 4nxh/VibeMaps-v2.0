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
