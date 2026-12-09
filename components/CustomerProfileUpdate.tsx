'use client';

import { useId, useState } from 'react';
import { customerRequest } from '@/lib/customer-api';
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';
import { CustomerLocationPicker } from './CustomerLocationPicker';
import { PhoneNumberInput } from './PhoneNumberInput';
import {
  SE_PROFILE_CORRECTIONS,
  buildProfileCorrections,
  profileCorrectionLabel,
  type CorrectionField,
  type CorrectionValues,
  type ProfileUpdateRequest,
} from '@/lib/customer-profile-update';
import './CustomerProfileUpdate.css';

export type { ProfileUpdateRequest } from '@/lib/customer-profile-update';
export const profileRequestKey = 'sfa-se-profile-update-requests';
const correctionIcons = {
  phone: Phone,
  ownerEnglish: UserRound,
  ownerKhmer: UserRound,
  address: MapPin,
  location: MapPin,
};

export function CustomerProfileUpdate({
  customer,
  pending,
  pendingRequests = [],
  onBack,
  onSubmitted,
  initialField,
  initialFields,
  initialAddressId,
  isModal = false,
}: {
  initialField?: CorrectionField;
  initialFields?: CorrectionField[];
  initialAddressId?: string;
  isModal?: boolean;
  customer: Customer;
  pending: ProfileUpdateRequest | null;
  pendingRequests?: ProfileUpdateRequest[];
  onBack: () => void;
  onSubmitted: (request: ProfileUpdateRequest) => void;
}) {
  const formId = useId();
  const addresses = customer.shippingAddresses || [];
  const initialAddress =
    addresses.find((address) => address.id === initialAddressId) ||
    addresses.find(
      (address) => address.id === customer.selectedShippingAddress?.id,
    ) ||
    addresses.find((address) => address.isDefault) ||
    addresses[0];
  const [addressId, setAddressId] = useState(initialAddress?.id || '');
  const targetAddress = addresses.find((address) => address.id === addressId);
  const current: CorrectionValues = {
    phone: customer.phone,
    ownerEnglish: customer.ownerEnglish || '',
    ownerKhmer: customer.ownerKhmer || '',
    address: targetAddress?.address || customer.address || '',
  };
  const currentLocation = targetAddress
    ? targetAddress.coordinates || null
    : customer.coordinates || null;
  const [values, setValues] = useState<CorrectionValues>(current);
  const [location, setLocation] = useState(currentLocation);
  const fields = initialFields
    ? SE_PROFILE_CORRECTIONS.filter((field) => initialFields.includes(field.id))
    : initialField
    ? SE_PROFILE_CORRECTIONS.filter((field) => field.id === initialField)
    : SE_PROFILE_CORRECTIONS;
  const availableFields = fields.filter(
    ({ id }) =>
      !pendingRequests.some((request) =>
        id === 'address' || id === 'location'
          ? request.shippingAddressId === targetAddress?.id &&
            ['address', 'latitude', 'longitude'].some(
              (key) => key in request.changes,
            )
          : id in request.changes,
      ),
  );
  const selected = availableFields.map((field) => field.id);
  if (selected.includes('address') && !selected.includes('location')) {
    selected.push('location');
  }
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reviewed, setReviewed] = useState<ReturnType<
    typeof buildProfileCorrections
  > | null>(null);
  const proposed = buildProfileCorrections(
    selected,
    current,
    values,
    currentLocation,
    location,
  );
  const changes = pending?.changes || reviewed?.changes || proposed.changes;
  const previous = pending?.previous || reviewed?.previous || proposed.previous;
  const count = Object.keys(changes).length;
  const editsAddress =
    selected.includes('address') || selected.includes('location');
  const hasAddressChanges = 'address' in changes || 'latitude' in changes;
  const changeValue = (key: keyof CorrectionValues, value: string) => {
    setValues((draft) => ({ ...draft, [key]: value }));
    setError('');
  };
  const submit = async () => {
    if (pending || saving || !reviewed) return;
    setError('');
    if (editsAddress && !location) {
      setError('Select a corrected map location.');
      return;
    }
    if (!count || !reason.trim()) {
      setError('Make a correction and add a reason before submitting.');
      return;
    }
    setSaving(true);
    try {
      const request: ProfileUpdateRequest = {
        id: crypto.randomUUID(),
        customerId: customer.id,
        createdAt: new Date().toISOString(),
        status: 'pending',
        ...reviewed,
        reason: reason.trim(),
        ...(hasAddressChanges
          ? {
              shippingAddressId: targetAddress?.id,
              shippingAddressLabel: targetAddress?.label || current.address,
            }
          : {}),
      };
      const result = await customerRequest<{ request: ProfileUpdateRequest }>(
        'profile-updates',
        'POST',
        request,
        'se',
      );
      onSubmitted(result.request);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Could not submit the update request. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className={`se-correction-screen ${isModal ? 'se-correction-modal' : 'prospect-detail-screen'}`}
    >
      {isModal ? (
        <header className="se-correction-modal-header">
          <h2>
            {pending
              ? 'Update request'
              : reviewed
                ? 'Review update'
                : initialFields ? 'Edit profile details' : `Edit ${profileCorrectionLabel(initialField || '').toLowerCase()}`}
          </h2>
          <button type="button" aria-label="Close edit" onClick={onBack}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
      ) : (
        <header className="prospect-detail-header">
          <DeviceStatusBar time="3:09" />
          <div className="prospect-detail-titlebar">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to customer profile"
            >
              <ArrowLeft size={22} />
            </button>
            <h1>{pending ? 'Update request' : reviewed ? 'Review update' : 'Edit profile details'}</h1>
          </div>
        </header>
      )}
      <form
        className="se-profile-update"
        onSubmit={(event) => {
          event.preventDefault();
          if (reviewed) {
            void submit();
            return;
          }
          if (editsAddress && !location) {
            setError('Select a corrected map location.');
            return;
          }
          if (!count || !reason.trim()) {
            setError('Make a correction and add a reason before continuing.');
            return;
          }
          setError('');
          setReviewed(proposed);
        }}
      >
        <div className="se-correction-body">
          {!pending && (
            <ol
              className="se-correction-steps"
              aria-label="Update request steps"
            >
              <li
                aria-current={!reviewed ? 'step' : undefined}
                className={!reviewed ? 'is-active' : 'is-complete'}
              >
                <span>1</span>Edit details
              </li>
              <li
                aria-current={reviewed ? 'step' : undefined}
                className={reviewed ? 'is-active' : ''}
              >
                <span>2</span>Review
              </li>
            </ol>
          )}
          {reviewed && !pending && (
            <p className="se-correction-review-intro" role="status">
              Review your changes and reason before submitting for admin
              verification.
            </p>
          )}
          {pending && (
            <div className="se-correction-pending">
              <Clock3 size={18} aria-hidden="true" />
              <div>
                <strong>Pending review</strong>
                <p>
                  Saved on{' '}
                  {new Date(pending.createdAt).toLocaleDateString('en-GB', {
                    timeZone: 'Asia/Phnom_Penh',
                  })}
                  . Waiting for web admin verification.
                </p>
              </div>
            </div>
          )}

          {pending || reviewed ? (
            <>
              {(pending?.shippingAddressLabel || hasAddressChanges) && (
                <div className="se-correction-address-context">
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    {pending?.shippingAddressLabel ||
                      targetAddress?.label ||
                      current.address}
                  </span>
                </div>
              )}
              <div className="se-correction-review-list">
                {Object.entries(changes).map(([key, value]) => (
                  <section className="se-correction-review-item" key={key}>
                    <h3>{profileCorrectionLabel(key)}</h3>
                    <div>
                      <span className="se-correction-before">
                        <small>Current</small>
                        {previous[key] || 'Not provided'}
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                      <span className="se-correction-after">
                        <small>Requested</small>
                        {value || 'Not provided'}
                      </span>
                    </div>
                  </section>
                ))}
              </div>
              <section className="se-correction-reason-card">
                <h3>Reason for update</h3>
                <p>{pending?.reason || reason.trim()}</p>
              </section>
            </>
          ) : (
            <>
              {editsAddress && addresses.length > 1 && !initialAddressId && (
                <label className="se-correction-address-select">
                  Shipping address to correct
                  <select
                    value={addressId}
                    onChange={(event) => {
                      const address = addresses.find(
                        (item) => item.id === event.target.value,
                      );
                      setAddressId(event.target.value);
                      setValues((draft) => ({
                        ...draft,
                        address: address?.address || customer.address || '',
                      }));
                      setLocation(
                        address
                          ? address.coordinates || null
                          : customer.coordinates || null,
                      );
                      setError('');
                    }}
                  >
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.label || address.address}
                        {address.isDefault ? ' · Default' : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <fieldset className="se-correction-options">
                <legend className="sr-only">Details to correct</legend>
                {availableFields
                  .filter(
                    ({ id }) =>
                      id !== 'location' || !selected.includes('address'),
                  )
                  .map(({ id, label }) => {
                    const Icon = correctionIcons[id];
                    return (
                      <div
                        className="se-correction-option se-correction-form-field"
                        key={id}
                      >
                        <div
                          className="se-correction-editor"
                          id={`${formId}-${id}`}
                        >
                          {id === 'location' || id === 'address' ? (
                            <>
                              <h2 className="se-correction-field-label">
                                <Icon size={16} aria-hidden="true" />
                                {label}
                              </h2>
                              <CustomerLocationPicker
                                compact
                                hideAddressField
                                value={location}
                                onAddressChange={
                                  id === 'address'
                                    ? (address) =>
                                        changeValue('address', address)
                                    : undefined
                                }
                                onChange={(point) => {
                                  setLocation(point);
                                  if (id === 'address') {
                                    changeValue(
                                      'address',
                                      `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`,
                                    );
                                  }
                                  setError('');
                                }}
                              />
                            </>
                          ) : (
                            <label>
                              <span className="se-correction-field-label">
                                <Icon size={16} aria-hidden="true" />
                                {label}
                              </span>
                              {id === 'phone' ? (
                                <PhoneNumberInput
                                  required={
                                    Boolean(initialField) ||
                                    values.phone.trim() !== current.phone.trim()
                                  }
                                  pattern={
                                    initialField ||
                                    values.phone.trim() !== current.phone.trim()
                                      ? '[+0-9 \\(\\)\\-]{8,20}'
                                      : undefined
                                  }
                                  maxLength={20}
                                  value={values.phone}
                                  onValueChange={(value) =>
                                    changeValue('phone', value)
                                  }
                                />
                              ) : (
                                <input
                                  required={
                                    id === 'ownerEnglish' &&
                                    (Boolean(initialField) ||
                                      values.ownerEnglish.trim() !==
                                        current.ownerEnglish.trim())
                                  }
                                  lang={id === 'ownerKhmer' ? 'km' : undefined}
                                  maxLength={150}
                                  value={values[id]}
                                  onChange={(event) =>
                                    changeValue(id, event.target.value)
                                  }
                                />
                              )}
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </fieldset>

              {selected.length > 0 && (
                <label className="se-correction-reason-card">
                  Reason for update{' '}
                  <span className="se-correction-required">Required</span>
                  <textarea
                    required
                    maxLength={1000}
                    value={reason}
                    onChange={(event) => {
                      setReason(event.target.value);
                      setError('');
                    }}
                    placeholder={
                      isModal
                        ? 'Reason for this correction'
                        : 'Reason for these corrections'
                    }
                  />
                </label>
              )}
            </>
          )}
        </div>
        <footer className="se-correction-footer">
          {error && (
            <p className="se-profile-request-error" role="alert">
              {error}
            </p>
          )}
          {pending ? (
            <button
              type="button"
              className="shop-primary se-correction-primary"
              onClick={onBack}
            >
              Back to profile
            </button>
          ) : (
            <>
              {reviewed && (
                <button
                  type="button"
                  className="se-correction-back-edit"
                  disabled={saving}
                  onClick={() => {
                    setReviewed(null);
                    setError('');
                  }}
                >
                  Back to edit
                </button>
              )}
              <button
                type="submit"
                className="shop-primary se-correction-primary"
                disabled={!count || !reason.trim() || saving}
              >
                {saving
                  ? 'Submitting…'
                  : reviewed
                    ? 'Submit request'
                    : 'Review changes'}
              </button>
            </>
          )}
        </footer>
      </form>
    </section>
  );
}
