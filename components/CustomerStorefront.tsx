'use client';

import './CustomerStorefront.css';
import './CustomerCheckout.css';
import './CustomerFormFields.css';
import './CustomerHome.css';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PhoneNumberInput } from './PhoneNumberInput';
import {
  ShoppingBag,
  UserRound,
  Search,
  Package,
  Store,
  Home,
  Plus,
  Phone,
  List,
  LayoutGrid,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  Clock3,
  TrendingUp,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import { Calendar } from './ui/calendar';
import { todayInCambodia } from '@/lib/delivery-details';
import { deliveryTimeSlots, formatDeliveryTime } from '@/lib/delivery-time.mjs';
import { formatPhone } from '@/lib/format-phone';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import type { ProductItem } from './AddToCartScreen';
import {
  CustomerLocationPicker,
  type CustomerLocation,
} from './CustomerLocationPicker';
import { CustomerApprovalScreen } from './CustomerApprovalScreen';
import {
  CustomerApiError,
  customerRequest as connectedCustomerRequest,
  type LocalCustomer,
} from '@/lib/customer-api';
import { staticCustomerRequest } from '@/lib/static-customer-shop';
import { CustomerLogin } from './CustomerLogin';
import { CustomerOrders, type CustomerOrder } from './CustomerOrders';
import { CustomerCheckoutItems } from './CustomerCheckoutItems';
import { CustomerProfile } from './CustomerProfile';
import { CartScreen, type CartLineItem } from './CartScreen';
import { OrderInvoicePreview } from './OrderInvoicePreview';
import { DeviceStatusBar } from './DeviceStatusBar';
import {
  CustomerLanguageProvider,
  useCustomerLanguageController,
} from '@/context/CustomerLanguageContext';
import { CustomerLanguageSwitcher } from './CustomerLanguageSwitcher';
import { CustomerHomeBanners } from './CustomerHomeBanners';
import { useSettings } from '@/context/SettingsContext';

type View = 'shop' | 'cart' | 'orders' | 'account' | 'checkout' | 'bag';
type Order = CustomerOrder;

export function CustomerStorefront({ active = true }: { active?: boolean }) {
  const { customerNavVisibility, customerShopMode, shopModeLoaded } = useSettings();
  const customerRequest = useCallback(<T,>(path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: unknown) => customerShopMode === 'static' ? staticCustomerRequest<T>(path, method, body) : connectedCustomerRequest<T>(path, method, body), [customerShopMode]);
  const customerLanguage = useCustomerLanguageController();
  const { language, t } = customerLanguage;
  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');
  const [account, setAccount] = useState<LocalCustomer | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [approvalNotice, setApprovalNotice] = useState<
    'registered' | 'pending' | null
  >(null);
  const [awaitingApprovalContinue, setAwaitingApprovalContinue] =
    useState(false);
  const [catalog, setCatalog] = useState<ProductItem[]>([]);
  const [topProductIds, setTopProductIds] = useState<number[]>([]);
  const [orderBusy, setOrderBusy] = useState(false);
  const requestVersion = useRef(0);
  const [location, setLocation] = useState<CustomerLocation | null>(null);
  const [view, setView] = useState<View>('shop');
  const [checkoutPreviewOpen, setCheckoutPreviewOpen] = useState(false);
  const [productView, setProductView] = useState<'list' | 'grid'>('list');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [inlineProductId, setInlineProductId] = useState<number | null>(null);
  const [activeUnitKey, setActiveUnitKey] = useState<string | null>(null);
  const replaceQtyOnNextKeyRef = useRef(false);
  const pendingProductFocus = useRef<number | null>(null);
  useEffect(() => {
    if (view !== 'cart' || inlineProductId === null) return;
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('.card-action-box') ||
        target?.closest('.shop-numeric-keypad')
      ) {
        return;
      }
      setInlineProductId(null);
    };
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [view, inlineProductId]);
  useEffect(() => {
    if (view !== 'cart' || pendingProductFocus.current === null) return;
    const card = document.getElementById(`shop-product-${pendingProductFocus.current}`);
    if (!card) return;
    card.scrollIntoView({ block: 'center' });
    const quantity = card.querySelector<HTMLInputElement>('input');
    quantity?.focus({ preventScroll: true });
    quantity?.select();
    pendingProductFocus.current = null;
  }, [view, inlineProductId, activeUnitKey]);
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const homeShopName = shopName.trim() || t('Your shop');
  const [phone, setPhone] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [address, setAddress] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [schedulePicker, setSchedulePicker] = useState<'date' | 'time' | null>(null);
  const [scheduleNow, setScheduleNow] = useState(0);
  useEffect(() => {
    if (view !== 'checkout' || !schedulePicker) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSchedulePicker(null);
    };
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.classList.contains('checkout-sheet-backdrop')) {
        setSchedulePicker(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onDocumentClick);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onDocumentClick);
    };
  }, [view, schedulePicker]);
  useEffect(() => {
    if (view !== 'checkout') return;
    const initial = window.setTimeout(() => setScheduleNow(Date.now()), 0);
    const timer = window.setInterval(() => setScheduleNow(Date.now()), 30000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [view]);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryLocation, setDeliveryLocation] =
    useState<CustomerLocation | null>(null);
  const [deliveryMapOpen, setDeliveryMapOpen] = useState(false);
  const [restoredAccountId, setRestoredAccountId] = useState<string | null>(
    null,
  );
  const applyAccount = useCallback((customer: LocalCustomer) => {
    setAccount(customer);
    if (customer.status !== 'approved') {
      setAwaitingApprovalContinue(true);
    }
    if (customer.status !== 'pending') setApprovalNotice(null);
    setName(customer.name);
    setShopName(customer.shopName || '');
    setPhone(formatPhone(customer.phone));
    setAddress(customer.address);
    setLocation(customer.location);
    setSignedIn(customer.status === 'approved');
    if (customer.status !== 'approved') {
      setInlineProductId(null);
      setView('shop');
    }
  }, []);
  const refreshAccount = useCallback(async () => {
    const version = requestVersion.current;
    setAuthBusy(true);
    setAuthError('');
    try {
      const { customer } = await customerRequest<{ customer: LocalCustomer }>(
        'me',
      );
      if (version !== requestVersion.current) return;
      applyAccount(customer);
      if (customer.status === 'approved') {
        const [{ products, topProductIds }, { orders: savedOrders }] = await Promise.all([
          customerRequest<{ products: ProductItem[]; topProductIds: number[] }>('products'),
          customerRequest<{ orders: Order[] }>('orders'),
        ]);
        if (version !== requestVersion.current) return;
        setCatalog(products);
        setTopProductIds(topProductIds || []);
        setOrders(savedOrders);
      }
    } catch (error) {
      if (version !== requestVersion.current) return;
      if (error instanceof CustomerApiError && error.status === 401) {
        // Keep the saved cart available when a service restart requires signing in again.
        setRestoredAccountId(null);
        setAccount(null);
        setApprovalNotice(null);
        setSignedIn(false);
        setCatalog([]);
        setOrders([]);
        setCart({});
        setInlineProductId(null);
      } else
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Could not check account status.',
        );
    } finally {
      if (version === requestVersion.current) setAuthBusy(false);
    }
  }, [applyAccount, setOrders, customerRequest]);
  const logout = async (nextScreen: 'login' | 'register' = 'login') => {
    requestVersion.current++;
    try {
      await customerRequest('logout', 'POST', {});
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Could not sign out.',
      );
      return;
    }
    try {
      if (account) sessionStorage.removeItem(`sfa-demo:${account.id}`);
    } catch {
      /* Storage can be unavailable. */
    }
    setRestoredAccountId(null);
    setAuthScreen(nextScreen);
    setAccount(null);
    setApprovalNotice(null);
    setAwaitingApprovalContinue(false);
    setSignedIn(false);
    setName('');
    setShopName('');
    setPhone('');
    setAddress('');
    setLocation(null);
    setCart({});
    setOrders([]);
    setCatalog([]);
    setInlineProductId(null);
    setConfirmed(false);
    setView('shop');
    setAuthError('');
    setAuthBusy(false);
  };
  const productCount = (id: number) =>
    (cart[id] || 0) +
    (cart[`${id}:pack`] || 0) +
    (cart[`${id}:alternate`] || 0);
  const lines = catalog
    .flatMap((p) => [
      { ...p, lineKey: String(p.id), quantity: cart[p.id] || 0 },
      ...(p.packUnit
        ? [
            {
              ...p,
              lineKey: `${p.id}:pack`,
              unit: p.packUnit,
              price: p.packPrice ?? (p.price > 5 ? 4 : 2.5),
              quantity: cart[`${p.id}:pack`] || 0,
            },
          ]
        : []),
      ...(p.alternateUnit
        ? [
            {
              ...p,
              lineKey: `${p.id}:alternate`,
              unit: p.alternateUnit,
              price: p.alternatePrice ?? p.price,
              quantity: cart[`${p.id}:alternate`] || 0,
            },
          ]
        : []),
    ])
    .filter((p) => p.quantity > 0);
  const count = lines.reduce((n, p) => n + p.quantity, 0);
  const total = lines.reduce((n, p) => n + p.price * p.quantity, 0);
  const cartLines: CartLineItem[] = lines.map((p) => ({
    id: p.lineKey,
    productId: p.id,
    productName: p.name,
    productCode: p.code,
    productImage: p.image,
    imageFit: p.imageFit,
    unit: p.unit,
    tier: 'STD',
    quantity: p.quantity,
    unitPrice: p.price,
    totalPrice: p.quantity * p.price,
  }));
  const products = catalog.filter(
    (p) =>
      (category === 'All' || p.category === category) &&
      `${p.name} ${p.code}`.toLowerCase().includes(search.toLowerCase()),
  );
  const pendingCount = orders.filter((order) => (order.status || 'pending').toLowerCase() === 'pending').length;
  const completedCount = orders.filter((order) => ['completed', 'delivered'].includes((order.status || '').toLowerCase())).length;
  const orderValue = orders.filter((order) => !['cancelled', 'canceled', 'rejected'].includes((order.status || '').toLowerCase())).reduce((sum, order) => sum + order.total, 0);
  const topProducts = topProductIds.flatMap((id) => { const product = catalog.find((item) => item.id === id); return product ? [product] : []; });
  const sampleTopProducts = ['Vital', 'Mee Chiet', 'OM'].flatMap((brand) => {
    const product = catalog.find((item) => item.category === brand);
    return product ? [product] : [];
  });
  const displayedTopProducts = topProducts.length ? topProducts : sampleTopProducts;
  const getUnitOptions = (p: ProductItem) => [
    { key: String(p.id), unit: p.unit, price: p.price },
    ...(p.packUnit
      ? [
          {
            key: `${p.id}:pack`,
            unit: p.packUnit,
            price: p.packPrice ?? (p.price > 5 ? 4 : 2.5),
          },
        ]
      : []),
    ...(p.alternateUnit
      ? [
          {
            key: `${p.id}:alternate`,
            unit: p.alternateUnit,
            price: p.alternatePrice ?? p.price,
          },
        ]
      : []),
  ];
  const updateQuantity = (key: string, quantity: number) => {
    if (!Number.isFinite(quantity)) return;
    setCart((current) => ({ ...current, [key]: Math.max(0, Math.min(10000, Math.trunc(quantity))) }));
  };
  const removeProduct = (productId: number) => {
    const product = catalog.find((item) => item.id === productId);
    const keysToClear = product
      ? getUnitOptions(product).map((option) => option.key)
      : [String(productId), `${productId}:pack`, `${productId}:alternate`];
    setCart((current) => {
      const next = { ...current };
      for (const key of keysToClear) {
        delete next[key];
      }
      return next;
    });
  };
  const activeKeyboardProduct =
    view === 'cart' && inlineProductId !== null
      ? catalog.find((item) => item.id === inlineProductId) || null
      : null;
  const activeKeyboardOptions = activeKeyboardProduct
    ? getUnitOptions(activeKeyboardProduct)
    : [];
  const activeKeyboardKey =
    activeKeyboardProduct &&
    activeKeyboardOptions.some((option) => option.key === activeUnitKey)
      ? (activeUnitKey as string)
      : activeKeyboardProduct
        ? String(activeKeyboardProduct.id)
        : '';
  const handleKeypadPress = (key: string) => {
    if (!activeKeyboardKey) return;
    const currentQty = cart[activeKeyboardKey] || 0;
    if (key === 'clear') {
      replaceQtyOnNextKeyRef.current = false;
      updateQuantity(activeKeyboardKey, 0);
      return;
    }
    if (key === 'backspace') {
      if (replaceQtyOnNextKeyRef.current) {
        replaceQtyOnNextKeyRef.current = false;
        updateQuantity(activeKeyboardKey, 0);
        return;
      }
      updateQuantity(activeKeyboardKey, Math.floor(currentQty / 10));
      return;
    }
    const digit = Number(key);
    if (!Number.isInteger(digit)) return;
    if (replaceQtyOnNextKeyRef.current) {
      replaceQtyOnNextKeyRef.current = false;
      updateQuantity(activeKeyboardKey, digit);
      return;
    }
    updateQuantity(activeKeyboardKey, Math.min(10000, currentQty * 10 + digit));
  };
  const renderProductCard = (p: ProductItem) => {
    const unitOptions = getUnitOptions(p);
    const isEditingCard = inlineProductId === p.id;
    const cardUnitKey =
      isEditingCard && unitOptions.some((option) => option.key === activeUnitKey)
        ? (activeUnitKey as string)
        : String(p.id);
    const activeOption =
      unitOptions.find((option) => option.key === cardUnitKey) || unitOptions[0];
    return (
      <article
        id={`shop-product-${p.id}`}
        className="product-card-item shop-product-row"
        key={p.id}
      >
        <div className="card-thumb-box">
          <Image
            unoptimized
            width={180}
            height={180}
            src={p.image}
            alt={p.name}
            className="card-thumb-img"
          />
        </div>
        <div className="card-info-box">
          <h3 className="card-product-name">{p.name}</h3>
          <span className="card-product-price">
            ${formatMoney(p.price)} / {t(p.unit)}
          </span>
        </div>
        <div className="card-action-box">
          {isEditingCard ? (
            <div className="shop-action-input-wrap">
              <input
                type="text"
                inputMode="none"
                pattern="[0-9]*"
                className="shop-action-qty-input"
                aria-label={`${t('Edit quantity for {name}', { name: p.name })} · ${t(activeOption.unit)}`}
                value={cart[cardUnitKey] || ''}
                placeholder="0"
                onFocus={(event) => {
                  replaceQtyOnNextKeyRef.current = true;
                  event.currentTarget.select();
                }}
                onChange={(event) => {
                  if (/^\d*$/.test(event.target.value)) {
                    replaceQtyOnNextKeyRef.current = false;
                    updateQuantity(cardUnitKey, Number(event.target.value));
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === 'Escape') {
                    event.preventDefault();
                    setInlineProductId(null);
                  }
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              className={
                productCount(p.id) > 0 ? 'card-qty-badge' : 'card-add-btn'
              }
              aria-label={
                productCount(p.id) > 0
                  ? t('Edit quantity for {name}', { name: p.name })
                  : t('Add {name} to cart', { name: p.name })
              }
              aria-expanded={false}
              onClick={() => {
                if (view !== 'cart') {
                  setCategory('All');
                  setSearch('');
                  setView('cart');
                }
                const preferredOption =
                  unitOptions.find((option) => (cart[option.key] || 0) > 0) ||
                  unitOptions[0];
                if (productCount(p.id) === 0) {
                  updateQuantity(preferredOption.key, 1);
                }
                replaceQtyOnNextKeyRef.current = true;
                setActiveUnitKey(preferredOption.key);
                setInlineProductId(p.id);
                pendingProductFocus.current = p.id;
              }}
            >
              {productCount(p.id) > 0 ? (
                productCount(p.id)
              ) : (
                <Plus size={16} />
              )}
            </button>
          )}
        </div>
      </article>
    );
  };
  const parseLocalDate = (iso: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) return undefined;
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const formatLocalIsoDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const shiftIsoDate = (iso: string, days: number) => {
    const base = parseLocalDate(iso);
    if (!base) return iso;
    base.setDate(base.getDate() + days);
    return formatLocalIsoDate(base);
  };
  const todayIso = todayInCambodia();
  const tomorrowIso = shiftIsoDate(todayIso, 1);
  const dayAfterIso = shiftIsoDate(todayIso, 2);
  const formatPickerDateLabel = (iso: string) => {
    const date = parseLocalDate(iso);
    if (!date) return '';
    const shortDate = date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
    if (iso === todayIso) return `${t('Today')}, ${shortDate}`;
    if (iso === tomorrowIso) return `${t('Tomorrow')}, ${shortDate}`;
    return date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };
  const isSlotPassedToday = (dateIso: string, slot: string) => {
    if (dateIso !== todayIso || !scheduleNow) return false;
    const start = slot.slice(0, 5);
    const scheduled = new Date(`${dateIso}T${start}:00+07:00`);
    return scheduled.getTime() < scheduleNow - 60000;
  };
  const openSchedulePicker = (mode: 'date' | 'time') => {
    setSchedulePicker(mode);
  };
  const selectScheduleDate = (nextIso: string) => {
    setDeliveryDate(nextIso);
    if (deliveryTime && isSlotPassedToday(nextIso, deliveryTime)) {
      setDeliveryTime('');
    }
    setAuthError('');
    setSchedulePicker(null);
  };
  const checkout = () => {
    setCheckoutPreviewOpen(false);
    setSchedulePicker(null);
    if (!deliveryAddress) setDeliveryAddress(address);
    if (!deliveryLocation) setDeliveryLocation(location);
    setView('checkout');
  };

  useEffect(() => {
    if (!active || !shopModeLoaded) return;
    const versionRef = requestVersion;
    const initial = window.setTimeout(() => {
      void refreshAccount();
    }, 0);
    return () => {
      window.clearTimeout(initial);
      versionRef.current++;
    };
  }, [active, refreshAccount, shopModeLoaded]);
  useEffect(() => {
    if (!active || !account || account.status === 'approved') return;
    const interval = window.setInterval(() => {
      void refreshAccount();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [active, account, refreshAccount]);

  const accountId = account?.id;
  useEffect(() => {
    if (!accountId) return;
    const timer = window.setTimeout(() => {
      try {
        const saved = JSON.parse(
          sessionStorage.getItem(`sfa-demo:${accountId}`) || 'null',
        );
        if (saved && saved.version === 1) {
          if (
            saved.cart &&
            typeof saved.cart === 'object' &&
            !Array.isArray(saved.cart)
          ) {
            setCart(
              Object.fromEntries(
                Object.entries(saved.cart).filter(
                  ([key, qty]) =>
                    /^\d+(:pack|:alternate)?$/.test(key) &&
                    typeof qty === 'number' &&
                    Number.isInteger(qty) &&
                    qty >= 0 &&
                    qty <= 10000,
                ),
              ) as Record<string, number>,
            );
          }
          if (
            ['shop', 'cart', 'orders', 'account', 'checkout', 'bag'].includes(
              saved.view,
            )
          )
            setView(saved.view);
          if (['All', 'Vital', 'Mee Chiet', 'OM'].includes(saved.category))
            setCategory(saved.category);
          if (['list', 'grid'].includes(saved.productView))
            setProductView(saved.productView);
          if (typeof saved.search === 'string') setSearch(saved.search);
          if (typeof saved.deliveryAddress === 'string')
            setDeliveryAddress(saved.deliveryAddress);
          if (typeof saved.deliveryDate === 'string')
            setDeliveryDate(saved.deliveryDate);
          if (typeof saved.deliveryTime === 'string')
            setDeliveryTime(saved.deliveryTime);
          if (typeof saved.deliveryNotes === 'string')
            setDeliveryNotes(saved.deliveryNotes);
          if (
            saved.deliveryLocation &&
            typeof saved.deliveryLocation.lat === 'number' &&
            typeof saved.deliveryLocation.lng === 'number'
          )
            setDeliveryLocation(saved.deliveryLocation);
        }
      } catch {
        /* Ignore stale or unavailable demo storage. */
      }
      setRestoredAccountId(accountId);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [accountId]);
  useEffect(() => {
    if (!accountId || restoredAccountId !== accountId) return;
    try {
      sessionStorage.setItem(
        `sfa-demo:${accountId}`,
        JSON.stringify({
          version: 1,
          cart,
          view,
          category,
          productView,
          search,
          deliveryAddress,
          deliveryDate,
          deliveryTime,
          deliveryNotes,
          deliveryLocation,
        }),
      );
    } catch {
      /* Shopping still works if browser storage is unavailable. */
    }
  }, [
    accountId,
    restoredAccountId,
    cart,
    view,
    category,
    productView,
    search,
    deliveryAddress,
    deliveryDate,
    deliveryTime,
    deliveryNotes,
    deliveryLocation,
  ]);

  if (!shopModeLoaded) return <div className="customer-store" aria-busy="true"><p>Loading shop…</p></div>;

  if (account && (account.status !== 'approved' || awaitingApprovalContinue)) {
    return (
      <CustomerLanguageProvider value={customerLanguage}>
        <CustomerApprovalScreen
          name={account.name}
          shopName={account.shopName}
          phone={account.phone}
          status={account.status}
          rejectionReason={account.rejectionReason}
          checking={account.status === 'approved' && authBusy}
          error={t(authError)}
          notice={approvalNotice}
          onDismissNotice={() => setApprovalNotice(null)}
          onBackToRegister={() => {
            void logout('register');
          }}
          onContinue={() => {
            setAwaitingApprovalContinue(false);
            if (!catalog.length) void refreshAccount();
          }}
        />
      </CustomerLanguageProvider>
    );
  }

  if (!signedIn && authScreen === 'login') {
    return (
      <CustomerLanguageProvider value={customerLanguage}>
        <CustomerLogin
          onRegister={() => {
            setAuthError('');
            setAuthScreen('register');
          }}
          onLogin={async (inputPhone) => {
            requestVersion.current++;
            try {
              const { customer } = await customerRequest<{
                customer: LocalCustomer;
              }>('login', 'POST', { phone: inputPhone });
              setApprovalNotice(
                customer.status === 'pending' ? 'pending' : null,
              );
              applyAccount(customer);
              setView('shop');
              await refreshAccount();
              return null;
            } catch (error) {
              return error instanceof Error
                ? error.message
                : 'Could not log in.';
            }
          }}
        />
      </CustomerLanguageProvider>
    );
  }

  if (!signedIn) {
    return (
      <CustomerLanguageProvider value={customerLanguage}>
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
              className="shop-form customer-login-form customer-register-form"
              onSubmit={async (event) => {
                event.preventDefault();
                if (
                  !name.trim() ||
                  !shopName.trim() ||
                  !phone.trim() ||
                  !address.trim() ||
                  !location ||
                  authBusy
                )
                  return;
                requestVersion.current++;
                setAuthBusy(true);
                setAuthError('');
                try {
                  const { customer } = await customerRequest<{
                    customer: LocalCustomer;
                  }>('register', 'POST', {
                    name,
                    shopName,
                    phone,
                    address,
                    location,
                  });
                  setApprovalNotice(
                    customer.status === 'pending' ? 'registered' : null,
                  );
                  applyAccount(customer);
                } catch (error) {
                  setAuthError(
                    error instanceof Error
                      ? error.message
                      : 'Could not register.',
                  );
                } finally {
                  setAuthBusy(false);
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
                  <h2>{t('Create your account')}</h2>
                  <p>{t('Enter your details to start shopping.')}</p>
                </div>
              </div>
              <div className="customer-login-center">
                <div className="registration-name-fields">
                  <label>
                    {t('Name')}{' '}
                    <span className="registration-input-wrap">
                      <UserRound size={18} aria-hidden="true" />
                      <input
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder={t('Enter your full name')}
                        pattern={'.*\\S.*'}
                        maxLength={100}
                      />
                    </span>
                  </label>
                  <label>
                    {t('Shop Name')}{' '}
                    <span className="registration-input-wrap">
                      <Store size={18} aria-hidden="true" />
                      <input
                        required
                        autoComplete="organization"
                        value={shopName}
                        onChange={(event) => setShopName(event.target.value)}
                        placeholder={t('Enter your shop name')}
                        pattern={'.*\\S.*'}
                        maxLength={150}
                      />
                    </span>
                  </label>
                </div>
                <div className="customer-login-field">
                  <label htmlFor="registration-phone">{t('Phone')}</label>
                  <div className="registration-input-wrap">
                    <Phone size={18} aria-hidden="true" />
                    <PhoneNumberInput
                      id="registration-phone"
                      required
                      autoComplete="tel"
                      value={phone}
                      onValueChange={setPhone}
                      placeholder="e.g. 012 345 678"
                      pattern={'[+0-9 \\(\\)\\-]{8,20}'}
                    />
                    {phone && (
                      <button
                        type="button"
                        className="customer-login-clear"
                        aria-label={t('Clear phone number')}
                        onClick={() => {
                          setPhone('');
                          setAuthError('');
                        }}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                {active && (
                  <CustomerLocationPicker
                    lookupAddress={customerShopMode !== 'static'}
                    compact
                    value={location}
                    address={address}
                    onAddressChange={setAddress}
                    onChange={(point) => {
                      if (
                        location?.lat !== point.lat ||
                        location?.lng !== point.lng
                      )
                        setAddress('');
                      setLocation(point);
                    }}
                  />
                )}
                {authError && (
                  <p className="customer-auth-error" role="alert">
                    {t(authError)}
                  </p>
                )}
                <button
                  className="shop-primary"
                  type="submit"
                  disabled={!location || authBusy}
                >
                  {authBusy ? 'Submitting…' : t('Register')}
                </button>
              </div>
              <div className="customer-login-footer">
                <div className="customer-auth-divider">
                  <span>{t('Already have an account?')}</span>
                </div>
                <button
                  type="button"
                  className="shop-secondary customer-login-register"
                  onClick={() => setAuthScreen('login')}
                >
                  {t('Log in')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </CustomerLanguageProvider>
    );
  }

  return (
    <CustomerLanguageProvider value={customerLanguage}>
      <div className="customer-store" lang={language}>
        <DeviceStatusBar time="9:41" />
        {view === 'orders' ? null : view === 'checkout' ? (
          <header className="cart-view-nav customer-checkout-nav">
            <button
              type="button"
              className="nav-back-button-with-name"
              aria-label={t('Back to cart')}
              onClick={() => setView('bag')}
            >
              <Image
                src="/assets/arrow-left.svg"
                alt=""
                width={20}
                height={20}
                className="nav-back-arrow"
                unoptimized
              />
            </button>
            <div className="cart-title-group">
              <h1 className="cart-header-title">{t('Review Order')}</h1>
            </div>
            <div className="nav-spacer" aria-hidden="true" />
          </header>
        ) : (
          <header
            className={`shop-header ${view === 'shop' ? 'shop-home-header' : ''}`}
          >
            {view === 'shop' ? (
              <button
                type="button"
                className="shop-profile-greeting"
                onClick={() => setView('account')}
                aria-label={t('Open profile for {name}', {
                  name: homeShopName,
                })}
              >
                <span className="shop-greeting-avatar" aria-hidden="true">
                  {homeShopName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                    .toUpperCase()}
                </span>
                <span className="shop-greeting-text">
                  <span>{t('Hello,')}</span>
                  <h1>{homeShopName}</h1>
                  <span className="shop-greeting-profile-link">
                    {t('View profile')}{' '}
                    <ChevronRight size={11} aria-hidden="true" />
                  </span>
                </span>
              </button>
            ) : (
              <h1>{view === 'cart' ? t('Orders') : view === 'bag' ? t('Shopping cart') : t('My profile')}</h1>
            )}
            {view !== 'cart' && <CustomerLanguageSwitcher />}
          </header>
        )}
        <div
          className={`shop-content ${view === 'orders' ? 'customer-orders-content' : ''} ${activeKeyboardProduct ? 'is-keyboard-open' : ''}`}
        >
          {authError && (
            <p className="customer-auth-error" role="alert">
              {t(authError)}
            </p>
          )}
          {view === 'shop' && (
            <div className="customer-landing">
              <section className="customer-landing-hero" aria-label={t('Welcome back')}>
                <span className="customer-landing-eyebrow">{t('Welcome back')}</span>
                <h2>{homeShopName}</h2>
                <p><strong>{t('Stock up with ease')}</strong><br />{t('Choose your favorites and place your next order today.')}</p>
                <button type="button" className="shop-primary" onClick={() => { setCategory('All'); setSearch(''); setView('cart'); }}>
                  <ShoppingBag size={18} aria-hidden="true" />{t('New Order')}<ChevronRight size={18} aria-hidden="true" />
                </button>
                <button type="button" className="home-welcome-orders" onClick={() => setView('orders')}>{t('My Orders')}<ChevronRight size={16} aria-hidden="true" /></button>
              </section>
              <section className="home-overview" hidden>
              <div className="customer-landing-section-heading">
                <h2>{t('Order overview')}</h2>
              </div>
              <section className="home-kpis" aria-label={t('Order overview')}>
                {[
                  { label: 'Pending orders', value: formatQuantity(pendingCount), icon: Clock3, tone: 'pending' },
                  { label: 'Total orders', value: formatQuantity(orders.length), icon: Package, tone: 'total' },
                  { label: 'Completed orders', value: formatQuantity(completedCount), icon: CheckCircle2, tone: 'completed' },
                  { label: 'Order value', value: `$${formatMoney(orderValue)}`, icon: TrendingUp, tone: 'value' },
                ].map((metric) => (
                  <button type="button" className={`home-kpi is-${metric.tone}`} key={metric.label} onClick={() => setView('orders')}>
                    <span className="home-kpi-icon"><metric.icon size={18} aria-hidden="true" /></span>
                    <strong>{metric.value}</strong><span>{t(metric.label)}</span>
                  </button>
                ))}
              </section>
              </section>
              <section className="home-brands">
              <div className="customer-landing-section-heading">
                <h2>{t('Promotions')}</h2>
                <button type="button" className="home-view-all" onClick={() => { setCategory('All'); setSearch(''); setView('cart'); }}>{t('View all')} <ChevronRight size={14} aria-hidden="true" /></button>
              </div>
              <CustomerHomeBanners onBrowseCategory={(category) => { setCategory(category); setSearch(''); setView('cart'); }} />
              </section>
              <section className="home-top-products" hidden>
                <div className="customer-landing-section-heading">
                  <h2>{t('Top sellers in your area')}</h2>
                </div>
                {topProducts.length > 0 && <p className="home-section-note">{t('Within 10 km · Last 30 days · By sales value')}</p>}
                {displayedTopProducts.length ? <div className="shop-product-list">
                  {displayedTopProducts.map(renderProductCard)}
                </div> : <div className="home-sales-empty"><TrendingUp size={24} aria-hidden="true" /><strong>{t('No nearby sales yet')}</strong><p>{t('Popular products will appear here as orders are placed in your area.')}</p><button onClick={() => setView('cart')}>{t('Browse products')} <ChevronRight size={14} /></button></div>}
              </section>

            </div>
          )}
          {view === 'cart' && (
            <>
              <label className="shop-search">
                <Search size={18} />
                <input
                  aria-label={t('Search products')}
                  placeholder={t('Search products or brands')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <fieldset
                className="shop-categories"
                aria-label={t('Product categories')}
              >
                {['All', 'Vital', 'Mee Chiet', 'OM'].map((c) => (
                  <button
                    key={t(c)}
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    {t(c)}
                  </button>
                ))}
              </fieldset>
              <div className="shop-section-title">
                <h2>
                  {category === 'All' ? t('All Products') : category} (
                  {products.length})
                </h2>
                <div className="shop-view-controls">
                  <fieldset
                    className="shop-view-toggle"
                    aria-label={t('Product view')}
                  >
                    <button
                      type="button"
                      aria-label={t('List view')}
                      title={t('List view')}
                      aria-pressed={productView === 'list'}
                      onClick={() => setProductView('list')}
                    >
                      <List size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={t('Grid view')}
                      title={t('Grid view')}
                      aria-pressed={productView === 'grid'}
                      onClick={() => setProductView('grid')}
                    >
                      <LayoutGrid size={17} />
                    </button>
                  </fieldset>
                </div>
              </div>
              <div
                className={`shop-product-list ${productView === 'grid' ? 'shop-product-grid' : ''}`}
              >
                {products.map(renderProductCard)}
              </div>
              {!products.length && (
                <div className="shop-empty">
                  <Search />
                  <h2>{t('No products found')}</h2>
                  <p>{t('Try another name or category.')}</p>
                  <button
                    onClick={() => {
                      setSearch('');
                      setCategory('All');
                    }}
                  >
                    {t('Clear filters')}{' '}
                  </button>
                </div>
              )}
            </>
          )}
          {view === 'bag' && (
            <>
              {!lines.length ? (
                <div className="shop-empty">
                  <ShoppingBag size={42} />
                  <h2>{t('Your cart is empty')}</h2>
                  <p>{t('Find your everyday favorites in the shop.')}</p>
                  <button
                    className="shop-primary"
                    onClick={() => setView('cart')}
                  >
                    {t('Browse products')}{' '}
                  </button>
                </div>
              ) : (
                <CartScreen
                  showScheme={false}
                  showCustomerName
                  showTransactionBadges={false}
                  showItemAmount={false}
                  showProductCodes={false}
                  showPreview={false}
                  reviewOrderLabel="View Order"
                  allowManualPromotions={false}
                  initialSelectedSchemeId="no-scheme"
                  customerName={shopName.trim() || name || t('Your shop')}
                  customerPhone={signedIn ? phone : undefined}
                  cartLines={cartLines}
                  onBack={() => setView('cart')}
                  onAddMoreItems={() => setView('cart')}
                  onReviewOrder={checkout}
                  onRemoveProduct={removeProduct}
                  onEditProduct={(id) => {
                    setCategory('All');
                    setSearch('');
                    const product = catalog.find((item) => item.id === id);
                    const options = product ? getUnitOptions(product) : [];
                    const preferred =
                      options.find((option) => (cart[option.key] || 0) > 0)
                        ?.key || String(id);
                    replaceQtyOnNextKeyRef.current = true;
                    setActiveUnitKey(preferred);
                    setInlineProductId(id);
                    pendingProductFocus.current = id;
                    setView('cart');
                  }}
                />
              )}
            </>
          )}
          {view === 'account' && (
            <CustomerProfile
              name={name}
              shopName={shopName}
              phone={phone}
              address={address}
              location={location}
              active={active}
              lookupAddress={customerShopMode !== 'static'}
              orderCount={orders.length}
              cartCount={count}
              onCart={() => setView('bag')}
              onSave={async (details) => {
                const { customer } = await customerRequest<{
                  customer: LocalCustomer;
                }>('profile', 'PATCH', details);
                applyAccount(customer);
              }}
              onOrders={() => setView('orders')}
              onSignOut={() => {
                void logout();
              }}
            />
          )}
          {view === 'checkout' && (
            <form
              className="shop-form customer-checkout-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!count || !signedIn || orderBusy) return;
                if (!deliveryDate) {
                  setAuthError('Select a delivery date.');
                  openSchedulePicker('date');
                  return;
                }
                if (!deliveryTime) {
                  setAuthError('Select a delivery time.');
                  openSchedulePicker('time');
                  return;
                }
                setOrderBusy(true);
                setAuthError('');
                try {
                  const { order } = await customerRequest<{ order: Order }>(
                    'orders',
                    'POST',
                    {
                      address: deliveryAddress,
                      deliveryDate,
                      deliveryTime,
                      notes: deliveryNotes,
                      deliveryLocation: deliveryLocation || location,
                      lines: lines.map((p) => ({
                        productId: p.id,
                        unit: p.unit,
                        quantity: p.quantity,
                      })),
                    },
                  );
                  setOrders((current) => [order, ...current]);
                  setCart({});
                  setDeliveryAddress('');
                  setDeliveryDate('');
                  setDeliveryTime('');
                  setDeliveryNotes('');
                  setDeliveryLocation(null);
                  setDeliveryMapOpen(false);
                  setConfirmed(true);
                  setView('orders');
                } catch (error) {
                  setAuthError(
                    error instanceof Error
                      ? error.message
                      : 'Could not place order.',
                  );
                  if (
                    error instanceof CustomerApiError &&
                    [401, 403].includes(error.status)
                  )
                    await refreshAccount();
                } finally {
                  setOrderBusy(false);
                }
              }}
            >
              <div className="checkout-schedule-fields">
                <div className="checkout-schedule-field">
                  <span className="checkout-schedule-label">
                    <span>{t('Delivery Date')}</span>
                  </span>
                  <button
                    type="button"
                    className={`checkout-picker-trigger ${!deliveryDate ? 'is-placeholder' : ''}`}
                    aria-label={t('Delivery Date')}
                    aria-haspopup="dialog"
                    aria-expanded={schedulePicker === 'date'}
                    onClick={() => openSchedulePicker('date')}
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    <span>
                      {deliveryDate
                        ? formatPickerDateLabel(deliveryDate)
                        : t('Select date')}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </div>
                <div className="checkout-schedule-field">
                  <span className="checkout-schedule-label">
                    <span>{t('Delivery Time')}</span>
                  </span>
                  <button
                    type="button"
                    className={`checkout-picker-trigger ${!deliveryTime ? 'is-placeholder' : ''}`}
                    aria-label={t('Delivery Time')}
                    aria-haspopup="dialog"
                    aria-expanded={schedulePicker === 'time'}
                    onClick={() => openSchedulePicker('time')}
                  >
                    <Clock3 size={16} aria-hidden="true" />
                    <span>
                      {deliveryTime
                        ? formatDeliveryTime(deliveryTime)
                        : t('Select time')}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="checkout-location-field">
                <div className="checkout-location-label">
                  <label htmlFor="checkout-location">
                    {t('Delivery Location')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setDeliveryMapOpen((current) => !current)}
                    aria-expanded={deliveryMapOpen}
                  >
                    {deliveryMapOpen ? t('Hide map') : t('Change on map')}
                  </button>
                </div>
                <textarea
                  id="checkout-location"
                  disabled
                  value={deliveryAddress}
                  placeholder={t('House, street, Sangkat, Khan and city')}
                  maxLength={500}
                />
                {deliveryMapOpen && (
                  <CustomerLocationPicker
                  lookupAddress={customerShopMode !== 'static'}
                    compact
                    value={deliveryLocation || location}
                    onChange={(point) => {
                      setDeliveryLocation(point);
                      if (customerShopMode === 'static') setDeliveryAddress(`${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`);
                    }}
                    address={deliveryAddress}
                    onAddressChange={setDeliveryAddress}
                    hideAddressField
                  />
                )}
              </div>
              <label>
                <span>
                  {t('Remark')}{' '}
                  <small className="checkout-optional">{t('(optional)')}</small>
                </span>
                <textarea
                  className="checkout-notes-input"
                  value={deliveryNotes}
                  onChange={(event) => setDeliveryNotes(event.target.value)}
                  placeholder={t(
                    'Delivery instructions, landmarks or a contact person',
                  )}
                  maxLength={1000}
                />
              </label>
              <CustomerCheckoutItems lines={lines} onPreview={() => setCheckoutPreviewOpen(true)} />
              <div className="checkout-payment-method">
                <span>{t('Payment')}</span>
                <strong>{t('Cash on delivery')}</strong>
              </div>
              <button
                className="shop-primary"
                type="submit"
                disabled={!count || orderBusy}
              >
                {t('Submit Order')}{' '}
              </button>
            </form>
          )}
          {view === 'orders' && (
            <CustomerOrders
              orders={orders}
              shopName={shopName}
              confirmed={confirmed}
              onDismissConfirmation={() => setConfirmed(false)}
              onBrowse={() => setView('cart')}
              onReorder={(order) => {
                const additions: Record<string, number> = {};
                for (const line of order.lines || []) {
                  const product = catalog.find(
                    (item) => item.id === line.productId,
                  );
                  if (!product) continue;
                  const key =
                    line.unit === product.unit
                      ? String(product.id)
                      : product.packUnit && line.unit === product.packUnit
                        ? `${product.id}:pack`
                        : product.alternateUnit &&
                            line.unit === product.alternateUnit
                          ? `${product.id}:alternate`
                          : null;
                  if (key)
                    additions[key] = (additions[key] || 0) + line.quantity;
                }
                if (!Object.keys(additions).length) {
                  setAuthError(
                    'These products are no longer available. Please browse the catalog.',
                  );
                  return;
                }
                setCart((current) => {
                  const next = { ...current };
                  for (const [key, quantity] of Object.entries(additions))
                    next[key] = Math.min(10000, (next[key] || 0) + quantity);
                  return next;
                });
                setView('bag');
              }}
            />
          )}
        </div>
        {view === 'checkout' && schedulePicker && (
          <div className="checkout-sheet-layer">
            <div className="checkout-sheet-backdrop" aria-hidden="true" />
            <dialog
              open
              className="checkout-sheet"
              aria-modal="true"
              aria-label={
                schedulePicker === 'date'
                  ? t('Select Delivery Date')
                  : t('Select Delivery Time')
              }
            >
              <div className="checkout-sheet-handle" aria-hidden="true" />
              <header className="checkout-sheet-header">
                <h2>
                  {schedulePicker === 'date'
                    ? t('Select Delivery Date')
                    : t('Select Delivery Time')}
                </h2>
                <button
                  type="button"
                  className="checkout-sheet-close"
                  aria-label={t('Close')}
                  onClick={() => setSchedulePicker(null)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              {schedulePicker === 'date' ? (
                <div className="checkout-date-sheet-body">
                  <div className="checkout-date-quick-picks">
                    {[
                      { iso: todayIso, label: t('Today') },
                      { iso: tomorrowIso, label: t('Tomorrow') },
                      { iso: dayAfterIso, label: t('In 2 days') },
                    ].map((quick) => (
                      <button
                        key={quick.iso}
                        type="button"
                        aria-pressed={deliveryDate === quick.iso}
                        onClick={() => selectScheduleDate(quick.iso)}
                      >
                        {quick.label}
                      </button>
                    ))}
                  </div>
                  <Calendar
                    mode="single"
                    selected={parseLocalDate(deliveryDate)}
                    defaultMonth={
                      parseLocalDate(deliveryDate) || parseLocalDate(todayIso)
                    }
                    disabled={{
                      before: parseLocalDate(todayIso) || new Date(),
                    }}
                    onSelect={(date) => {
                      if (!date) return;
                      selectScheduleDate(formatLocalIsoDate(date));
                    }}
                    className="checkout-calendar"
                  />
                </div>
              ) : (
                <div className="checkout-time-sheet-body">
                  {deliveryDate && (
                    <p className="checkout-time-sheet-date">
                      {formatPickerDateLabel(deliveryDate)}
                    </p>
                  )}
                  <div className="checkout-time-slot-grid">
                    {deliveryTimeSlots.map((slot) => {
                      const passed = isSlotPassedToday(deliveryDate, slot);
                      const selected = deliveryTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          className={`checkout-time-slot-btn ${selected ? 'is-selected' : ''}`}
                          disabled={passed}
                          aria-pressed={selected}
                          onClick={() => {
                            setDeliveryTime(slot);
                            setAuthError('');
                            setSchedulePicker(null);
                          }}
                        >
                          <span>{formatDeliveryTime(slot)}</span>
                          {selected && <Check size={15} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  {deliveryDate === todayIso &&
                    deliveryTimeSlots.every((slot) =>
                      isSlotPassedToday(deliveryDate, slot),
                    ) && (
                      <div className="checkout-time-empty">
                        <p>{t('No remaining slots for today.')}</p>
                        <button
                          type="button"
                          onClick={() => selectScheduleDate(tomorrowIso)}
                        >
                          {t('Switch to Tomorrow')}
                        </button>
                      </div>
                    )}
                </div>
              )}
            </dialog>
          </div>
        )}
        {view === 'checkout' && checkoutPreviewOpen && (
          <OrderInvoicePreview
            cartLines={cartLines}
            subtotal={total}
            discount={0}
            total={total}
            outletName={shopName.trim() || name || t('Your shop')}
            customerPhone={phone}
            onClose={() => setCheckoutPreviewOpen(false)}
          />
        )}
        {view === 'cart' && count > 0 && !activeKeyboardProduct && (
          <div className="customer-floating-cart">
            <button
              type="button"
              className="floating-cart-banner customer-cart-banner"
              onClick={() => setView('bag')}
              aria-label={t('View your cart, {count} items, total ${total}', {
                count: formatQuantity(count),
                total: formatMoney(total),
              })}
            >
              <span className="cart-banner-text">{t('View your cart')}</span>
              <span
                className="cart-banner-count"
                aria-live="polite"
                aria-atomic="true"
              >
                {formatQuantity(count)}
              </span>
            </button>
          </div>
        )}
        {activeKeyboardProduct && (
          <section
            className="numeric-keyboard-panel shop-numeric-keypad"
            aria-label={t('Numeric Keyboard')}
          >
            <div className="keyboard-toolbar shop-keypad-toolbar">
              <div className="shop-keypad-meta">
                <strong>{activeKeyboardProduct.name}</strong>
                <span>
                  {t(
                    (
                      activeKeyboardOptions.find(
                        (option) => option.key === activeKeyboardKey,
                      ) || activeKeyboardOptions[0]
                    )?.unit || activeKeyboardProduct.unit,
                  )}
                  {' · $'}
                  {formatMoney(
                    (
                      activeKeyboardOptions.find(
                        (option) => option.key === activeKeyboardKey,
                      ) || activeKeyboardOptions[0]
                    )?.price ?? activeKeyboardProduct.price,
                  )}
                </span>
              </div>
              <button
                type="button"
                className="keyboard-done-btn"
                onClick={() => setInlineProductId(null)}
              >
                {t('Done')}
              </button>
            </div>
            {activeKeyboardOptions.length > 1 && (
              <div
                className="shop-keypad-units"
                role="tablist"
                aria-label={t('Edit quantity for {name}', {
                  name: activeKeyboardProduct.name,
                })}
              >
                {activeKeyboardOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    role="tab"
                    aria-selected={activeKeyboardKey === option.key}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => {
                      replaceQtyOnNextKeyRef.current = true;
                      setActiveUnitKey(option.key);
                      pendingProductFocus.current = activeKeyboardProduct.id;
                    }}
                  >
                    <span>{t(option.unit)}</span>
                    {(cart[option.key] || 0) > 0 && (
                      <strong>{cart[option.key]}</strong>
                    )}
                  </button>
                ))}
              </div>
            )}
            <div className="keyboard-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num, i) => {
                const subs = [
                  '',
                  'ABC',
                  'DEF',
                  'GHI',
                  'JKL',
                  'MNO',
                  'PQRS',
                  'TUV',
                  'WXYZ',
                ];
                return (
                  <button
                    key={num}
                    type="button"
                    className="key-btn"
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => handleKeypadPress(num)}
                  >
                    <span className="key-num">{num}</span>
                    {subs[i] ? <span className="key-sub">{subs[i]}</span> : null}
                  </button>
                );
              })}
              <button
                type="button"
                className="key-btn key-special"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => handleKeypadPress('clear')}
                aria-label={t('Clear')}
              >
                <span className="key-txt">C</span>
              </button>
              <button
                type="button"
                className="key-btn"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => handleKeypadPress('0')}
              >
                <span className="key-num">0</span>
              </button>
              <button
                type="button"
                className="key-btn key-special key-backspace"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => handleKeypadPress('backspace')}
                aria-label={t('Backspace')}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                  <line x1="18" y1="9" x2="12" y2="15" />
                  <line x1="12" y1="9" x2="18" y2="15" />
                </svg>
              </button>
            </div>
          </section>
        )}
        {view !== 'checkout' &&
          (['shop', 'cart', 'orders'] as const).some(
            (id) => customerNavVisibility[id],
          ) && (
          <nav className="shop-nav" aria-label={t('Customer navigation')}>
            {(
              [
                { id: 'shop', label: t('Home'), icon: Home },
                {
                  id: 'cart',
                  label: t('Orders'),
                  icon: ShoppingBag,
                },
                { id: 'orders', label: t('My Orders'), icon: Package },
              ] as const
            )
              .filter((item) => customerNavVisibility[item.id])
              .map((item) => (
                <button
                  key={item.id}
                  aria-current={(view === item.id || (item.id === 'cart' && view === 'bag')) ? 'page' : undefined}
                  onClick={() => {
                    setView(item.id);
                  }}
                >
                  <item.icon size={21} />
                  <span>{item.label}</span>
                </button>
              ))}
          </nav>
        )}
      </div>
    </CustomerLanguageProvider>
  );
}
