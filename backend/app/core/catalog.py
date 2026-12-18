"""Model, language and voice catalog exposed to the frontend."""

LANGUAGES = [
    {"code": "hi-IN", "name": "Hindi", "native": "हिन्दी"},
    {"code": "bn-IN", "name": "Bengali", "native": "বাংলা"},
    {"code": "ta-IN", "name": "Tamil", "native": "தமிழ்"},
    {"code": "te-IN", "name": "Telugu", "native": "తెలుగు"},
    {"code": "mr-IN", "name": "Marathi", "native": "मराठी"},
    {"code": "gu-IN", "name": "Gujarati", "native": "ગુજરાતી"},
    {"code": "kn-IN", "name": "Kannada", "native": "ಕನ್ನಡ"},
    {"code": "ml-IN", "name": "Malayalam", "native": "മലയാളം"},
    {"code": "pa-IN", "name": "Punjabi", "native": "ਪੰਜਾਬੀ"},
    {"code": "od-IN", "name": "Odia", "native": "ଓଡ଼ିଆ"},
    {"code": "en-IN", "name": "Indian English", "native": "English"},
]

# Sarvam's outbound override accepts language names, not BCP-47 codes.
LANGUAGE_NAMES = {
    "hi-IN": "Hindi",
    "bn-IN": "Bengali",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
    "mr-IN": "Marathi",
    "gu-IN": "Gujarati",
    "kn-IN": "Kannada",
    "ml-IN": "Malayalam",
    "pa-IN": "Punjabi",
    "od-IN": "Odia",
    "en-IN": "English",
}

VOICES = [
    {"id": "priya", "name": "Priya", "style": "Warm, professional", "gender": "female"},
    {"id": "anushka", "name": "Anushka", "style": "Clear, conversational", "gender": "female"},
    {"id": "manisha", "name": "Manisha", "style": "Calm, reassuring", "gender": "female"},
    {"id": "vidya", "name": "Vidya", "style": "Bright, energetic", "gender": "female"},
    {"id": "arya", "name": "Arya", "style": "Neutral, precise", "gender": "female"},
    {"id": "abhilash", "name": "Abhilash", "style": "Deep, authoritative", "gender": "male"},
    {"id": "karun", "name": "Karun", "style": "Friendly, natural", "gender": "male"},
    {"id": "hitesh", "name": "Hitesh", "style": "Corporate, measured", "gender": "male"},
    {"id": "gokul", "name": "Gokul", "style": "Native Tamil warmth", "gender": "male"},
]

LLM_MODELS = [
    {"id": "sarvam-105b-conversations", "name": "Sarvam 105B Conversations", "description": "Tuned for real-time dialogue and voice agents."},
    {"id": "sarvam-105b", "name": "Sarvam 105B", "description": "Flagship chat model for complex reasoning."},
]

STT_MODELS = [
    {"id": "saaras:v4", "name": "Saaras v4", "description": "Transcribe, translate, verbatim, translit and codemix modes."},
]

TTS_MODELS = [
    {"id": "bulbul:v3", "name": "Bulbul v3", "description": "37 Indic speakers, stable and fast."},
    {"id": "bulbul:v4-flash", "name": "Bulbul v4 Flash", "description": "Latest model with 200+ persona voices."},
]

STT_MODES = ["transcribe", "translate", "verbatim", "translit", "codemix"]

CATALOG = {
    "languages": LANGUAGES,
    "voices": VOICES,
    "llm": LLM_MODELS,
    "stt": STT_MODELS,
    "tts": TTS_MODELS,
    "sttModes": STT_MODES,
}
