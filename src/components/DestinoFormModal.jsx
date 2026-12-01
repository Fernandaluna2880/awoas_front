import { useEffect, useState } from 'react';
import {
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { destinosApi } from '../api/geotourApi';
import { getApiErrorMessage } from '../utils/format';
import Alert from './Alert';
import MapaLeaflet from './MapaLeaflet';
import Modal from './Modal';

const emptyForm = {
  nombre: '',
  estadoMexico: '',
  ciudadMunicipio: '',
  descripcion: '',
  descripcionExperiencia: '',
  duracionMinutos: '120',
  categoria: '',
  latitud: '',
  longitud: '',
  precioPorPersona: '',
  capacidadPorHorario: '',
  horarios: [],
  imagenPrincipal: '',
  imagenes: [],
  activo: true,
};

function formDataDesdeDestino(destino) {
  if (!destino) return emptyForm;

  return {
    ...emptyForm,
    nombre: destino.nombre ?? '',
    estadoMexico: destino.estadoMexico ?? '',
    ciudadMunicipio: destino.ciudadMunicipio ?? '',
    descripcion: destino.descripcion ?? '',
    descripcionExperiencia:
      destino.descripcionExperiencia ?? destino.descripcion ?? '',
    duracionMinutos: String(destino.duracionMinutos ?? 120),
    categoria: destino.categoria ?? '',
    latitud: String(destino.latitud ?? ''),
    longitud: String(destino.longitud ?? ''),
    precioPorPersona: String(
      destino.precioPorPersona ?? destino.precioBasePorPersona ?? ''
    ),
    capacidadPorHorario: String(
      destino.capacidadPorHorario ?? destino.capacidad ?? ''
    ),
    horarios: Array.isArray(destino.horarios) ? [...destino.horarios] : [],
    imagenPrincipal: destino.imagenPrincipal ?? '',
    imagenes: (destino.imagenes ?? []).filter(
      (imagen) => imagen && !imagen.startsWith('data:')
    ),
    activo: destino.activo !== false,
  };
}

export default function DestinoFormModal({ open, destino, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [horarioNuevo, setHorarioNuevo] = useState('');
  const [imagenNueva, setImagenNueva] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  const [busquedaLugar, setBusquedaLugar] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);

  const isEditing = Boolean(destino?.id);

  useEffect(() => {
    if (!open) return;

    setForm(formDataDesdeDestino(destino));
    setHorarioNuevo('');
    setImagenNueva('');
    setBusquedaLugar('');
    setResultados([]);
    setError('');
    setNotice('');
  }, [open, destino]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const agregarHorario = () => {
    const hora = horarioNuevo.trim();
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
      setError('Escribe una hora válida en formato HH:mm, por ejemplo 10:30.');
      return;
    }

    setError('');
    setForm((current) => ({
      ...current,
      horarios: current.horarios.includes(hora)
        ? current.horarios
        : [...current.horarios, hora].sort(),
    }));
    setHorarioNuevo('');
  };

  const agregarImagenUrl = () => {
    const url = imagenNueva.trim();
    if (!/^(https?:\/\/|\/uploads\/)/i.test(url)) {
      setError('La imagen debe ser una URL http(s) o una ruta /uploads/....');
      return;
    }

    setError('');
    setForm((current) => ({
      ...current,
      imagenes: current.imagenes.includes(url)
        ? current.imagenes
        : [...current.imagenes, url],
      imagenPrincipal: current.imagenPrincipal || url,
    }));
    setImagenNueva('');
  };

  const subirArchivos = async (event) => {
    const archivos = Array.from(event.target.files ?? []);
    if (archivos.length === 0) return;

    if (!isEditing) {
      setNotice('Guarda el destino primero para poder subir archivos de imagen.');
      event.target.value = '';
      return;
    }

    setSubiendo(true);
    setError('');
    setNotice('');

    try {
      const { data } = await destinosApi.subirImagenes(destino.id, archivos);

      if (data?.soportado === false) {
        setNotice(data.mensaje);
      } else {
        const imagenes = (data.imagenes ?? []).filter(Boolean);
        setForm((current) => ({
          ...current,
          imagenes,
          imagenPrincipal: data.imagenPrincipal || imagenes[0] || current.imagenPrincipal,
        }));
        setNotice(`${archivos.length} imagen(es) subidas correctamente.`);
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'No fue posible subir las imágenes.'));
    } finally {
      setSubiendo(false);
      event.target.value = '';
    }
  };

  const buscarLugares = async (event) => {
    event.preventDefault();
    const consulta = busquedaLugar.trim();
    if (consulta.length < 3) {
      setError('Escribe al menos 3 caracteres para buscar un lugar.');
      return;
    }

    setBuscando(true);
    setError('');

    try {
      const respuesta = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=mx&accept-language=es&q=${encodeURIComponent(
          consulta
        )}`
      );
      if (!respuesta.ok) throw new Error('No se pudo consultar Nominatim');
      setResultados(await respuesta.json());
    } catch {
      setError('No fue posible buscar el lugar. Revisa tu conexión e inténtalo otra vez.');
    } finally {
      setBuscando(false);
    }
  };

  const seleccionarLugar = (lugar) => {
    const direccion = lugar.address ?? {};
    setForm((current) => ({
      ...current,
      latitud: Number(lugar.lat).toFixed(6),
      longitud: Number(lugar.lon).toFixed(6),
      estadoMexico:
        direccion.state || direccion.region || current.estadoMexico,
      ciudadMunicipio:
        direccion.city ||
        direccion.town ||
        direccion.village ||
        direccion.municipality ||
        current.ciudadMunicipio,
    }));
    setResultados([]);
    setBusquedaLugar('');
    setNotice('Ubicación aplicada al formulario.');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.horarios.length === 0) {
      setError('Agrega al menos un horario operativo.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        ...form,
        imagenPrincipal: form.imagenPrincipal || form.imagenes[0] || '',
      };
      const response = isEditing
        ? await destinosApi.actualizar(destino.id, payload)
        : await destinosApi.crear(payload);

      onSaved?.(response.data, isEditing);
      onClose?.();
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'No fue posible guardar el destino. Verifica los datos.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar destino' : 'Nuevo destino'}
      description="Gestiona la experiencia, la ubicación real, los horarios y las imágenes del destino."
      size="xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button
            type="submit"
            form="destino-form"
            className="btn-primary"
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isEditing ? 'Guardar cambios' : 'Crear destino'}
          </button>
        </>
      }
    >
      <form id="destino-form" onSubmit={handleSubmit} className="space-y-5">
        {error && <Alert type="error">{error}</Alert>}
        {notice && <Alert type="info">{notice}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nombre" className="label">
              Nombre del destino
            </label>
            <input
              id="nombre"
              name="nombre"
              className="input"
              value={form.nombre}
              onChange={handleChange}
              maxLength={150}
              placeholder="Ej. Chichén Itzá"
              required
            />
          </div>

          <div>
            <label htmlFor="categoria" className="label">
              Categoría
            </label>
            <input
              id="categoria"
              name="categoria"
              className="input"
              value={form.categoria}
              onChange={handleChange}
              maxLength={100}
              placeholder="Arqueología, Playas, Naturaleza..."
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="estadoMexico" className="label">
              Estado de México
            </label>
            <input
              id="estadoMexico"
              name="estadoMexico"
              className="input"
              value={form.estadoMexico}
              onChange={handleChange}
              maxLength={80}
              placeholder="Yucatán"
              required
            />
          </div>

          <div>
            <label htmlFor="ciudadMunicipio" className="label">
              Ciudad o municipio
            </label>
            <input
              id="ciudadMunicipio"
              name="ciudadMunicipio"
              className="input"
              value={form.ciudadMunicipio}
              onChange={handleChange}
              maxLength={120}
              placeholder="Valladolid"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="descripcion" className="label">
            Descripción
          </label>
          <textarea
            id="descripcion"
            name="descripcion"
            className="input min-h-[90px] resize-y"
            value={form.descripcion}
            onChange={handleChange}
            maxLength={2000}
            placeholder="Describe los atractivos del destino..."
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="descripcionExperiencia" className="label">
              Descripción breve de la experiencia
            </label>
            <textarea
              id="descripcionExperiencia"
              name="descripcionExperiencia"
              className="input min-h-[90px] resize-y"
              value={form.descripcionExperiencia}
              onChange={handleChange}
              maxLength={500}
              placeholder="Ej. Paseo en lancha por la laguna con parada para nadar"
              required
            />
            <p className="mt-1 text-xs text-slate-400">
              Lo que el visitante hará durante la reserva (máximo 500 caracteres).
            </p>
          </div>

          <div>
            <label htmlFor="duracionMinutos" className="label">
              Duración de la experiencia (minutos)
            </label>
            <input
              id="duracionMinutos"
              name="duracionMinutos"
              type="number"
              className="input"
              min={15}
              max={1440}
              step={15}
              value={form.duracionMinutos}
              onChange={handleChange}
              placeholder="180"
              required
            />
            <p className="mt-1 text-xs text-slate-400">
              Entre 15 minutos y 24 horas. Se usa para detectar horarios que se traslapan.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
            <MapPin className="h-4 w-4 text-brand-600" /> Ubicación real en México
          </p>

          <div className="flex gap-2">
            <input
              className="input"
              placeholder="Buscar ciudad o sitio en México..."
              value={busquedaLugar}
              onChange={(event) => setBusquedaLugar(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  buscarLugares(event);
                }
              }}
            />
            <button
              type="button"
              onClick={buscarLugares}
              className="btn-secondary"
              disabled={buscando}
            >
              {buscando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Buscar
            </button>
          </div>

          {resultados.length > 0 && (
            <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-white">
              {resultados.map((lugar) => (
                <button
                  key={lugar.place_id}
                  type="button"
                  onClick={() => seleccionarLugar(lugar)}
                  className="block w-full px-3 py-2 text-left text-sm transition hover:bg-brand-50"
                >
                  <span className="font-semibold text-slate-800">{lugar.display_name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-3">
            <MapaLeaflet
              latitud={form.latitud}
              longitud={form.longitud}
              titulo="Haz clic en el mapa para ajustar la ubicación"
              altura="h-56"
              onPick={(latitud, longitud) =>
                setForm((current) => ({
                  ...current,
                  latitud: latitud.toFixed(6),
                  longitud: longitud.toFixed(6),
                }))
              }
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="latitud" className="label">
                Latitud
              </label>
              <input
                id="latitud"
                name="latitud"
                type="number"
                step="any"
                min="14.5"
                max="32.8"
                className="input"
                value={form.latitud}
                onChange={handleChange}
                placeholder="20.6829"
                required
              />
            </div>
            <div>
              <label htmlFor="longitud" className="label">
                Longitud
              </label>
              <input
                id="longitud"
                name="longitud"
                type="number"
                step="any"
                min="-118.5"
                max="-86.5"
                className="input"
                value={form.longitud}
                onChange={handleChange}
                placeholder="-88.5678"
                required
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <p className="mb-3 text-sm font-bold text-slate-800">Horarios operativos</p>

          <div className="flex gap-2">
            <input
              className="input"
              placeholder="10:30"
              value={horarioNuevo}
              onChange={(event) => setHorarioNuevo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  agregarHorario();
                }
              }}
            />
            <button type="button" onClick={agregarHorario} className="btn-secondary">
              <Plus className="h-4 w-4" /> Agregar
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {form.horarios.length === 0 ? (
              <span className="text-xs text-slate-400">Sin horarios registrados.</span>
            ) : (
              form.horarios.map((horario) => (
                <span
                  key={horario}
                  className="badge bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"
                >
                  {horario}
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        horarios: current.horarios.filter((item) => item !== horario),
                      }))
                    }
                    className="rounded-full p-0.5 hover:bg-rose-100 hover:text-rose-600"
                    aria-label={`Quitar horario ${horario}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
            <ImagePlus className="h-4 w-4 text-brand-600" /> Imágenes del destino
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input"
              placeholder="https://... o /uploads/destinos/foto.jpg"
              value={imagenNueva}
              onChange={(event) => setImagenNueva(event.target.value)}
            />
            <button type="button" onClick={agregarImagenUrl} className="btn-secondary">
              <Plus className="h-4 w-4" /> Agregar URL
            </button>
          </div>

          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-white px-4 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
            {subiendo ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            {subiendo ? 'Subiendo imágenes...' : 'Subir archivos (jpg, png, webp)'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={subirArchivos}
            />
          </label>
          {!isEditing && (
            <p className="mt-1 text-xs text-slate-400">
              Guarda el destino para habilitar la subida de archivos.
            </p>
          )}

          {form.imagenes.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {form.imagenes.map((imagen, indice) => (
                <div key={`${imagen}-${indice}`} className="relative">
                  <img
                    src={imagen}
                    alt={`Imagen ${indice + 1}`}
                    className="h-20 w-full rounded-lg object-cover"
                  />
                  <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          imagenPrincipal: imagen,
                        }))
                      }
                      className={`rounded-md p-1 ${
                        form.imagenPrincipal === imagen
                          ? 'bg-amber-400 text-white'
                          : 'bg-white/90 text-slate-500'
                      }`}
                      title="Marcar como principal"
                    >
                      <Star className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          imagenes: current.imagenes.filter((_, i) => i !== indice),
                          imagenPrincipal:
                            current.imagenPrincipal === imagen
                              ? current.imagenes.find((_, i) => i !== indice) ?? ''
                              : current.imagenPrincipal,
                        }))
                      }
                      className="rounded-md bg-white/90 p-1 text-slate-500 hover:text-rose-600"
                      title="Quitar imagen"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="precioPorPersona" className="label">
              Precio por persona (MXN)
            </label>
            <input
              id="precioPorPersona"
              name="precioPorPersona"
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              value={form.precioPorPersona}
              onChange={handleChange}
              placeholder="850.00"
              required
            />
          </div>

          <div>
            <label htmlFor="capacidadPorHorario" className="label">
              Capacidad por horario
            </label>
            <input
              id="capacidadPorHorario"
              name="capacidadPorHorario"
              type="number"
              min="1"
              className="input"
              value={form.capacidadPorHorario}
              onChange={handleChange}
              placeholder="30"
              required
            />
          </div>

          <label className="flex items-end gap-2 pb-2.5 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              name="activo"
              checked={form.activo}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-200"
            />
            Destino activo
          </label>
        </div>
      </form>
    </Modal>
  );
}
