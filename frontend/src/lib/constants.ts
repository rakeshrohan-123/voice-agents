/** Static catalogs: languages, voices and model options exposed by the platform. */

export interface LanguageOption {
  code: string;
  name: string;
  native: string;
}

/** The Indian languages supported through Sarvam AI speech models, plus Indian English. */
export const LANGUAGES: LanguageOption[] = [
  { code: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'bn-IN', name: 'Bengali', native: 'বাংলা' },
  { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'mr-IN', name: 'Marathi', native: 'मराठी' },
  { code: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'od-IN', name: 'Odia', native: 'ଓଡ଼ିଆ' },
  { code: 'en-IN', name: 'Indian English', native: 'English' },
];

export const languageName = (code: string): string =>
  LANGUAGES.find((l) => l.code === code)?.name ?? code;

export interface VoiceOption {
  id: string;
  name: string;
  style: string;
  gender: 'female' | 'male';
}

/** Sarvam Bulbul TTS speakers. */
export const VOICES: VoiceOption[] = [
  { id: 'priya', name: 'Priya', style: 'Warm, professional', gender: 'female' },
  { id: 'anushka', name: 'Anushka', style: 'Clear, conversational', gender: 'female' },
  { id: 'manisha', name: 'Manisha', style: 'Calm, reassuring', gender: 'female' },
  { id: 'vidya', name: 'Vidya', style: 'Bright, energetic', gender: 'female' },
  { id: 'arya', name: 'Arya', style: 'Neutral, precise', gender: 'female' },
  { id: 'abhilash', name: 'Abhilash', style: 'Deep, authoritative', gender: 'male' },
  { id: 'karun', name: 'Karun', style: 'Friendly, natural', gender: 'male' },
  { id: 'hitesh', name: 'Hitesh', style: 'Corporate, measured', gender: 'male' },
  { id: 'gokul', name: 'Gokul', style: 'Native Tamil warmth', gender: 'male' },
];

/** Model catalog for the agent builder. Values mirror the Sarvam model families used by the backend. */
export const LLM_MODELS = [
  { id: 'sarvam-105b-conversations', name: 'Sarvam 105B Conversations', description: 'Tuned for real-time dialogue and voice agents.' },
  { id: 'sarvam-105b', name: 'Sarvam 105B', description: 'Flagship chat model for complex reasoning.' },
];

export const STT_MODELS = [
  { id: 'saaras:v4', name: 'Saaras v4', description: 'Transcribe, translate, verbatim, translit and codemix modes.' },
];

export const TTS_MODELS = [
  { id: 'bulbul:v3', name: 'Bulbul v3', description: '37 Indic speakers, stable and fast.' },
];

export const AGENT_CATEGORIES = [
  { id: 'customer-support', name: 'Customer Support' },
  { id: 'collections', name: 'Collections & Recovery' },
  { id: 'sales', name: 'Sales & Lead Qualification' },
  { id: 'appointments', name: 'Appointments & Scheduling' },
  { id: 'verification', name: 'Order & Address Verification' },
  { id: 'other', name: 'Other' },
] as const;

export const TELEPHONY_MODES = [
  { id: 'sarvam', name: 'Sarvam Native', description: 'Managed Vobiz carrier with instant KYC.' },
  { id: 'sip', name: 'SIP Trunk', description: 'Bring your own SIP provider and CLI.' },
  { id: 'asterisk', name: 'Asterisk', description: 'Connect an existing Asterisk PBX.' },
  { id: 'freeswitch', name: 'FreeSWITCH', description: 'Connect a FreeSWITCH deployment.' },
] as const;
