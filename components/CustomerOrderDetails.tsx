'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import './CustomerOrderDetails.css';
import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  StickyNote,
} from 'lucide-react';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import { formatDeliveryTime } from '@/lib/delivery-time.mjs';
import type { CustomerOrder } from './CustomerOrders';

const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date)
    : 'Not set';
};

export function CustomerOrderDetails({
  order,
  orderNumber,
  status,
  canReorder,
  onBack,
  onReorder,
}: {
  order: CustomerOrder;
  orderNumber: string;
  status: string;
  canReorder: boolean;
  onBack: () => void;
  onReorder: () => void;
}) {
  const { t } = useCustomerLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className="customer-orders customer-order-details"
      aria-labelledby="order-detail-title"
    >
      <header className="order-detail-header">
        <button type="button" onClick={onBack} aria-label={t('Back to orders')}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <h1 id="order-detail-title" ref={heading} tabIndex={-1}>
          {t('Order Details')}{' '}
        </h1>
      </header>
      <div className="order-detail-content">
        <section
          className="order-detail-summary"
          aria-label={t('Order summary')}
        >
          <div>
            <span>{t('Order number')}</span>
            <h2>{orderNumber}</h2>
          </div>
          <span className={`order-status-pill is-${status}`}>
            {t(status.charAt(0).toUpperCase() + status.slice(1))}
          </span>
          <p>
            <CalendarDays size={14} aria-hidden="true" /> {t('Ordered on')}{' '}
            {t(formatDate(order.createdAt))}
          </p>
        </section>

        <section
          className="order-detail-section"
          aria-labelledby="order-delivery-title"
        >
          <h2 id="order-delivery-title">{t('Delivery details')}</h2>
          <dl className="order-detail-delivery">
            <div className="order-detail-address">
              <dt>
                <MapPin size={15} aria-hidden="true" />{' '}
                {t('Delivery Location')}{' '}
              </dt>
              <dd>{order.address || t('Not set')}</dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={15} aria-hidden="true" />{' '}
                {t('Delivery Date')}{' '}
              </dt>
              <dd>
                {t(
                  formatDate(
                    order.deliveryDate
                      ? `${order.deliveryDate}T12:00:00+07:00`
                      : undefined,
                  ),
                )}
              </dd>
            </div>
            <div>
              <dt>
                <Clock3 size={15} aria-hidden="true" />{' '}
                {t('Delivery Time')}{' '}
              </dt>
              <dd>{order.deliveryTime ? formatDeliveryTime(order.deliveryTime) : t('Not set')}</dd>
            </div>
            {order.notes && (
              <div className="order-detail-notes">
                <dt>
                  <StickyNote size={15} aria-hidden="true" /> {t('Remark')}{' '}
                </dt>
                <dd>{order.notes}</dd>
              </div>
            )}
          </dl>
        </section>

        <section
          className="order-detail-section"
          aria-labelledby="order-detail-items-title"
        >
          <div className="order-detail-section-heading">
            <h2 id="order-detail-items-title">{t('Order Items')}</h2>
            <span>
              {formatQuantity(order.items)}{' '}
              {order.items === 1 ? t('item') : t('items')}
            </span>
          </div>
          {order.lines?.length ? (
            <ul className="order-detail-lines">
              {order.lines.map((line, index) => (
                <li key={`${line.productId}-${t(line.unit)}-${index}`}>
                  <div>
                    <h3>{line.name}</h3>
                    <p>
                      {formatQuantity(line.quantity)} {t(line.unit)} × $
                      {formatMoney(line.price)}
                    </p>
                  </div>
                  <strong>${formatMoney(line.quantity * line.price)}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="order-detail-missing-items">
              {t('Item details aren’t available for this order.')}{' '}
            </p>
          )}
          <dl className="order-detail-totals">
            <div>
              <dt>{t('Subtotal')}</dt>
              <dd>${formatMoney(order.total)}</dd>
            </div>
            <div>
              <dt>{t('VAT')}</dt>
              <dd>$0.00</dd>
            </div>
            <div className="order-detail-total">
              <dt>{t('Total USD')}</dt>
              <dd>${formatMoney(order.total)}</dd>
            </div>
            <div className="order-detail-total">
              <dt>{t('Total KHR')}</dt>
              <dd>៛{formatQuantity(Math.round(order.total * 4000))}</dd>
            </div>
          </dl>
        </section>
      </div>
      {canReorder && (
        <footer className="order-detail-actions">
          <button type="button" className="shop-primary" onClick={onReorder}>
            {t('Reorder')}{' '}
          </button>
        </footer>
      )}
    </section>
  );
}
