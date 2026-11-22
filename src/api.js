// Firebase ID tokens expire ~1h. Always prefer a fresh token from currentUser.

import { firebaseAuth } from './firebase.js';

const TOKEN_KEY = 'ahimsa.token';

/** API origin. Empty in dev (Vite proxy). Set VITE_API_URL on Vercel to your Railway URL. */
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const apiUrl = (path) => `${API_BASE}/v1${path}`;

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Fresh Firebase ID token when signed in; falls back to stored token. */
export async function getBearerToken({ force = false } = {}) {
  try {
    const user = firebaseAuth().currentUser;
    if (user) {
      const token = await user.getIdToken(force);
      setToken(token);
      return token;
    }
  } catch {
    /* fall through */
  }
  return getToken();
}

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseResponse(res) {
  if (res.status === 204) return null;

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new ApiError(res.status, 'error', res.statusText);
    return res;
  }

  const data = await res.json();
  if (!res.ok) {
    const e = data.error || {};
    throw new ApiError(res.status, e.code || 'error', e.message, e.details);
  }
  return data;
}

async function request(method, path, body, { auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = await getBearerToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(apiUrl(path), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Stale ID token: force-refresh once and retry.
  if (auth && res.status === 401 && firebaseAuth().currentUser) {
    const fresh = await getBearerToken({ force: true });
    if (fresh) {
      const retryHeaders = { ...headers, Authorization: `Bearer ${fresh}` };
      const retry = await fetch(apiUrl(path), {
        method,
        headers: retryHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      return parseResponse(retry);
    }
  }

  return parseResponse(res);
}

export const api = {
  get: (p, opts) => request('GET', p, undefined, opts),
  post: (p, b, opts) => request('POST', p, b, opts),
  patch: (p, b, opts) => request('PATCH', p, b, opts),
  del: (p, opts) => request('DELETE', p, undefined, opts),
  authedUrl: (p) => {
    return `/v1${p}${p.includes('?') ? '&' : '?'}`;
  },
};

export async function openPdf(path) {
  const token = await getBearerToken();
  let res = await fetch(apiUrl(path), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (res.status === 401 && firebaseAuth().currentUser) {
    const fresh = await getBearerToken({ force: true });
    res = await fetch(apiUrl(path), { headers: fresh ? { Authorization: `Bearer ${fresh}` } : {} });
  }
  if (!res.ok) throw new ApiError(res.status, 'error', 'Could not load PDF');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}
