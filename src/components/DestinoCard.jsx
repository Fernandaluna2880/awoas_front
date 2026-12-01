import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CloudSun,
  MapPin,
  MessageSquareText,
  Star,
  Ticket,
  Timer,
  Users,
} from 'lucide-react';
import { formatCurrency, formatDuracion } from '../utils/format';
import WidgetClima from './WidgetClima';

export default function DestinoCard({ destino, onReservar, onVerResenas }) {
  const [mostrarClima, setMostrarClima] = useState(false);
  const ubicacion = [destino.ciudadMunicipio, destino.estadoMexico]
    .filter(Boolean)
    .join(', ');

  return (
    <article className="card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-44 overflow-hidden bg-slate-200">
        <img
          src={destino.imagenPrincipal}
          alt={destino.nombre}
          className="h-full w-full object-cover transition duration-500 hover:scale-105"
          loading="lazy"
          onError={(evento) => {
            evento.currentTarget.src =
              'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="500"%3E%3Crect width="800" height="500" fill="%230f766e"/%3E%3C/svg%3E';
          }}
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <span className="badge bg-white/90 text-brand-700 shadow-sm backdrop-blur">
            <MapPin className="h-3.5 w-3.5" /> {destino.categoria}
          </span>
          {destino.calificacionPromedio > 0 && (
            <span className="badge bg-white/90 text-amber-600 shadow-sm backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-current" />
              {Number(destino.calificacionPromedio).toFixed(1)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-extrabold leading-tight text-slate-900">
          <Link to={`/destinos/${destino.id}`} className="hover:text-brand-700">
            {destino.nombre}
          </Link>
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-brand-600">
          <MapPin className="h-3.5 w-3.5" /> {ubicacion || 'México'}
        </p>

        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-500">
          {destino.descripcionExperiencia || destino.descripcion}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Precio por persona
            </p>
            <p className="text-sm font-extrabold text-brand-700">
              {formatCurrency(destino.precioPorPersona)} MXN
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <Users className="h-3 w-3" /> Cupo por horario
            </p>
            <p className="text-sm font-extrabold text-slate-700">
              {destino.capacidadPorHorario} personas
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <Timer className="h-3 w-3" /> Duración
            </p>
            <p className="text-sm font-extrabold text-slate-700">
              {formatDuracion(destino.duracionMinutos)}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMostrarClima((value) => !value)}
            className={`btn-secondary flex-1 text-xs ${
              mostrarClima ? 'border-brand-200 bg-brand-50 text-brand-700' : ''
            }`}
          >
            <CloudSun className="h-4 w-4" />
            {mostrarClima ? 'Ocultar clima' : 'Ver clima'}
          </button>

          <button
            type="button"
            onClick={() => onVerResenas?.(destino)}
            className="btn-secondary flex-1 text-xs"
          >
            <MessageSquareText className="h-4 w-4" /> Reseñas
          </button>

          <button
            type="button"
            onClick={() => onReservar?.(destino)}
            className="btn-primary w-full text-xs"
          >
            <Ticket className="h-4 w-4" /> Reservar ahora
          </button>
        </div>

        {mostrarClima && (
          <div className="mt-4">
            <WidgetClima destinoId={destino.id} />
          </div>
        )}
      </div>
    </article>
  );
}
