'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { Phone, X } from 'lucide-react';
import { PhoneNumberInput } from './PhoneNumberInput';
import { CustomerOtpScreen } from './CustomerOtpScreen';
import { CustomerLanguageSwitcher } from './CustomerLanguageSwitcher';
import {
  hasVerifiedPhone,
  rememberVerifiedPhone,
  phoneVerificationStorage,
} from '@/lib/customer-phone-verification.mjs';
import { DeviceStatusBar } from './DeviceStatusBar';

export function CustomerLogin({
  onLogin,
  onRegister,
}: {
  onLogin: (phone: string) => Promise<string | null>;
  onRegister: () => void;
}) {
  const { t, language } = useCustomerLanguage();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState<string | null>(null);
  const phoneInputRef = useRef<HTMLDivElement>(null);
  if (verifyingPhone)
    return (
      <CustomerOtpScreen
        onBack={() => setVerifyingPhone(null)}
        onVerified={async () => {
          const failure = await onLogin(verifyingPhone);
          if (!failure)
            rememberVerifiedPhone(verifyingPhone, phoneVerificationStorage());
          return failure;
        }}
      />
    );
  return (
    <div
      className="customer-store customer-registration-screen"
      lang={language}
    >
      <DeviceStatusBar time="9:41" />
      <div className="customer-login-topbar">
        <CustomerLanguageSwitcher />
      </div>
      <div className="shop-content shop-registration customer-login-content">
        <form
          className="shop-form customer-login-form"
          noValidate
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            const trimmed = phone.trim();
            const digits = trimmed.replace(/\D/g, '');
            if (!trimmed) {
              setError('Enter your phone number.');
              phoneInputRef.current?.querySelector('input')?.focus();
              return;
            }
            if (digits.length < 8 || !/^[+\d\s()-]{8,20}$/.test(trimmed)) {
              setError('Enter a valid phone number.');
              phoneInputRef.current?.querySelector('input')?.focus();
              return;
            }
            if (!hasVerifiedPhone(phone, phoneVerificationStorage())) {
              setError('');
              setVerifyingPhone(phone);
              return;
            }
            setBusy(true);
            setError('');
            try {
              setError((await onLogin(phone)) || '');
            } catch {
              setError('Could not log in. Please try again.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="customer-login-header">
            <div className="shop-registration-brand">
              <Image
                className="shop-registration-logo"
                src="/assets/one-fraternity-logo.svg"
                alt="One Fraternity logo"
                width={76}
                height={76}
                unoptimized
                priority
              />
            </div>
            <div className="registration-intro">
              <h2>{t('Welcome back')}</h2>
              <p>{t('Log in to continue shopping.')}</p>
            </div>
          </div>
          <div className="customer-login-center">
            <div className="customer-login-field">
              <label htmlFor="login-phone">{t('Phone')}</label>
              <div className="registration-input-wrap" ref={phoneInputRef}>
                <Phone size={18} aria-hidden="true" />
                <PhoneNumberInput
                  id="login-phone"
                  required
                  value={phone}
                  onValueChange={(value) => {
                    setPhone(value);
                    setError('');
                  }}
                  placeholder="e.g. 012 345 678"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error' : undefined}
                />
                {phone && (
                  <button
                    type="button"
                    className="customer-login-clear"
                    aria-label={t('Clear phone number')}
                    onClick={() => {
                      setPhone('');
                      setError('');
                      phoneInputRef.current?.querySelector('input')?.focus();
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            {error && (
              <p id="login-error" className="customer-auth-error" role="alert">
                {t(error)}
              </p>
            )}
            <button
              className="shop-primary"
              type="submit"
              disabled={busy || !phone.trim()}
              aria-busy={busy}
            >
              {busy ? t('Logging in…') : t('Log in')}
            </button>
          </div>
          <div className="customer-login-footer">
            <div className="customer-auth-divider">
              <span>{t('Don’t have an account?')}</span>
            </div>
            <button
              type="button"
              className="shop-secondary customer-login-register"
              onClick={onRegister}
            >
              {t('Register')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
