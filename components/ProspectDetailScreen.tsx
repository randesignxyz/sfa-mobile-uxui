'use client';

import './ProspectDetailScreen.css';
import { CustomerProfileUpdate, profileRequestKey, type ProfileUpdateRequest } from './CustomerProfileUpdate';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Car, ImageIcon, Map, MapPin, Phone, Store, UserRound, Paperclip, Plus, FileText, X } from 'lucide-react';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';

export interface ProspectAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
}

export function ProspectDetailScreen({ customer, onBack, attachments, onAttachmentsChange }: {
  customer: Customer;
  onBack: () => void;
  attachments: ProspectAttachment[];
  onAttachmentsChange: (attachments: ProspectAttachment[]) => void;
}) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileRequest, setProfileRequest] = useState<ProfileUpdateRequest | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(profileRequestKey) || '[]') as ProfileUpdateRequest[];
        setProfileRequest(Array.isArray(saved) ? saved.find((request) => request.customerId === customer.id && request.status === 'pending') || null : null);
      } catch { /* The request form reports storage errors when submitting. */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [customer.id]);
  const imageViewer = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const openImage = (url: string, name: string) => {
    setPreview({ url, name });
    imageViewer.current?.showModal();
  };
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
  const businessRows = [
    ['Outlet code', customer.code],
    ['Customer type', customer.type],
    ['Channel', customer.channel],
    ['Sub channel', customer.subChannel],
    ['Outlet type', customer.outletType],
    ['Region', customer.region],
  ];

  if (editingProfile) return <CustomerProfileUpdate customer={customer} pending={profileRequest} onBack={() => setEditingProfile(false)} onSubmitted={(request) => { setProfileRequest(request); setEditingProfile(false); }} />;

  return (
    <section className="prospect-detail-screen" aria-label={customer.isProspect ? 'Prospect detail' : 'Customer detail'}>
      <header className="prospect-detail-header">
        <DeviceStatusBar time="2:08" />
        <div className="prospect-detail-titlebar">
          <button type="button" onClick={onBack} aria-label={customer.isProspect ? 'Back to prospects' : 'Back to customers'}><ArrowLeft size={22} /></button>
          <h1>{customer.isProspect ? 'Prospect detail' : 'Customer detail'}</h1>
        </div>
      </header>
      <div className="prospect-detail-body">
        <div className="se-profile-request-entry">
          {profileRequest && <output>Profile update pending · Saved on this device</output>}
          <button type="button" onClick={() => setEditingProfile(true)}>{profileRequest ? 'View pending profile update' : 'Request profile update'}</button>
        </div>
        <section className="prospect-detail-card" aria-labelledby="prospect-contact-heading">
          <h2 id="prospect-contact-heading"><UserRound size={18} aria-hidden="true" />Owner & contact</h2>
          <div className="prospect-contact-identity">
            <button type="button" className="prospect-outlet-photo" disabled={!customer.image} aria-label={`View photo of ${customer.name}`} onClick={() => { if (customer.image) openImage(customer.image, customer.name); }}>
              {customer.image ? <Image src={customer.image} alt={`${customer.name} outlet`} width={80} height={80} unoptimized /> : <ImageIcon aria-hidden="true" size={32} />}
            </button>
          </div>
          {customer.photoIsDemo && <p className="prospect-demo-photo-note">Demo shop photo · Tap to view</p>}
          <dl className="prospect-detail-fields">
            <div><dt>Owner English</dt><dd>{customer.ownerEnglish || 'Not provided'}</dd></div>
            <div><dt>Owner Khmer</dt><dd lang="km">{customer.ownerKhmer || 'Not provided'}</dd></div>
            <div><dt>Phone number</dt><dd>{customer.phone ? <a href={phoneUrl}>{customer.phone}<Phone size={14} aria-hidden="true" /></a> : 'Not provided'}</dd></div>
          </dl>
        </section>

        <section className="prospect-detail-card" aria-labelledby="prospect-business-heading">
          <h2 id="prospect-business-heading"><Store size={18} aria-hidden="true" />Outlet information</h2>
          <dl className="prospect-detail-fields">
            {businessRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not provided'}</dd></div>)}
          </dl>
        </section>

        {shippingAddresses.map((address, index) => (
          <section key={address.id} className="prospect-detail-card prospect-address-card" aria-labelledby={`prospect-address-${index}`}>
            <div className="prospect-address-heading">
              <h2 id={`prospect-address-${index}`}><MapPin size={18} aria-hidden="true" />Address</h2>
              <span className="prospect-shipping-badge"><Car size={12} aria-hidden="true" />Shipping{shippingAddresses.length > 1 && address.isDefault ? ' · Default' : ''}</span>
            </div>
            <p>{address.address || 'No address provided'}</p>
            {address.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.coordinates ? `${address.coordinates.lat},${address.coordinates.lng}` : address.address)}`} target="_blank" rel="noreferrer">View on map<Map size={16} aria-hidden="true" /></a>}
          </section>
        ))}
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

        <a className="prospect-photo-credits" href="/assets/customer-shop-credits.html" target="_blank" rel="noreferrer">Shop photo credits</a>
      </div>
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
