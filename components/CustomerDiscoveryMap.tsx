'use client';
import { LocateFixed, Navigation, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getCurrentLocation } from '@/lib/current-location';
import type { Customer } from './CustomersScreen';

export function CustomerDiscoveryMap({ customers, onSelect, onNearby, nearbyActive, onClearNearby, nearbyRadius, nearbyCenter, onRadiusChange }: { customers: Customer[]; onSelect: (customer: Customer) => void; onNearby: (point: { lat: number; lng: number }) => void; nearbyActive: boolean; nearbyRadius: number; nearbyCenter: { lat: number; lng: number } | null; onRadiusChange: (radius: number) => void; onClearNearby: () => void }) {
  const distanceLabel = nearbyRadius < 1000 ? `${nearbyRadius} m` : `${nearbyRadius / 1000} km`;
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const locate = async () => {
    setLocationError('');
    if (!navigator.geolocation) { setLocationError('Location is not supported by this browser.'); return; }
    setLocating(true);
    try {
      const { coords } = await getCurrentLocation(navigator.geolocation);
      frame.current?.contentWindow?.postMessage({ type: 'customer-current-location', lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }, window.location.origin);
      if (nearbyActive) onNearby({ lat: coords.latitude, lng: coords.longitude });
    } catch (error) {
      setLocationError((error as { code?: number }).code === 1 ? 'Allow location access in your browser, then try again.' : 'Could not get your location. Please try again.');
    } finally { setLocating(false); }
  };
  const frame = useRef<HTMLIFrameElement>(null);
  const sync = () => frame.current?.contentWindow?.postMessage({ type: 'customer-pins', nearbyCenter, nearbyRadius, customers: customers.filter((c) => c.coordinates).map((c) => ({ id: `${c.id}:${c.selectedShippingAddress?.id || 'primary'}`, name: `${c.name}${c.selectedShippingAddress?.label ? ` · ${c.selectedShippingAddress.label}` : ''}`, ...c.coordinates })) }, window.location.origin);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'customer-map-ready') sync();
      if (event.data?.type === 'customer-map-center' && Number.isFinite(event.data.lat) && Number.isFinite(event.data.lng)) onNearby({ lat: event.data.lat, lng: event.data.lng });
      if (event.data?.type === 'customer-selected') {
        const customer = customers.find((c) => `${c.id}:${c.selectedShippingAddress?.id || 'primary'}` === event.data.id);
        if (customer) onSelect(customer);
      }
    };
    window.addEventListener('message', receive);
    sync();
    return () => window.removeEventListener('message', receive);
  });
  return <div className="se-discovery-map"><button type="button" className="se-current-location" aria-label="Use current location" title="Use current location" disabled={locating} onClick={locate}>{locating ? <LoaderCircle size={20} className="se-location-spinner" aria-hidden="true" /> : <Navigation size={20} aria-hidden="true" />}</button>{locationError && <p className="se-location-error" role="alert">{locationError}</p>}<div className="se-map-actions"><button
    type="button"
    className="se-nearby-toggle"
    role="switch"
    aria-checked={nearbyActive}
    aria-label={`Nearby customers within ${distanceLabel}`}
    onClick={() => {
      if (nearbyActive) onClearNearby();
      else frame.current?.contentWindow?.postMessage({ type: 'get-customer-map-center' }, window.location.origin);
    }}
  ><LocateFixed size={17} aria-hidden="true" /><span>Nearby <small>{distanceLabel}</small></span><span className="se-nearby-switch-track" aria-hidden="true"><span /></span></button>{nearbyActive && <div className="se-nearby-scale"><label htmlFor="se-nearby-radius">Search radius <strong>{distanceLabel}</strong></label><input id="se-nearby-radius" type="range" min={500} max={10000} step={500} value={nearbyRadius} onChange={(event) => onRadiusChange(Number(event.target.value))} aria-valuetext={distanceLabel} /><div><span>500 m</span><span>10 km</span></div></div>}</div><iframe ref={frame} src="/customer-discovery-map.html" title="Customer locations" onLoad={sync} /><p className="se-map-caption">{customers.length ? 'Tap a shipping location to open a customer' : 'No customers here. Move the map or clear filters.'}</p></div>;
}
