'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { AddToCartScreen, ProductItem, PriceTier } from '@/components/AddToCartScreen';
import { CartScreen, CartLineItem, LinePromotionsMap, ComboGroup } from '@/components/CartScreen';
import { CustomersScreen, Customer, initialCustomers } from '@/components/CustomersScreen';
import { VisitLiveTimer } from '@/components/VisitLiveTimer';
import { CustomerModuleViews } from '@/components/CustomerModuleViews';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { DeviceStatusBar } from '@/components/DeviceStatusBar';
import { GlobalSettingsModal } from '@/components/GlobalSettingsModal';
import { ReportsScreen } from '@/components/ReportsScreen';
import { CustomerStorefront } from '@/components/CustomerStorefront';
import { initialProducts } from '@/lib/products';
import { NavTab } from '@/components/BottomNavigation';

type Category = 'All' | 'Vital' | 'Mee Chiet' | 'OM';
export type PrimaryTab =
  | 'Sales'
  | 'Record Stock'
  | 'Merchandise'
  | 'POSM'
  | 'Insight'
  | 'Issue'
  | 'Photo Upload';

const PRIMARY_TABS: PrimaryTab[] = [
  'Sales',
  'Record Stock',
  'Merchandise',
  'POSM',
  'Insight',
  'Issue',
  'Photo Upload',
];

type OrderView = 'History' | 'Sale Order';

export type Product = ProductItem;



const initialCartLines: CartLineItem[] = [];

type CustomerCartState = {
  counts: Record<number, number>;
  productTiers: Record<number, Record<PriceTier, number>>;
  cartLines: CartLineItem[];
  linePromotions?: LinePromotionsMap;
  comboGroups?: ComboGroup[];
  selectedSchemeId?: string;
  appliedGratisIds?: string[];
  appliedGratisQuantities?: Record<string, number>;
};

const createEmptyCounts = () => Object.fromEntries(initialProducts.map((product) => [product.id, 0]));

const createEmptyProductTiers = () =>
  Object.fromEntries(
    Object.entries(initialProductTiers).map(([productId, tiers]) => [productId, { ...tiers }]),
  );

const initialProductTiers: Record<number, Record<PriceTier, number>> = {
  1: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  2: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  3: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  4: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  5: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  6: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
  7: { STD: 0, TDD: 0, PROMO: 0, FOC: 0 },
};

/** Product Card Item matching the cards design with red quantity badge */
function ProductCard({
  product,
  count,
  onClick,
}: {
  product: Product;
  count: number;
  onClick: () => void;
}) {
  return (
    <article
      className="product-card-item"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick();
        }
      }}
      aria-label={`Select ${product.name}, price $${formatMoney(product.price)} per ${product.unit}`}
    >
      <div className="card-thumb-box">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className={`card-thumb-img ${product.imageFit === 'cover' ? 'is-cover' : ''
              }`}
          />
        ) : (
          <div className="card-thumb-placeholder" />
        )}
      </div>

      <div className="card-info-box">
        <h2 className="card-product-name">{product.name}</h2>
        <span className="card-product-sku">{product.code}</span>
        <span className="card-product-price">
          ${formatMoney(product.price)}/ {product.unit}
        </span>
      </div>

      <div className="card-action-box">
        {count > 0 ? (
          <div
            className="card-qty-badge"
            aria-label={`${formatQuantity(count)} items in cart`}
          >
            {formatQuantity(count)}
          </div>
        ) : (
          <button
            type="button"
            className="card-add-btn"
            aria-label={`Add ${product.name} to cart`}
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.8"
              strokeLinecap="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        )}
      </div>
    </article>
  );
}

function HomeContent() {
  const [appVersion, setAppVersion] = useState<'se' | 'customer'>('se');
  const [versionRestored, setVersionRestored] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get('shopMode') === 'static') { setAppVersion('customer'); setVersionRestored(true); return; }
      try { if (sessionStorage.getItem('sfa-app-version') === 'customer') setAppVersion('customer'); } catch { /* Storage can be unavailable in private previews. */ }
      setVersionRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!versionRestored) return;
    try { sessionStorage.setItem('sfa-app-version', appVersion); } catch { /* Continue without persistence. */ }
  }, [appVersion, versionRestored]);
  const {
    isLandscape,
    setIsLandscape,
    deviceModel,
    setDeviceModel,
    openGlobalSettings,
    customerShopMode,
  } = useSettings();
  const [activeNavTab, setActiveNavTab] = useState<NavTab>('Customer');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer>(initialCustomers[0]); // First imported demo customer
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('Sales');
  const [orderView, setOrderView] = useState<OrderView>('Sale Order');
  const [category, setCategory] = useState<Category>('All');
  const [counts, setCounts] = useState<Record<number, number>>(createEmptyCounts);
  const [productTiers, setProductTiers] = useState<Record<number, Record<PriceTier, number>>>(initialProductTiers);
  const [cartLines, setCartLines] = useState<CartLineItem[]>(initialCartLines);
  const [linePromotions, setLinePromotions] = useState<LinePromotionsMap>({});
  const [comboGroups, setComboGroups] = useState<ComboGroup[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>('whole-sales');
  const [appliedGratisIds, setAppliedGratisIds] = useState<string[]>([]);
  const [appliedGratisQuantities, setAppliedGratisQuantities] = useState<Record<string, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedProductForCart, setSelectedProductForCart] = useState<Product | null>(null);
  const [wasEditingFromCart, setWasEditingFromCart] = useState(false);
  const [checkedInCustomerIds, setCheckedInCustomerIds] = useState<string[]>([]);
  const [checkInStartTimes, setCheckInStartTimes] = useState<Record<string, number>>({});
  const [activeMapCustomer, setActiveMapCustomer] = useState<Customer | null>(null);
  const [shouldSlideToOrder, setShouldSlideToOrder] = useState(false);
  const [activeCallType, setActiveCallType] = useState<'Customer Call' | 'Sales Call' | null>(null);
  const [loadingCall, setLoadingCall] = useState<{
    customer: Customer;
    type: 'Customer Call' | 'Sales Call';
  } | null>(null);
  const [showLeaveCartConfirm, setShowLeaveCartConfirm] = useState(false);
  const [customerCarts, setCustomerCarts] = useState<Record<string, CustomerCartState>>({});
  const [isFifteenMinAlertOpen, setIsFifteenMinAlertOpen] = useState(false);
  const [alertCustomer, setAlertCustomer] = useState<Customer | null>(null);
  const [adminRunning, setAdminRunning] = useState(false);
  const [adminSetupReady, setAdminSetupReady] = useState(true);
  const [adminLaunching, setAdminLaunching] = useState(false);
  const [adminError, setAdminError] = useState('');
  const callNavigationTimerRef = useRef<number | null>(null);
  const checkInTimersRef = useRef<Record<string, NodeJS.Timeout>>({});

  useEffect(() => {
    if (!['127.0.0.1', 'localhost'].includes(window.location.hostname)) return;
    let active = true;
    const checkAdmin = async () => {
      try {
        const response = await fetch('/api/local-prototype/admin', {
          cache: 'no-store',
        });
        if (!response.ok || !active) return;
        const data = (await response.json()) as {
          apiRunning?: boolean;
          adminRunning?: boolean;
          setupReady?: boolean;
        };
        if (!active) return;
        setAdminRunning(Boolean(data.apiRunning && data.adminRunning));
        if (typeof data.setupReady === 'boolean') {
          setAdminSetupReady(data.setupReady);
        }
      } catch {
        /* Ignore status probe errors outside local dev. */
      }
    };
    void checkAdmin();
    const onFocus = () => {
      if (document.visibilityState === 'visible') void checkAdmin();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const openWebAdmin = async () => {
    if (adminLaunching) return;
    setAdminError('');
    if (!['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
      setAdminError('Web Admin demo is only available on http://127.0.0.1:3000.');
      return;
    }
    if (!adminSetupReady) {
      setAdminError('Web Admin is not set up yet. Run npm run setup:admin first.');
      return;
    }
    if (adminRunning) {
      const opened = window.open('http://127.0.0.1:8771', '_blank');
      if (!opened) {
        setAdminError('Pop-up blocked. Open http://127.0.0.1:8771 in a new tab.');
      }
      void fetch('/api/local-prototype/admin', {
        method: 'POST',
        cache: 'no-store',
      }).catch(() => { });
      return;
    }
    const adminTab = window.open('about:blank', '_blank');
    if (adminTab) {
      try {
        adminTab.document.title = 'Starting SFA Web Admin…';
        adminTab.document.body.innerHTML =
          '<div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f7f7f4;color:#273448"><div style="text-align:center;padding:24px"><div style="width:28px;height:28px;margin:0 auto 14px;border:3px solid #d4d4d8;border-top-color:#16a34a;border-radius:50%;animation:spin .8s linear infinite"></div><p style="margin:0;font-size:15px;font-weight:600">Starting SFA Web Admin…</p><p style="margin:6px 0 0;font-size:12px;color:#64748b">Opening http://127.0.0.1:8771</p></div></div><style>@keyframes spin{to{transform:rotate(360deg)}}</style>';
      } catch {
        /* Ignore cross-context access restrictions. */
      }
    }
    setAdminLaunching(true);
    try {
      const response = await fetch('/api/local-prototype/admin', {
        method: 'POST',
        cache: 'no-store',
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Could not start Web Admin.');
      }
      setAdminRunning(true);
      if (adminTab && !adminTab.closed) {
        adminTab.location.href = data.url;
      } else {
        const fallback = window.open(data.url, '_blank');
        if (!fallback) {
          setAdminError(`Web Admin is running at ${data.url} (pop-up blocked).`);
        }
      }
    } catch (failure) {
      if (adminTab && !adminTab.closed) adminTab.close();
      setAdminError(
        failure instanceof Error ? failure.message : 'Could not start Web Admin.',
      );
    } finally {
      setAdminLaunching(false);
    }
  };

  useEffect(() => {
    return () => {
      if (callNavigationTimerRef.current) {
        window.clearTimeout(callNavigationTimerRef.current);
      }
      Object.values(checkInTimersRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const activateCustomerCart = (cust: Customer) => {
    const savedCart = customerCarts[cust.id];
    setSelectedCustomer(cust);
    setCounts(savedCart?.counts ?? createEmptyCounts());
    setProductTiers(savedCart?.productTiers ?? createEmptyProductTiers());
    setCartLines(savedCart?.cartLines ?? []);
    setLinePromotions(savedCart?.linePromotions ?? {});
    setComboGroups(savedCart?.comboGroups ?? []);
    setSelectedSchemeId(savedCart?.selectedSchemeId ?? 'whole-sales');
    setAppliedGratisIds(savedCart?.appliedGratisIds ?? []);
    setAppliedGratisQuantities(savedCart?.appliedGratisQuantities ?? {});
    setSelectedProductForCart(null);
    setWasEditingFromCart(false);
    setIsCartOpen(false);
  };

  const openCallOrder = (cust: Customer, callType: 'Customer Call' | 'Sales Call') => {
    setActiveCallType(callType);
    setPrimaryTab('Sales');
    activateCustomerCart(cust);
    setActiveMapCustomer(null);
    setLoadingCall({ customer: cust, type: callType });

    if (callNavigationTimerRef.current) {
      window.clearTimeout(callNavigationTimerRef.current);
    }

    callNavigationTimerRef.current = window.setTimeout(() => {
      setShouldSlideToOrder(true);
      setLoadingCall(null);
      setActiveNavTab('Order');
      callNavigationTimerRef.current = null;
    }, 900);
  };

  const handleCheckInCustomer = (cust: Customer) => {
    setActiveCallType(null);
    setCheckedInCustomerIds((prev) => (prev.includes(cust.id) ? prev : [...prev, cust.id]));
    setCheckInStartTimes((prev) => ({
      ...prev,
      [cust.id]: prev[cust.id] || Date.now(),
    }));
    activateCustomerCart(cust);
    setActiveMapCustomer(cust);
    setActiveNavTab('Order');

    // 15-minute checkout reminder timer (15 * 60 * 1000 ms)
    if (checkInTimersRef.current[cust.id]) {
      clearTimeout(checkInTimersRef.current[cust.id]);
    }
    checkInTimersRef.current[cust.id] = setTimeout(() => {
      setAlertCustomer(cust);
      setIsFifteenMinAlertOpen(true);
    }, 15 * 60 * 1000);
  };

  const handleCheckOutCustomer = (cust: Customer) => {
    if (checkInTimersRef.current[cust.id]) {
      clearTimeout(checkInTimersRef.current[cust.id]);
      delete checkInTimersRef.current[cust.id];
    }
    setCheckedInCustomerIds((prev) => prev.filter((id) => id !== cust.id));
    setCheckInStartTimes((prev) => {
      const next = { ...prev };
      delete next[cust.id];
      return next;
    });
    setActiveMapCustomer(null);
    setIsFifteenMinAlertOpen(false);
    setAlertCustomer(null);
    setActiveNavTab('Customer');
    notify(`Checked out from ${cust.name}`);
  };

  // Touch and pointer swipe gesture handling
  const [touchStartPos, setTouchStartPos] = useState<{ x: number; y: number } | null>(null);
  const [mouseStartPos, setMouseStartPos] = useState<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartPos({
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartPos) return;
    const deltaX = e.changedTouches[0].clientX - touchStartPos.x;
    const deltaY = e.changedTouches[0].clientY - touchStartPos.y;

    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 45) {
      if (deltaX < 0) {
        // Swipe Left:
        if (activeNavTab === 'Order') {
          if (selectedCustomer && checkedInCustomerIds.includes(selectedCustomer.id)) {
            setActiveMapCustomer(selectedCustomer);
          } else {
            setActiveMapCustomer(null);
          }
          setActiveNavTab('Customer');
          notify('Swiped to Customers');
        } else if (activeNavTab === 'Customer') {
          setActiveNavTab('Reports');
          notify('Swiped to Reports');
        }
      } else if (deltaX > 0) {
        // Swipe Right:
        if (activeNavTab === 'Reports') {
          setActiveNavTab('Customer');
          notify('Swiped to Customers');
        }
      }
    }
    setTouchStartPos(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a, select, article')) return;
    setMouseStartPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!mouseStartPos) return;
    const deltaX = e.clientX - mouseStartPos.x;
    const deltaY = e.clientY - mouseStartPos.y;

    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 45) {
      if (deltaX < 0) {
        // Drag Left:
        if (activeNavTab === 'Order') {
          if (selectedCustomer && checkedInCustomerIds.includes(selectedCustomer.id)) {
            setActiveMapCustomer(selectedCustomer);
          } else {
            setActiveMapCustomer(null);
          }
          setActiveNavTab('Customer');
          notify('Swiped to Customers');
        } else if (activeNavTab === 'Customer') {
          setActiveNavTab('Reports');
          notify('Swiped to Reports');
        }
      } else if (deltaX > 0) {
        // Drag Right:
        if (activeNavTab === 'Reports') {
          setActiveNavTab('Customer');
          notify('Swiped to Customers');
        }
      }
    }
    setMouseStartPos(null);
  };

  const visibleProducts = useMemo(
    () =>
      category === 'All'
        ? initialProducts
        : initialProducts.filter((product) => product.category === category),
    [category],
  );

  const totalCartItems = useMemo(() => {
    return Object.values(counts).reduce((sum, val) => sum + val, 0);
  }, [counts]);

  const cartItemCountsByCustomer = useMemo(() => {
    const countsMap: Record<string, number> = {};
    Object.entries(customerCarts).forEach(([customerId, cart]) => {
      const lineQty = cart.cartLines?.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
      const countQty = Object.values(cart.counts || {}).reduce((sum, val) => sum + val, 0);
      countsMap[customerId] = Math.max(lineQty, countQty);
    });

    if (selectedCustomer) {
      const activeLineQty = cartLines.reduce((sum, line) => sum + line.quantity, 0);
      const activeCountQty = Object.values(counts || {}).reduce((sum, val) => sum + val, 0);
      countsMap[selectedCustomer.id] = Math.max(activeLineQty, activeCountQty);
    }

    return countsMap;
  }, [customerCarts, selectedCustomer, counts, cartLines]);

  function returnToCustomers() {
    if (selectedCustomer && checkedInCustomerIds.includes(selectedCustomer.id)) {
      setActiveMapCustomer(selectedCustomer);
    } else {
      setActiveMapCustomer(null);
    }
    setActiveCallType(null);
    setShouldSlideToOrder(false);
    setActiveNavTab('Customer');
  }

  function handleBackToCustomers() {
    if (totalCartItems > 0) {
      setShowLeaveCartConfirm(true);
      return;
    }

    returnToCustomers();
  }

  function handleDiscardOrder() {
    setShowLeaveCartConfirm(false);
    setActiveCallType(null);
    setCounts(createEmptyCounts());
    setProductTiers(createEmptyProductTiers());
    setCartLines([]);
    setLinePromotions({});
    setComboGroups([]);
    setSelectedSchemeId('whole-sales');
    setAppliedGratisIds([]);
    setAppliedGratisQuantities({});
    setCustomerCarts((current) => {
      const next = { ...current };
      delete next[selectedCustomer.id];
      return next;
    });
    returnToCustomers();
    notify('Order discarded');
  }

  function handleSaveDraftOrder() {
    setShowLeaveCartConfirm(false);
    setActiveCallType(null);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        counts,
        productTiers,
        cartLines,
        linePromotions,
        comboGroups,
        selectedSchemeId,
        appliedGratisIds,
        appliedGratisQuantities,
      },
    }));
    returnToCustomers();
    notify('Draft saved');
  }

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2000);
  }

  function handleOpenAddToCart(product: Product) {
    setSelectedProductForCart(product);
  }

  function handleConfirmAddToCart(
    product: Product,
    quantity: number,
    tierBreakdown?: Record<PriceTier, number>,
    alternateQuantity = 0,
    packQuantity = 0,
  ) {
    const nextCounts = { ...counts, [product.id]: quantity };
    const nextProductTiers = tierBreakdown
      ? { ...productTiers, [product.id]: tierBreakdown }
      : productTiers;
    let nextCartLines = cartLines;

    if (tierBreakdown) {
      const withoutProduct = cartLines.filter((item) => item.productId !== product.id);
      const newLines: CartLineItem[] = [];

      Object.entries(tierBreakdown).forEach(([tierKey, qty]) => {
        if (qty > 0) {
          const tier = tierKey as PriceTier;
          const rate = tier === 'STD' ? 1.0 : tier === 'PROMO' ? 0.75 : 0.0;
          const unitPrice = product.price * rate;
          newLines.push({
            id: `${product.id}-${tierKey.toLowerCase()}`,
            productId: product.id,
            productName: product.name,
            productCode: product.code,
            productImage: product.image || '',
            imageFit: product.imageFit,
            unit: product.unit || 'Case',
            tier,
            quantity: qty,
            unitPrice,
            totalPrice: unitPrice * qty,
          });
        }
      });
      nextCartLines = [...withoutProduct, ...newLines];
      if (product.packUnit && packQuantity > 0) {
        const pUnitPrice = product.packPrice ?? (product.price > 5 ? 4.0 : 2.5);
        nextCartLines.push({
          id: `${product.id}-std-${product.packUnit.toLowerCase()}`,
          productId: product.id,
          productName: product.name,
          productCode: product.code,
          productImage: product.image || '',
          imageFit: product.imageFit,
          unit: product.packUnit,
          tier: 'STD',
          quantity: packQuantity,
          unitPrice: pUnitPrice,
          totalPrice: pUnitPrice * packQuantity,
        });
      }
      if (product.alternateUnit && alternateQuantity > 0) {
        const altUnitPrice = product.alternatePrice ?? product.price;
        nextCartLines.push({
          id: `${product.id}-std-${product.alternateUnit.toLowerCase()}`,
          productId: product.id,
          productName: product.name,
          productCode: product.code,
          productImage: product.image || '',
          imageFit: product.imageFit,
          unit: product.alternateUnit,
          tier: 'STD',
          quantity: alternateQuantity,
          unitPrice: altUnitPrice,
          totalPrice: altUnitPrice * alternateQuantity,
        });
      }
    }

    // Prune promotions for any removed UoM lines
    const activeLineIds = new Set(nextCartLines.map((line) => line.id));
    const basePromotions = customerCarts[selectedCustomer.id]?.linePromotions ?? linePromotions;
    const cleanedLinePromotions: LinePromotionsMap = {};
    Object.entries(basePromotions).forEach(([lineId, promos]) => {
      if (activeLineIds.has(lineId)) {
        cleanedLinePromotions[lineId] = promos;
      }
    });

    setCounts(nextCounts);
    setProductTiers(nextProductTiers);
    setCartLines(nextCartLines);
    setLinePromotions(cleanedLinePromotions);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        counts: nextCounts,
        productTiers: nextProductTiers,
        cartLines: nextCartLines,
        linePromotions: cleanedLinePromotions,
        selectedSchemeId: current[selectedCustomer.id]?.selectedSchemeId ?? selectedSchemeId,
        appliedGratisIds: current[selectedCustomer.id]?.appliedGratisIds ?? appliedGratisIds,
        appliedGratisQuantities: current[selectedCustomer.id]?.appliedGratisQuantities ?? appliedGratisQuantities,
      },
    }));

    setSelectedProductForCart(null);
    if (wasEditingFromCart) {
      setWasEditingFromCart(false);
      setIsCartOpen(true);
    } else {
      setIsCartOpen(false);
    }
  }

  const handleUpdateLinePromotions = (next: LinePromotionsMap) => {
    setLinePromotions(next);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        ...(current[selectedCustomer.id] || {
          counts,
          productTiers,
          cartLines,
        }),
        linePromotions: next,
      },
    }));
  };

  const handleUpdateComboGroups = (groups: ComboGroup[]) => {
    setComboGroups(groups);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        ...(current[selectedCustomer.id] || {
          counts,
          productTiers,
          cartLines,
        }),
        comboGroups: groups,
      },
    }));
  };

  const handleUpdateSelectedSchemeId = (schemeId: string) => {
    setSelectedSchemeId(schemeId);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        ...(current[selectedCustomer.id] || {
          counts,
          productTiers,
          cartLines,
        }),
        selectedSchemeId: schemeId,
      },
    }));
  };

  const handleUpdateAppliedGratisIds = (ids: string[]) => {
    setAppliedGratisIds(ids);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        ...(current[selectedCustomer.id] || {
          counts,
          productTiers,
          cartLines,
        }),
        appliedGratisIds: ids,
      },
    }));
  };

  const handleUpdateAppliedGratisQuantities = (quantities: Record<string, number>) => {
    setAppliedGratisQuantities(quantities);
    setCustomerCarts((current) => ({
      ...current,
      [selectedCustomer.id]: {
        ...(current[selectedCustomer.id] || {
          counts,
          productTiers,
          cartLines,
        }),
        appliedGratisQuantities: quantities,
      },
    }));
  };

  return (
    <main className={`prototype-stage ${isLandscape ? 'is-landscape-stage' : ''}`}>
      {/* Web Device Switcher Toolbar */}
      <div className="prototype-device-toolbar" aria-label="Device Switcher">
        <fieldset className="version-switch" aria-label="App version">
          <button type="button" aria-pressed={appVersion === 'se'} onClick={() => setAppVersion('se')}>SE workspace</button>
          <button type="button" aria-pressed={appVersion === 'customer'} onClick={() => setAppVersion('customer')}>Customer shop</button>
        </fieldset>
        <div className="device-switcher-pill" role="tablist" aria-label="Device screen model">
          <button
            type="button"
            role="tab"
            aria-selected={deviceModel === 'iphone-16-pro-max'}
            className={`device-btn ${deviceModel === 'iphone-16-pro-max' ? 'is-active' : ''}`}
            onClick={() => setDeviceModel('iphone-16-pro-max')}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="14" height="20" x="5" y="2" rx="3" />
              <line x1="12" y1="18" x2="12" y2="18" />
            </svg>
            <span className="device-name">iPhone 16 Pro Max</span>
            <span className="device-resolution">440 × 956</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={deviceModel === 'iphone-13'}
            className={`device-btn ${deviceModel === 'iphone-13' ? 'is-active' : ''}`}
            onClick={() => setDeviceModel('iphone-13')}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="13" height="19" x="5.5" y="2.5" rx="2.5" />
              <line x1="12" y1="18" x2="12" y2="18" />
            </svg>
            <span className="device-name">iPhone 13</span>
            <span className="device-resolution">390 × 844</span>
          </button>
        </div>

        <button
          type="button"
          className={`device-orientation-btn ${isLandscape ? 'is-landscape-active' : ''}`}
          onClick={() => setIsLandscape(!isLandscape)}
          title={isLandscape ? 'Switch to Portrait' : 'Switch to Landscape'}
          aria-label={isLandscape ? 'Switch to Portrait' : 'Switch to Landscape'}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
          </svg>
          <span>{isLandscape ? 'Landscape' : 'Portrait'}</span>
        </button>

        <button
          type="button"
          className="device-settings-toolbar-btn"
          onClick={() => openGlobalSettings()}
          title="Open Global Settings"
          aria-label="Open Global Settings"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Settings</span>
        </button>

        <button
          type="button"
          className={`device-admin-toolbar-btn ${adminRunning ? 'is-running' : ''} ${adminLaunching ? 'is-launching' : ''}`}
          disabled={adminLaunching}
          onClick={() => {
            void openWebAdmin();
          }}
          title={
            !adminSetupReady
              ? 'Run npm run setup:admin to install Web Admin'
              : adminRunning
                ? 'Open Web Admin (http://127.0.0.1:8771)'
                : 'Start & open Web Admin for demo'
          }
          aria-label={
            adminLaunching
              ? 'Starting Web Admin'
              : adminRunning
                ? 'Open Web Admin'
                : 'Run Web Admin'
          }
        >
          {adminLaunching ? (
            <span className="device-admin-spinner" aria-hidden="true" />
          ) : adminRunning ? (
            <span className="device-admin-status-dot" aria-hidden="true" />
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M7 5.2v13.6a1 1 0 0 0 1.54.84l10.6-6.8a1 1 0 0 0 0-1.68l-10.6-6.8A1 1 0 0 0 7 5.2z" />
            </svg>
          )}
          <span>
            {adminLaunching
              ? 'Starting Admin…'
              : adminRunning
                ? 'Web Admin'
                : 'Run Web Admin'}
          </span>
          {!adminLaunching && (
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="device-admin-external-icon"
              aria-hidden="true"
            >
              <path d="M7 17 17 7" />
              <path d="M9 7h8v8" />
            </svg>
          )}
        </button>
      </div>
      {adminError && (
        <div className="prototype-admin-notice" role="alert">
          <span>{adminError}</span>
          <button
            type="button"
            aria-label="Dismiss Web Admin error"
            onClick={() => setAdminError('')}
          >
            ×
          </button>
        </div>
      )}

      <section
        className={`phone device-${deviceModel} ${isLandscape ? 'is-landscape' : ''}`}
        aria-label={appVersion === 'se' ? 'SE workspace prototype' : 'Customer shop prototype'}
        onTouchStart={appVersion === 'se' ? handleTouchStart : undefined}
        onTouchEnd={appVersion === 'se' ? handleTouchEnd : undefined}
        onMouseDown={appVersion === 'se' ? handleMouseDown : undefined}
        onMouseUp={appVersion === 'se' ? handleMouseUp : undefined}
      >
        <div style={{ display: appVersion === 'customer' ? 'contents' : 'none' }}><CustomerStorefront key={customerShopMode} active={appVersion === 'customer'} /></div>
        {versionRestored && (appVersion === 'se' || customerShopMode === 'local') && <div style={{ display: appVersion === 'se' ? 'contents' : 'none' }}>
          {/* If Customer Tab is active, render CustomersScreen */}
          {activeNavTab === 'Customer' ? (
            <CustomersScreen
              onSelectCustomer={(cust) => {
                setActiveCallType(null);
                activateCustomerCart(cust);
                setActiveMapCustomer(null);
                setShouldSlideToOrder(false);
                setActiveNavTab('Order');
              }}
              onCustomerCall={(cust) => openCallOrder(cust, 'Customer Call')}
              onSalesCall={(cust) => openCallOrder(cust, 'Sales Call')}
              checkedInCustomerIds={checkedInCustomerIds}
              activeMapCustomer={activeMapCustomer}
              onCheckInCustomer={handleCheckInCustomer}
              onCheckOutCustomer={handleCheckOutCustomer}
              onCloseMapCustomer={() => setActiveMapCustomer(null)}
              onNavigateTab={setActiveNavTab}
              activeNavTab={activeNavTab}
              cartItemCountsByCustomer={cartItemCountsByCustomer}
              checkInStartTimes={checkInStartTimes}
              onTrigger15MinAlert={(cust) => {
                setAlertCustomer(cust || selectedCustomer);
                setIsFifteenMinAlertOpen(true);
              }}
            />
          ) : activeNavTab === 'Reports' ? (
            <ReportsScreen
              onNavigateTab={setActiveNavTab}
              activeNavTab={activeNavTab}
              notify={notify}
            />
          ) : (
            <div
              className={`order-catalog-screen-wrap ${shouldSlideToOrder ? 'slide-left-in' : ''}`}
            >
              {/* Main List Screen Header */}
              <header className="app-header-sales">
                <DeviceStatusBar time="7:51" />

                {/* Customer Title Row with STAGING badge */}
                <div className="main-nav-bar">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="icon-button back-button"
                    aria-label="Back to customers"
                    onClick={handleBackToCustomers}
                  >
                    <img src="/assets/arrow-left.svg" alt="Back" />
                  </Button>

                  <div className="title-center-group">
                    <h1 className="outlet-name-title">{selectedCustomer?.name || 'Bun Sophear'}</h1>
                  </div>

                  <div className="main-nav-right-group">
                    {selectedCustomer && checkedInCustomerIds.includes(selectedCustomer.id) && (
                      <VisitLiveTimer
                        startTime={checkInStartTimes[selectedCustomer.id] || Date.now()}
                        variant="header"
                        showLimit={true}
                        onClick={() => {
                          setAlertCustomer(selectedCustomer);
                          setIsFifteenMinAlertOpen(true);
                        }}
                      />
                    )}
                    <button
                      type="button"
                      className="search-button"
                      aria-label="Search"
                      onClick={() => notify('Search catalog opened')}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#B49A00"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Primary Top Level Navigation Tabs - hidden when in Customer Call or Sales Call */}
                {!activeCallType && (
                  <nav className="primary-sales-tabs" aria-label="Section navigation">
                    {PRIMARY_TABS.map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        className={primaryTab === tab ? 'is-active' : ''}
                        onClick={() => setPrimaryTab(tab)}
                      >
                        {tab}
                      </button>
                    ))}
                  </nav>
                )}

                {/* Sub Navigation Tabs and Category Filter - active in Sales tab */}
                {primaryTab === 'Sales' && (
                  <>
                    <nav className="order-sub-tabs" aria-label="Order view options">
                      {(['History', 'Sale Order'] as OrderView[]).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          className={orderView === tab ? 'is-active' : ''}
                          onClick={() => setOrderView(tab)}
                        >
                          {tab}
                        </button>
                      ))}
                    </nav>

                    <div className="category-filter-row">
                      <div className="category-chips-list">
                        {(['All', 'Vital', 'Mee Chiet', 'OM'] as Category[]).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            className={`cat-chip-btn ${category === cat ? 'is-active' : ''}`}
                            onClick={() => setCategory(cat)}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="grid-view-btn"
                        aria-label="Toggle grid layout"
                        onClick={() => notify('Layout toggled')}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#B49A00"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="3" width="7" height="7" rx="1.5" />
                          <rect x="14" y="3" width="7" height="7" rx="1.5" />
                          <rect x="3" y="14" width="7" height="7" rx="1.5" />
                          <rect x="14" y="14" width="7" height="7" rx="1.5" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}
              </header>

              {/* Main Content Area */}
              {primaryTab === 'Sales' ? (
                <>
                  {/* Product Cards List */}
                  <div className="product-cards-container" aria-live="polite">
                    {visibleProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        count={counts[product.id] ?? 0}
                        onClick={() => handleOpenAddToCart(product)}
                      />
                    ))}
                  </div>

                  {/* Floating View Your Cart Banner */}
                  {totalCartItems > 0 && !selectedProductForCart && !isCartOpen && (
                    <div className="floating-cart-banner-wrap">
                      <button
                        type="button"
                        className="floating-cart-banner"
                        onClick={() => setIsCartOpen(true)}
                      >
                        <span className="cart-banner-text">View your cart</span>
                        <div className="cart-banner-count">{formatQuantity(totalCartItems)}</div>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <CustomerModuleViews
                  tab={primaryTab}
                  customer={selectedCustomer}
                  products={initialProducts}
                  notify={notify}
                />
              )}

              {/* Enter Quantity / Add To Cart Screen */}
              {selectedProductForCart && (
                <AddToCartScreen
                  product={selectedProductForCart}
                  customerId={selectedCustomer.id}
                  customerName={selectedCustomer.name}
                  initialTiers={productTiers[selectedProductForCart.id]}
                  initialPackQuantity={
                    cartLines.find(
                      (line) =>
                        line.productId === selectedProductForCart.id &&
                        line.unit === selectedProductForCart.packUnit,
                    )?.quantity ?? 0
                  }
                  initialAlternateQuantity={
                    cartLines.find(
                      (line) =>
                        line.productId === selectedProductForCart.id &&
                        line.unit === selectedProductForCart.alternateUnit,
                    )?.quantity ?? 0
                  }
                  onBack={() => {
                    setSelectedProductForCart(null);
                    if (wasEditingFromCart) {
                      setWasEditingFromCart(false);
                      setIsCartOpen(true);
                    }
                  }}
                  onAddToCart={handleConfirmAddToCart}
                />
              )}

              {/* View Cart Screen Modal */}
              {isCartOpen && (
                <CartScreen
                  cartLines={cartLines}
                  customerId={selectedCustomer.id}
                  customerName={selectedCustomer.name}
                  customerPhone={selectedCustomer.phone}
                  isGratisEligible={selectedCustomer.id === 'c-1'}
                  schemes={selectedCustomer?.schemes}
                  initialLinePromotions={linePromotions}
                  onUpdateLinePromotions={handleUpdateLinePromotions}
                  initialComboGroups={comboGroups}
                  onUpdateComboGroups={handleUpdateComboGroups}
                  initialSelectedSchemeId={selectedSchemeId}
                  onUpdateSelectedSchemeId={handleUpdateSelectedSchemeId}
                  initialAppliedGratisIds={appliedGratisIds}
                  onUpdateAppliedGratisIds={handleUpdateAppliedGratisIds}
                  initialAppliedGratisQuantities={appliedGratisQuantities}
                  onUpdateAppliedGratisQuantities={handleUpdateAppliedGratisQuantities}
                  onBack={() => {
                    setIsLandscape(false);
                    setIsCartOpen(false);
                  }}
                  onEditProduct={(productId) => {
                    const product = initialProducts.find((p) => p.id === productId);
                    if (product) {
                      setWasEditingFromCart(true);
                      setIsCartOpen(false);
                      setSelectedProductForCart(product);
                    }
                  }}
                  onReviewOrder={() => notify('Proceeding to Review Order')}
                  onManualPromotion={() => notify('Manual Promotion opened')}
                  onOrientationChange={setIsLandscape}
                />
              )}
            </div>
          )}

          {loadingCall && (
            <div
              className="checkin-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label={`Preparing ${loadingCall.type} for ${loadingCall.customer.name}`}
              aria-busy="true"
            >
              <div className="checkin-modal-card">
                <div className="checkin-modal-content">
                  <div className="checkin-spinner-wrap" aria-hidden="true">
                    <svg className="checkin-spinner-svg" width="48" height="48" viewBox="0 0 50 50">
                      <defs>
                        <linearGradient id="callSpinnerGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#b49a00" stopOpacity="1" />
                          <stop offset="60%" stopColor="#d4af37" stopOpacity="0.7" />
                          <stop offset="100%" stopColor="#b49a00" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="25"
                        cy="25"
                        r="20"
                        fill="none"
                        stroke="url(#callSpinnerGoldGrad)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="95 35"
                      />
                    </svg>
                  </div>
                  <h3 className="checkin-modal-title">Preparing {loadingCall.type}...</h3>
                </div>
              </div>
            </div>
          )}

          {showLeaveCartConfirm && (
            <div
              className="checkin-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="leave-cart-title"
              aria-describedby="leave-cart-description"
              onClick={() => setShowLeaveCartConfirm(false)}
            >
              <div className="checkout-confirm-card" onClick={(e) => e.stopPropagation()}>
                <div className="leave-cart-icon-wrap" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                </div>
                <h2 id="leave-cart-title" className="checkout-confirm-title">Save Order as Draft?</h2>
                <p id="leave-cart-description" className="checkout-confirm-desc">
                  You have <span className="checkout-customer-highlight">{formatQuantity(totalCartItems)} {totalCartItems === 1 ? 'item' : 'items'}</span> in the cart. Would you like to save this order as a draft or discard it?
                </p>
                <div className="checkout-confirm-actions">
                  <button
                    type="button"
                    className="leave-cart-discard-btn"
                    onClick={handleDiscardOrder}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    className="leave-cart-save-btn"
                    onClick={handleSaveDraftOrder}
                  >
                    Save Draft
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 15-Minute Check-out Reminder Modal Alert */}
          {isFifteenMinAlertOpen && (
            <div
              className="checkin-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="15-Minute Checkout Reminder"
              onClick={() => setIsFifteenMinAlertOpen(false)}
            >
              <div
                className="fifteen-min-reminder-card"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="fifteen-min-icon-wrap">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>

                <div className="fifteen-min-pill-tag">
                  <span>⏱️ 15 MINUTES REACHED</span>
                </div>

                <h2 className="fifteen-min-title">Checkout Reminder</h2>

                <p className="fifteen-min-desc">
                  You have been checked in at{' '}
                  <span className="checkout-customer-highlight">
                    {alertCustomer?.name || selectedCustomer?.name || 'Customer'}
                  </span>{' '}
                  for <span className="fifteen-min-time-highlight">15 minutes</span>. Please check out to complete your visit.
                </p>

                <div className="fifteen-min-stat-box">
                  <div className="fifteen-min-stat-row">
                    <span className="stat-label">Elapsed Time:</span>
                    <span className="stat-val is-time">15:00 min</span>
                  </div>
                  <div className="fifteen-min-stat-row">
                    <span className="stat-label">Customer:</span>
                    <span className="stat-val">
                      {alertCustomer?.name || selectedCustomer?.name}
                    </span>
                  </div>
                </div>

                <div className="fifteen-min-actions">
                  <button
                    type="button"
                    className="fifteen-min-checkout-btn"
                    onClick={() => {
                      setIsFifteenMinAlertOpen(false);
                      const targetCust = alertCustomer || selectedCustomer;
                      if (targetCust) {
                        setActiveMapCustomer(targetCust);
                        setActiveNavTab('Customer');
                        notify(`Opening visit checkout for ${targetCust.name}`);
                      }
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Check Out Now</span>
                  </button>

                  <button
                    type="button"
                    className="fifteen-min-snooze-btn"
                    onClick={() => {
                      setIsFifteenMinAlertOpen(false);
                      notify('Visit continued (Reminder dismissed)');
                    }}
                  >
                    Continue Visit
                  </button>
                </div>
              </div>
            </div>
          )}

          {toast && (
            <div className="toast-message" role="status">
              {toast}
            </div>
          )}

          <footer className="home-indicator" aria-hidden="true">
            <span />
          </footer>
        </div>}
        <GlobalSettingsModal />
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <SettingsProvider>
      <HomeContent />
    </SettingsProvider>
  );
}
