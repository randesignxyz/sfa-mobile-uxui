'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import './CustomerApprovalScreen.css';
import { useRef } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import {
  ArrowLeft,
  Check,
  Clock3,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  Phone,
  XCircle,
} from 'lucide-react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { formatPhone } from '@/lib/format-phone';

type Props = {
  name: string;
  shopName: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  checking?: boolean;
  error?: string;
  notice?: 'registered' | 'pending' | null;
  onDismissNotice?: () => void;
  onCheckStatus: () => void;
  onContinue: () => void;
  onBackToLogin: () => void;
};

/** The connected backend determines approval status and shopping access. */
export function CustomerApprovalScreen({
  name,
  shopName,
  phone,
  status,
  rejectionReason,
  checking = false,
  error,
  notice = null,
  onDismissNotice,
  onCheckStatus,
  onContinue,
  onBackToLogin,
}: Props) {
  const { t, language } = useCustomerLanguage();
  const screen = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const approved = status === 'approved';
  const rejected = status === 'rejected';
  const Icon = approved ? ShieldCheck : rejected ? XCircle : Clock3;
  return (
    <div
      className="customer-store customer-approval-screen"
      lang={language}
      ref={screen}
    >
      <DeviceStatusBar time="9:41" />
      <div className="shop-content shop-registration">
        <section
          className="customer-approval"
          aria-labelledby="customer-approval-title"
        >
          <div className="approval-intro">
            <div className={`customer-approval-icon is-${status}`}>
              <Icon size={36} strokeWidth={1.6} aria-hidden="true" />
            </div>
            <output className={`approval-status is-${status}`}>
              {approved
                ? t('Approved')
                : rejected
                  ? t('Not approved')
                  : t('Pending review')}
            </output>
            <h1 id="customer-approval-title" ref={heading} tabIndex={-1}>
              {approved
                ? t('You’re ready to shop')
                : rejected
                  ? t('Registration not approved')
                  : t('Waiting for approval')}
            </h1>
            <p>
              {approved
                ? t('Welcome, {name}. Your account is ready.', { name })
                : rejected
                  ? t(
                      'Hello, {name}. Please review the note from our team below.',
                      { name },
                    )
                  : t(
                      'Thanks, {name}! Your registration is with our team. You can start shopping once it’s approved.',
                      { name },
                    )}
            </p>
          </div>
          <section
            className="approval-account-card"
            aria-label={t('Submitted registration')}
          >
            <h2 className="approval-card-title">{t('Registration details')}</h2>
            <div className="approval-shop">
              <span className="approval-shop-icon">
                <Store size={20} aria-hidden="true" />
              </span>
              <div>
                <span>{t('Your shop')}</span>
                <h3>{shopName || 'Shop name not provided'}</h3>
              </div>
              <Check
                size={15}
                className="approval-submitted-check"
                aria-label={t('Submitted')}
              />
            </div>
            <dl className="approval-contact">
              <div>
                <dt>
                  <UserRound size={14} aria-hidden="true" /> {t('Name')}{' '}
                </dt>
                <dd>{name}</dd>
              </div>
              <div>
                <dt>
                  <Phone size={14} aria-hidden="true" /> {t('Phone')}{' '}
                </dt>
                <dd>{formatPhone(phone)}</dd>
              </div>
            </dl>
          </section>
          {!approved && !rejected && (
            <ol
              className="customer-approval-steps"
              aria-label={t('Registration progress')}
            >
              <li className="is-complete">
                <span className="approval-step-icon">
                  <Check size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong>{t('Submitted')}</strong>
                  <p>{t('Received')}</p>
                </div>
              </li>
              <li className="is-current" aria-current="step">
                <span className="approval-step-icon">
                  <Clock3 size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong>{t('Team review')}</strong>
                  <p>{t('In progress')}</p>
                </div>
              </li>
              <li className="is-upcoming">
                <span className="approval-step-icon">
                  <ShoppingBag size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong>{t('Start shopping')}</strong>
                  <p>{t('After approval')}</p>
                </div>
              </li>
            </ol>
          )}
          {rejected && rejectionReason && (
            <div className="customer-approval-note">
              <strong>{t('Note from our team')}</strong>
              <p>{rejectionReason}</p>
            </div>
          )}
          <div className="approval-actions">
            {error && (
              <p className="customer-auth-error" role="alert">
                {t(error)}
              </p>
            )}
            <button
              type="button"
              className="shop-primary customer-approval-check"
              onClick={approved ? onContinue : onCheckStatus}
              disabled={checking}
              aria-busy={checking}
            >
              {!approved && (
                <RefreshCw
                  size={16}
                  className={checking ? 'approval-refreshing' : undefined}
                  aria-hidden="true"
                />
              )}
              {checking
                ? t('Checking…')
                : approved
                  ? t('Start shopping')
                  : t('Check status')}
            </button>
            {!approved && !rejected && (
              <div className="approval-auto-update">
                <p className="approval-live-note">
                  <span aria-hidden="true" />
                  {t('Status updates automatically')}{' '}
                </p>
                <p>
                  {t('You can log back in anytime to check your approval.')}
                </p>
              </div>
            )}
            <button
              type="button"
              className="approval-back"
              onClick={onBackToLogin}
              disabled={checking}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {t('Back to login')}{' '}
            </button>
          </div>
        </section>
      </div>
      <AlertDialog.Root
        open={status === 'pending' && Boolean(notice)}
        onOpenChange={(open) => {
          if (!open) onDismissNotice?.();
        }}
      >
        <AlertDialog.Portal container={screen}>
          <AlertDialog.Backdrop className="approval-notice-backdrop" />
          <AlertDialog.Popup className="approval-notice" finalFocus={heading}>
            <div className="approval-notice-icon" aria-hidden="true">
              {notice === 'registered' ? (
                <Check size={28} />
              ) : (
                <Clock3 size={28} />
              )}
            </div>
            <AlertDialog.Title className="approval-notice-title">
              {notice === 'registered'
                ? t('Registration submitted')
                : t('Approval pending')}
            </AlertDialog.Title>
            <AlertDialog.Description className="approval-notice-description">
              {notice === 'registered'
                ? t(
                    'We’ve received your registration. Our team needs to approve your account before you can start shopping.',
                  )
                : t(
                    'Your registration is still waiting for approval. You can start shopping after our team approves your account.',
                  )}
            </AlertDialog.Description>
            <AlertDialog.Close className="shop-primary approval-notice-continue">
              {t('View approval status')}{' '}
            </AlertDialog.Close>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
