// Runtime configuration, read from Vite env vars (see .env.example).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Defaults to true so `npm run dev` works with no backend at all.
export const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true') === 'true';

// 'json' -> { email, password }.  'form' -> username/password as form data (FastAPI OAuth2PasswordRequestForm).
export const LOGIN_FORMAT = import.meta.env.VITE_LOGIN_FORMAT || 'json';

export const CURRENCY = import.meta.env.VITE_CURRENCY || 'INR';

export const TOKEN_KEY = 'stitchcraft.token';
