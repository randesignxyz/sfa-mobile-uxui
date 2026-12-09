'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import { useEffect, useId, useRef, useState } from 'react';
import { getCurrentLocation } from '@/lib/current-location';
import { LocateFixed, MapPin, CheckCircle2, LoaderCircle } from 'lucide-react';

export type CustomerLocation = { lat: number; lng: number };

export function CustomerLocationPicker({
  value,
  onChange,
  address,
  onAddressChange,
  compact = false,
  hideAddressField = false,
  lookupAddress = true,
  onAddressLookupChange,
  showResolvedAddress = false,
  onAddressDetailsChange,
}: {
  value: CustomerLocation | null;
  onChange: (point: CustomerLocation) => void;
  address?: string;
  compact?: boolean;
  hideAddressField?: boolean;
  lookupAddress?: boolean;
  onAddressLookupChange?: (busy: boolean) => void;
  showResolvedAddress?: boolean;
  onAddressDetailsChange?: (
    details: Partial<
      Record<
        | 'province'
        | 'district'
        | 'commune'
        | 'village'
        | 'house'
        | 'streetNo'
        | 'streetName',
        string
      >
    >,
  ) => void;
  onAddressChange?: (address: string) => void;
}) {
  const { t } = useCustomerLanguage();
  const addressId = useId();
  const [addressStatus, setAddressStatus] = useState('');
  const addressRevision = useRef(0);
  const addressCallback = useRef(onAddressChange);
  const detailsCallback = useRef(onAddressDetailsChange);
  useEffect(() => {
    detailsCallback.current = onAddressDetailsChange;
  }, [onAddressDetailsChange]);
  useEffect(() => {
    addressCallback.current = onAddressChange;
  }, [onAddressChange]);
  const lookupCallback = useRef(onAddressLookupChange);
  useEffect(() => {
    lookupCallback.current = onAddressLookupChange;
  }, [onAddressLookupChange]);
  const latitude = value?.lat;
  const longitude = value?.lng;
  const addressEnabled = lookupAddress && Boolean(onAddressChange);
  useEffect(() => {
    if (!addressEnabled || latitude === undefined || longitude === undefined)
      return;
    lookupCallback.current?.(true);
    setAddressStatus('Finding address…');
    const controller = new AbortController();
    const revision = addressRevision.current;
    const timer = window.setTimeout(async () => {
      setAddressStatus('Finding address…');
      try {
        const response = await fetch('/api/location/address', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: latitude, lng: longitude }),
          signal: controller.signal,
        });
        const result = (await response.json()) as {
          address?: string;
          details?: Parameters<NonNullable<typeof onAddressDetailsChange>>[0];
          error?: string;
        };
        if (controller.signal.aborted || revision !== addressRevision.current)
          return;
        if (!response.ok || !result.address) throw new Error(result.error);
        addressCallback.current?.(result.address);
        if (result.details) detailsCallback.current?.(result.details);
        setAddressStatus('Address updated from the selected pin.');
      } catch {
        if (!controller.signal.aborted && revision === addressRevision.current)
          setAddressStatus(
            'Address unavailable. The selected coordinates will be used.',
          );
      } finally {
        if (!controller.signal.aborted) lookupCallback.current?.(false);
      }
    }, 1100);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      lookupCallback.current?.(false);
    };
  }, [latitude, longitude, addressEnabled]);
  const frame = useRef<HTMLIFrameElement>(null);
  const latestChange = useRef(onChange);
  useEffect(() => {
    latestChange.current = onChange;
  }, [onChange]);
  const [status, setStatus] = useState('Finding your current location…');
  const [locating, setLocating] = useState(false);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const requestId = useRef(0);
  const locate = async () => {
    const id = ++requestId.current;
    if (!navigator.geolocation) {
      setLocating(false);
      setStatus(
        'Location is unavailable. Tap the map to choose your location.',
      );
      return;
    }
    setLocating(true);
    setStatus('Finding your current location…');
    if (!window.isSecureContext) {
      setLocating(false);
      setStatus(
        'Current location needs HTTPS or localhost. You can still choose a pin on the map.',
      );
      return;
    }
    try {
      const position = await getCurrentLocation(navigator.geolocation);
      if (id !== requestId.current) return;
      const point = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      // Send immediately as well as through the state effect, including identical fixes.
      frame.current?.contentWindow?.postMessage(
        { type: 'set-location', ...point },
        window.location.origin,
      );
      latestChange.current(point);
      setStatus('Current location selected. Tap the map to adjust the pin.');
    } catch (error) {
      if (id !== requestId.current) return;
      const code = (error as { code?: number })?.code;
      setStatus(
        code === 1
          ? 'Location access is blocked. Enable location for this site in browser settings, then try again, or choose a pin on the map.'
          : code === 3
            ? 'Location took too long. Try again, or tap the map to select your location.'
            : 'Could not find your location. Check device location services and try again, or select a pin on the map.',
      );
    } finally {
      if (id === requestId.current) setLocating(false);
    }
  };
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== frame.current?.contentWindow
      )
        return;
      if (event.data?.type === 'location-map-ready') setReady(true);
      if (event.data?.type === 'location-map-error') setMapError(true);
      if (event.data?.type === 'location-picked') {
        const { lat, lng } = event.data;
        if (
          !Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          Math.abs(lat) > 90 ||
          Math.abs(lng) > 180
        )
          return;
        requestId.current++;
        setLocating(false);
        latestChange.current({ lat, lng });
        setStatus('Location selected. Tap the map or drag the pin to adjust.');
      }
    };
    const pendingRequest = requestId;
    window.addEventListener('message', receive);
    frame.current?.contentWindow?.postMessage(
      { type: 'map-connect' },
      window.location.origin,
    );
    return () => {
      pendingRequest.current++;
      window.removeEventListener('message', receive);
    };
  }, []);
  useEffect(() => {
    if (value)
      frame.current?.contentWindow?.postMessage(
        { type: 'set-location', ...value },
        window.location.origin,
      );
  }, [ready, value]);
  return (
    <fieldset
      className={`customer-location-picker ${compact ? 'is-compact' : ''}`}
    >
      <legend>{t('Location')}</legend>
      {!compact && (
        <div className="customer-location-heading">
          <span>
            <MapPin size={16} aria-hidden="true" />{' '}
            {t('Delivery location')}{' '}
          </span>
          {value && (
            <span className="customer-location-selected">
              <CheckCircle2 size={13} aria-hidden="true" /> {t('Selected')}{' '}
            </span>
          )}
        </div>
      )}
      <div className="customer-location-map">
        <iframe
          ref={frame}
          src="/location-picker.html"
          onLoad={() => {
            // The iframe may load before the React message listener is installed.
            frame.current?.contentWindow?.postMessage(
              { type: 'map-connect' },
              window.location.origin,
            );
            if (value)
              frame.current?.contentWindow?.postMessage(
                { type: 'set-location', ...value },
                window.location.origin,
              );
            else void locate();
          }}
          title={t('Choose your location on the map')}
        />
        <button
          type="button"
          className="customer-locate-button"
          onClick={() => {
            void locate();
          }}
          disabled={locating}
          aria-label={
            locating ? t('Finding current location') : t('Use current location')
          }
          title={
            locating
              ? t('Finding current location…')
              : t('Use current location')
          }
          aria-busy={locating}
        >
          {locating ? (
            <LoaderCircle
              size={18}
              className="location-locating-spinner"
              aria-hidden="true"
            />
          ) : (
            <LocateFixed size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      {(!compact ||
        !value ||
        locating ||
        /blocked|unavailable|could|long|needs/i.test(status)) && (
        <p className="customer-location-status" aria-live="polite">
          {t(status)}
        </p>
      )}
      {mapError && (
        <p role="alert">
          {t(
            'The map could not load. Check your connection and reload this page.',
          )}{' '}
        </p>
      )}
      {onAddressChange && hideAddressField && showResolvedAddress && (
        <div className="customer-location-resolved-address">
          <small>{t('Selected address')}</small>
          <p>
            {address ||
              (value
                ? `${value.lat.toFixed(6)}, ${value.lng.toFixed(6)}`
                : t('Choose a map location to find the address.'))}
          </p>
          {addressStatus && (
            <small aria-live="polite">{t(addressStatus)}</small>
          )}
        </div>
      )}
      {onAddressChange && !hideAddressField && (
        <div className="customer-location-address">
          <label htmlFor={addressId}>{t('Full address')}</label>
          <textarea
            id={addressId}
            required
            autoComplete="street-address"
            value={address || ''}
            maxLength={500}
            placeholder="No 1, Street 598, Sk. …, Kh. …, Phnom Penh"
            onChange={(event) => {
              addressRevision.current++;
              onAddressChange(event.target.value);
              setAddressStatus('Address edited.');
            }}
          />
          {(!compact || /Finding|unavailable/i.test(addressStatus)) && (
            <p aria-live="polite">
              {t(addressStatus || 'Choose a map location to find the address.')}
            </p>
          )}
        </div>
      )}
      {value && (
        <p
          className="customer-location-coordinates"
          aria-live="polite"
          aria-atomic="true"
        >
          {t('Latitude')}: {value.lat.toFixed(6)} · {t('Longitude')}:{' '}
          {value.lng.toFixed(6)}
        </p>
      )}
    </fieldset>
  );
}
