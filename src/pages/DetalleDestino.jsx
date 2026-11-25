import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, MessageSquareText, Ticket, Users } from 'lucide-react';
import { destinosApi } from '../api/geotourApi';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import ReservaModal from '../components/ReservaModal';
import ResenasModal from '../components/ResenasModal';
import WidgetClima from '../components/WidgetClima';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, getApiErrorMessage } from '../utils/format';

export default function DetalleDestino() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [destino, setDestino] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [abrirReserva, setAbrirReserva] = useState(false);
  const [verResenas, setVerResenas] = useState(false);

  useEffect(() => {
    let activo = true;

    const cargar = async () => {
      setLoading(true);
      setError('');

      try {
        const { data } = await destinosApi.obtener(id);
        if (activo) setDestino(data);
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
        <Loader label="Cargando destino..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-page py-12">
        <Alert type="error">{error}</Alert>
        <Link to="/destinos" className="btn-secondary mt-4 inline-flex">
          <ArrowLeft className="h-4 w-4" /> Volver al catalogo
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page space-y-6 py-10">
      <Link to="/destinos" className="btn-ghost inline-flex text-xs">
        <ArrowLeft className="h-4 w-4" /> Volver al catalogo
      </Link>

      <section className="card overflow-hidden">
        <div className="bg-gradient-to-br from-slate-900 via-teal-900 to-brand-800 p-6 text-white sm:p-10">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{destino.nombre}</h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-brand-100">
            <MapPin className="h-4 w-4" />
            {Number(destino.latitud).toFixed(4)}, {Number(destino.longitud).toFixed(4)}
          </p>
        </div>

        <div className="grid gap-6 p-6 sm:p-10 lg:grid-cols-[2fr_1fr]">
          <div>
            <p className="text-sm leading-relaxed text-slate-600">
              {destino.descripcion}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Precio por persona
                </p>
                <p className="text-xl font-extrabold text-brand-700">
                  {formatCurrency(destino.precioBasePorPersona)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  <Users className="h-3 w-3" /> Capacidad
                </p>
                <p className="text-xl font-extrabold text-slate-700">
                  {destino.capacidad} personas
                </p>
              </div>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setAbrirReserva(true)}
                className="btn-primary mt-6"
              >
                <Ticket className="h-4 w-4" /> Reservar ahora
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-slate-100 p-4">
            <h2 className="mb-3 text-sm font-bold text-slate-800">Clima actual</h2>
            <WidgetClima destinoId={destino.id} />
          </div>
        </div>
      </section>

      <section className="card p-6 sm:p-10">
        <h2 className="text-xl font-extrabold text-slate-900">Opiniones</h2>
        <p className="mt-1 text-sm text-slate-500">
          Consulta y publica resenas de otros viajeros.
        </p>
        <button
          type="button"
          onClick={() => setVerResenas(true)}
          className="btn-secondary mt-4"
        >
          <MessageSquareText className="h-4 w-4" /> Ver resenas
        </button>
        <ResenasModal
          open={verResenas}
          destino={destino}
          onClose={() => setVerResenas(false)}
        />
      </section>

      <ReservaModal
        open={abrirReserva}
        destino={destino}
        onClose={() => setAbrirReserva(false)}
      />
    </div>
  );
}
