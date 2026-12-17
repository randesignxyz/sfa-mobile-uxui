'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import Image from 'next/image';
import { CustomerProfileMedia } from './CustomerProfileMedia';
import { CustomerAddressEditor } from './CustomerAddressEditor';
import {
  addressRequestKeys,
  buildAddressDetailCorrections,
} from '@/lib/shipping-address-details.mjs';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Bookmark,
  Clock3,
  Camera,
  Pencil,
  Files,
  Map,
  Truck,
  UsersRound,
  X,
} from 'lucide-react';
import type { CustomerProfileV2 } from './CustomerProfileV2';
import {
  CustomerProfileUpdate,
  type ProfileUpdateRequest,
  type ProfileCorrectionDraft,
} from './CustomerProfileUpdate';
import {
  buildProfileCorrections,
  type CorrectionField,
} from '@/lib/customer-profile-update';
import type { Customer } from './CustomersScreen';
import { profileCorrectionLabel } from '@/lib/customer-profile-update';
import { DeviceStatusBar } from './DeviceStatusBar';
import { customerRequest, mergeSyncedCustomer } from '@/lib/customer-api';
import './CustomerProfileV1.css';

type Update = Omit<ProfileUpdateRequest, 'status'> & {
  status: string;
  reviewReason?: string;
};
export function CustomerProfileV1({
  customer: suppliedCustomer,
  onBack,
  attachments,
  onAttachmentsChange,
}: ComponentProps<typeof CustomerProfileV2>) {
  const [customer, setCustomer] = useState<Customer>(suppliedCustomer);
  const [mediaPage, setMediaPage] = useState<'photos' | 'attachments' | null>(
    null,
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [dismissedReview, setDismissedReview] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);
  const photoTarget = useRef<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const selectPhoto = async (file?: File) => {
    if (!file) return;
    const targetId = photoTarget.current;
    setPhotoError('');
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setPhotoError('Choose a JPG, PNG or WebP image up to 10 MB.');
      return;
    }
    setPhotoBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 384 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Cannot process photo');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const image = canvas.toDataURL('image/jpeg', 0.75);
      if (image.length > 250000) throw new Error('Photo is too large');
      const address =
        customer.shippingAddresses?.find((a) => a.isDefault) ||
        customer.shippingAddresses?.[0];
      setDraft((current) => ({
        values: current?.values || {
          phone: customer.phone,
          ownerEnglish: customer.ownerEnglish || '',
          ownerKhmer: customer.ownerKhmer || '',
          address: address?.address || customer.address || '',
        },
        location:
          current?.location ??
          address?.coordinates ??
          customer.coordinates ??
          null,
        addressId: current?.addressId || address?.id || '',
        reason: current?.reason || '',
        image: targetId ? current?.image : image,
        addressDetails: current?.addressDetails,
        addressPhotos: targetId
          ? { ...current?.addressPhotos, [targetId]: image }
          : current?.addressPhotos,
      }));
      setFailedPhoto(null);
    } catch {
      setPhotoError('Could not load this photo. Please choose another image.');
    } finally {
      setPhotoBusy(false);
    }
  };
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileCorrectionDraft | undefined>();
  const [stagedFields, setStagedFields] = useState<CorrectionField[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [editTarget, setEditTarget] = useState<{
    field: CorrectionField;
    addressId?: string;
  } | null>(null);
  const fieldDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (
      editTarget &&
      editTarget.field !== 'address' &&
      editTarget.field !== 'location' &&
      fieldDialog.current
    ) {
      if (!fieldDialog.current.open) fieldDialog.current.showModal();
      fieldDialog.current
        .querySelector<HTMLInputElement>('input, textarea')
        ?.focus({ preventScroll: true });
    }
  }, [editTarget]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const pendingRequests = updates.filter(
    (request): request is ProfileUpdateRequest => request.status === 'pending',
  );
  const latestReview = updates.find(
    (request) => request.status === 'approved' || request.status === 'rejected',
  );
  const editFieldButton = (
    field: CorrectionField,
    label: string,
    addressId?: string,
  ) => {
    if (!editing) return null;
    const otherDraftAddress =
      field === 'address' &&
      stagedFields.includes('address') &&
      draft?.addressId !== addressId;
    const blocked =
      otherDraftAddress ||
      pendingRequests.some((request) =>
        field === 'address'
          ? request.shippingAddressId === addressId &&
            ['address', 'latitude', 'longitude', ...addressRequestKeys].some(
              (key) => key in request.changes,
            )
          : field in request.changes,
      );
    return (
      <Button
        variant="ghost"
        type="button"
        className="se-v1-field-edit"
        disabled={blocked}
        title={
          otherDraftAddress
            ? 'Review the selected shipping address before editing another address'
            : blocked
              ? 'Pending verification'
              : `Edit ${label}`
        }
        aria-label={`Edit ${label}`}
        onClick={() => setEditTarget({ field, addressId })}
      >
        <Pencil size={15} aria-hidden="true" />
      </Button>
    );
  };
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setCustomer(suppliedCustomer);
    const reload = async () => {
      try {
        const [data, history] = await Promise.all([
          customerRequest<{ customers: Customer[] }>(
            'customers',
            'GET',
            undefined,
            'se',
          ),
          customerRequest<{ requests: Update[] }>(
            'profile-updates',
            'GET',
            undefined,
            'se',
          ),
        ]);
        if (!active) return;
        setCustomer(
          mergeSyncedCustomer(
            suppliedCustomer,
            data.customers.find((c) => c.id === suppliedCustomer.id),
          ),
        );
        setUpdates(
          history.requests.filter((r) => r.customerId === suppliedCustomer.id),
        );
        setError('');
      } catch (failure) {
        if (active)
          setError(
            failure instanceof Error
              ? failure.message
              : 'Unable to load profile updates.',
          );
      }
    };
    void reload();
    const timer = window.setInterval(() => {
      void reload();
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [suppliedCustomer]);
  const shipping = customer.shippingAddresses || [];
  const defaultAddress = shipping.find((a) => a.isDefault) || shipping[0];
  const rows = [
    ['Owner Name', customer.ownerEnglish],
    ['Owner Name (Khmer)', customer.ownerKhmer],
    ['Phone Number', customer.phone],
    ['Customer Type', customer.type],
    ['Outlet Type', customer.outletType],
    ['Channel', customer.channel],
    ['Sub Channel', customer.subChannel],
    ['Customer Code', customer.code],
    ['Payment Term', customer.paymentTerm],
    ['Contract Status', customer.contractStatus],
    ['Contract Type', customer.contractType],
    ['Contract Code', customer.contractCode],
    [
      'Contract Period',
      customer.contractStart && customer.contractEnd
        ? `${customer.contractStart} - ${customer.contractEnd}`
        : undefined,
    ],
    ['Budget Code', customer.budgetCode],
    ['Term', customer.contractTerm],
  ];
  const addresses = [
    ...(defaultAddress
      ? [{ ...defaultAddress, label: customer.name, kind: 'Default' }]
      : []),
    ...(customer.billingAddresses || []).map((a) => ({
      ...a,
      kind: 'Billing',
    })),
    ...shipping.map((a) => ({ ...a, kind: 'Shipping' })),
  ];
  const draftAddress = shipping.find(
    (address) => address.id === draft?.addressId,
  );
  const draftBaseline = {
    phone: customer.phone,
    ownerEnglish: customer.ownerEnglish || '',
    ownerKhmer: customer.ownerKhmer || '',
    address: draftAddress?.address ?? customer.address ?? '',
  };
  const stagedChanges = draft
    ? buildProfileCorrections(
        stagedFields.includes('address')
          ? [...stagedFields, 'location']
          : stagedFields,
        draftBaseline,
        draft.values,
        draftAddress
          ? draftAddress.coordinates || null
          : customer.coordinates || null,
        draft.location,
      ).changes
    : {};
  if (draft?.addressDetails)
    Object.assign(
      stagedChanges,
      buildAddressDetailCorrections(draftAddress, draft.addressDetails).changes,
    );
  if (draft?.image && draft.image !== customer.image)
    stagedChanges.image = draft.image;
  for (const [id, image] of Object.entries(draft?.addressPhotos || {})) {
    const address = [...(customer.billingAddresses || []), ...shipping].find(
      (a) => a.id === id,
    );
    if (address && image !== address.image)
      stagedChanges[`addressPhoto:${id}`] = image;
  }
  const displayedPhoto = draft?.image || customer.image;
  const hasDisplayedPhoto = Boolean(
    displayedPhoto && failedPhoto !== displayedPhoto,
  );
  const hasPendingProfilePhoto = pendingRequests.some(
    (request) => 'image' in request.changes,
  );
  const requiresProfilePhoto =
    editing && !hasDisplayedPhoto && !hasPendingProfilePhoto;
  const submitted = (request: ProfileUpdateRequest) => {
    setUpdates((current) => [request, ...current]);
    setEditTarget(null);
    setDraft(undefined);
    setStagedFields([]);
    setReviewing(false);
    setEditing(false);
  };
  if (mediaPage)
    return (
      <CustomerProfileMedia
        key={mediaPage}
        mode={mediaPage}
        canEdit={editing}
        onBack={() => setMediaPage(null)}
        customerName={customer.name}
        profilePhoto={hasDisplayedPhoto ? displayedPhoto : undefined}
        attachments={attachments}
        onAttachmentsChange={onAttachmentsChange}
      />
    );
  if (historyOpen)
    return (
      <section
        className="se-profile-v1 se-v1-requests-page"
        aria-label="Profile update requests"
      >
        <header className="se-profile-v1-header">
          <DeviceStatusBar time="5:10" />
          <div className="se-profile-v1-titlebar">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Back to customer profile"
              onClick={() => setHistoryOpen(false)}
            >
              <ArrowLeft size={24} />
            </Button>
            <h1>Update requests</h1>
            <span className="se-v1-title-spacer" aria-hidden="true" />
          </div>
        </header>
        <div className="se-profile-v1-body se-v1-requests-body">
          {error && <p role="alert">{error}</p>}
          {!updates.length && !error && <p>No update requests yet.</p>}
          {updates.map((update) => (
            <article className="se-v1-request-card" key={update.id}>
              <header>
                <strong>Profile update</strong>
                <span className={`se-v1-request-status is-${update.status}`}>
                  {update.status === 'pending'
                    ? 'Pending verification'
                    : update.status === 'approved'
                      ? 'Approved'
                      : 'Rejected'}
                </span>
              </header>
              <div className="se-v1-request-changes">
                {Object.entries(update.changes)
                  .filter(([key]) => key !== 'latitude' && key !== 'longitude')
                  .map(([key, value]) => (
                    <div key={key}>
                      <small>{profileCorrectionLabel(key)}</small>
                      {key === 'image' || key.startsWith('addressPhoto:') ? (
                        <img
                          src={value}
                          alt="Requested photo"
                          width={48}
                          height={48}
                        />
                      ) : (
                        <div className="se-v1-request-comparison">
                          <span>
                            <small>Current value</small>
                            {update.previous[key] || 'Not provided'}
                          </span>
                          <span>
                            <small>Requested value</small>
                            {value || 'Not provided'}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                {'latitude' in update.changes && (
                  <div>
                    <small>Map pin</small>
                    <span>
                      {Number(update.changes.latitude).toFixed(6)},{' '}
                      {Number(update.changes.longitude).toFixed(6)}
                    </span>
                  </div>
                )}
              </div>
              <small>
                {new Date(update.createdAt).toLocaleString('en-GB', {
                  timeZone: 'Asia/Phnom_Penh',
                })}
              </small>
              <div className="se-v1-request-reason">
                <strong>Reason for update</strong>
                <p>{update.reason}</p>
              </div>
              {update.reviewReason && (
                <div className="se-v1-request-reason">
                  <strong>Admin response</strong>
                  <p>{update.reviewReason}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    );

  if (reviewing && draft)
    return (
      <CustomerProfileUpdate
        key="review"
        customer={customer}
        initialFields={stagedFields}
        initialAddressId={draft.addressId || undefined}
        draft={draft}
        startInReview
        collectReasonOnReview
        pending={null}
        pendingRequests={pendingRequests}
        onBack={() => setReviewing(false)}
        onSubmitted={submitted}
      />
    );
  if (editTarget?.field === 'address')
    return (
      <CustomerAddressEditor
        customer={customer}
        addressId={editTarget.addressId}
        draft={draft}
        onBack={() => setEditTarget(null)}
        onSave={(saved) => {
          setDraft(saved);
          setStagedFields((current) =>
            current.includes('address') ? current : [...current, 'address'],
          );
          setEditTarget(null);
        }}
      />
    );
  const fieldEditor = editTarget ? (
    <CustomerProfileUpdate
      key={`${editTarget.field}-${editTarget.addressId || ''}`}
      isModal={editTarget.field !== 'location'}
      customer={customer}
      draft={
        draft &&
        editTarget.field === 'location' &&
        editTarget.addressId !== draft.addressId
          ? {
              ...draft,
              addressId: editTarget.addressId || '',
              values: {
                ...draft.values,
                address:
                  shipping.find((a) => a.id === editTarget.addressId)
                    ?.address || '',
              },
              location:
                shipping.find((a) => a.id === editTarget.addressId)
                  ?.coordinates || null,
            }
          : draft
      }
      onSaveDraft={(saved) => {
        setDraft(saved);
        setStagedFields((current) =>
          current.includes(editTarget.field)
            ? current
            : [...current, editTarget.field],
        );
        setEditTarget(null);
      }}
      initialField={editTarget.field}
      initialAddressId={editTarget.addressId}
      pending={null}
      pendingRequests={pendingRequests}
      onBack={() => setEditTarget(null)}
      onSubmitted={submitted}
    />
  ) : null;
  if (editTarget?.field === 'location') return fieldEditor;

  return (
    <section className="se-profile-v1" aria-label="Customer profile version 1">
      <header className="se-profile-v1-header">
        <DeviceStatusBar time="5:10" />
        <div className="se-profile-v1-titlebar">
          <Button
            variant="ghost"
            type="button"
            aria-label="Back to customers"
            onClick={onBack}
          >
            <ArrowLeft size={26} />
          </Button>
          <h1>{customer.isProspect ? 'Prospect Detail' : 'Customer Detail'}</h1>
          <div className="se-profile-v1-header-actions">
            <Button
              variant="ghost"
              type="button"
              aria-label={editing ? 'Close edit mode' : 'Edit customer profile'}
              aria-pressed={editing}
              title={editing ? 'Close edit mode' : 'Edit profile'}
              onClick={() => setEditing((current) => !current)}
            >
              {editing ? <X size={22} /> : <Pencil size={22} />}
            </Button>
            <Button
              variant="ghost"
              type="button"
              aria-label="View update history"
              onClick={() => setHistoryOpen(true)}
            >
              <Clock3 size={25} />
            </Button>
          </div>
        </div>
      </header>
      <div className="se-profile-v1-body">
        {pendingRequests.length > 0 ? (
          <section className="se-v1-request-notice" role="status">
            <Clock3 size={20} aria-hidden="true" />
            <div>
              <strong>Update pending</strong>
              <p>
                {pendingRequests.length === 1
                  ? 'Your update request is awaiting admin verification.'
                  : `${pendingRequests.length} update requests are awaiting admin verification.`}
              </p>
              <Button variant="link" onClick={() => setHistoryOpen(true)}>
                View request
              </Button>
            </div>
          </section>
        ) : (
          latestReview &&
          latestReview.id !== dismissedReview && (
            <section
              className={`se-v1-request-notice is-${latestReview.status}`}
              role="status"
            >
              <div>
                <strong>
                  {latestReview.status === 'approved'
                    ? 'Profile updated'
                    : 'Update request rejected'}
                </strong>
                <p>
                  {latestReview.status === 'approved'
                    ? 'Your verified changes have been applied.'
                    : latestReview.reviewReason ||
                      'Open update history for details.'}
                </p>
                <Button variant="link" onClick={() => setHistoryOpen(true)}>
                  View details
                </Button>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Dismiss update notice"
                onClick={() => setDismissedReview(latestReview.id)}
              >
                <X size={16} />
              </Button>
            </section>
          )
        )}

        <h2>General Information</h2>
        <section className="se-profile-v1-information">
          <div className="se-profile-v1-identity">
            <div
              className={`se-v1-photo-wrap ${requiresProfilePhoto ? 'is-required' : ''}`}
            >
              {hasDisplayedPhoto && displayedPhoto ? (
                <Image
                  className="se-profile-v1-photo"
                  src={displayedPhoto}
                  alt={
                    customer.photoIsDemo
                      ? 'Demo customer photo'
                      : `${customer.name} profile photo`
                  }
                  width={64}
                  height={64}
                  unoptimized
                  onError={() => setFailedPhoto(displayedPhoto || null)}
                />
              ) : (
                <span className="se-profile-v1-photo-fallback">
                  <UsersRound size={32} strokeWidth={1.6} aria-hidden="true" />
                </span>
              )}
              {editing && (
                <Button
                  variant="ghost"
                  type="button"
                  className="se-v1-photo-camera"
                  aria-label="Change profile photo"
                  title="Change profile photo"
                  disabled={
                    photoBusy ||
                    pendingRequests.some(
                      (request) => 'image' in request.changes,
                    )
                  }
                  onClick={() => {
                    photoTarget.current = undefined;
                    photoInput.current?.click();
                  }}
                >
                  <Camera size={16} aria-hidden="true" />
                </Button>
              )}
              <input
                ref={photoInput}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  void selectPhoto(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
            </div>
            <div>
              {customer.khmerName && <h3 lang="km">{customer.khmerName}</h3>}
              <p>{customer.name}</p>
            </div>
          </div>
          {requiresProfilePhoto && (
            <div className="se-v1-photo-required-banner" role="alert">
              <Camera size={16} aria-hidden="true" />
              <div>
                <strong>Profile photo required</strong>
                <p>Upload a profile image to submit updates.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="se-v1-photo-upload-btn"
                disabled={photoBusy}
                onClick={() => {
                  photoTarget.current = undefined;
                  photoInput.current?.click();
                }}
              >
                Upload
              </Button>
            </div>
          )}
          {photoError && (
            <p className="se-v1-photo-error" role="alert">
              {photoError}
            </p>
          )}
          <dl>
            {rows.map(([label, originalValue]) => {
              const value =
                draft &&
                label === 'Owner Name' &&
                stagedFields.includes('ownerEnglish')
                  ? draft.values.ownerEnglish
                  : draft &&
                      label === 'Owner Name (Khmer)' &&
                      stagedFields.includes('ownerKhmer')
                    ? draft.values.ownerKhmer
                    : draft &&
                        label === 'Phone Number' &&
                        stagedFields.includes('phone')
                      ? draft.values.phone
                      : draft &&
                          label === 'Default Address' &&
                          stagedFields.includes('address') &&
                          draft.addressId === defaultAddress?.id
                        ? draft.values.address
                        : originalValue;
              const pendingKey =
                label === 'Owner Name'
                  ? 'ownerEnglish'
                  : label === 'Owner Name (Khmer)'
                    ? 'ownerKhmer'
                    : label === 'Phone Number'
                      ? 'phone'
                      : null;
              const fieldPending =
                pendingKey &&
                pendingRequests.some(
                  (request) => pendingKey in request.changes,
                );
              return (
                <div key={label} className="se-profile-v1-row">
                  <dt>{label}</dt>
                  <dd
                    className={
                      label === 'Contract Status' &&
                      value?.toUpperCase() === 'ACTIVE'
                        ? 'is-active'
                        : ''
                    }
                  >
                    <span>
                      {label === 'Phone Number' && value ? (
                        <a href={`tel:${value.replace(/\s/g, '')}`}>{value}</a>
                      ) : (
                        value || 'Not provided'
                      )}
                      {fieldPending && (
                        <small className="se-v1-pending-label">
                          Update pending
                        </small>
                      )}
                    </span>
                    {label === 'Owner Name'
                      ? editFieldButton('ownerEnglish', 'owner name')
                      : label === 'Owner Name (Khmer)'
                        ? editFieldButton('ownerKhmer', 'Khmer owner name')
                        : label === 'Phone Number'
                          ? editFieldButton('phone', 'phone number')
                          : label === 'Default Address'
                            ? editFieldButton(
                                'address',
                                'default shipping address',
                                defaultAddress?.id,
                              )
                            : null}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
        <CustomerProfileMedia
          canEdit={editing}
          onOpenAll={setMediaPage}
          customerName={customer.name}
          profilePhoto={hasDisplayedPhoto ? displayedPhoto : undefined}
          attachments={attachments}
          onAttachmentsChange={onAttachmentsChange}
        />
        <h2>Address</h2>
        <div className="se-profile-v1-addresses">
          {addresses.map((originalAddress) => {
            const address =
              draft &&
              stagedFields.includes('address') &&
              draft.addressId === originalAddress.id
                ? {
                    ...originalAddress,
                    address: draft.values.address,
                    coordinates: draft.location || undefined,
                  }
                : originalAddress;
            return (
              <article
                className="se-profile-v1-address"
                key={`${address.kind}-${address.id}`}
              >
                <div className="se-profile-v1-address-heading">
                  <h3>{address.label || customer.name}</h3>
                  <span
                    className={`se-profile-v1-badge is-${address.kind.toLowerCase()}`}
                  >
                    {address.kind === 'Default' ? (
                      <Bookmark size={16} />
                    ) : address.kind === 'Billing' ? (
                      <Files size={16} />
                    ) : (
                      <Truck size={16} />
                    )}
                    {address.kind}
                  </span>
                </div>
                {pendingRequests.some(
                  (request) =>
                    request.shippingAddressId === address.id &&
                    [
                      'address',
                      'latitude',
                      'longitude',
                      ...addressRequestKeys,
                    ].some((key) => key in request.changes),
                ) && (
                  <p className="se-v1-address-pending">
                    <Clock3 size={13} aria-hidden="true" />
                    Address update pending
                  </p>
                )}
                <div className="se-v1-address-value">
                  {address.address ? (
                    <a
                      className="se-profile-v1-address-link"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.coordinates ? `${address.coordinates.lat},${address.coordinates.lng}` : address.address)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {address.kind !== 'Default' && <Map size={20} />}
                      {address.address}
                    </a>
                  ) : (
                    <p>No address provided</p>
                  )}
                  {address.kind !== 'Billing' &&
                    editFieldButton(
                      'address',
                      address.label || 'shipping address',
                      address.id,
                    )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
      {editing && (
        <footer className="se-v1-review-footer">
          {requiresProfilePhoto && Object.keys(stagedChanges).length > 0 && (
            <p className="se-v1-review-photo-hint">
              Upload a profile photo above before reviewing edits.
            </p>
          )}
          <Button
            variant="default"
            size="lg"
            type="button"
            className="shop-primary rounded-full"
            disabled={
              photoBusy ||
              !Object.keys(stagedChanges).length ||
              requiresProfilePhoto
            }
            onClick={() => setReviewing(true)}
          >
            Review edits
          </Button>
        </footer>
      )}
      {editTarget && (
        <dialog
          ref={fieldDialog}
          className="se-field-correction-dialog"
          aria-label="Edit profile field"
          onClose={() => setEditTarget(null)}
        >
          {fieldEditor}
        </dialog>
      )}
    </section>
  );
}
