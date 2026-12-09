'use client';

import { useId, useState } from 'react';
import {
  addressRequestKeys,
  buildAddressDetailCorrections,
} from '@/lib/shipping-address-details.mjs';
import { customerRequest } from '@/lib/customer-api';
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  Check,
  MapPin,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';
import { CustomerLocationPicker } from './CustomerLocationPicker';
import { Button } from '@/components/ui/button';
import { PhoneNumberInput } from './PhoneNumberInput';
import {
  SE_PROFILE_CORRECTIONS,
  buildProfileCorrections,
  profileCorrectionLabel,
  type CorrectionField,
  type CorrectionValues,
  type CorrectionLocation,
  type ProfileUpdateRequest,
} from '@/lib/customer-profile-update';
import './CustomerProfileUpdate.css';

export type { ProfileUpdateRequest } from '@/lib/customer-profile-update';
export type ProfileCorrectionDraft = {
  image?: string;
  addressPhotos?: Record<string, string>;
  addressDetails?: Record<string, string>;
  values: CorrectionValues;
  location: CorrectionLocation;
  addressId: string;
  reason: string;
};
export const profileRequestKey = 'sfa-se-profile-update-requests';
const reviewAddressText = (address: string) =>
  /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(address.trim())
    ? 'Map pin selected'
    : address || 'Not provided';
const reviewCoordinateText = (
  lat: string | undefined,
  lng: string | undefined,
) =>
  lat?.trim() &&
  lng?.trim() &&
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng))
    ? `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`
    : 'Not recorded';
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
  draft,
  onSaveDraft,
  startInReview = false,
  collectReasonOnReview = false,
}: {
  initialField?: CorrectionField;
  initialFields?: CorrectionField[];
  initialAddressId?: string;
  isModal?: boolean;
  draft?: ProfileCorrectionDraft;
  onSaveDraft?: (draft: ProfileCorrectionDraft) => void;
  startInReview?: boolean;
  collectReasonOnReview?: boolean;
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
  const [addressId, setAddressId] = useState(
    initialAddressId || draft?.addressId || initialAddress?.id || '',
  );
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
  const [values, setValues] = useState<CorrectionValues>(
    draft?.values || current,
  );
  const [location, setLocation] = useState(draft?.location ?? currentLocation);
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
  if (selected.includes('location') && !selected.includes('address'))
    selected.push('address');
  const [reason, setReason] = useState(draft?.reason || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [addressLookupBusy, setAddressLookupBusy] = useState(false);
  const proposed = buildProfileCorrections(
    selected,
    current,
    values,
    currentLocation,
    location,
  );
  if (draft?.image && draft.image !== customer.image) {
    proposed.changes.image = draft.image;
    proposed.previous.image = customer.image || '';
  }
  for (const [id, image] of Object.entries(draft?.addressPhotos || {})) {
    const address = [
      ...(customer.billingAddresses || []),
      ...(customer.shippingAddresses || []),
    ].find((a) => a.id === id);
    if (address && image !== address.image) {
      proposed.changes[`addressPhoto:${id}`] = image;
      proposed.previous[`addressPhoto:${id}`] = address.image || '';
    }
  }
  if (draft?.addressDetails) {
    const detailChanges = buildAddressDetailCorrections(
      targetAddress,
      draft.addressDetails,
    );
    Object.assign(proposed.changes, detailChanges.changes);
    Object.assign(proposed.previous, detailChanges.previous);
  }
  const [reviewed, setReviewed] = useState<ReturnType<
    typeof buildProfileCorrections
  > | null>(startInReview ? proposed : null);
  const changes = pending?.changes || reviewed?.changes || proposed.changes;
  const previous = pending?.previous || reviewed?.previous || proposed.previous;
  const count = Object.keys(changes).length;
  const editsAddress =
    selected.includes('address') || selected.includes('location');
  const hasAddressChanges =
    'address' in changes ||
    'latitude' in changes ||
    addressRequestKeys.some((key) => key in changes);
  const changeValue = (key: keyof CorrectionValues, value: string) => {
    setValues((draft) => ({ ...draft, [key]: value }));
    setError('');
  };
  const submit = async () => {
    if (pending || saving || addressLookupBusy || !reviewed) return;
    setError('');
    if (hasAddressChanges && !location) {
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
      className={`se-correction-screen ${isModal ? 'se-correction-modal' : 'prospect-detail-screen'} ${reviewed || pending ? 'is-review' : ''}`}
    >
      {isModal ? (
        <header className="se-correction-modal-header">
          {initialField === 'phone' && (
            <span className="se-correction-modal-symbol" aria-hidden="true">
              <Phone size={26} />
            </span>
          )}
          {(initialField !== 'ownerEnglish' || pending || reviewed) && (
            <h2>
              {pending
                ? 'Update request'
                : reviewed
                  ? 'Review update'
                  : initialFields
                    ? 'Edit profile details'
                    : `Edit ${profileCorrectionLabel(initialField || '').toLowerCase()}`}
            </h2>
          )}
          <Button
            variant="ghost"
            size="icon"
            type="button"
            aria-label="Close edit"
            onClick={onBack}
          >
            <X size={20} aria-hidden="true" />
          </Button>
        </header>
      ) : (
        <header className="prospect-detail-header">
          <DeviceStatusBar time="3:09" />
          <div className="prospect-detail-titlebar">
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={onBack}
              aria-label="Back to customer profile"
            >
              <ArrowLeft size={22} />
            </Button>
            <h1>
              {pending
                ? 'Update request'
                : reviewed
                  ? 'Review update'
                  : 'Edit profile details'}
            </h1>
          </div>
        </header>
      )}
      <form
        className="se-profile-update"
        onSubmit={(event) => {
          event.preventDefault();
          if (addressLookupBusy) return;
          if (reviewed) {
            void submit();
            return;
          }
          if (hasAddressChanges && !location) {
            setError('Select a corrected map location.');
            return;
          }
          if (onSaveDraft) {
            onSaveDraft({
              values,
              location,
              addressId,
              reason,
              image: draft?.image,
              addressPhotos: draft?.addressPhotos,
              addressDetails: draft?.addressDetails,
            });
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
          {!pending && !onSaveDraft && (
            <section
              className="se-correction-progress"
              aria-label="Request progress"
            >
              <div className="se-correction-progress-heading">
                <strong>
                  {reviewed ? 'Review your changes' : 'Update your details'}
                </strong>
                <span>Step {reviewed ? 2 : 1} of 2</span>
              </div>
              <div
                className="se-correction-progress-track"
                role="progressbar"
                aria-label="Update request progress"
                aria-valuemin={0}
                aria-valuemax={2}
                aria-valuenow={reviewed ? 2 : 1}
                aria-valuetext={
                  reviewed ? 'Step 2 of 2: Review' : 'Step 1 of 2: Edit details'
                }
              >
                <span className="is-filled" />
                <span className={reviewed ? 'is-filled' : ''} />
              </div>
              <ol
                className="se-correction-steps"
                aria-label="Update request steps"
              >
                <li
                  aria-current={!reviewed ? 'step' : undefined}
                  className={!reviewed ? 'is-active' : 'is-complete'}
                >
                  <span>
                    {reviewed ? <Check size={13} aria-hidden="true" /> : '1'}
                  </span>
                  Edit details
                </li>
                <li
                  aria-current={reviewed ? 'step' : undefined}
                  className={reviewed ? 'is-active' : ''}
                >
                  <span>2</span>Review
                </li>
              </ol>
            </section>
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
              <div className="se-correction-review-list">
                {Object.entries(changes)
                  .filter(
                    ([key]) =>
                      ![
                        'address',
                        'latitude',
                        'longitude',
                        ...addressRequestKeys,
                      ].includes(key),
                  )
                  .map(([key, value]) => (
                    <section
                      className={`se-correction-review-item ${key === 'ownerEnglish' || key === 'ownerKhmer' ? 'is-owner-comparison' : ''}`}
                      key={key}
                    >
                      <h3>{profileCorrectionLabel(key)}</h3>
                      <div>
                        <span className="se-correction-before">
                          <small>Current value</small>
                          {(key === 'image' ||
                            key.startsWith('addressPhoto:')) &&
                          previous[key] ? (
                            <img
                              src={previous[key]}
                              alt="Current profile"
                              className="se-photo-review"
                            />
                          ) : (
                            previous[key] || 'Not provided'
                          )}
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                        <span className="se-correction-after">
                          <small>New value</small>
                          {(key === 'image' ||
                            key.startsWith('addressPhoto:')) &&
                          value ? (
                            <img
                              src={value}
                              alt="Requested profile"
                              className="se-photo-review"
                            />
                          ) : (
                            value || 'Not provided'
                          )}
                        </span>
                      </div>
                    </section>
                  ))}
                {hasAddressChanges && (
                  <section className="se-correction-review-item se-address-review">
                    <h3>
                      <MapPin size={16} aria-hidden="true" />
                      Shipping address
                    </h3>
                    {(pending?.shippingAddressLabel ||
                      targetAddress?.label) && (
                      <p className="se-address-review-label">
                        {pending?.shippingAddressLabel || targetAddress?.label}
                      </p>
                    )}
                    <div>
                      <span className="se-correction-before">
                        <small>Current address</small>
                        {reviewAddressText(previous.address ?? current.address)}
                      </span>
                      <span className="se-correction-after">
                        <small>New address</small>
                        {reviewAddressText(
                          changes.address ??
                            previous.address ??
                            current.address,
                        )}
                      </span>
                    </div>
                    {addressRequestKeys.some((key) => key in changes) && (
                      <details className="se-address-review-coordinates">
                        <summary>Address details</summary>
                        <dl>
                          {addressRequestKeys
                            .filter((key) => key in changes)
                            .map((key) => (
                              <div key={key}>
                                <dt>{profileCorrectionLabel(key)}</dt>
                                <dd>
                                  {previous[key] || 'Not provided'} →{' '}
                                  {changes[key] || 'Not provided'}
                                </dd>
                              </div>
                            ))}
                        </dl>
                      </details>
                    )}
                    {'latitude' in changes && (
                      <details className="se-address-review-coordinates">
                        <summary>Map coordinates</summary>
                        <dl>
                          <div>
                            <dt>Current pin</dt>
                            <dd>
                              {reviewCoordinateText(
                                previous.latitude,
                                previous.longitude,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt>New pin</dt>
                            <dd>
                              {reviewCoordinateText(
                                changes.latitude,
                                changes.longitude,
                              )}
                            </dd>
                          </div>
                        </dl>
                      </details>
                    )}
                  </section>
                )}
              </div>
              <section className="se-correction-reason-card">
                <label
                  className="se-correction-reason-heading"
                  htmlFor={`${formId}-review-reason`}
                >
                  Reason for update
                  {collectReasonOnReview && !pending && <span>Required</span>}
                </label>
                {collectReasonOnReview && !pending ? (
                  <textarea
                    id={`${formId}-review-reason`}
                    required
                    maxLength={1000}
                    value={reason}
                    placeholder="Why are these details changing?"
                    onChange={(event) => {
                      setReason(event.target.value);
                      setError('');
                    }}
                  />
                ) : (
                  <p>{pending?.reason || reason.trim()}</p>
                )}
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
                      id !== 'location' ||
                      !availableFields.some((field) => field.id === 'address'),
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
                          {id !== 'location' && (
                            <div className="se-correction-current-value">
                              <small>Current value</small>
                              <p>{current[id] || 'Not provided'}</p>
                            </div>
                          )}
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
                                address={values.address}
                                showResolvedAddress
                                onAddressLookupChange={setAddressLookupBusy}
                                onAddressChange={(address) =>
                                  changeValue('address', address)
                                }
                                onChange={(point) => {
                                  setLocation(point);
                                  if (id === 'address' || id === 'location') {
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
                                New {label.toLowerCase()}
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

              {selected.length > 0 && !onSaveDraft && (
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
            <Button
              type="button"
              variant="default"
              size="lg"
              className="se-correction-primary"
              onClick={onBack}
            >
              Back to profile
            </Button>
          ) : (
            <>
              {isModal && !reviewed && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="se-correction-modal-cancel"
                  disabled={saving}
                  onClick={onBack}
                >
                  Cancel
                </Button>
              )}
              {reviewed && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="se-correction-back-edit"
                  disabled={saving}
                  onClick={() => {
                    if (startInReview) {
                      onBack();
                      return;
                    }
                    setReviewed(null);
                    setError('');
                  }}
                >
                  Back to edit
                </Button>
              )}
              <Button
                type="submit"
                variant="default"
                size="lg"
                className="se-correction-primary"
                disabled={
                  saving ||
                  addressLookupBusy ||
                  (!onSaveDraft && (!count || !reason.trim()))
                }
              >
                {addressLookupBusy
                  ? 'Finding address…'
                  : saving
                    ? 'Submitting…'
                    : reviewed
                      ? 'Submit request'
                      : onSaveDraft
                        ? 'Save edit'
                        : 'Review changes'}
              </Button>
            </>
          )}
        </footer>
      </form>
    </section>
  );
}
