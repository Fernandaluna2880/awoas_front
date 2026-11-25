import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { destinosApi, reservasApi } from '../api/geotourApi';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import {
  formatCurrency,
  formatDate,
  formatHora,
  getApiErrorMessage,
  getEstadoClasses,
} from '../utils/format';

export default function AdminReservas() {
  const [reservas, setReservas] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('TODAS');
  const [fecha, setFecha] = useState('');
  const [destinoId, setDestinoId] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [cambiandoId, setCambiandoId] = useState(null);

  useEffect(() => {
    let activo = true;
    destinosApi
      .listar()
      .then(({ data }) => {
        if (activo) setDestinos(data);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;

    const cargar = async () => {
      setLoading(true);
      setError('');

      try {
        const { data } = await reservasApi.listarTodas({
          estado: estado === 'TODAS' ? '' : estado,
          fecha,
          destinoId,
        });
        if (activo) setReservas(data);
      } catch (requestError) {
        if (activo) {
          setError(
            getApiErrorMessage(
              requestError,
              'No fue posible cargar las reservas del sistema.'
            )
          );
        }
      } finally {
        if (activo) setLoading(false);
      }
    };

    const temporizador = setTimeout(cargar, 200);
    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, [estado, fecha, destinoId]);

  const filtradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    if (!term) return reservas;

    return reservas.filter(
      (reserva) =>
        reserva.usuarioNombre.toLowerCase().includes(term) ||
        reserva.destinoNombre.toLowerCase().includes(term) ||
        reserva.codigoReserva.toLowerCase().includes(term) ||
        String(reserva.id).includes(term)
    );
  }, [reservas, busqueda]);

  const estadisticas = useMemo(() => {
    const activas = reservas.filter((reserva) => reserva.estado !== 'CANCELADA');

    return {
      total: reservas.length,
      pendientes: reservas.filter((reserva) => reserva.estado === 'PENDIENTE').length,
      confirmadas: reservas.filter((reserva) => reserva.estado === 'CONFIRMADA').length,
      ingresos: activas.reduce(
        (total, reserva) => total + Number(reserva.precioTotal),
        0
      ),
    };
  }, [reservas]);

  const cambiarEstado = async (reserva, nuevoEstado) => {
    setCambiandoId(reserva.id);
    setError('');
    setNotice('');

    try {
      const { data } = await reservasApi.cambiarEstado(reserva.id, nuevoEstado);

      if (data?.soportado === false) {
        setNotice(data.mensaje);
        return;
      }

      setReservas((current) =>
        current.map((item) => (item.id === data.id ? data : item))
      );
      setNotice(`Reserva ${data.codigoReserva} actualizada a ${data.estado}.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible cambiar el estado.'));
    } finally {
      setCambiandoId(null);
    }
  };

  const handleEliminar = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setError('');

    try {
      await reservasApi.eliminar(deleteTarget.id);
      setReservas((current) => current.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible eliminar la reserva.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const limpiarFiltros = () => {
    setBusqueda('');
    setEstado('TODAS');
    setFecha('');
    setDestinoId('');
  };

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-brand-600">
            <ShieldCheck className="h-4 w-4" /> Panel de administración
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Operación de reservas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Consulta, filtra y actualiza el estado de todas las reservas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setBusqueda('');
            setEstado('TODAS');
            setFecha('');
            setDestinoId('');
          }}
          className="btn-secondary"
        >
          <RefreshCw className="h-4 w-4" /> Actualizar
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <CalendarClock className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Total de reservas
            </p>
            <p className="text-2xl font-extrabold text-slate-900">{estadisticas.total}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock3 className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Pendientes
            </p>
            <p className="text-2xl font-extrabold text-slate-900">
              {estadisticas.pendientes}
            </p>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Users className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Confirmadas
            </p>
            <p className="text-2xl font-extrabold text-slate-900">
              {estadisticas.confirmadas}
            </p>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CircleDollarSign className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Ingresos totales
            </p>
            <p className="text-lg font-extrabold text-slate-900">
              {formatCurrency(estadisticas.ingresos)} MXN
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-4">
        {error && <Alert type="error">{error}</Alert>}
        {notice && <Alert type="info">{notice}</Alert>}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Buscar por usuario, destino o código..."
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>

          <select
            className="input"
            value={estado}
            onChange={(event) => setEstado(event.target.value)}
            aria-label="Filtrar por estado"
          >
            <option value="TODAS">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="CONFIRMADA">Confirmadas</option>
            <option value="COMPLETADA">Completadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>

          <input
            type="date"
            className="input"
            value={fecha}
            onChange={(event) => setFecha(event.target.value)}
            aria-label="Filtrar por fecha"
          />

          <select
            className="input"
            value={destinoId}
            onChange={(event) => setDestinoId(event.target.value)}
            aria-label="Filtrar por destino"
          >
            <option value="">Todos los destinos</option>
            {destinos.map((destino) => (
              <option key={destino.id} value={destino.id}>
                {destino.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={limpiarFiltros} className="btn-ghost text-xs">
            Limpiar filtros
          </button>
        </div>

        {loading ? (
          <Loader label="Cargando reservas..." />
        ) : filtradas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center">
            <p className="text-sm font-semibold text-slate-600">
              No se encontraron reservas
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Usuario</th>
                  <th>Destino</th>
                  <th>Fecha / hora</th>
                  <th>Personas</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((reserva) => {
                  const ocupado = cambiandoId === reserva.id;

                  return (
                    <tr key={reserva.id}>
                      <td className="whitespace-nowrap font-mono text-xs font-bold text-slate-600">
                        {reserva.codigoReserva}
                      </td>
                      <td>
                        <p className="font-semibold text-slate-800">
                          {reserva.usuarioNombre}
                        </p>
                      </td>
                      <td className="text-slate-600">{reserva.destinoNombre}</td>
                      <td className="whitespace-nowrap text-slate-600">
                        {formatDate(reserva.fechaReserva)}
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {formatHora(reserva.horaInicio)}
                        </span>
                      </td>
                      <td>{reserva.numeroAsistentes}</td>
                      <td className="whitespace-nowrap font-semibold text-brand-700">
                        {formatCurrency(reserva.precioTotal)} MXN
                      </td>
                      <td>
                        <span className={`badge ${getEstadoClasses(reserva.estado)}`}>
                          {reserva.estado}
                        </span>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          {reserva.estado === 'PENDIENTE' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstado(reserva, 'CONFIRMADA')}
                              disabled={ocupado}
                              className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-40"
                              title="Confirmar reserva"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          {reserva.estado === 'CONFIRMADA' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstado(reserva, 'COMPLETADA')}
                              disabled={ocupado}
                              className="rounded-lg p-2 text-sky-600 transition hover:bg-sky-50 disabled:opacity-40"
                              title="Marcar como completada"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          {!['CANCELADA', 'COMPLETADA'].includes(reserva.estado) && (
                            <button
                              type="button"
                              onClick={() => cambiarEstado(reserva, 'CANCELADA')}
                              disabled={ocupado}
                              className="rounded-lg p-2 text-amber-600 transition hover:bg-amber-50 disabled:opacity-40"
                              title="Cancelar reserva"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(reserva)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Eliminar reserva"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar reserva"
        message={
          deleteTarget
            ? `Se eliminará la reserva ${deleteTarget.codigoReserva} de "${deleteTarget.usuarioNombre}" para "${deleteTarget.destinoNombre}".`
            : ''
        }
        confirmLabel="Eliminar reserva"
        loading={deleting}
        onConfirm={handleEliminar}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
