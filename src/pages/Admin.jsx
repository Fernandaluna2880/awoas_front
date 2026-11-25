import { CalendarCheck, MapPinned } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import AdminDestinos from './AdminDestinos';
import AdminReservas from './AdminReservas';

const pestañas = [
  {
    id: 'destinos',
    label: 'Gestión de destinos',
    icon: MapPinned,
    componente: AdminDestinos,
  },
  {
    id: 'reservas',
    label: 'Operación de reservas',
    icon: CalendarCheck,
    componente: AdminReservas,
  },
];

export default function Admin() {
  const [parametros, setParametros] = useSearchParams();
  const activa = pestañas.find((pestaña) => pestaña.id === parametros.get('tab')) ?? pestañas[0];
  const Contenido = activa.componente;

  return (
    <div>
      <div className="container-page pt-10">
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-100 bg-white p-2 shadow-card">
          {pestañas.map((pestaña) => {
            const Icono = pestaña.icon;
            const seleccionada = pestaña.id === activa.id;

            return (
              <button
                key={pestaña.id}
                type="button"
                onClick={() => setParametros({ tab: pestaña.id }, { replace: true })}
                className={`btn flex-1 ${
                  seleccionada
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icono className="h-4 w-4" /> {pestaña.label}
              </button>
            );
          })}
        </div>
      </div>

      <Contenido />
    </div>
  );
}
