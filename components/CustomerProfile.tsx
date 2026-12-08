'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import { useState } from 'react';
import { PhoneNumberInput } from './PhoneNumberInput';
import {
  UserRound,
  Phone,
  MapPin,
  Pencil,
  ChevronRight,
  Package,
  LogOut,
  CheckCircle2,
  ArrowLeft,
  ShoppingBag,
  Store,
} from 'lucide-react';
import {
  CustomerLocationPicker,
  type CustomerLocation,
} from './CustomerLocationPicker';

type ProfileDetails = {
  name: string;
  shopName: string;
  phone: string;
  address: string;
  location: CustomerLocation | null;
};

type Props = ProfileDetails & {
  active: boolean;
  orderCount: number;
  cartCount: number;
  onCart: () => void;
  onSave: (details: ProfileDetails) => Promise<void>;
  onOrders: () => void;
  onSignOut: () => void;
};

export function CustomerProfile({
  name,
  shopName,
  phone,
  address,
  location,
  active,
  orderCount,
  cartCount,
  onCart,
  onSave,
  onOrders,
  onSignOut,
}: Props) {
  const { t } = useCustomerLanguage();
  const [editing, setEditing] = useState<'details' | 'location' | null>(null);
  const [draft, setDraft] = useState<ProfileDetails>({
    name,
    shopName,
    phone,
    address,
    location,
  });
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const edit = (section: 'details' | 'location') => {
    setDraft({ name, shopName, phone, address, location });
    setSaved('');
    setSaveError('');
    setEditing(section);
  };
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  if (editing)
    return (
      <div className="customer-profile">
        <button className="profile-back" onClick={() => setEditing(null)}>
          <ArrowLeft size={17} /> {t('Back to profile')}{' '}
        </button>
        <div className="profile-editor-heading">
          <h2>
            {editing === 'details'
              ? t('Personal information')
              : t('Delivery location')}
          </h2>
          <p>
            {editing === 'details'
              ? t('Keep your contact details up to date.')
              : t('Choose where you’d like your orders delivered.')}
          </p>
        </div>
        <form
          className="shop-form profile-editor"
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              !draft.name.trim() ||
              !draft.shopName.trim() ||
              !draft.phone.trim() ||
              (editing === 'location' && !draft.location)
            )
              return;
            if (saving) return;
            setSaving(true);
            setSaveError('');
            try {
              await onSave({
                ...draft,
                name: draft.name.trim(),
                shopName: draft.shopName.trim(),
                phone: draft.phone.trim(),
                address: draft.address.trim(),
              });
              setSaved(
                editing === 'details'
                  ? 'Personal information updated.'
                  : 'Delivery location updated.',
              );
              setEditing(null);
            } catch (error) {
              setSaveError(
                error instanceof Error
                  ? error.message
                  : 'Could not save profile.',
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          {editing === 'details' ? (
            <>
              <label>
                {t('Name')}{' '}
                <input
                  autoComplete="name"
                  required
                  pattern={'.*\\S.*'}
                  maxLength={100}
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                />
              </label>
              <label>
                {t('Shop Name')}{' '}
                <input
                  required
                  autoComplete="organization"
                  pattern={'.*\\S.*'}
                  maxLength={150}
                  value={draft.shopName}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      shopName: event.target.value,
                    }))
                  }
                />
              </label>
              <label htmlFor="profile-phone">
                {t('Phone')}{' '}
                <PhoneNumberInput
                  id="profile-phone"
                  autoComplete="tel"
                  required
                  pattern={'[+0-9 \\(\\)\\-]{8,20}'}
                  value={draft.phone}
                  onValueChange={(phone) =>
                    setDraft((current) => ({ ...current, phone }))
                  }
                />
              </label>
            </>
          ) : (
            <>
              {active && (
                <CustomerLocationPicker
                  value={draft.location}
                  onChange={(point) =>
                    setDraft((current) => ({
                      ...current,
                      location: point,
                      address:
                        !current.address.trim() ||
                        current.address ===
                          `${current.location?.lat.toFixed(6)}, ${current.location?.lng.toFixed(6)}`
                          ? `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`
                          : current.address,
                    }))
                  }
                />
              )}
              <label>
                {t('Address details')}{' '}
                <textarea
                  required
                  autoComplete="street-address"
                  maxLength={500}
                  placeholder={t('House, street, area and city')}
                  value={draft.address}
                  onChange={(e) =>
                    setDraft((current) => ({
                      ...current,
                      address: e.target.value,
                    }))
                  }
                />
              </label>
            </>
          )}
          {saveError && (
            <p role="alert" className="customer-auth-error">
              {t(saveError)}
            </p>
          )}
          <div className="profile-edit-actions">
            <button
              type="button"
              className="profile-cancel"
              onClick={() => setEditing(null)}
            >
              {t('Cancel')}{' '}
            </button>
            <button
              type="submit"
              className="shop-primary"
              disabled={saving || (editing === 'location' && !draft.location)}
            >
              {saving ? t('Saving…') : t('Save changes')}
            </button>
          </div>
        </form>
      </div>
    );

  return (
    <div className="customer-profile">
      <section className="profile-identity" aria-label={t('Account summary')}>
        <div className="profile-avatar" aria-hidden="true">
          {initials || <UserRound size={28} />}
        </div>
        <div className="profile-identity-info">
          <span>{t('Welcome back')}</span>
          <h2>
            {t('Hello,')} {name}
          </h2>
          <p>{phone}</p>
        </div>
        <button
          className="profile-hero-edit"
          aria-label={t('Edit profile')}
          title={t('Edit profile')}
          onClick={() => edit('details')}
        >
          <Pencil size={17} />
        </button>
      </section>
      {saved && (
        <output className="profile-saved">
          <CheckCircle2 size={16} />
          {t(saved)}
        </output>
      )}
      <div className="profile-shortcuts">
        <button className="profile-shortcut" onClick={onOrders}>
          <span className="profile-shortcut-top">
            <Package size={21} />
            <ChevronRight size={16} />
          </span>
          <span className="profile-shortcut-label">
            {t('My orders')} <strong>{orderCount}</strong>
          </span>
        </button>
        <button className="profile-shortcut" onClick={onCart}>
          <span className="profile-shortcut-top">
            <ShoppingBag size={21} />
            <ChevronRight size={16} />
          </span>
          <span className="profile-shortcut-label">
            {t('My cart')} <strong>{cartCount}</strong>
          </span>
        </button>
      </div>
      <section className="profile-card" aria-labelledby="profile-details-title">
        <div className="profile-card-heading">
          <h3 id="profile-details-title">{t('Personal information')}</h3>
          <button
            className="profile-icon-edit"
            aria-label={t('Edit personal information')}
            title={t('Edit personal information')}
            onClick={() => edit('details')}
          >
            <Pencil size={15} />
          </button>
        </div>
        <div className="profile-info-row">
          <UserRound size={18} />
          <div>
            <span>{t('Full name')}</span>
            <p>{name}</p>
          </div>
        </div>
        <div className="profile-info-row">
          <Store size={18} />
          <div>
            <span>{t('Shop Name')}</span>
            <p>{shopName || t('Not provided')}</p>
          </div>
        </div>
        <div className="profile-info-row">
          <Phone size={18} />
          <div>
            <span>{t('Phone number')}</span>
            <p>{phone}</p>
          </div>
        </div>
      </section>
      <section
        className="profile-card"
        aria-labelledby="profile-location-title"
      >
        <div className="profile-card-heading">
          <h3 id="profile-location-title">{t('Delivery location')}</h3>
          <button
            className="profile-icon-edit"
            aria-label={t('Edit delivery location')}
            title={t('Edit delivery location')}
            onClick={() => edit('location')}
          >
            <Pencil size={15} />
          </button>
        </div>
        {location && (
          <div className="profile-map-preview">
            <iframe
              src={`/location-picker.html?preview=1&lat=${location.lat}&lng=${location.lng}`}
              title={t('Saved delivery location')}
              loading="lazy"
            />
            <span>
              <MapPin size={12} /> {t('Default delivery location')}{' '}
            </span>
          </div>
        )}
        <div className="profile-info-row">
          <MapPin size={18} />
          <div>
            <span>{t('Default location')}</span>
            <p>
              {location &&
              address ===
                `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
                ? t('Pinned delivery location')
                : address}
            </p>
            {location && (
              <small className="profile-coordinates">
                {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
              </small>
            )}
            {location && (
              <a
                className="profile-map-link"
                href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('View on map')} <ChevronRight size={12} />
              </a>
            )}
          </div>
        </div>
      </section>
      <button className="profile-signout" onClick={onSignOut}>
        <LogOut size={17} />
        {t('Sign out')}{' '}
      </button>
    </div>
  );
}
