// D-5 / D-18 authority table (8 central cases), D-7e state keywords, AC-17 pension keyword.
// Keywords include the Devanagari and Roman forms approved in assumptions.md Q6.

export const AUTHORITIES = [
  {
    id: 'pf',
    label_hi: 'पीएफ / पेंशन (EPFO)', // D-57
    label_en: 'PF or pension (EPFO)',
    keywords: ['pf', 'epf', 'epfo', 'provident', 'eps', 'पीएफ', 'भविष्य निधि',
      'provident fund', 'ईपीएफ', 'ईपीएफओ', 'पी एफ', 'ईपीएस', 'प्रोविडेंट फंड'],
    ministry_department: 'Ministry of Labour & Employment',
    public_authority: 'Employees Provident Fund Organisation',
    service_hi: 'पीएफ दावे',
    service_en: 'a PF claim',
    number_label_hi: 'क्लेम आईडी',
    number_label_en: 'claim ID',
    verified_on: '2026-11-28',
  },
  {
    id: 'passport',
    label_hi: 'पासपोर्ट',
    label_en: 'Passport',
    keywords: ['passport', 'पासपोर्ट'],
    ministry_department: 'Ministry of External Affairs',
    public_authority: 'MEA - Consular, Passport & Visa Division (CPV)',
    service_hi: 'पासपोर्ट',
    service_en: 'a passport',
    number_label_hi: 'पासपोर्ट फ़ाइल नंबर',
    number_label_en: 'passport file number',
    verified_on: '2026-11-28',
  },
  {
    id: 'itr',
    label_hi: 'इनकम टैक्स रिफंड',
    label_en: 'Income tax refund',
    keywords: ['income tax', 'itr', 'aaykar', 'आयकर', 'tax refund', 'टैक्स रिफंड',
      'इनकम टैक्स', 'आईटीआर', 'income tax refund'],
    ministry_department: 'Department of Revenue',
    public_authority: 'Central Board of Direct Taxes',
    service_hi: 'आयकर रिफंड',
    service_en: 'an income tax refund',
    number_label_hi: 'ITR पावती नंबर',
    number_label_en: 'ITR acknowledgement number',
    verified_on: '2026-11-28',
  },
  {
    id: 'civil_pension',
    label_hi: 'केंद्र सरकार की पेंशन',
    label_en: 'Central government pension',
    keywords: ['cpao', 'ppo', 'sarkari pension', 'केंद्र सरकार पेंशन',
      'सीपीएओ', 'पीपीओ', 'सरकारी पेंशन', 'central government pension', 'केंद्र सरकार की पेंशन'],
    ministry_department: 'Department of Expenditure',
    public_authority: 'Central Pension Accounting Office',
    service_hi: 'केंद्र सरकार की पेंशन',
    service_en: 'a central government pension',
    number_label_hi: 'पेंशन केस या PPO नंबर',
    number_label_en: 'pension case or PPO number',
    verified_on: '2026-11-28',
  },
  {
    id: 'nps',
    label_hi: 'एनपीएस (राष्ट्रीय पेंशन प्रणाली)',
    label_en: 'NPS (National Pension System)',
    keywords: ['nps', 'national pension', 'pfrda', 'एनपीएस', 'नेशनल पेंशन', 'पीएफआरडीए'],
    ministry_department: 'Department of Financial Services',
    public_authority: 'Pension Fund Regulatory and Development Authority',
    service_hi: 'एनपीएस',
    service_en: 'an NPS request',
    number_label_hi: 'PRAN या पावती नंबर',
    number_label_en: 'PRAN or acknowledgement number',
    verified_on: '2026-11-28',
  },
  {
    id: 'esi',
    label_hi: 'ईएसआई',
    label_en: 'ESI',
    keywords: ['esi', 'esic', 'ईएसआई', 'ईएसआईसी'],
    ministry_department: 'Ministry of Labour & Employment',
    public_authority: 'Employees State Insurance Corporation',
    service_hi: 'ईएसआई लाभ',
    service_en: 'an ESI benefit',
    number_label_hi: 'IP नंबर या क्लेम नंबर',
    number_label_en: 'IP number or claim number',
    verified_on: '2026-11-28',
  },
  {
    id: 'aadhaar',
    label_hi: 'आधार',
    label_en: 'Aadhaar',
    keywords: ['aadhaar', 'aadhar', 'uidai', 'आधार', 'यूआईडीएआई'],
    ministry_department: 'Ministry of Electronics & Information Technology',
    public_authority: 'Unique Identification Authority of India',
    service_hi: 'आधार नामांकन या अपडेट',
    service_en: 'Aadhaar enrolment or update',
    number_label_hi: 'एनरोलमेंट आईडी (EID) या URN',
    number_label_en: 'enrolment ID (EID) or URN',
    verified_on: '2026-11-28',
  },
  {
    id: 'post',
    label_hi: 'डाकघर',
    label_en: 'Post office',
    keywords: ['post office', 'dak ghar', 'speed post', 'money order', 'डाकघर',
      'पोस्ट ऑफिस', 'डाक घर', 'स्पीड पोस्ट', 'मनी ऑर्डर'],
    ministry_department: 'Department of Posts',
    public_authority: 'Department of Posts',
    service_hi: 'डाकघर सेवा',
    service_en: 'a post office service',
    number_label_hi: 'रसीद या खाता नंबर',
    number_label_en: 'receipt or account number',
    verified_on: '2026-11-28',
  },
];

export const CASE_IDS = AUTHORITIES.map((r) => r.id);

export function rowById(id) {
  return AUTHORITIES.find((r) => r.id === id) || null;
}

// D-7e, plus the Devanagari forms approved in Q6. "FIR" is matched case-sensitively (Q7).
export const STATE_KEYWORDS = [
  'ration', 'राशन', 'bijli', 'बिजली', 'electricity', 'इलेक्ट्रिसिटी',
  'zameen', 'जमीन', 'khasra', 'patwari', 'tehsil', 'तहसील',
  'police', 'पुलिस', 'एफआईआर',
  'nagar nigam', 'नगर निगम', 'municipal', 'म्युनिसिपल',
  'vridha pension', 'वृद्धा पेंशन',
  'jaati praman', 'caste certificate',
  'rajya', 'राज्य', 'state government',
];
export const STATE_KEYWORDS_CASE_SENSITIVE = ['FIR'];

export const PENSION_KEYWORDS = ['pension', 'पेंशन'];

// Q9: words that pick an option in an answer to the pension round only.
export const PENSION_OPTION_WORDS = {
  pf: ['pf', 'eps', 'पीएफ', 'ईपीएस'],
  civil_pension: ['kendra sarkar', 'central government', 'sarkari', 'केंद्र सरकार', 'सरकारी'],
  nps: ['nps', 'एनपीएस'],
};
export const PENSION_CANDIDATES = ['pf', 'civil_pension', 'nps'];

// §3.11.3 (12 Dec): state and city body names, checked on the story on both paths, before any /api/llm call.
export const BODY_NAMES = [
  'nagar nigam', 'nagar palika', 'nagar parishad', 'municipal', 'municipality', 'नगर निगम', 'नगर पालिका',
  'panchayat', 'पंचायत', 'police', 'पुलिस', 'thana', 'थाना', 'ration', 'राशन',
  'tehsil', 'तहसील', 'patwari', 'पटवारी', 'khasra', 'khatauni', 'land records', 'zameen', 'ज़मीन', 'जमीन',
  'bijli vibhag', 'bijli board', 'electricity board', 'electricity department', 'बिजली विभाग', 'बिजली बोर्ड',
  'RTO', 'आरटीओ', 'regional transport office',
  'sarkari school', 'government school', 'सरकारी स्कूल',
  'sarkari aspatal', 'government hospital', 'district hospital', 'zila aspatal', 'सरकारी अस्पताल', 'जिला अस्पताल',
];
// §3.11.3: on the information path, a story with one of these is not stopped.
export const INFO_STOP_EXCEPTIONS = [
  'Ministry of', 'Government of India', 'central government', 'भारत सरकार', 'केंद्र सरकार',
  'Kendriya Vidyalaya', 'केंद्रीय विद्यालय', 'AIIMS', 'एम्स',
];
