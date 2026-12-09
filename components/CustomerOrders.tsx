'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import './CustomerOrders.css';

import {
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CustomerOrderDetails } from './CustomerOrderDetails';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Package,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import { getOrderDisplayNumbers } from '@/lib/order-numbers';

export type CustomerOrder = {
  id: string;
  total: number;
  items: number;
  address: string;
  deliveryDate?: string;
  deliveryTime?: string;
  notes?: string;
  deliveryLocation?: { lat: number; lng: number };
  createdAt?: string;
  status?: string;
  shopName?: string;
  lines?: {
    productId: number;
    name: string;
    unit: string;
    quantity: number;
    price: number;
  }[];
};
const pastStatuses = new Set(['completed', 'delivered', 'cancelled']);
const statusOf = (order: CustomerOrder) =>
  (order.status || 'pending').toLowerCase().replace('canceled', 'cancelled');
const label = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const dateKey = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
const parseDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date : null;
};
const dateLabel = (value?: string) => {
  const date = parseDate(value);
  return date
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date)
    : 'Date unavailable';
};

export function CustomerOrders({
  orders,
  shopName,
  confirmed,
  onDismissConfirmation,
  onBrowse,
  onReorder,
}: {
  orders: CustomerOrder[];
  shopName: string;
  confirmed: boolean;
  onDismissConfirmation: () => void;
  onBrowse: () => void;
  onReorder: (order: CustomerOrder) => void;
}) {
  const { t } = useCustomerLanguage();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [date, setDate] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const feed = useRef<HTMLDivElement>(null);
  const listScroll = useRef(0);
  const lastOpenedId = useRef<string | null>(null);
  const successDialog = useRef<HTMLDialogElement>(null);
  const successAction = useRef<HTMLButtonElement>(null);
  const ordersHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!confirmed || !successDialog.current || successDialog.current.open) return;
    successDialog.current.showModal();
    successAction.current?.focus();
  }, [confirmed]);
  const selectedOrder = orders.find((order) => order.id === selectedId);
  useLayoutEffect(() => {
    if (selectedOrder || !feed.current) return;
    feed.current.scrollTop = listScroll.current;
    if (lastOpenedId.current) {
      feed.current
        .querySelector<HTMLButtonElement>(
          `[data-order-id="${CSS.escape(lastOpenedId.current)}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  }, [selectedOrder]);
  const orderNumbers = useMemo(() => getOrderDisplayNumbers(orders), [orders]);
  const statuses =
    tab === 'active'
      ? ['all', 'pending', 'accepted']
      : ['all', 'completed', 'delivered', 'cancelled'];
  const filtered = useMemo(
    () =>
      orders
        .filter((order) => {
          const orderStatus = statusOf(order);
          const matchesTab = pastStatuses.has(orderStatus) === (tab === 'past');
          const submitted = parseDate(order.createdAt);
          return (
            matchesTab &&
            (status === 'all' || orderStatus === status) &&
            (!date || (submitted && dateKey(submitted) === date)) &&
            `${orderNumbers.get(order.id)} ${order.id} ${order.shopName || shopName} ${order.address}`
              .toLowerCase()
              .includes(query.trim().toLowerCase())
          );
        })
        .sort(
          (a, b) =>
            (parseDate(b.createdAt)?.getTime() || 0) -
            (parseDate(a.createdAt)?.getTime() || 0),
        ),
    [orders, orderNumbers, tab, status, date, query, shopName],
  );
  const now = new Date();
  const today = dateKey(now);
  const yesterday = dateKey(new Date(now.getTime() - 86400000));
  const groups = new Map<string, { title: string; orders: CustomerOrder[] }>();
  filtered.forEach((order) => {
    const submitted = parseDate(order.createdAt);
    const key = submitted ? dateKey(submitted) : 'older';
    if (!groups.has(key))
      groups.set(key, {
        title:
          key === today
            ? 'Today'
            : key === yesterday
              ? 'Yesterday'
              : submitted
                ? dateLabel(order.createdAt)
                : 'Older orders',
        orders: [],
      });
    groups.get(key)!.orders.push(order);
  });
  const clear = () => {
    setStatus('all');
    setDate('');
    setQuery('');
  };
  const openOrder = (event: MouseEvent<HTMLButtonElement>) => {
    const orderId = event.currentTarget.dataset.orderId;
    if (!orderId) return;
    listScroll.current = feed.current?.scrollTop || 0;
    lastOpenedId.current = orderId;
    setSelectedId(orderId);
  };
  const hasFilters = status !== 'all' || Boolean(date || query);

  if (selectedOrder) {
    const orderStatus = statusOf(selectedOrder);
    return (
      <CustomerOrderDetails
        key={selectedOrder.id}
        order={selectedOrder}
        orderNumber={orderNumbers.get(selectedOrder.id) || selectedOrder.id}
        status={orderStatus}
        canReorder={
          pastStatuses.has(orderStatus) && Boolean(selectedOrder.lines?.length)
        }
        onBack={() => setSelectedId(null)}
        onReorder={() => onReorder(selectedOrder)}
      />
    );
  }

  return (
    <section className="customer-orders" aria-label={t('My Orders')}>
      <header className="customer-orders-header">
        <h1 ref={ordersHeading} tabIndex={-1}>{t('My Orders')}</h1>
        <button
          type="button"
          className="orders-search-toggle"
          aria-label={searchOpen ? t('Close order search') : t('Search orders')}
          aria-expanded={searchOpen}
          onClick={() => setSearchOpen((current) => !current)}
        >
          {searchOpen ? <X size={20} /> : <Search size={20} />}
        </button>
      </header>
      {searchOpen && (
        <label className="orders-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label={t('Search order number, shop or address')}
            placeholder={t('Search order number, shop or address')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              aria-label={t('Clear search')}
              type="button"
              onClick={() => setQuery('')}
            >
              <X size={15} />
            </button>
          )}
        </label>
      )}
      <fieldset className="orders-tabs" aria-label={t('Order period')}>
        {(['active', 'past'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => {
              setTab(value);
              setStatus('all');
            }}
          >
            {value === 'active' ? t('Active Orders') : t('Past Orders')}
          </button>
        ))}
      </fieldset>
      <div className="orders-filter-bar">
        <button
          type="button"
          className={`orders-filter-toggle ${date ? 'is-filtered' : ''}`}
          aria-label={t('Filter by order date')}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((current) => !current)}
        >
          <SlidersHorizontal size={19} />
        </button>
        <fieldset
          className="orders-status-filters"
          aria-label={t('Order status')}
        >
          {statuses.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {t(label(value))}
            </button>
          ))}
        </fieldset>
      </div>
      {filtersOpen && (
        <div className="orders-date-filter">
          <label>
            {t('Order date')}{' '}
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <button type="button" onClick={clear}>
            {t('Clear filters')}{' '}
          </button>
        </div>
      )}
      <div className="orders-feed" ref={feed}>
        {filtered.length ? (
          [...groups.entries()].map(([key, group]) => (
            <section
              key={key}
              className="orders-day-group"
              aria-label={t(group.title)}
            >
              <h2>
                {t(group.title)} <span>({group.orders.length})</span>
              </h2>
              {group.orders.map((order) => {
                const orderNumber = orderNumbers.get(order.id) || order.id;
                const orderStatus = statusOf(order);
                const reorderAvailable =
                  pastStatuses.has(orderStatus) && Boolean(order.lines?.length);
                return (
                  <article key={order.id} className="customer-order-card">
                    <button
                      type="button"
                      className="order-card-heading"
                      data-order-id={order.id}
                      aria-label={t('View details for order {number}', {
                        number: orderNumber,
                      })}
                      onClick={openOrder}
                    >
                      <span className="order-number-avatar">
                        <FileText size={20} aria-hidden="true" />
                      </span>
                      <strong>{orderNumber}</strong>
                      <span className={`order-status-pill is-${orderStatus}`}>
                        {t(label(orderStatus))}
                      </span>
                    </button>
                    <div className="order-card-metadata">
                      <span title={t('Delivery date')}>
                        <CalendarDays size={12} aria-hidden="true" />
                        {order.deliveryDate
                          ? t('Delivery: {date}', {
                              date: dateLabel(
                                `${order.deliveryDate}T12:00:00+07:00`,
                              ),
                            })
                          : t('Delivery date not set')}
                      </span>
                      <span>
                        <ShoppingBag size={12} aria-hidden="true" />
                        {t('Order')}{' '}
                      </span>
                      <span>
                        <CalendarDays size={12} aria-hidden="true" />
                        {dateLabel(order.createdAt)}
                      </span>
                      <span>
                        <Package size={12} aria-hidden="true" />
                        {formatQuantity(order.items)}{' '}
                        {order.items === 1 ? t('item') : t('items')}
                      </span>
                    </div>
                    <div className="order-card-footer">
                      <strong>${formatMoney(order.total)}</strong>
                      <button
                        type="button"
                        className="order-reorder"
                        disabled={!reorderAvailable}
                        title={
                          reorderAvailable
                            ? t('Add these items to your cart')
                            : t(
                                'Reorder is available for past orders with saved items',
                              )
                        }
                        onClick={() => onReorder(order)}
                      >
                        {t('Reorder')}{' '}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ))
        ) : (
          <div className="orders-empty">
            <Package size={38} />
            <h2>
              {hasFilters
                ? t('No matching orders')
                : tab === 'past'
                  ? t('No past orders yet')
                  : t('No active orders')}
            </h2>
            <p>
              {hasFilters
                ? t('Try another status, date or search.')
                : tab === 'past'
                  ? t('Completed and delivered orders will appear here.')
                  : t('Your new orders will appear here.')}
            </p>
            <button type="button" onClick={hasFilters ? clear : onBrowse}>
              {hasFilters ? t('Clear filters') : t('Browse products')}
            </button>
          </div>
        )}
      </div>
      <button type="button" className="orders-new-order" onClick={onBrowse}>
        <Plus size={20} aria-hidden="true" />
        <span>{t('New Order')}</span>
      </button>
      {confirmed && (
        <dialog
          ref={successDialog}
          className="orders-success-modal"
          aria-labelledby="orders-success-title"
          onClose={() => {
            onDismissConfirmation();
            ordersHeading.current?.focus({ preventScroll: true });
          }}
        >
          <button type="button" className="orders-success-close" aria-label={t('Close')} onClick={() => successDialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          <span className="orders-success-icon"><CheckCircle2 size={38} strokeWidth={1.8} aria-hidden="true" /></span>
          <h2 id="orders-success-title">{t('Order placed successfully')}</h2>
          {orders[0] && <p className="orders-success-reference">{t('Order number')}<strong>{orderNumbers.get(orders[0].id) || orders[0].id}</strong></p>}
          <button ref={successAction} type="button" className="shop-primary" onClick={() => successDialog.current?.close()}>{t('View orders')}</button>
        </dialog>
      )}
    </section>
  );
}
