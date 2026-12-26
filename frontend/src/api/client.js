import axios from 'axios';

const rawBase = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const API_BASE_URL = rawBase;

export const api = axios.create({
  baseURL: rawBase || '',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export function isJwtExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp !== 'number') return false;
    return Date.now() >= (payload.exp - 10) * 1000;
  } catch {
    return true;
  }
}

export function clearStoredAuth() {
  localStorage.removeItem('krikbuzz_token');
  localStorage.removeItem('krikbuzz_user');
  window.dispatchEvent(new Event('krikbuzz:auth-expired'));
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('krikbuzz_token');
  if (token) {
    if (isJwtExpired(token)) {
      clearStoredAuth();
    } else {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && localStorage.getItem('krikbuzz_token')) {
      clearStoredAuth();
    }
    return Promise.reject(error);
  }
);

export function buildWsUrl(matchId, since) {
  let wsBase;
  if (rawBase) {
    wsBase = rawBase.replace(/^http/i, 'ws');
  } else {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    wsBase = `${protocol}//${window.location.host}`;
  }
  return `${wsBase}/ws?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`;
}

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (typeof err?.response?.data === 'string' && err.response.data.trim()) {
    return err.response.data;
  }
  if (err?.message) {
    return err.message;
  }
  return fallback;
}
