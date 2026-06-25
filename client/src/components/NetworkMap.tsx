import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import type { Alert, Facility } from '../types';
import { facilityMeta } from '../lib/format';

function bloodTotal(f: Facility) {
  return Object.values(f.inventory.blood).reduce((a, b) => a + b, 0);
}

export default function NetworkMap({
  facilities, alerts, height = 420
}: {
  facilities: Facility[];
  alerts: Alert[];
  height?: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10" style={{ height }}>
      <MapContainer
        center={[22.9734, 78.6569]}
        zoom={5}
        scrollWheelZoom
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution="&copy; OpenStreetMap &copy; CARTO"
        />

        {facilities.map((f) => {
          const meta = facilityMeta[f.type];
          return (
            <CircleMarker
              key={f.id}
              center={[f.lat, f.lng]}
              radius={7}
              pathOptions={{ color: meta.color, fillColor: meta.color, fillOpacity: 0.65, weight: 2 }}
            >
              <Tooltip direction="top" offset={[0, -6]}>{f.name}</Tooltip>
              <Popup>
                <div className="space-y-1">
                  <p className="font-semibold" style={{ color: meta.color }}>
                    {meta.emoji} {f.name}
                  </p>
                  <p className="text-xs opacity-80">{meta.label} · {f.city}</p>
                  <div className="mt-1 grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div><b>{bloodTotal(f)}</b><br />blood</div>
                    <div><b>{f.inventory.beds.icu}</b><br />ICU</div>
                    <div><b>{f.inventory.oxygen.cylinders}</b><br />O₂</div>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {alerts.filter((a) => !a.resolved).slice(0, 12).map((a) => (
          <CircleMarker
            key={a.id}
            center={[a.lat, a.lng]}
            radius={13}
            pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15, weight: 2 }}
          >
            <Tooltip direction="top">{a.type} — {a.city}</Tooltip>
            <Popup>
              <div className="space-y-1">
                <p className="font-semibold text-red-400">🚨 {a.type}</p>
                <p className="text-xs opacity-80">{a.message}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
