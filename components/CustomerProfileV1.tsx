'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Clock3,
  Files,
  ImageIcon,
  Map,
  Truck,
  UsersRound,
  X,
} from 'lucide-react';
import type { CustomerProfileV2 } from './CustomerProfileV2';
import type { Customer } from './CustomersScreen';
import { DeviceStatusBar } from './DeviceStatusBar';
import { customerRequest } from '@/lib/customer-api';
import './CustomerProfileV1.css';

type Update = {
  id: string;
  customerId: string;
  status: string;
  reason: string;
  createdAt: string;
  reviewReason?: string;
};
export function CustomerProfileV1({
  customer: suppliedCustomer,
  onBack,
}: ComponentProps<typeof CustomerProfileV2>) {
  const [customer, setCustomer] = useState<Customer>(suppliedCustomer);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [updates, setUpdates] = useState<Update[]>([]);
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
          data.customers.find((c) => c.id === suppliedCustomer.id) ||
            suppliedCustomer,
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
    ['Owner Name', customer.ownerEnglish || customer.name],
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
    ['Default Address', defaultAddress?.address || customer.address],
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
  return (
    <section className="se-profile-v1" aria-label="Customer profile version 1">
      <header className="se-profile-v1-header">
        <DeviceStatusBar time="5:10" />
        <div className="se-profile-v1-titlebar">
          <button type="button" aria-label="Back to customers" onClick={onBack}>
            <ArrowLeft size={26} />
          </button>
          <h1>{customer.isProspect ? 'Prospect Detail' : 'Customer Detail'}</h1>
          <button
            type="button"
            aria-label="View update history"
            onClick={() => setHistoryOpen(true)}
          >
            <Clock3 size={25} />
          </button>
        </div>
      </header>
      <div className="se-profile-v1-body">
        <h2>General Information</h2>
        <section className="se-profile-v1-information">
          <div className="se-profile-v1-identity">
            <UsersRound size={48} strokeWidth={2} />
            <div>
              {customer.khmerName && <h3 lang="km">{customer.khmerName}</h3>}
              <p>{customer.name}</p>
            </div>
          </div>
          <dl>
            {rows.map(([label, value]) => (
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
                  {label === 'Phone Number' && value ? (
                    <a href={`tel:${value.replace(/\s/g, '')}`}>{value}</a>
                  ) : (
                    value || 'Not provided'
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <h2>Address</h2>
        <div className="se-profile-v1-addresses">
          {addresses.map((address) => (
            <article
              className="se-profile-v1-address"
              key={`${address.kind}-${address.id}`}
            >
              <div className="se-profile-v1-address-heading">
                <span className="se-profile-v1-placeholder">
                  <ImageIcon size={34} strokeWidth={1.4} />
                </span>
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
            </article>
          ))}
        </div>
      </div>
      {historyOpen && (
        <div
          className="se-profile-v1-history-backdrop"
          onClick={() => setHistoryOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Update history"
            className="se-profile-v1-history"
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <h2>Update history</h2>
              <button
                type="button"
                aria-label="Close update history"
                onClick={() => setHistoryOpen(false)}
              >
                <X size={22} />
              </button>
            </header>
            {error && <p role="alert">{error}</p>}
            {!updates.length && !error && <p>No update requests yet.</p>}
            {updates.map((update) => (
              <article key={update.id}>
                <strong>{update.status}</strong>
                <p>{update.reason}</p>
                <small>
                  {new Date(update.createdAt).toLocaleString('en-GB', {
                    timeZone: 'Asia/Phnom_Penh',
                  })}
                </small>
                {update.reviewReason && <p>{update.reviewReason}</p>}
              </article>
            ))}
          </section>
        </div>
      )}
    </section>
  );
}
