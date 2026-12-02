// All communication with the backend goes over HTTP (REST + JSON) using fetch.
const API_URL = (window.__KOSTAPP_CONFIG__?.API_URL || import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'kostapp.token';
const USER_KEY = 'kostapp.user';

function safeStorage(fn, fallback = null) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export const session = {
  get token() {
    return safeStorage(() => localStorage.getItem(TOKEN_KEY));
  },
  get user() {
    return safeStorage(() => JSON.parse(localStorage.getItem(USER_KEY) || 'null'));
  },
  save(token, user) {
    safeStorage(() => {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    });
  },
  clear() {
    safeStorage(() => {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    });
  },
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(method, path, { body, form, raw } = {}) {
  const headers = {};
  const token = session.token;
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the backend is running.');
  }

  if (res.status === 401 && token) onUnauthorized();
  if (raw && res.ok) return res;
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
  upload: (path, form) => request('POST', path, { form }),
  file: (path) => request('GET', path, { raw: true }),
};

// Download a protected file (needs the Authorization header) and open it in a new tab.
export async function openProof(paymentId) {
  const res = await api.file(`/proofs/${paymentId}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
