import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';

const CENTRO_MEXICO = [23.6345, -102.5528];

function coordenadaValida(valor, minimo, maximo) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= minimo && numero <= maximo;
}

function CentrarMapa({ posicion }) {
  const mapa = useMap();

  useEffect(() => {
    mapa.flyTo(posicion, Math.max(mapa.getZoom(), 5), { duration: 0.6 });
  }, [mapa, posicion[0], posicion[1]]);

  return null;
}

function CapturarClic({ onPick }) {
  useMapEvents({
    click(evento) {
      onPick?.(evento.latlng.lat, evento.latlng.lng);
    },
  });
  return null;
}

export default function MapaLeaflet({
  latitud,
  longitud,
  onPick,
  titulo = 'Ubicación del destino',
  altura = 'h-64',
}) {
  const lat = coordenadaValida(latitud, -90, 90) ? Number(latitud) : CENTRO_MEXICO[0];
  const lon = coordenadaValida(longitud, -180, 180) ? Number(longitud) : CENTRO_MEXICO[1];
  const posicion = useMemo(() => [lat, lon], [lat, lon]);

  const icono = useMemo(
    () =>
      L.divIcon({
        className: 'geotour-pin-wrapper',
        html: '<div class="geotour-pin"><span>📍</span></div>',
        iconSize: [38, 46],
        iconAnchor: [19, 46],
        popupAnchor: [0, -42],
      }),
    []
  );

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 ${altura}`}>
      <MapContainer
        center={posicion}
        zoom={5}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={posicion} icon={icono}>
          <Popup>{titulo}</Popup>
        </Marker>
        <CentrarMapa posicion={posicion} />
        {onPick && <CapturarClic onPick={onPick} />}
      </MapContainer>
    </div>
  );
}
