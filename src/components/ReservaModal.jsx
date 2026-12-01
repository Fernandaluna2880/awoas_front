import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import { destinosApi, reservasApi } from '../api/geotourApi';
import {
  formatCurrency,
  formatDuracion,
  formatHora,
  getApiErrorMessage,
  getTodayISO,
} from '../utils/format';
import {
  detectarConflicto,
  duracionEnMinutos,
  horaDesdeMinutos,
  rangoEnTexto,
  rangoExperiencia,
} from '../utils/reservas';
import Alert from './Alert';
import Loader from './Loader';
import Modal from './Modal';

function inicial(form, destino) {
  return {
    fechaReserva: form?.fechaReserva || getTodayISO(),
    horaInicio: '',
    numeroAsistentes: 1,
    notasEspeciales: '',
    destinoId: destino?.id,
  };
}

function turnoYaPaso(hora, fecha) {
  if (fecha !== getTodayISO()) return false;
  const [horas = 0, minutos = 0] = String(hora).split(':').map(Number);
  const ahora = new Date();
  return horas * 60 + minutos <= ahora.getHours() * 60 + ahora.getMinutes();
}

export default function ReservaModal({ open, destino, onClose, onCreated }) {
  const [form, setForm] = useState(() => inicial(null, destino));
  const [disponibilidad, setDisponibilidad] = useState(null);
  const [cupoLoading, setCupoLoading] = useState(false);
  const [cupoError, setCupoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [reservasUsuario, setReservasUsuario] = useState([]);
  const navigate = useNavigate();

  const cargarDisponibilidad = useCallback(async () => {
    if (!destino?.id || !form.fechaReserva) return;

    setCupoLoading(true);
    setCupoError('');

    try {
      const { data } = await destinosApi.disponibilidad(destino.id, form.fechaReserva);
      setDisponibilidad(data);
      setForm((current) => ({ ...current, horaInicio: '', numeroAsistentes: 1 }));
    } catch (requestError) {
      setDisponibilidad(null);
      setCupoError(
        getApiErrorMessage(
          requestError,
          'No fue posible consultar los horarios disponibles para esa fecha.'
        )
      );
    } finally {
      setCupoLoading(false);
    }
  }, [destino?.id, form.fechaReserva]);

  useEffect(() => {
    if (open) {
      setForm(inicial(null, destino));
      setError('');
      setSuccess(null);
      setDisponibilidad(null);
      setReservasUsuario([]);
    }
  }, [open, destino?.id]);

  useEffect(() => {
    if (open && !success) {
      cargarDisponibilidad();
    }
  }, [open, success, cargarDisponibilidad]);

  useEffect(() => {
    if (!open) return undefined;

    let activo = true;
    reservasApi
      .misReservas()
      .then(({ data }) => {
        if (activo) setReservasUsuario(data);
      })
      .catch(() => {
        if (activo) setReservasUsuario([]);
      });

    return () => {
      activo = false;
    };
  }, [open]);

  const turnos = useMemo(() => {
    return (disponibilidad?.turnos ?? disponibilidad?.horarios ?? []).filter(
      (turno) => !turnoYaPaso(turno.horaInicio ?? turno.hora, form.fechaReserva)
    );
  }, [disponibilidad, form.fechaReserva]);

  const turnoSeleccionado = turnos.find(
    (turno) => (turno.horaInicio ?? turno.hora) === form.horaInicio
  );

  const maxAsistentes = Math.max(
    1,
    Number(
      turnoSeleccionado?.lugaresDisponibles ??
        turnoSeleccionado?.cupoDisponible ??
        destino?.capacidadPorHorario ??
        1
    )
  );

  const candidato = useMemo(
    () => ({
      fechaReserva: form.fechaReserva,
      horaInicio: form.horaInicio,
      duracionMinutos: destino?.duracionMinutos,
    }),
    [form.fechaReserva, form.horaInicio, destino?.duracionMinutos]
  );

  const conflicto = useMemo(
    () => detectarConflicto(reservasUsuario, candidato),
    [reservasUsuario, candidato]
  );

  const rangoCandidato = useMemo(
    () => rangoExperiencia(candidato),
    [candidato]
  );

  const precioTotal = useMemo(() => {
    const precio = Number(destino?.precioPorPersona ?? destino?.precioBasePorPersona ?? 0);
    return precio * (Number(form.numeroAsistentes) || 0);
  }, [destino, form.numeroAsistentes]);

  const handleFecha = (event) => {
    const fechaReserva = event.target.value;
    setForm((current) => ({
      ...current,
      fechaReserva,
      horaInicio: '',
      numeroAsistentes: 1,
    }));
  };

  const handleTurno = (turno) => {
    const hora = turno.horaInicio ?? turno.hora;
    setForm((current) => ({
      ...current,
      horaInicio: hora,
      numeroAsistentes: 1,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.horaInicio) {
      setError('Selecciona un horario disponible antes de continuar.');
      return;
    }

    if (conflicto) {
      setError(
        `Ya tienes una experiencia en ese horario: "${conflicto.destinoNombre}". Elige otro horario para continuar.`
      );
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { data } = await reservasApi.crear({
        destinoId: destino.id,
        fechaReserva: form.fechaReserva,
        horaInicio: form.horaInicio,
        numeroAsistentes: Number(form.numeroAsistentes),
        notasEspeciales: form.notasEspeciales,
      });

      setSuccess(data);
      onCreated?.(data);
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'No fue posible registrar la reserva. Intente nuevamente.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!destino) return null;

  const irAReservas = () => {
    onClose?.();
    navigate('/mis-reservas');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={success ? 'Reserva confirmada' : 'Reservar destino'}
      description={destino.nombre}
      footer={
        success ? (
          <>
            <button type="button" onClick={onClose} className="btn-secondary">
              Seguir explorando
            </button>
            <button type="button" onClick={irAReservas} className="btn-primary">
              <Ticket className="h-4 w-4" /> Ver mis reservas
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancelar
            </button>
            <button
              type="submit"
              form="reserva-form"
              className="btn-primary"
              disabled={
                submitting ||
                !form.horaInicio ||
                turnos.length === 0 ||
                Boolean(conflicto)
              }
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Confirmar reserva
            </button>
          </>
        )
      }
    >
      {success ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-slate-900">
              Tu reserva quedó registrada
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Estado inicial: <strong>{success.estado}</strong>. Un asesor confirmará
              la visita pronto.
            </p>
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand-600">
              Código de reserva
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-wider text-brand-800">
              {success.codigoReserva}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-left text-sm">
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Destino</span>
              <span className="font-semibold text-slate-800">{success.destinoNombre}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Fecha y hora</span>
              <span className="font-semibold text-slate-800">
                {success.fechaReserva} · {formatHora(success.horaInicio)}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Duración</span>
              <span className="font-semibold text-slate-800">
                {formatDuracion(duracionEnMinutos(success))}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Personas</span>
              <span className="font-semibold text-slate-800">
                {success.numeroAsistentes}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="text-slate-500">Total</span>
              <span className="font-bold text-brand-700">
                {formatCurrency(success.precioTotal)} MXN
              </span>
            </div>
          </div>
        </div>
      ) : (
        <form id="reserva-form" onSubmit={handleSubmit} className="space-y-5">
          {error && <Alert type="error">{error}</Alert>}
          {cupoError && <Alert type="error">{cupoError}</Alert>}
          {disponibilidad?.aviso && (
            <Alert type="info">{disponibilidad.aviso}</Alert>
          )}

          {conflicto && (
            <Alert type="warning">
              <p className="font-semibold">
                Esta reserva se traslapa con otra experiencia tuya.
              </p>
              <p className="mt-1">
                Ya tienes <strong>{conflicto.destinoNombre}</strong> el{' '}
                {form.fechaReserva} de {rangoEnTexto(conflicto)}. La nueva
                experiencia iría de {rangoEnTexto(candidato)}. Elige otro
                horario o cancela la reserva anterior con al menos una semana
                de anticipación.
              </p>
            </Alert>
          )}

          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
              Experiencia turística
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {destino.descripcionExperiencia || destino.descripcion}
            </p>
            <p className="mt-2 text-xs font-semibold text-brand-700">
              Duración estimada: {formatDuracion(destino.duracionMinutos)}
              {rangoCandidato
                ? ` · ${formatHora(
                    horaDesdeMinutos(rangoCandidato.inicio)
                  )} – ${formatHora(horaDesdeMinutos(rangoCandidato.fin))}`
                : ''}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fechaReserva" className="label">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-brand-600" /> Fecha de la visita
                </span>
              </label>
              <input
                id="fechaReserva"
                type="date"
                className="input"
                min={getTodayISO()}
                value={form.fechaReserva}
                onChange={handleFecha}
                required
              />
            </div>

            <div>
              <label htmlFor="numeroAsistentes" className="label">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-600" /> Número de asistentes
                </span>
              </label>
              <input
                id="numeroAsistentes"
                type="number"
                className="input"
                min={1}
                max={maxAsistentes}
                value={form.numeroAsistentes}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    numeroAsistentes: Math.min(
                      maxAsistentes,
                      Math.max(1, Number(event.target.value) || 1)
                    ),
                  }))
                }
                disabled={!turnoSeleccionado}
                required
              />
              <p className="mt-1 text-xs text-slate-400">
                {turnoSeleccionado
                  ? `Cupo libre en este horario: ${maxAsistentes}`
                  : 'Selecciona un horario para definir el cupo.'}
              </p>
            </div>
          </div>

          <div>
            <p className="label flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-brand-600" /> Horarios disponibles
            </p>

            {cupoLoading ? (
              <Loader label="Consultando cupos..." />
            ) : turnos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
                No hay horarios disponibles para la fecha seleccionada.
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-3">
                {turnos.map((turno) => {
                  const hora = turno.horaInicio ?? turno.hora;
                  const lugares = Number(
                    turno.lugaresDisponibles ?? turno.cupoDisponible ?? 0
                  );
                  const habilitado = Boolean(turno.disponible) && lugares > 0;
                  const activo = form.horaInicio === hora;

                  return (
                    <button
                      key={hora}
                      type="button"
                      disabled={!habilitado}
                      onClick={() => handleTurno(turno)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        activo
                          ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-100'
                          : habilitado
                            ? 'border-slate-200 bg-white text-slate-700 hover:border-brand-300'
                            : 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <span className="block">{formatHora(hora)}</span>
                      <span className="mt-0.5 block text-[11px] font-medium">
                        {habilitado ? `${lugares} lugares` : 'Completo'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="notasEspeciales" className="label">
              Notas especiales (opcional)
            </label>
            <textarea
              id="notasEspeciales"
              rows={3}
              maxLength={1000}
              className="input"
              placeholder="Por ejemplo: visita con movilidad reducida"
              value={form.notasEspeciales}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  notasEspeciales: event.target.value,
                }))
              }
            />
          </div>

          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
              <Wallet className="h-4 w-4" /> Resumen de pago
            </p>
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Precio por persona</span>
                <span className="font-semibold text-slate-700">
                  {formatCurrency(destino.precioPorPersona)} MXN
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Personas</span>
                <span className="font-semibold text-slate-700">
                  {form.numeroAsistentes}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duración de la experiencia</span>
                <span className="font-semibold text-slate-700">
                  {formatDuracion(destino.duracionMinutos)}
                </span>
              </div>
              <div className="flex justify-between border-t border-brand-100 pt-2">
                <span className="font-semibold text-slate-700">Total estimado</span>
                <span className="text-lg font-extrabold text-brand-700">
                  {formatCurrency(precioTotal)} MXN
                </span>
              </div>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
