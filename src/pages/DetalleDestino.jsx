import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  Timer,
  Users,
} from 'lucide-react';
import { destinosApi } from '../api/geotourApi';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import MapaLeaflet from '../components/MapaLeaflet';
import ReservaModal from '../components/ReservaModal';
import ResenasDestino from '../components/ResenasDestino';
import WidgetClima from '../components/WidgetClima';
import { useAuth } from '../context/AuthContext';
import {
  formatCurrency,
  formatDuracion,
  getApiErrorMessage,
} from '../utils/format';

export default function DetalleDestino() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [destino, setDestino] = useState(null);
  const [imagenActiva, setImagenActiva] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [abrirReserva, setAbrirReserva] = useState(false);

  useEffect(() => {
    let activo = true;

    const cargar = async () => {
      setLoading(true);
      setError('');

      try {
        const { data } = await destinosApi.obtener(id);
        if (activo) {
          setDestino(data);
          setImagenActiva(0);
        }
      } catch (requestError) {
        if (activo) {
          setError(getApiErrorMessage(requestError, 'No fue posible cargar el destino.'));
        }
      } finally {
        if (activo) setLoading(false);
      }
    };

    cargar();
    return () => {
      activo = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container-page py-12">
        <Loader label="Cargando destino..." fullScreen />
      </div>
    );
  }

  if (error || !destino) {
    return (
      <div className="container-page py-12">
        <Alert type="error">{error || 'No se encontró el destino.'}</Alert>
        <Link to="/destinos" className="btn-secondary mt-4 inline-flex">
          <ArrowLeft className="h-4 w-4" /> Volver al catálogo
        </Link>
      </div>
    );
  }

  const ubicacion = [destino.ciudadMunicipio, destino.estadoMexico]
    .filter(Boolean)
    .join(', ');
  const imagenes = destino.imagenes?.length ? destino.imagenes : [destino.imagenPrincipal];

  const abrirModalReserva = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/destinos/${id}` } } });
      return;
    }
    setAbrirReserva(true);
  };

  return (
    <div className="container-page space-y-6 py-10">
      <Link to="/destinos" className="btn-ghost inline-flex text-xs">
        <ArrowLeft className="h-4 w-4" /> Volver al catálogo
      </Link>

      <section className="card overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="relative h-72 bg-slate-200 sm:h-96">
              <img
                src={imagenes[imagenActiva]}
                alt={destino.nombre}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 to-transparent p-6 text-white">
                <span className="badge bg-white/20 text-white backdrop-blur">
                  {destino.categoria}
                </span>
                <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                  {destino.nombre}
                </h1>
                <p className="mt-2 flex items-center gap-2 text-sm text-brand-100">
                  <MapPin className="h-4 w-4" /> {ubicacion || 'México'}
                </p>
              </div>
            </div>

            {imagenes.length > 1 && (
              <div className="flex gap-2 overflow-x-auto bg-slate-900 p-3">
                {imagenes.map((imagen, indice) => (
                  <button
                    key={`${imagen}-${indice}`}
                    type="button"
                    onClick={() => setImagenActiva(indice)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      indice === imagenActiva
                        ? 'border-brand-400'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imagen}
                      alt={`${destino.nombre} ${indice + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8">
            <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
                La experiencia
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {destino.descripcionExperiencia || destino.descripcion}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                <Timer className="h-4 w-4" /> Duración estimada:{' '}
                {formatDuracion(destino.duracionMinutos)}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              {destino.descripcion}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Precio por persona
                </p>
                <p className="text-xl font-extrabold text-brand-700">
                  {formatCurrency(destino.precioPorPersona)} MXN
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <Users className="h-3 w-3" /> Cupo por horario
                </p>
                <p className="text-xl font-extrabold text-slate-700">
                  {destino.capacidadPorHorario} personas
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-100 p-4">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Clock3 className="h-4 w-4 text-brand-600" /> Horarios operativos
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {destino.horarios?.length > 0 ? (
                  destino.horarios.map((horario) => (
                    <span key={horario} className="badge bg-brand-50 text-brand-700">
                      {horario}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">Sin horarios registrados</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={abrirModalReserva}
              className="btn-primary mt-6 w-full"
            >
              <Ticket className="h-4 w-4" /> Reservar ahora
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <CalendarDays className="h-5 w-5 text-brand-600" /> Clima en tiempo real
          </h2>
          <WidgetClima destinoId={destino.id} />
        </section>

        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <MapPin className="h-5 w-5 text-brand-600" /> Ubicación en el mapa
          </h2>
          <MapaLeaflet
            latitud={destino.latitud}
            longitud={destino.longitud}
            titulo={`${destino.nombre} · ${ubicacion}`}
            altura="h-72"
          />
          <p className="mt-3 text-xs text-slate-400">
            {Number(destino.latitud).toFixed(4)}, {Number(destino.longitud).toFixed(4)}
          </p>
        </section>
      </div>

      <section className="card p-6 sm:p-8">
        <ResenasDestino destino={destino} />
      </section>

      <ReservaModal
        open={abrirReserva}
        destino={destino}
        onClose={() => setAbrirReserva(false)}
      />
    </div>
  );
}
