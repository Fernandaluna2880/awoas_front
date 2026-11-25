import { useCallback, useEffect, useState } from 'react';
import { MessageSquareText, RefreshCw, Star, Trash2 } from 'lucide-react';
import { resenasApi } from '../api/geotourApi';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/format';
import Alert from './Alert';
import ConfirmDialog from './ConfirmDialog';
import Loader from './Loader';

export default function ResenasDestino({ destino }) {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [resenas, setResenas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [calificacion, setCalificacion] = useState(5);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [eliminarTarget, setEliminarTarget] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const cargar = useCallback(async () => {
    if (!destino?.id) return;
    setLoading(true);
    setError('');

    try {
      const { data } = await resenasApi.listarPorDestino(destino.id);
      setResenas(data);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible cargar las reseñas.'));
    } finally {
      setLoading(false);
    }
  }, [destino?.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const publicar = async (event) => {
    event.preventDefault();
    setEnviando(true);
    setError('');
    setMensaje('');

    try {
      await resenasApi.crear(destino.id, {
        calificacion: Number(calificacion),
        comentario: comentario.trim(),
      });
      setComentario('');
      setCalificacion(5);
      setMensaje('Tu reseña se publicó correctamente.');
      await cargar();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible publicar la reseña.'));
    } finally {
      setEnviando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!eliminarTarget) return;
    setEliminando(true);
    setError('');

    try {
      await resenasApi.eliminar(eliminarTarget.id);
      setEliminarTarget(null);
      setMensaje('La reseña se eliminó correctamente.');
      await cargar();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible eliminar la reseña.'));
    } finally {
      setEliminando(false);
    }
  };

  const promedio =
    resenas.length > 0
      ? resenas.reduce((total, resena) => total + Number(resena.calificacion || 0), 0) /
        resenas.length
      : Number(destino?.calificacionPromedio ?? 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Reseñas de viajeros</h2>
          <p className="mt-1 text-sm text-slate-500">
            {resenas.length} {resenas.length === 1 ? 'opinión' : 'opiniones'}
            {promedio > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 font-semibold text-amber-600">
                <Star className="h-4 w-4 fill-current" /> {promedio.toFixed(1)}
              </span>
            )}
          </p>
        </div>
        <button type="button" onClick={cargar} className="btn-ghost text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Actualizar
        </button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {mensaje && <Alert type="success">{mensaje}</Alert>}

      {isAuthenticated && (
        <form onSubmit={publicar} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5">
          <p className="label">Tu calificación</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((valor) => (
              <button
                key={valor}
                type="button"
                onClick={() => setCalificacion(valor)}
                aria-label={`${valor} estrellas`}
                className="rounded-lg p-1 transition hover:scale-110"
              >
                <Star
                  className={`h-7 w-7 ${
                    valor <= calificacion
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
          </div>

          <label htmlFor="comentario" className="label mt-4">
            Comentario
          </label>
          <textarea
            id="comentario"
            rows={3}
            maxLength={1000}
            required
            className="input"
            placeholder="Cuéntanos cómo fue tu experiencia..."
            value={comentario}
            onChange={(event) => setComentario(event.target.value)}
          />

          <button type="submit" className="btn-primary mt-3" disabled={enviando}>
            <MessageSquareText className="h-4 w-4" />
            {enviando ? 'Publicando...' : 'Publicar reseña'}
          </button>
        </form>
      )}

      {loading ? (
        <Loader label="Cargando reseñas..." />
      ) : resenas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Todavía no hay reseñas. Sé la primera persona en opinar.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resenas.map((resena) => {
            const puedeEliminar =
              isAdmin || (user && Number(resena.usuarioId) === Number(user.id));

            return (
              <article key={resena.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-800">{resena.usuarioNombre}</p>
                    <div className="mt-1 flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((valor) => (
                        <Star
                          key={valor}
                          className={`h-4 w-4 ${
                            valor <= resena.calificacion
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {puedeEliminar && (
                    <button
                      type="button"
                      onClick={() => setEliminarTarget(resena)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Eliminar reseña"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {resena.comentario}
                </p>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(eliminarTarget)}
        title="Eliminar reseña"
        message="¿Deseas eliminar esta reseña? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        loading={eliminando}
        onConfirm={confirmarEliminacion}
        onClose={() => setEliminarTarget(null)}
      />
    </div>
  );
}
