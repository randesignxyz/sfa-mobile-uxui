'use client';

import { Button } from '@/components/ui/button';
import './ProspectDetailScreen.css';
import { CustomerProfileUpdate, profileRequestKey, type ProfileUpdateRequest, type ProfileCorrectionDraft } from './CustomerProfileUpdate';
import Image from 'next/image';
import { CustomerAddressEditor } from './CustomerAddressEditor';
import { customerRequest, mergeSyncedCustomer } from '@/lib/customer-api';
import { SE_PROFILE_CORRECTIONS, profileCorrectionLabel, type CorrectionField } from '@/lib/customer-profile-update';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Map, MapPin, Phone, Store, UserRound, Paperclip, Plus, FileText, X, Pencil, Check } from 'lucide-react';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';

export interface ProspectAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export function CustomerProfileV2({ customer: suppliedCustomer, onBack, attachments, onAttachmentsChange }: {
  customer: Customer;
  onBack: () => void;
  attachments: ProspectAttachment[];
  onAttachmentsChange: (attachments: ProspectAttachment[]) => void;
}) {
  const [customer, setCustomer] = useState(suppliedCustomer);
  const [addressDraft, setAddressDraft] = useState<ProfileCorrectionDraft | undefined>();
  const [requestError, setRequestError] = useState('');
  const [profileTab, setProfileTab] = useState<'overview' | 'addresses' | 'photos' | 'attachments'>('overview');
  const tabButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const [editTarget, setEditTarget] = useState<{ field?: CorrectionField; fields?: CorrectionField[]; addressId?: string }>({});
  const [pickedFields, setPickedFields] = useState<CorrectionField[]>([]);
  const [pickedAddressId, setPickedAddressId] = useState('');
  const toggleField = (field: CorrectionField) => setPickedFields(current => current.includes(field) ? current.filter(id => id !== field) : [...current, field]);
  const openCorrection = (field?: CorrectionField, addressId?: string) => { setAddressDraft(undefined); setPickedFields([]); setPickedAddressId(''); setEditTarget({ field, addressId }); setEditingProfile(true); };
  const fieldEdit = (field: CorrectionField, label: string, addressId?: string) => <button type="button" className="se-profile-field-edit" disabled={Boolean(pendingFor(field, addressId))} aria-label={`Edit ${label}`} title={pendingFor(field, addressId) ? 'An update for this field is already pending' : `Edit ${label}`}  onClick={() => openCorrection(field, addressId)}><Pencil size={15} aria-hidden="true" /></button>;
  const [editingProfile, setEditingProfile] = useState(false);
  const correctionDialog = useRef<HTMLDialogElement>(null);
  const closeCorrection = () => { correctionDialog.current?.close(); setEditingProfile(false); };
  useEffect(() => {
    if (editingProfile && correctionDialog.current) {
      if (!correctionDialog.current.open) correctionDialog.current.showModal();
      const focusTarget = correctionDialog.current.querySelector<HTMLElement>('input, textarea, select') || correctionDialog.current.querySelector<HTMLElement>('button');
      focusTarget?.focus({ preventScroll: true });
    }
  }, [editingProfile, editTarget.field, editTarget.fields]);
  const [profileRequests, setProfileRequests] = useState<ProfileUpdateRequest[]>([]);
  const pendingFor = (field: CorrectionField, addressId?: string) => profileRequests.find(request => {
    if (field === 'address' || field === 'location') {
      const targetId = addressId || customer.selectedShippingAddress?.id || customer.shippingAddresses?.find(a => a.isDefault)?.id || customer.shippingAddresses?.[0]?.id;
      return request.shippingAddressId === targetId && ['address', 'latitude', 'longitude'].some(key => key in request.changes);
    }
    return field in request.changes;
  });
  const submitted = (request: ProfileUpdateRequest) => { setProfileRequests(current => [request, ...current.filter(r => r.id !== request.id)]); setAddressDraft(undefined); closeCorrection(); };

  useEffect(() => {
    let active = true;
    setCustomer(suppliedCustomer);
    const reload = async () => {
      try {
        // Publish legacy device-only drafts once so existing submissions reach admin.
        const saved = JSON.parse(localStorage.getItem(profileRequestKey) || '[]') as ProfileUpdateRequest[];
        if (Array.isArray(saved)) {
          for (const request of saved.filter(r => r.customerId === suppliedCustomer.id && r.status === 'pending')) {
            try {
              await customerRequest('profile-updates', 'POST', request, 'se');
            } catch (failure) {
              if (!(failure instanceof Error && 'status' in failure && failure.status === 409)) throw failure;
            }
            const remaining = JSON.parse(localStorage.getItem(profileRequestKey) || '[]') as ProfileUpdateRequest[];
            localStorage.setItem(profileRequestKey, JSON.stringify(remaining.filter(r => r.id !== request.id)));
          }
        }
        const [updates, data] = await Promise.all([
          customerRequest<{ requests: ProfileUpdateRequest[] }>('profile-updates', 'GET', undefined, 'se'),
          customerRequest<{ customers: Customer[] }>('customers', 'GET', undefined, 'se'),
        ]);
        if (!active) return;
        setProfileRequests(updates.requests.filter(r => r.customerId === suppliedCustomer.id && r.status === 'pending'));
        setCustomer(mergeSyncedCustomer(suppliedCustomer, data.customers.find(c => c.id === suppliedCustomer.id)));
        setRequestError('');
      } catch (failure) {
        if (active) setRequestError(failure instanceof Error ? failure.message : 'Could not load update status.');
      }
    };
    void reload();
    const timer = window.setInterval(() => { void reload(); }, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [suppliedCustomer]);
  const imageViewer = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const openImage = (url: string, name: string) => {
    setPreview({ url, name });
    imageViewer.current?.showModal();
  };
  const photoInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [attachmentError, setAttachmentError] = useState('');
  const [isReading, setIsReading] = useState(false);
  const addAttachments = async (files: FileList | null) => {
    if (!files) return;
    const selected = Array.from(files);
    const accepted = selected.filter((file) => (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) && file.size <= 10 * 1024 * 1024);
    setAttachmentError(accepted.length < selected.length ? 'Choose JPG, PNG, WebP or PDF files up to 10 MB each.' : '');
    setIsReading(true);
    try {
      const added = await Promise.all(accepted.map((file) => new Promise<ProspectAttachment>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size, url: typeof reader.result === 'string' ? reader.result : '' });
        reader.onerror = () => reject(new Error('Unable to read attachment'));
        reader.readAsDataURL(file);
      })));
      onAttachmentsChange([...attachments, ...added]);
    } catch {
      setAttachmentError('Could not read the files. Please try again.');
    } finally {
      setIsReading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };
  const phoneUrl = `tel:${customer.phone.replace(/\s/g, '')}`;
  const shippingAddresses: import('./CustomersScreen').ShippingAddress[] = customer.shippingAddresses?.length
    ? customer.shippingAddresses
    : [{ id: `${customer.id}-address`, address: customer.address || '', isDefault: true }];
  const defaultShippingAddressId = (shippingAddresses.find((address) => address.isDefault) || shippingAddresses[0])?.id;
  const businessRows = [
    ['Outlet code', customer.code],
    ['Customer type', customer.type],
    ['Channel', customer.channel],
    ['Sub channel', customer.subChannel],
    ['Outlet type', customer.outletType],
    ['Region', customer.region],
  ];


  if (editingProfile && editTarget.field === 'address') return <CustomerAddressEditor customer={customer} addressId={editTarget.addressId} draft={addressDraft} onBack={closeCorrection} onSave={saved => { setAddressDraft(saved); setEditTarget({ fields: ['address'], addressId: saved.addressId }); }} />;
  if (editingProfile && (editTarget.field || editTarget.fields)) {
    return <CustomerProfileUpdate draft={addressDraft} startInReview={Boolean(addressDraft)} collectReasonOnReview={Boolean(addressDraft)} initialFields={editTarget.fields} initialField={editTarget.field} initialAddressId={editTarget.addressId} customer={customer} pending={null} pendingRequests={profileRequests} onBack={() => { if (addressDraft) setEditTarget({ field: 'address', addressId: addressDraft.addressId }); else closeCorrection(); }} onSubmitted={submitted} />;
  }

  return (
    <section className="prospect-detail-screen se-outlet-profile" aria-label={customer.isProspect ? 'Prospect detail' : 'Customer detail'}>
      <header className="prospect-detail-header">
        <DeviceStatusBar time="2:08" />
        <div className="prospect-detail-titlebar">
          <button type="button" onClick={onBack} aria-label={customer.isProspect ? 'Back to prospects' : 'Back to customers'}><ArrowLeft size={22} /></button>
          <h1>{customer.isProspect ? 'Prospect detail' : 'Customer detail'}</h1>
          <button type="button" className="prospect-profile-edit" onClick={() => openCorrection()} aria-label="Edit customer profile" title="Edit profile"><Pencil size={20} /></button>
        </div>
      </header>
      <div className="prospect-detail-body">
        {requestError && <p role="alert">{requestError}</p>}
        {profileRequests.length > 0 && <div className="se-profile-request-entry"><output>{profileRequests.length} pending {profileRequests.length === 1 ? 'request' : 'requests'} · Awaiting admin verification. You can edit other fields.</output></div>}
        <section className="se-outlet-identity" aria-label="Outlet summary">
          <button type="button" className="se-outlet-avatar" disabled={!customer.image} aria-label={`View photo of ${customer.name}`} onClick={() => { if (customer.image) openImage(customer.image, customer.name); }}>
            {customer.image ? <Image src={customer.image} alt={customer.photoIsDemo ? 'Demo shop photo' : `${customer.name} outlet`} width={64} height={64} unoptimized /> : <Store size={26} aria-hidden="true" />}
          </button>
          <div className="se-outlet-identity-copy">
            <span>{customer.code} · {customer.type}</span>
            <h2>{customer.name}</h2>
            {customer.khmerName && <p lang="km">{customer.khmerName}</p>}
          </div>
        </section>
        <div className="se-profile-tabs" role="tablist" aria-label="Customer profile sections">
          {([
            { id: 'overview', label: 'Overview' },
            { id: 'addresses', label: `Addresses (${shippingAddresses.length + (customer.billingAddresses?.length || 0)})` },
            { id: 'photos', label: `Photos (${(customer.image ? 1 : 0) + attachments.filter((item) => item.type.startsWith('image/')).length})` },
            { id: 'attachments', label: `Attachments (${attachments.length})` },
          ] as const).map((tab, index, tabs) => <button key={tab.id} type="button" role="tab" id={`se-profile-tab-${tab.id}`} aria-controls={`se-profile-panel-${tab.id}`} aria-selected={profileTab === tab.id} tabIndex={profileTab === tab.id ? 0 : -1} ref={(button) => { tabButtons.current[index] = button; }} onClick={() => setProfileTab(tab.id)} onKeyDown={(event) => {
            const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
            if (next < 0) return;
            event.preventDefault(); setProfileTab(tabs[next].id); tabButtons.current[next]?.focus();
          }}>{tab.label}</button>)}
        </div>
        <div role="tabpanel" id="se-profile-panel-overview" aria-labelledby="se-profile-tab-overview" hidden={profileTab !== 'overview'} tabIndex={0}>
        <section className="prospect-detail-card" aria-labelledby="prospect-contact-heading">
          <h2 id="prospect-contact-heading"><UserRound size={18} aria-hidden="true" />Owner & contact</h2>
          <dl className="prospect-detail-fields">
            <div><dt>Owner English{fieldEdit('ownerEnglish', 'owner name in English')}</dt><dd>{customer.ownerEnglish || 'Not provided'}</dd></div>
            <div><dt>Owner Khmer{fieldEdit('ownerKhmer', 'owner name in Khmer')}</dt><dd lang="km">{customer.ownerKhmer || 'Not provided'}</dd></div>
            <div><dt>Phone number{fieldEdit('phone', 'phone number')}</dt><dd>{customer.phone ? <a href={phoneUrl}>{customer.phone}<Phone size={14} aria-hidden="true" /></a> : 'Not provided'}</dd></div>
          </dl>
        </section>

        <section className="prospect-detail-card" aria-labelledby="prospect-business-heading">
          <h2 id="prospect-business-heading"><Store size={18} aria-hidden="true" />Outlet information</h2>
          <dl className="prospect-detail-fields">
            {businessRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not provided'}</dd></div>)}
          </dl>
        </section>

        </div>
        <div role="tabpanel" id="se-profile-panel-addresses" aria-labelledby="se-profile-tab-addresses" hidden={profileTab !== 'addresses'} tabIndex={0}>
        {[
          { title: 'Billing addresses', shipping: false, addresses: customer.billingAddresses || [] },
          { title: 'Shipping addresses', shipping: true, addresses: shippingAddresses },
        ].filter((group) => group.addresses.length).map((group) => <section className="prospect-detail-card se-address-group" key={group.title}>
          <h2>{group.title}<span>{group.addresses.length}</span></h2>
          {group.addresses.map((address) => <article key={address.id} className="prospect-address-card se-address-entry">
            <div className="prospect-address-heading">
              <h3><MapPin size={17} aria-hidden="true" />{address.label || (group.shipping ? 'Shipping address' : 'Billing address')}</h3>
              {group.shipping && address.id === defaultShippingAddressId && <span className="prospect-shipping-badge">Default</span>}
            </div>
            <div className="se-address-edit-row"><p>{address.address || 'No address provided'}</p>{group.shipping && fieldEdit('address', 'shipping address', address.id)}</div>
            {address.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.coordinates ? `${address.coordinates.lat},${address.coordinates.lng}` : address.address)}`} target="_blank" rel="noreferrer">View on map<Map size={16} aria-hidden="true" /></a>}
          </article>)}
        </section>)}
        </div>
        <div role="tabpanel" id="se-profile-panel-photos" aria-labelledby="se-profile-tab-photos" hidden={profileTab !== 'photos'} tabIndex={0}>
          <section className="prospect-detail-card">
            <h2>Shop photos</h2>
            <div className="se-profile-photo-grid">
              {customer.image && <button type="button" onClick={() => openImage(customer.image!, customer.name)} aria-label={`View shop photo of ${customer.name}`}><Image src={customer.image} alt={customer.photoIsDemo ? 'Demo shop photo' : `${customer.name} outlet`} width={180} height={150} unoptimized /><span>Shop photo</span></button>}
              {attachments.filter((item) => item.type.startsWith('image/')).map((photo) => <button type="button" key={photo.id} onClick={() => openImage(photo.url, photo.name)} aria-label={`View ${photo.name}`}><Image src={photo.url} alt={photo.name} width={180} height={150} unoptimized /><span>{photo.name}</span></button>)}
            </div>
            {!customer.image && !attachments.some((item) => item.type.startsWith('image/')) && <p className="prospect-attachment-note">No photos yet.</p>}
            <button type="button" className="prospect-add-attachment" disabled={isReading} onClick={() => photoInput.current?.click()}><Plus size={18} aria-hidden="true" />{isReading ? 'Adding…' : 'Add photos'}</button>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Choose shop photos" onChange={(event) => { void addAttachments(event.target.files); event.target.value = ''; }} />
            {attachmentError && <p className="prospect-attachment-error" role="alert">{attachmentError}</p>}
          </section>
        </div>
        <div role="tabpanel" id="se-profile-panel-attachments" aria-labelledby="se-profile-tab-attachments" hidden={profileTab !== 'attachments'} tabIndex={0}>
        <section className="prospect-detail-card" aria-labelledby="prospect-attachments-heading">
          <div className="prospect-attachments-heading">
            <h2 id="prospect-attachments-heading"><Paperclip size={18} aria-hidden="true" />Attachments <span>{attachments.length}</span></h2>
          </div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden aria-label="Choose attachments" onChange={(event) => { void addAttachments(event.target.files); }} />
          {attachments.length === 0 && <p className="prospect-attachment-note">No attachments yet.</p>}
          {attachments.length > 0 && <ul className="prospect-attachment-list">{attachments.map((attachment) => (
            <li key={attachment.id}>
              <a href={attachment.url} download={attachment.name} aria-label={`${attachment.type.startsWith('image/') ? 'View' : 'Download'} ${attachment.name}`} onClick={(event) => {
                if (attachment.type.startsWith('image/')) {
                  event.preventDefault();
                  openImage(attachment.url, attachment.name);
                }
              }}>
                <span className="prospect-attachment-thumbnail">{attachment.type.startsWith('image/') ? <Image src={attachment.url} alt="" width={44} height={44} unoptimized /> : <FileText size={22} aria-hidden="true" />}</span>
                <span className="prospect-attachment-description"><strong>{attachment.name}</strong><span>{attachment.type === 'application/pdf' ? 'PDF' : 'Image'} · {attachment.size < 1024 * 1024 ? `${Math.max(1, Math.round(attachment.size / 1024))} KB` : `${(attachment.size / (1024 * 1024)).toFixed(1)} MB`}</span></span>
              </a>
              <button type="button" aria-label={`Remove ${attachment.name}`} onClick={() => onAttachmentsChange(attachments.filter((item) => item.id !== attachment.id))}><X size={16} /></button>
            </li>
          ))}</ul>}
          <button type="button" className="prospect-add-attachment" onClick={() => fileInput.current?.click()} disabled={isReading}>
            <Plus size={18} aria-hidden="true" />{isReading ? 'Adding…' : 'Add attachment'}
          </button>
          <p className="prospect-attachment-note">JPG, PNG, WebP or PDF · Up to 10 MB each</p>
          {attachmentError && <p className="prospect-attachment-error" role="alert">{attachmentError}</p>}
        </section>

        </div>
      </div>
      {editingProfile && !editTarget.field && !editTarget.fields && <dialog ref={correctionDialog} className="se-field-correction-dialog" aria-label={editTarget.field || editTarget.fields ? 'Edit profile details' : 'Choose details to edit'} onClose={() => setEditingProfile(false)}>
        <section className="se-profile-edit-chooser">
          <header className="se-correction-modal-header"><h2>What would you like to edit?</h2><button type="button" aria-label="Close edit options" onClick={closeCorrection}><X size={20} /></button></header>
          <div className="se-profile-edit-options">
            <p>Select one or more details to edit together. You’ll review and submit one request.</p>
            {SE_PROFILE_CORRECTIONS.filter(field => field.id !== 'address' && field.id !== 'location').map(field => {
              const pending = Boolean(pendingFor(field.id));
              return <button type="button" key={field.id} disabled={pending} aria-pressed={pickedFields.includes(field.id)} onClick={() => toggleField(field.id)}>
                {field.id === 'phone' ? <Phone size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
                <span><strong>{field.label}</strong><small>{pending ? 'Pending verification' : customer[field.id] || 'Not provided'}</small></span><span className="se-edit-choice-mark" aria-hidden="true">{pickedFields.includes(field.id) && <Check size={15} />}</span>
              </button>;
            })}
            <h3>Shipping address & map pin</h3><p>Choose one shipping address to include in this request.</p>
            {shippingAddresses.map(address => {
              const pending = Boolean(pendingFor('address', address.id));
              return <button type="button" key={address.id} disabled={pending} aria-pressed={pickedFields.includes('address') && pickedAddressId === address.id} onClick={() => { if (pickedFields.includes('address') && pickedAddressId === address.id) { toggleField('address'); setPickedAddressId(''); } else { setPickedAddressId(address.id); setPickedFields(current => current.includes('address') ? current : [...current, 'address']); } }}>
                <MapPin size={18} aria-hidden="true" /><span><strong>{address.label || 'Shipping address'}</strong><small>{pending ? 'Pending verification' : address.address || 'Choose a location on the map'}</small></span><span className="se-edit-choice-mark" aria-hidden="true">{pickedFields.includes('address') && pickedAddressId === address.id && <Check size={15} />}</span>
              </button>;
            })}
          </div>
          <footer className="se-correction-footer"><Button variant="default" size="lg" type="button" className="shop-primary se-correction-primary" disabled={!pickedFields.length} onClick={() => setEditTarget({ fields: pickedFields, addressId: pickedAddressId || undefined })}>Continue to edit{pickedFields.length ? ` (${pickedFields.length})` : ''}</Button></footer>
        </section>
      </dialog>}
      <dialog ref={imageViewer} className="prospect-image-viewer" aria-labelledby="prospect-image-title" onClose={() => setPreview(null)}>
        <div className="prospect-image-toolbar">
          <h2 id="prospect-image-title">{preview?.name || 'Image preview'}</h2>
          <button type="button" aria-label="Close image preview" onClick={() => imageViewer.current?.close()}><X size={22} /></button>
        </div>
        {preview && <Image src={preview.url} alt={preview.name} width={1200} height={1200} unoptimized className="prospect-image-full" />}
      </dialog>
    </section>
  );
}
