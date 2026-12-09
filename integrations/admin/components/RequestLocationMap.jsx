import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function point(values) {
  if ([values?.latitude, values?.longitude].some(value => value == null || String(value).trim() === '')) return null;
  const lat = Number(values.latitude), lng = Number(values.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}
const icon = color => L.divIcon({
  className: '',
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M16 40S2 25 2 16a14 14 0 0 1 28 0c0 9-14 24-14 24Z" fill="${color}" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="white"/></svg>`,
  iconSize: [32, 42], iconAnchor: [16, 40], popupAnchor: [0, -36],
});
export default function RequestLocationMap({ previous, changes, editable = false, onChange }) {
  const node = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const oldPin = point(previous), newPin = point(changes);
  const oldLat = oldPin?.[0], oldLng = oldPin?.[1], newLat = newPin?.[0], newLng = newPin?.[1];
  useEffect(() => {
    const oldPoint = oldLat === undefined ? null : [oldLat, oldLng];
    const newPoint = newLat === undefined ? null : [newLat, newLng];
    const points = [oldPoint, newPoint].filter(Boolean);
    if (!points.length || !node.current) return;
    const map = L.map(node.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
    }).addTo(map);
    const addPin = (position, label, color, direction) => {
      if (!position) return;
      const popup = document.createElement('div');
      popup.textContent = `${label}: ${position[0].toFixed(6)}, ${position[1].toFixed(6)}`;
      const marker = L.marker(position, { icon: icon(color), title: label, alt: label, draggable: editable && direction === 'right' })
        .addTo(map).bindTooltip(label, { permanent: true, direction, offset: [direction === 'left' ? -12 : 12, -25] }).bindPopup(popup);
      if (editable && direction === 'right') marker.on('dragend', () => {
        const point = marker.getLatLng();
        onChangeRef.current?.({ lat: point.lat, lng: point.lng });
      });
    };
    addPin(oldPoint, 'Old location', '#64748b', 'left');
    addPin(newPoint, 'Requested location', '#b49a00', 'right');
    if (editable && newPoint) map.on('click', event => onChangeRef.current?.({ lat: event.latlng.lat, lng: event.latlng.lng }));
    if (oldPoint && newPoint) L.polyline([oldPoint, newPoint], { color: '#b49a00', weight: 2, dashArray: '6 6' }).addTo(map);
    const fit = () => { map.invalidateSize(); map.fitBounds(L.latLngBounds(points), { padding: [100, 65], maxZoom: 17 }); };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node.current);
    return () => { observer.disconnect(); map.remove(); };
  }, [oldLat, oldLng, newLat, newLng, editable]);
  if (!oldPin && !newPin) return null;
  return <section style={{ marginTop: 20 }} aria-label="Compare old and requested map locations">
    <TypographyLegend />
    {editable && <p>Drag the gold pin or click the map to adjust the location before approval.</p>}
    <div ref={node} style={{ height: 'clamp(360px, 55vh, 620px)', width: '100%', borderRadius: 12, overflow: 'hidden' }} />
    {!oldPin && <p>Old location was not recorded. Only the requested pin is shown.</p>}
    {oldPin && newPin && <p style={{ color: '#686868', marginTop: 8 }}>Pin moved {Math.round(L.latLng(oldPin).distanceTo(L.latLng(newPin))).toLocaleString()} m from the old location.</p>}
  </section>;
}
function TypographyLegend() {
  return <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 10, fontWeight: 600 }}>
    <span style={{ color: '#64748b' }}>Old location</span>
    <span style={{ color: '#8b7700' }}>Requested location</span>
  </div>;
}
