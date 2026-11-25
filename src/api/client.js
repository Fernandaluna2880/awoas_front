import axios from 'axios';
import { AUTH_STORAGE_KEY } from './storage';

export const UNAUTHORIZED_EVENT = 'geotour:unauthorized';
export const FORBIDDEN_EVENT = 'geotour:forbidden';

// Instancia unica de Axios para toda la aplicacion.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: adjunta el token JWT de la sesion activa.
api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const session = raw ? JSON.parse(raw) : null;

    if (session?.token) {
      config.headers.Authorization = `Bearer ${session.token}`;
    }
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  return config;
});

// Response interceptor: 401 cierra la sesion; 403 se notifica sin borrarla.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/');

    if (status === 401 && !isAuthEndpoint) {
      const redirect = `${window.location.pathname}${window.location.search}`;
      localStorage.removeItem(AUTH_STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent(UNAUTHORIZED_EVENT, { detail: { redirect } })
      );

      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign(`/login?redirect=${encodeURIComponent(redirect)}`);
      }
    }

    if (status === 403 && !isAuthEndpoint) {
      error.forbidden = true;
      window.dispatchEvent(
        new CustomEvent(FORBIDDEN_EVENT, { detail: error.response?.data })
      );
    }

    return Promise.reject(error);
  }
);

export default api;
