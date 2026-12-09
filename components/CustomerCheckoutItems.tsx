import { useCustomerLanguage } from '@/context/CustomerLanguageContext';
import { Eye } from 'lucide-react';
import './CustomerOrderDetails.css';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import type { ProductItem } from './AddToCartScreen';

type CheckoutLine = ProductItem & { lineKey: string; quantity: number };

export function CustomerCheckoutItems({ lines, onPreview }: { lines: CheckoutLine[]; onPreview: () => void }) {
  const { t } = useCustomerLanguage();
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0,
  );

  return (
    <section
      className="order-detail-section"
      aria-labelledby="checkout-items-title"
    >
      <div className="order-detail-section-heading">
        <h2 id="checkout-items-title">{t('Order Items')}</h2>
        <button type="button" className="checkout-order-preview" onClick={onPreview}><Eye size={16} aria-hidden="true" />{t('Preview')}</button>
      </div>
      <ul className="order-detail-lines">
        {lines.map((line) => (
          <li key={line.lineKey}>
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
      <dl className="order-detail-totals">
        <div>
          <dt>{t('Subtotal')}</dt>
          <dd>${formatMoney(subtotal)}</dd>
        </div>
        <div>
          <dt>{t('VAT')}</dt>
          <dd>$0.00</dd>
        </div>
        <div className="order-detail-total">
          <dt>{t('Total USD')}</dt>
          <dd>${formatMoney(subtotal)}</dd>
        </div>
        <div className="order-detail-total">
          <dt>{t('Total KHR')}</dt>
          <dd>៛{formatQuantity(Math.round(subtotal * 4000))}</dd>
        </div>
      </dl>
    </section>
  );
}
