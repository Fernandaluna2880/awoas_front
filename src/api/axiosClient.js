import axios from 'axios';
import { AUTH_STORAGE_KEY, TWO_FACTOR_CHALLENGE_KEY } from './storage';

export const UNAUTHORIZED_EVENT = 'geotour:unauthorized';
export const FORBIDDEN_EVENT = 'geotour:forbidden';
export const DEFAULT_API_URL = 'http://localhost:8080/api/v1';

const API_URL = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

/** Cliente Axios unico de la aplicacion. */
const axiosClient = axios.create({
  baseURL: API_URL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

function leerToken() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const sesion = raw ? JSON.parse(raw) : null;
    return (
      sesion?.token ||
      sesion?.accessToken ||
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      null
    );
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function limpiarSesionGuardada() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem('accessToken');
  sessionStorage.removeItem(TWO_FACTOR_CHALLENGE_KEY);
}

function extraerMensaje(data) {
  if (!data) return { message: '', errors: [] };

  if (typeof data === 'string') {
    return { message: data, errors: [] };
  }

  const errores = Array.isArray(data.errors)
    ? data.errors
        .map((error) =>
          typeof error === 'string' ? error : error?.message ?? error?.error ?? ''
        )
        .filter(Boolean)
    : [];

  const mensaje =
    (typeof data.message === 'string' && data.message.trim()) ||
    (typeof data.error === 'string' && data.error.trim()) ||
    (typeof data.detail === 'string' && data.detail.trim()) ||
    '';

  return { message: mensaje, errors: errores };
}

// Request interceptor: envia el JWT de la sesion activa en cada peticion.
axiosClient.interceptors.request.use((config) => {
  const token = leerToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: normaliza errores del backend y cierra sesion en 401.
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const esAuth = url.includes('/auth/');
    const { message, errors } = extraerMensaje(error.response?.data);

    error.apiMessage = message;
    error.apiErrors = errors;
    error.friendlyMessage =
      errors.length > 0 ? errors.join('. ') : message || error.message;

    if (status === 401 && !esAuth && !error.config?.skipUnauthorizedRedirect) {
      limpiarSesionGuardada();
      const redirect = `${window.location.pathname}${window.location.search}`;
      window.dispatchEvent(
        new CustomEvent(UNAUTHORIZED_EVENT, { detail: { redirect } })
      );

      const yaEstaEnAuth = ['/login', '/register', '/verificar-2fa'].some((ruta) =>
        window.location.pathname.startsWith(ruta)
      );
      if (!yaEstaEnAuth) {
        window.location.assign(`/login?redirect=${encodeURIComponent(redirect)}`);
      }
    }

    if (status === 403 && !esAuth) {
      error.forbidden = true;
      window.dispatchEvent(
        new CustomEvent(FORBIDDEN_EVENT, { detail: error.response?.data })
      );
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
