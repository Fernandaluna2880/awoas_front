const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

export function formatCurrency(value) {
  const number = Number(value ?? 0);
  return currencyFormatter.format(Number.isFinite(number) ? number : 0);
}

export function formatHora(value) {
  if (!value) return '—';
  const texto = String(value);
  const [hora, minuto] = texto.split(':').map(Number);
  if (!Number.isFinite(hora) || !Number.isFinite(minuto)) return texto;

  const sufxo = hora >= 12 ? 'PM' : 'AM';
  const hora12 = hora % 12 === 0 ? 12 : hora % 12;
  return `${String(hora12).padStart(2, '0')}:${String(minuto).padStart(2, '0')} ${sufxo}`;
}

export function formatDuracion(minutos) {
  const numero = Number(minutos);
  if (!Number.isFinite(numero) || numero <= 0) return 'Duración no definida';

  const total = Math.round(numero);
  const horas = Math.floor(total / 60);
  const resto = total % 60;

  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

export function formatDate(value) {
  if (!value) return 'Sin fecha';

  // Evita desfases de zona horaria al interpretar fechas puras (YYYY-MM-DD).
  const [year, month, day] = String(value).split('-').map(Number);

  if (!year || !month || !day) return String(value);

  return dateFormatter.format(new Date(year, month - 1, day));
}

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function getApiErrorMessage(error, fallback = 'Ocurrió un error inesperado') {
  const errores = error?.apiErrors ?? error?.response?.data?.errors;

  if (Array.isArray(errores) && errores.length > 0) {
    return errores
      .map((item) => (typeof item === 'string' ? item : item?.message ?? ''))
      .filter(Boolean)
      .join('. ');
  }

  const mensaje =
    error?.apiMessage ??
    error?.friendlyMessage ??
    error?.response?.data?.message ??
    error?.response?.data?.error ??
    error?.message;

  if (typeof mensaje === 'string' && mensaje.trim() && mensaje !== 'Request failed with status code 401') {
    return mensaje;
  }

  return fallback;
}

export function getEstadoClasses(estado) {
  switch (estado) {
    case 'CONFIRMADA':
      return 'bg-emerald-100 text-emerald-700';
    case 'COMPLETADA':
      return 'bg-sky-100 text-sky-700';
    case 'CANCELADA':
      return 'bg-rose-100 text-rose-700';
    default:
      return 'bg-amber-100 text-amber-700';
  }
}
