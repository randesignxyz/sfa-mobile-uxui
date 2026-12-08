'use client';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';
import './CustomerProfileUpdate.css';

const fields = [
  ['name', 'Outlet name'], ['khmerName', 'Outlet name (Khmer)'],
  ['ownerEnglish', 'Owner name (English)'], ['ownerKhmer', 'Owner name (Khmer)'],
  ['phone', 'Phone number'], ['channel', 'Channel'], ['subChannel', 'Sub channel'],
  ['outletType', 'Outlet type'], ['province', 'Province / city'],
  ['area', 'Area / district'], ['commune', 'Commune / sangkat'], ['address', 'Address'],
] as const;
type Field = (typeof fields)[number][0];
type Changes = Partial<Record<Field, string>>;
export type ProfileUpdateRequest = { id: string; customerId: string; createdAt: string; status: 'pending'; changes: Changes; previous: Changes; reason: string };
export const profileRequestKey = 'sfa-se-profile-update-requests';

export function CustomerProfileUpdate({ customer, pending, onBack, onSubmitted }: { customer: Customer; pending: ProfileUpdateRequest | null; onBack: () => void; onSubmitted: (request: ProfileUpdateRequest) => void }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(([key]) => [key, pending?.changes[key] ?? customer[key] ?? ''])) as Record<Field, string>);
  const [reason, setReason] = useState(pending?.reason || '');
  const [error, setError] = useState('');
  const changes = Object.fromEntries(fields.filter(([key]) => values[key].trim() !== (customer[key] || '').trim()).map(([key]) => [key, values[key].trim()])) as Changes;
  return <section className="prospect-detail-screen">
    <header className="prospect-detail-header"><DeviceStatusBar time="3:09" /><div className="prospect-detail-titlebar"><button type="button" onClick={onBack} aria-label="Back to customer profile"><ArrowLeft size={22} /></button><h1>Request profile update</h1></div></header>
    <form className="se-profile-update" onSubmit={(event) => {
      event.preventDefault(); setError('');
      if (pending) return;
      if (!Object.keys(changes).length) { setError('Change at least one profile field.'); return; }
      if (!/^\+?[\d\s()-]{8,20}$/.test(values.phone.trim())) { setError('Enter a valid phone number.'); return; }
      try {
        const saved = JSON.parse(localStorage.getItem(profileRequestKey) || '[]') as ProfileUpdateRequest[];
        if (!Array.isArray(saved)) throw new Error('Invalid saved requests');
        if (saved.some((request) => request.customerId === customer.id && request.status === 'pending')) { setError('This customer already has a pending request. Reopen the profile to view it.'); return; }
        const request: ProfileUpdateRequest = { id: crypto.randomUUID(), customerId: customer.id, createdAt: new Date().toISOString(), status: 'pending', changes, previous: Object.fromEntries(Object.keys(changes).map((key) => [key, customer[key as Field] || ''])), reason: reason.trim() };
        localStorage.setItem(profileRequestKey, JSON.stringify([request, ...saved]));
        onSubmitted(request);
      } catch { setError('Could not save the request on this device. Please try again.'); }
    }}>
      <div className="se-profile-request-note"><strong>{customer.name} · {customer.code}</strong><p>{pending ? 'Pending update request. Your current profile details are unchanged.' : 'Edit the details below and request a profile update.'}</p><p>Prototype: requests are saved on this device. Approval service is not connected.</p></div>
      <fieldset disabled={Boolean(pending)}><legend>Profile details</legend>{fields.map(([key, label]) => <label key={key}>{label}{key === 'address' ? <textarea value={values[key]} required maxLength={500} onChange={(e) => setValues({ ...values, [key]: e.target.value })} /> : <input type={key === 'phone' ? 'tel' : 'text'} lang={key.toLowerCase().includes('khmer') ? 'km' : undefined} required={['name', 'phone', 'province', 'area', 'commune'].includes(key)} maxLength={key === 'phone' ? 20 : 150} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />}{changes[key] !== undefined && <small>Current: {customer[key] || 'Not provided'}</small>}</label>)}
      <label>Reason for update<textarea required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain what changed" /></label></fieldset>
      {error && <p className="se-profile-request-error" role="alert">{error}</p>}
      {!pending && <button className="shop-primary" type="submit" disabled={!Object.keys(changes).length}>Submit update request</button>}
      {pending && <output>Saved on {new Date(pending.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })} · Pending</output>}
    </form>
  </section>;
}
