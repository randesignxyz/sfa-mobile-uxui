'use client';
import { useId, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, Map, MapPin } from 'lucide-react';
import { Button } from './ui/button';
import { DeviceStatusBar } from './DeviceStatusBar';
import { CustomerLocationPicker } from './CustomerLocationPicker';
import type { Customer } from './CustomersScreen';
import type { ProfileCorrectionDraft } from './CustomerProfileUpdate';
import {
  composeShippingAddress,
  getAddressDetails,
} from '@/lib/shipping-address-details.mjs';
import importedCustomers from '@/lib/demo/se-customers.json';
import additionalCustomers from '@/lib/demo/additional-customers.json';
import './CustomerAddressEditor.css';

const addressCatalog = (
  [...importedCustomers, ...additionalCustomers] as unknown as Customer[]
)
  .flatMap((c) => c.shippingAddresses || [])
  .map(getAddressDetails);
type AddressDetails = {
  label: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  house: string;
  streetNo: string;
  streetName: string;
};
export function CustomerAddressEditor({
  customer,
  addressId,
  draft,
  onBack,
  onSave,
}: {
  customer: Customer;
  addressId?: string;
  draft?: ProfileCorrectionDraft;
  onBack: () => void;
  onSave: (draft: ProfileCorrectionDraft) => void;
}) {
  const id = useId();
  const pinEdited = useRef(false);
  const target =
    customer.shippingAddresses?.find((a) => a.id === addressId) ||
    customer.shippingAddresses?.find((a) => a.isDefault) ||
    customer.shippingAddresses?.[0];
  const sameAddress = draft?.addressId === target?.id;
  const [details, setDetails] = useState<AddressDetails>(
    () =>
      ({
        ...getAddressDetails(target),
        ...(sameAddress ? draft?.addressDetails : {}),
      }) as AddressDetails,
  );
  const [point, setPoint] = useState(
    sameAddress
      ? draft?.location || null
      : target?.coordinates || customer.coordinates || null,
  );
  const [address, setAddress] = useState(
    sameAddress
      ? draft?.values.address || ''
      : target?.address || customer.address || '',
  );
  const [mapOpen, setMapOpen] = useState(!point);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = (key: keyof AddressDetails, value: string) => {
    const next = { ...details, [key]: value };
    if (
      key === 'province' &&
      value.trim() &&
      addressCatalog.some((a) => a.province === value)
    ) {
      if (
        next.district &&
        !addressCatalog.some(
          (a) => a.province === value && a.district === next.district,
        )
      ) {
        next.district = '';
        next.commune = '';
        next.village = '';
      }
    }
    if (
      key === 'district' &&
      value.trim() &&
      addressCatalog.some((a) => a.district === value)
    ) {
      if (
        next.commune &&
        !addressCatalog.some(
          (a) =>
            (!next.province || a.province === next.province) &&
            a.district === value &&
            a.commune === next.commune,
        )
      ) {
        next.commune = '';
        next.village = '';
      }
    }
    if (
      key === 'commune' &&
      value.trim() &&
      addressCatalog.some((a) => a.commune === value)
    ) {
      if (
        next.village &&
        !addressCatalog.some(
          (a) =>
            (!next.province || a.province === next.province) &&
            (!next.district || a.district === next.district) &&
            a.commune === value &&
            a.village === next.village,
        )
      ) {
        next.village = '';
      }
    }
    setDetails(next);
    setError('');
    if (key !== 'label') setAddress(composeShippingAddress(next));
  };
  const options = (key: 'province' | 'district' | 'commune' | 'village') => [
    ...new Set(
      [
        details[key],
        ...addressCatalog
          .filter(
            (a) =>
              key === 'province' ||
              ((!details.province || a.province === details.province) &&
                (key === 'district' ||
                  !details.district ||
                  a.district === details.district) &&
                (key !== 'village' ||
                  !details.commune ||
                  a.commune === details.commune)),
          )
          .map((a) => a[key]),
      ].filter(Boolean),
    ),
  ];
  return (
    <section className="se-shipping-editor">
      <header>
        <DeviceStatusBar time="5:08" />
        <div className="se-shipping-title">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Back to customer profile"
          >
            <ArrowLeft size={25} />
          </Button>
          <h1>Shipping Address</h1>
          <span />
        </div>
      </header>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          if (!point) {
            setError('Choose a location on the map.');
            setMapOpen(true);
            return;
          }
          if (!address.trim()) {
            setError('Choose a pin or enter the address details.');
            return;
          }
          onSave({
            ...draft,
            values: {
              phone: customer.phone,
              ownerEnglish: customer.ownerEnglish || '',
              ownerKhmer: customer.ownerKhmer || '',
              ...draft?.values,
              address,
            },
            location: point,
            addressId: target?.id || '',
            reason: draft?.reason || '',
            addressDetails: details,
          });
        }}
      >
        <div className="se-shipping-body">
          <label className="se-shipping-name">
            <span className="sr-only">Address name</span>
            <input
              placeholder="Address Name"
              value={details.label}
              maxLength={150}
              onChange={(event) => change('label', event.target.value)}
            />
          </label>
          <Button
            variant="ghost"
            type="button"
            className="se-shipping-gps"
            onClick={() => setMapOpen((current) => !current)}
            aria-expanded={mapOpen}
            aria-controls={`${id}-map`}
          >
            <span className="se-shipping-pin">
              <MapPin size={24} />
            </span>
            <span className="se-shipping-gps-copy">
              <strong>GPS Coordinates</strong>
              <small>
                {point
                  ? `${Math.abs(point.lat).toFixed(6)}° ${point.lat < 0 ? 'S' : 'N'}, ${Math.abs(point.lng).toFixed(6)}° ${point.lng < 0 ? 'W' : 'E'}`
                  : 'Choose your location'}
              </small>
            </span>
            <span className="se-shipping-map-icon">
              <Map size={22} />
            </span>
          </Button>
          {mapOpen && (
            <div id={`${id}-map`} className="se-shipping-map">
              <CustomerLocationPicker
                compact
                hideAddressField
                showResolvedAddress
                value={point}
                address={address}
                onAddressLookupChange={setBusy}
                onAddressChange={(next) => {
                  if (pinEdited.current) setAddress(next);
                }}
                onAddressDetailsChange={(found) =>
                  setDetails((current) =>
                    pinEdited.current ? { ...current, ...found } : current,
                  )
                }
                onChange={(next) => {
                  pinEdited.current = true;
                  setPoint(next);
                  setAddress(`${next.lat.toFixed(6)}, ${next.lng.toFixed(6)}`);
                  setDetails((current) => ({
                    ...current,
                    house: '',
                    streetNo: '',
                    streetName: '',
                    village: '',
                  }));
                  setError('');
                }}
              />
            </div>
          )}
          {(['province', 'district', 'commune', 'village'] as const).map(
            (key) => (
              <fieldset className="se-shipping-location-field" key={key}>
                <legend>
                  <label htmlFor={`${id}-${key}`}>
                    {key.charAt(0).toUpperCase() + key.slice(1)}
                  </label>
                </legend>
                <input
                  id={`${id}-${key}`}
                  list={`${id}-${key}-options`}
                  autoComplete="off"
                  placeholder={`Select ${key}`}
                  value={details[key]}
                  maxLength={150}
                  onChange={(event) => change(key, event.target.value)}
                />
                <ChevronDown size={17} aria-hidden="true" />
                <datalist id={`${id}-${key}-options`}>
                  {options(key).map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </fieldset>
            ),
          )}
          <h2>Address (Latin)</h2>
          <div className="se-shipping-street-row">
            <label>
              <span className="sr-only">Home number</span>
              <input
                placeholder="Home #"
                value={details.house}
                maxLength={100}
                onChange={(event) => change('house', event.target.value)}
              />
            </label>
            <label>
              <span className="sr-only">Street number</span>
              <input
                placeholder="Street No"
                value={details.streetNo}
                maxLength={100}
                onChange={(event) => change('streetNo', event.target.value)}
              />
            </label>
          </div>
          <label>
            <span className="sr-only">Street name</span>
            <input
              placeholder="Street Name"
              value={details.streetName}
              maxLength={150}
              onChange={(event) => change('streetName', event.target.value)}
            />
          </label>
          <div className="se-shipping-preview">
            <small>Selected address</small>
            <p>{address || 'Choose a map pin to find the address.'}</p>
          </div>
        </div>
        <footer>
          {error && <p role="alert">{error}</p>}
          <Button variant="default" size="lg" type="submit" disabled={busy}>
            {busy ? 'Finding address…' : 'Save'}
          </Button>
        </footer>
      </form>
    </section>
  );
}
