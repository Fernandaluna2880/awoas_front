import { formatHora } from './format';

export const DURACION_POR_DEFECTO = 120;
export const DIAS_ANTICIPACION_CANCELACION = 7;
export const PORCENTAJE_REEMBOLSO = 0.7;

const MINUTOS_POR_DIA = 24 * 60;
const ESTADOS_INACTIVOS = ['CANCELADA', 'COMPLETADA'];
const formatoLimite = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function minutosDesdeHora(hora) {
  if (!hora) return null;
  const [horas, minutos] = String(hora).split(':').map(Number);
  if (!Number.isFinite(horas) || !Number.isFinite(minutos)) return null;
  return horas * 60 + minutos;
}

export function horaDesdeMinutos(minutos) {
  const total = Math.max(
    0,
    Math.min(MINUTOS_POR_DIA - 1, Math.round(Number(minutos) || 0))
  );
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

export function duracionEnMinutos(reserva) {
  const valor = Number(reserva?.duracionMinutos);
  return Number.isFinite(valor) && valor > 0
    ? Math.round(valor)
    : DURACION_POR_DEFECTO;
}

export function rangoExperiencia(reserva) {
  const inicio = minutosDesdeHora(reserva?.horaInicio);
  if (inicio === null) return null;
  return { inicio, fin: inicio + duracionEnMinutos(reserva) };
}

export function rangoEnTexto(reserva) {
  const rango = rangoExperiencia(reserva);
  if (!rango) return 'horario por definir';
  return `${formatHora(horaDesdeMinutos(rango.inicio))} a ${formatHora(
    horaDesdeMinutos(rango.fin)
  )}`;
}

/** Devuelve la reserva activa del mismo dia que se traslapa con el candidato. */
export function detectarConflicto(reservas = [], candidato = {}) {
  const rangoCandidato = rangoExperiencia(candidato);
  if (!rangoCandidato || !candidato?.fechaReserva) return null;

  return (
    reservas.find((reserva) => {
      if (
        ESTADOS_INACTIVOS.includes(reserva?.estado) ||
        reserva?.fechaReserva !== candidato.fechaReserva
      ) {
        return false;
      }

      const rango = rangoExperiencia(reserva);
      if (!rango) return false;

      return (
        rangoCandidato.inicio < rango.fin && rango.inicio < rangoCandidato.fin
      );
    }) ?? null
  );
}

function fechaHoraLocal(reserva) {
  if (!reserva?.fechaReserva) return null;
  const [anio, mes, dia] = String(reserva.fechaReserva).split('-').map(Number);
  const inicio = minutosDesdeHora(reserva.horaInicio);
  if (!anio || !mes || !dia || inicio === null) return null;

  return new Date(
    anio,
    mes - 1,
    dia,
    Math.floor(inicio / 60),
    inicio % 60
  );
}

/** Regla de negocio: 7 dias de anticipacion minima y 70% de reembolso. */
export function informacionCancelacion(reserva = {}) {
  const monto = Number(reserva?.precioTotal ?? 0);
  const reembolso =
    Math.round(
      (Number.isFinite(monto) ? monto : 0) * PORCENTAJE_REEMBOLSO * 100
    ) / 100;

  const inicio = fechaHoraLocal(reserva);
  if (!inicio) {
    return {
      puedeCancelar: false,
      reembolso,
      limite: null,
      limiteTexto: '',
      motivo: 'No fue posible calcular el plazo de cancelación de esta reserva.',
    };
  }

  const limite = new Date(
    inicio.getTime() - DIAS_ANTICIPACION_CANCELACION * 24 * 60 * 60 * 1000
  );
  const limiteTexto = formatoLimite.format(limite);
  const puedeCancelar = Date.now() <= limite.getTime();

  return {
    puedeCancelar,
    reembolso,
    limite,
    limiteTexto,
    motivo: puedeCancelar
      ? ''
      : `Solo puedes cancelar con al menos ${DIAS_ANTICIPACION_CANCELACION} días de anticipación. El plazo terminó el ${limiteTexto}`,
  };
}
