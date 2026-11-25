// Compatibilidad: los modulos antiguos importaban './client'.
// La instancia real vive en axiosClient.js y usa VITE_API_URL.
export {
  default,
  UNAUTHORIZED_EVENT,
  FORBIDDEN_EVENT,
  DEFAULT_API_URL,
  limpiarSesionGuardada,
} from './axiosClient';
