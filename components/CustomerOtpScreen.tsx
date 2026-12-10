'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { Button } from './ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from './ui/input-otp';
import { DeviceStatusBar } from './DeviceStatusBar';
import { formatPhone } from '@/lib/format-phone';
import { previewVerificationCode } from '@/lib/customer-phone-verification.mjs';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';
import './CustomerOtpScreen.css';

export function CustomerOtpScreen({
  phone,
  onBack,
  onVerified,
}: {
  phone: string;
  onBack: () => void;
  onVerified: () => Promise<string | null>;
}) {
  const { t, language } = useCustomerLanguage();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(30);
  const [resendAt, setResendAt] = useState(() => Date.now() + 30000);
  const expires = useRef(Date.now() + 300000);
  const [attempts, setAttempts] = useState(0);
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const verifying = useRef(false);
  useEffect(() => {
    const timer = window.setInterval(
      () =>
        setRemaining(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000))),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [resendAt]);
  return (
    <div className="customer-store customer-otp-screen" lang={language}>
      <DeviceStatusBar time="9:41" />
      <header className="customer-otp-header">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Change phone number')}
          disabled={busy}
          onClick={onBack}
        >
          <ArrowLeft size={23} />
        </Button>
      </header>
      <div className="customer-otp-content">
        <div className="customer-otp-symbol">
          <ShieldCheck size={32} aria-hidden="true" />
        </div>
        <h1>{t('Verify your phone number')}</h1>
        <p>
          {t('Enter the 6-digit code for')}
          <strong>{formatPhone(phone)}</strong>
        </p>
        <Button
          variant="link"
          className="customer-otp-change"
          disabled={busy}
          onClick={onBack}
        >
          {t('Change phone number')}
        </Button>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (verifying.current || code.length !== 6 || attempts >= 5) return;
            setError('');
            setNotice('');
            if (Date.now() >= expires.current) {
              setError('This code has expired. Request a new code.');
              return;
            }
            if (code !== previewVerificationCode) {
              setAttempts((current) => current + 1);
              setError(
                attempts >= 4
                  ? 'Too many attempts. Request a new code.'
                  : 'Incorrect code. Please try again.',
              );
              input.current?.focus();
              return;
            }
            verifying.current = true;
            setBusy(true);
            try {
              const failure = await onVerified();
              if (failure) setError(failure);
            } catch {
              setError('Could not log in. Please try again.');
            } finally {
              verifying.current = false;
              setBusy(false);
            }
          }}
        >
          <label className="sr-only" htmlFor="customer-verification-code">
            {t('Verification code')}
          </label>
          <InputOTP
            id="customer-verification-code"
            ref={input}
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            disabled={busy || attempts >= 5}
            aria-invalid={Boolean(error)}
            aria-describedby="customer-otp-feedback"
            onChange={(value) => {
              setCode(value);
              setError('');
            }}
            containerClassName="customer-otp-input"
          >
            <InputOTPGroup>
              {Array.from({ length: 6 }, (_, index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <div id="customer-otp-feedback">
            {error && (
              <p className="customer-otp-error" role="alert">
                {t(error)}
              </p>
            )}
            {notice && (
              <p className="customer-otp-notice" role="status">
                {t(notice)}
              </p>
            )}
          </div>
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="customer-otp-verify"
            disabled={busy || code.length !== 6 || attempts >= 5}
            aria-busy={busy}
          >
            {busy ? t('Verifying…') : t('Verify and continue')}
          </Button>
        </form>
        <div className="customer-otp-resend">
          <span>{t('Didn’t get a code?')}</span>
          <Button
            variant="link"
            disabled={remaining > 0 || busy}
            onClick={() => {
              setCode('');
              setAttempts(0);
              setError('');
              setRemaining(30);
              setResendAt(Date.now() + 30000);
              expires.current = Date.now() + 300000;
              setNotice('A new preview code is ready.');
              input.current?.focus();
            }}
          >
            {remaining > 0
              ? t('Resend in {seconds}s', { seconds: remaining })
              : t('Resend code')}
          </Button>
        </div>
        <p className="customer-otp-demo">
          {t('Preview code: 123456. No SMS is sent.')}
        </p>
      </div>
    </div>
  );
}
