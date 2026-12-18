import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function makeMarkerIcon(color, name) {
  const safeName = (name || 'Engineer').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="position: relative; width: 24px; height: 24px;">
        <div style="position: absolute; top: 0; left: 0; width: 24px; height: 24px; border-radius: 50%; background: ${color}; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.4);"></div>
        <div style="position: absolute; top: -26px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.9); color: #fff; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.3); pointer-events: none;">
          ${safeName}
        </div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

const STATUS_COLORS = {
  active: '#f59e0b',
  available: '#10b981',
  offline: '#94a3b8',
};

export default function MapView({ engineers = [], height = '600px', defaultCenter = [5.6037, -0.1870], focusedTechId = null }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const map = L.map(mapRef.current, { center: defaultCenter, zoom: 12, zoomControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors', maxZoom: 19,
    }).addTo(map);
    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentIds = new Set(engineers.map((e) => e.technician_id));
    Object.keys(markersRef.current).forEach((tid) => {
      if (!currentIds.has(tid)) {
        map.removeLayer(markersRef.current[tid]);
        delete markersRef.current[tid];
      }
    });

    engineers.forEach((eng) => {
      const isOffline = eng.last_ping_at ? Date.now() - new Date(eng.last_ping_at).getTime() > 3 * 60 * 1000 : true;
      let color = STATUS_COLORS.available;
      if (isOffline) color = STATUS_COLORS.offline;
      else if (eng.ticket) color = STATUS_COLORS.active;

      const icon = makeMarkerIcon(color, eng.name || 'Engineer');
      const popupHtml = `
        <div style="min-width: 200px; font-family: sans-serif;">
          <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px;">${eng.name || 'Engineer'}</div>
          <div style="color: #64748b; font-size: 12px; margin-bottom: 8px;">${eng.email || ''}</div>
          ${eng.ticket ? `<div style="font-size: 12px; margin-bottom: 4px;"> ${eng.ticket.title}</div>` : '<div style="font-size: 12px; color: #94a3b8;">No active ticket</div>'}
          <div style="font-size: 11px; color: #94a3b8; margin-top: 6px;">${isOffline ? ' Offline' : eng.ticket ? '🟢 On job' : '🟢 Available'}</div>
          <div style="font-size: 10px; color: #cbd5e1; margin-top: 4px;">Last ping: ${eng.last_ping_at ? new Date(eng.last_ping_at).toLocaleTimeString() : 'never'}</div>
        </div>
      `;

      if (markersRef.current[eng.technician_id]) {
        const marker = markersRef.current[eng.technician_id];
        marker.setLatLng([eng.lat, eng.lng]);
        marker.setIcon(icon);
        marker.setPopupContent(popupHtml);
      } else {
        const marker = L.marker([eng.lat, eng.lng], { icon }).addTo(map).bindPopup(popupHtml);
        markersRef.current[eng.technician_id] = marker;
      }
    });

    if (engineers.length > 0 && !focusedTechId) {
      const bounds = L.latLngBounds(engineers.map((e) => [e.lat, e.lng]));
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
    }
  }, [engineers, focusedTechId]);

  // Focus on a specific engineer when clicked from the panel
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusedTechId) return;
    const eng = engineers.find((e) => e.technician_id === focusedTechId);
    if (!eng) return;
    map.setView([eng.lat, eng.lng], 15, { animate: true });
    const marker = markersRef.current[focusedTechId];
    if (marker) marker.openPopup();
  }, [focusedTechId, engineers]);

  return <div ref={mapRef} style={{ height, width: '100%', borderRadius: '12px', overflow: 'hidden' }} />;
}