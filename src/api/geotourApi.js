import api from './axiosClient';
import {
  aDestinoPayload,
  aLoginPayload,
  aRegistroPayload,
  aReservaPayload,
  estimarDisponibilidad,
  esErrorNoDisponible,
  normalizarAuth,
  normalizarClima,
  normalizarDestino,
  normalizarDisponibilidad,
  normalizarResena,
  normalizarReserva,
} from './adapters';

function limpiarParametros(parametros = {}) {
  return Object.fromEntries(
    Object.entries(parametros).filter(
      ([, valor]) => valor !== undefined && valor !== null && valor !== ''
    )
  );
}

function prepararFormDataImagenes(archivos) {
  if (archivos instanceof FormData) {
    const formData = archivos;
    const alternos = formData.getAll('files').filter(Boolean);
    if (alternos.length > 0 && formData.getAll('imagenes').length === 0) {
      alternos.forEach((archivo) => formData.append('imagenes', archivo));
    }
    return formData;
  }

  const formData = new FormData();
  const lista = Array.isArray(archivos) ? archivos : [archivos];
  lista.filter(Boolean).forEach((archivo) => formData.append('imagenes', archivo));
  return formData;
}

export const authApi = {
  login: async (credenciales) => {
    const { data } = await api.post('/auth/login', aLoginPayload(credenciales));
    return { data: normalizarAuth(data) };
  },

  register: async (datos) => {
    const { data } = await api.post('/auth/register', aRegistroPayload(datos));
    return { data: normalizarAuth(data) };
  },

  setup2fa: () => api.post('/auth/2fa/setup'),

  enable2fa: async (payload) => {
    const { data } = await api.post('/auth/2fa/enable', payload);
    return { data };
  },

  verify2fa: async (code, challengeToken) => {
    const { data } = await api.post(
      '/auth/2fa/verify',
      { code },
      { headers: { 'X-2FA-Challenge': challengeToken } }
    );
    return { data: normalizarAuth(data) };
  },

  disable2fa: (payload) => api.post('/auth/2fa/disable', payload),
};

export const destinosApi = {
  /** GET /destinos?nombre=&estadoMexico=&categoria= */
  listar: async (filtros = {}) => {
    const parametros = limpiarParametros({
      nombre: filtros.busqueda ?? filtros.nombre,
      estadoMexico: filtros.estado ?? filtros.estadoMexico,
      ciudadMunicipio: filtros.ciudadMunicipio,
      categoria: filtros.categoria,
      activo: filtros.activo,
    });

    const { data } = await api.get('/destinos', { params: parametros });
    return { data: (data ?? []).map(normalizarDestino) };
  },

  obtener: async (id) => {
    const { data } = await api.get(`/destinos/${id}`);
    return { data: normalizarDestino(data) };
  },

  crear: async (payload) => {
    const { data } = await api.post('/destinos', aDestinoPayload(payload));
    return { data: normalizarDestino(data) };
  },

  actualizar: async (id, payload) => {
    const { data } = await api.put(`/destinos/${id}`, aDestinoPayload(payload));
    return { data: normalizarDestino(data) };
  },

  eliminar: (id) => api.delete(`/destinos/${id}`),

  clima: async (id) => {
    const [respuestaClima, respuestaDestino] = await Promise.allSettled([
      api.get(`/destinos/${id}/clima`),
      api.get(`/destinos/${id}`),
    ]);

    if (respuestaClima.status === 'rejected') {
      throw respuestaClima.reason;
    }

    const destino =
      respuestaDestino.status === 'fulfilled'
        ? normalizarDestino(respuestaDestino.value.data)
        : {};

    return { data: normalizarClima(respuestaClima.value.data, destino) };
  },

  /** GET /destinos/:id/disponibilidad?fecha=YYYY-MM-DD */
  disponibilidad: async (id, fecha) => {
    try {
      const { data } = await api.get(`/destinos/${id}/disponibilidad`, {
        params: { fecha },
      });
      return { data: normalizarDisponibilidad(data) };
    } catch (error) {
      if (!esErrorNoDisponible(error)) throw error;

      // Compatibilidad con despliegues anteriores sin este endpoint.
      const { data: destino } = await destinosApi.obtener(id);
      return { data: estimarDisponibilidad(destino, fecha) };
    }
  },

  /** POST /destinos/:id/imagenes (multipart/form-data, clave "imagenes"). */
  subirImagenes: async (id, archivos) => {
    const formData = prepararFormDataImagenes(archivos);

    try {
      const { data } = await api.post(`/destinos/${id}/imagenes`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return { data: normalizarDestino(data) };
    } catch (error) {
      if (!esErrorNoDisponible(error)) throw error;
      return {
        data: {
          soportado: false,
          mensaje:
            'Este backend no permite subir archivos todavía. Puedes agregar URLs externas desde el formulario.',
        },
      };
    }
  },
};

export const reservasApi = {
  crear: async (payload) => {
    const { data } = await api.post('/reservas', aReservaPayload(payload));
    return { data: normalizarReserva(data) };
  },

  misReservas: async () => {
    const { data } = await api.get('/reservas/mis-reservas');
    return { data: (data ?? []).map(normalizarReserva) };
  },

  porCodigo: async (codigoReserva) => {
    const { data } = await api.get(`/reservas/codigo/${encodeURIComponent(codigoReserva)}`);
    return { data: normalizarReserva(data) };
  },

  cancelar: async (id) => {
    const { data } = await api.put(`/reservas/${id}/cancelar`);
    return { data: normalizarReserva(data) };
  },

  /** GET /reservas?estado=&fecha=&destinoId= */
  listarTodas: async (filtros = {}) => {
    const parametros = limpiarParametros({
      estado: filtros.estado ?? filtros.estadoReserva,
      destinoId: filtros.destinoId,
      usuarioId: filtros.usuarioId,
      codigoReserva: filtros.codigoReserva ?? filtros.busqueda,
      fechaDesde: filtros.fecha ?? filtros.fechaDesde,
      fechaHasta: filtros.fecha ?? filtros.fechaHasta,
    });

    const { data } = await api.get('/reservas', { params: parametros });
    return { data: (data ?? []).map(normalizarReserva) };
  },

  /** PATCH /reservas/:id/estado */
  cambiarEstado: async (id, estado) => {
    try {
      const { data } = await api.patch(`/reservas/${id}/estado`, { estado });
      return { data: normalizarReserva(data) };
    } catch (error) {
      if (!esErrorNoDisponible(error)) throw error;

      if (estado === 'CANCELADA') {
        return reservasApi.cancelar(id);
      }

      return {
        data: {
          soportado: false,
          mensaje:
            'Este backend solo permite cancelar o confirmar reservas; no soporta cambiar a ese estado.',
        },
      };
    }
  },

  eliminar: (id) => api.delete(`/reservas/${id}`),
};

const segmentoResenas = (alias) => (alias ? 'reseñas' : 'resenas');

export const resenasApi = {
  listarPorDestino: async (destinoId, alias = false) => {
    const { data } = await api.get(
      `/destinos/${destinoId}/${segmentoResenas(alias)}`
    );
    return { data: (data ?? []).map(normalizarResena) };
  },

  crear: async (destinoId, payload, alias = false) => {
    const { data } = await api.post(
      `/destinos/${destinoId}/${segmentoResenas(alias)}`,
      payload
    );
    return { data: normalizarResena(data) };
  },

  eliminar: (id, alias = false) =>
    api.delete(`/${segmentoResenas(alias)}/${id}`),
};

export default api;
