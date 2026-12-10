'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import Image from 'next/image';
import { useState } from 'react';
import { Phone } from 'lucide-react';
import { PhoneNumberInput } from './PhoneNumberInput';
import { CustomerOtpScreen } from './CustomerOtpScreen';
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
  if (verifyingPhone)
    return (
      <CustomerOtpScreen
        phone={verifyingPhone}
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
      <div className="shop-content shop-registration">
        <form
          className="shop-form customer-login-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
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
          <div className="shop-registration-brand">
            <Image
              className="shop-registration-logo"
              src="/assets/one-fraternity-logo.svg"
              alt="One Fraternity logo"
              width={96}
              height={96}
              unoptimized
              priority
            />
          </div>
          <div className="registration-intro">
            <h2>{t('Welcome back')}</h2>
            <p>{t('Log in to continue shopping.')}</p>
          </div>
          <label htmlFor="login-phone">
            {t('Phone')}{' '}
            <span className="registration-input-wrap">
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
                pattern={'[+0-9 \\(\\)\\-]{8,20}'}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
              />
            </span>
          </label>
          {error && (
            <p id="login-error" className="customer-auth-error" role="alert">
              {t(error)}
            </p>
          )}
          <button
            className="shop-primary"
            type="submit"
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? t('Logging in…') : t('Log in')}
          </button>
          <p className="customer-auth-switch">{t('Don’t have an account?')}</p>
          <button
            type="button"
            className="shop-secondary customer-login-register"
            onClick={onRegister}
          >
            {t('Register')}{' '}
          </button>
        </form>
      </div>
    </div>
  );
}
