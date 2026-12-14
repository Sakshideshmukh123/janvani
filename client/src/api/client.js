import axios from 'axios';

const TOKEN_KEY = 'civicsense.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  timeout: 30000,
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Extracts a readable message and field errors from an API error. */
export function parseApiError(error) {
  if (!error?.response) return { message: null, network: true, fields: {} };
  const payload = error.response.data?.error ?? {};
  const fields = {};
  for (const detail of payload.details ?? []) {
    if (detail.field && !fields[detail.field]) fields[detail.field] = detail.message;
  }
  return { message: payload.message ?? null, network: false, fields, status: error.response.status };
}

/** Resolves an uploaded file path to a URL. */
export function assetUrl(path) {
  if (!path) return null;
  return `${import.meta.env.VITE_API_URL || ''}${path}`;
}
