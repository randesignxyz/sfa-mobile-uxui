import { useCustomerLanguage } from '@/context/CustomerLanguageContext';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import type { ProductItem } from './AddToCartScreen';

type CheckoutLine = ProductItem & { lineKey: string; quantity: number };

export function CustomerCheckoutItems({ lines }: { lines: CheckoutLine[] }) {
  const { t } = useCustomerLanguage();
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0,
  );

  return (
    <section
      className="checkout-order-items"
      aria-labelledby="checkout-items-title"
    >
      <h2 id="checkout-items-title">{t('Order Items')}</h2>
      <ul className="checkout-item-list">
        {lines.map((line) => (
          <li className="checkout-item-card" key={line.lineKey}>
            <div className="checkout-item-main">
              <div className="checkout-item-image">
                <Image
                  unoptimized
                  src={line.image}
                  alt={line.name}
                  width={64}
                  height={64}
                  style={{ objectFit: line.imageFit || 'contain' }}
                />
              </div>
              <div className="checkout-item-info">
                <h3>{line.name}</h3>
                <p className="checkout-item-code">{line.code}</p>
              </div>
              <div className="checkout-item-price">
                <span>
                  {formatQuantity(line.quantity)} {t(line.unit)} × $
                  {formatMoney(line.price)}
                </span>
                <strong>${formatMoney(line.quantity * line.price)}</strong>
              </div>
            </div>
            {line.pack && line.unit === 'Case' && (
              <details className="checkout-included-items">
                <summary>
                  <span>
                    {t('Included Items')}{' '}
                    <span>
                      {t('(Per 1')} {t(line.unit)})
                    </span>
                  </span>
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <div className="checkout-included-content">
                  <span>{line.name}</span>
                  <strong>{line.pack.replace(/^x\s*/i, '')}</strong>
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>
      <dl className="checkout-order-totals">
        <div>
          <dt>{t('Subtotal')}</dt>
          <dd>${formatMoney(subtotal)}</dd>
        </div>
        <div>
          <dt>{t('VAT')}</dt>
          <dd>$0.00</dd>
        </div>
        <div className="checkout-grand-total">
          <dt>{t('Total USD')}</dt>
          <dd>${formatMoney(subtotal)}</dd>
        </div>
        <div className="checkout-grand-total">
          <dt>{t('Total KHR')}</dt>
          <dd>៛{formatQuantity(Math.round(subtotal * 4000))}</dd>
        </div>
      </dl>
    </section>
  );
}
