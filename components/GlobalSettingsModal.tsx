'use client';

import './GlobalSettingsModal.css';
import React, { useEffect, useRef, useState } from 'react';
import {
  UserRound,
  Gift,
  ChartNoAxesCombined,
  ShoppingCart,
  Navigation,
  Smartphone,
  Check,
  CheckCircle2,
} from 'lucide-react';
import {
  useSettings,
  PROMO_CATALOG_TYPES,
  type GlobalSettingsTab,
} from '@/context/SettingsContext';
import { TransactionTypeTag } from '@/components/ui/transaction-type-tag';
import { PromoDetailTab } from '@/components/CartScreen';
import { CUSTOMER_NAVIGATION_ITEMS } from '@/lib/customer-navigation';

export function GlobalSettingsModal() {
  const {
    promoSettings,
    setPromoSettings,
    visibleCategories,
    resetPromoSettings,
    reportSettings,
    setReportSettings,
    setReportVersion,
    resetReportSettings,
    customerShopMode,
    setCustomerShopMode,
    customerProfileVersion,
    setCustomerProfileVersion,
    addPhotoVersion,
    setAddPhotoVersion,
    customerNavVisibility,
    setCustomerNavVisibility,
    resetCustomerNavigation,
    isGlobalSettingsOpen,
    setIsGlobalSettingsOpen,
    activeSettingsTab,
    setActiveSettingsTab,
    deviceModel,
    setDeviceModel,
    isLandscape,
    setIsLandscape,
    autoPromotions,
    setAutoPromotions,
    defaultUom,
    setDefaultUom,
    enableNotifications,
    setEnableNotifications,
  } = useSettings();

  const [reviewLink, setReviewLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  useEffect(() => {
    if (!isGlobalSettingsOpen) return;
    const url = new URL(window.location.href);
    url.searchParams.set('shopMode', 'static');
    setReviewLink(url.toString());
    setLinkCopied(false);
  }, [isGlobalSettingsOpen]);
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isGlobalSettingsOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsGlobalSettingsOpen(false);
      }
      if (event.key === 'Tab') {
        const controls = Array.from(
          sheetRef.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex="0"]',
          ) || [],
        ).filter((node) => node.getClientRects().length > 0);
        const first = controls[0],
          last = controls[controls.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === sheetRef.current)
        ) {
          event.preventDefault();
          last?.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            document.activeElement === sheetRef.current)
        ) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('keydown', keyboard);
      previousFocus?.focus();
    };
  }, [isGlobalSettingsOpen, setIsGlobalSettingsOpen]);
  const categories: {
    id: GlobalSettingsTab;
    title: string;
    description: string;
    icon: typeof UserRound;
    badge?: string;
  }[] = [
    {
      id: 'shop-mode',
      title: 'Customer Shop mode',
      description: 'Static review or local API',
      icon: ShoppingCart,
      badge: customerShopMode === 'static' ? 'DEMO' : 'LOCAL',
    },
    {
      id: 'customer-profile',
      title: 'Customer profile',
      description: 'SE layouts & versions',
      icon: UserRound,
      badge: customerProfileVersion.toUpperCase(),
    },
    {
      id: 'navigation',
      title: 'Shop navigation',
      description: 'Visible bottom tabs',
      icon: Navigation,
    },
    {
      id: 'promotions',
      title: 'Promotions',
      description: 'Offers & promotion types',
      icon: Gift,
    },
    {
      id: 'reports',
      title: 'Reports',
      description: 'Dashboard appearance',
      icon: ChartNoAxesCombined,
      badge: reportSettings.version.toUpperCase(),
    },
    {
      id: 'order',
      title: 'Order preferences',
      description: 'Units & notifications',
      icon: ShoppingCart,
    },
    {
      id: 'device',
      title: 'Device preview',
      description: 'Screen size & orientation',
      icon: Smartphone,
    },
  ];
  const activeCategory = categories.find(
    (category) => category.id === activeSettingsTab,
  )!;

  if (!isGlobalSettingsOpen) return null;

  return (
    <div
      className="select-promo-modal-backdrop global-settings-backdrop"
      onClick={() => setIsGlobalSettingsOpen(false)}
    >
      <div
        className="select-promo-modal-sheet global-settings-sheet"
        onClick={(e) => e.stopPropagation()}
        ref={sheetRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="global-settings-title"
      >
        <div className="sheet-drag-handle" />

        {/* Modal Header */}
        <div className="global-settings-header">
          <div className="global-settings-header-left">
            <h2
              id="global-settings-title"
              className="global-settings-title-text"
            >
              Settings
            </h2>
            <span className="global-settings-sub-text">
              Choose how your workspace looks and works.
            </span>
          </div>

          <div className="global-settings-header-actions">
            <button
              type="button"
              className="promo-reset-btn"
              onClick={() => {
                if (activeSettingsTab === 'promotions') {
                  resetPromoSettings();
                } else if (activeSettingsTab === 'reports') {
                  resetReportSettings();
                } else if (activeSettingsTab === 'customer-profile') {
                  setCustomerProfileVersion('v2');
                  setAddPhotoVersion('v1');
                } else if (activeSettingsTab === 'navigation') {
                  resetCustomerNavigation();
                } else if (activeSettingsTab === 'order') {
                  setAutoPromotions(true);
                  setDefaultUom('Case');
                  setEnableNotifications(true);
                } else if (activeSettingsTab === 'shop-mode') {
                  setCustomerShopMode('static');
                } else if (activeSettingsTab === 'device') {
                  setDeviceModel('iphone-16-pro-max');
                  setIsLandscape(false);
                }
              }}
              title="Reset current settings to default"
            >
              Reset section
            </button>

            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setIsGlobalSettingsOpen(false)}
              aria-label="Close global settings"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#52525b"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div className="settings-profile-version-shortcut">
          <div>
            <strong>SE customer profile</strong>
            <span>Choose your preferred layout</span>
          </div>
          <div
            className="settings-profile-options"
            role="group"
            aria-label="SE customer profile version"
          >
            {(['v1', 'v2'] as const).map((version) => (
              <button
                type="button"
                key={version}
                aria-pressed={customerProfileVersion === version}
                onClick={() => setCustomerProfileVersion(version)}
              >
                {customerProfileVersion === version && (
                  <Check size={14} aria-hidden="true" />
                )}
                <span>
                  {version.toUpperCase()}
                  <small>{version === 'v1' ? 'Classic' : 'Tabbed'}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div
          className="global-settings-tabs-bar"
          role="tablist"
          aria-label="Settings categories"
          onKeyDown={(event) => {
            const index = categories.findIndex(
              (category) => category.id === activeSettingsTab,
            );
            const next =
              event.key === 'ArrowRight'
                ? (index + 1) % categories.length
                : event.key === 'ArrowLeft'
                  ? (index + categories.length - 1) % categories.length
                  : event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? categories.length - 1
                      : -1;
            if (next < 0) return;
            event.preventDefault();
            setActiveSettingsTab(categories[next].id);
            event.currentTarget
              .querySelectorAll<HTMLButtonElement>('[role="tab"]')
              [next]?.focus();
          }}
        >
          {categories.map((category) => (
            <button
              type="button"
              role="tab"
              id={`settings-tab-${category.id}`}
              aria-controls="settings-active-panel"
              aria-selected={activeSettingsTab === category.id}
              tabIndex={activeSettingsTab === category.id ? 0 : -1}
              key={category.id}
              className={`global-settings-tab-btn ${activeSettingsTab === category.id ? 'is-active' : ''}`}
              onClick={() => setActiveSettingsTab(category.id)}
            >
              <category.icon size={18} aria-hidden="true" />
              <span className="settings-category-copy">
                <strong>{category.title}</strong>
                <small>{category.description}</small>
              </span>
              {category.badge && (
                <span className="tab-pill-count">{category.badge}</span>
              )}
            </button>
          ))}
        </div>

        <div className="modal-header-divider" />

        {/* Modal Body Content */}
        <div
          className="global-settings-content"
          id="settings-active-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeSettingsTab}`}
          key={activeSettingsTab}
        >
          <div className="settings-section-heading">
            <h3>{activeCategory.title}</h3>
            <p>{activeCategory.description}</p>
          </div>
          {activeSettingsTab === 'shop-mode' && (
            <section className="settings-shop-mode">
              <div className="report-version-cards-grid">
                {(['static', 'local'] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    className={`report-version-preset-card ${customerShopMode === mode ? 'is-selected' : ''}`}
                    aria-pressed={customerShopMode === mode}
                    onClick={() => setCustomerShopMode(mode)}
                  >
                    <div className="version-preset-header">
                      <span className="version-preset-name">
                        {mode === 'static'
                          ? 'Static UI Review'
                          : 'Connected Local'}
                      </span>
                      {customerShopMode === mode && (
                        <CheckCircle2 size={18} aria-label="Selected" />
                      )}
                    </div>
                    <p className="version-preset-desc">
                      {mode === 'static'
                        ? 'Explore the shop with sample products, orders and an approved account. No API or web admin needed. Changes stay in this browser session.'
                        : 'Use real local prototype registrations, approvals and orders. Requires the local API and web admin.'}
                    </p>
                  </button>
                ))}
              </div>
              <div className="settings-review-share">
                <h4>Share a UI review</h4>
                <p>
                  Open the review link to go straight to Customer Shop with
                  sample data.
                </p>
                <label htmlFor="static-shop-review-link">Review link</label>
                <input
                  id="static-shop-review-link"
                  readOnly
                  value={reviewLink}
                  onFocus={(event) => event.currentTarget.select()}
                />
                <div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(reviewLink);
                        setLinkCopied(true);
                      } catch {
                        document
                          .getElementById('static-shop-review-link')
                          ?.focus();
                      }
                    }}
                  >
                    {linkCopied ? 'Copied!' : 'Copy review link'}
                  </button>
                  <a href={reviewLink} target="_blank" rel="noreferrer">
                    Open review
                  </a>
                </div>
                <small>
                  A localhost link only works on your computer. To share with
                  the team, use the deployed site’s URL with ?shopMode=static.
                </small>
              </div>
            </section>
          )}
          {activeSettingsTab === 'customer-profile' && (
            <div className="global-settings-section-container">
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    SE CUSTOMER PROFILE
                  </span>
                  <span className="promo-settings-badge">
                    {customerProfileVersion.toUpperCase()} active
                  </span>
                </div>
                <div className="report-version-cards-grid">
                  <button
                    type="button"
                    className={`report-version-preset-card ${customerProfileVersion === 'v2' ? 'is-selected' : ''}`}
                    aria-pressed={customerProfileVersion === 'v2'}
                    onClick={() => setCustomerProfileVersion('v2')}
                  >
                    <div className="version-preset-header">
                      <span className="version-preset-name">
                        Version 2 · Current profile
                      </span>
                      <span className="version-preset-badge v2">
                        {customerProfileVersion === 'v2' ? 'Active' : 'V2'}
                      </span>
                    </div>
                    <p className="version-preset-desc">
                      Overview, addresses, photos and attachments, with field
                      updates and map pin requests.
                    </p>
                  </button>
                  <button
                    type="button"
                    className={`report-version-preset-card ${customerProfileVersion === 'v1' ? 'is-selected' : ''}`}
                    aria-pressed={customerProfileVersion === 'v1'}
                    onClick={() => setCustomerProfileVersion('v1')}
                  >
                    <div className="version-preset-header">
                      <span className="version-preset-name">
                        Version 1 · Old layout
                      </span>
                    </div>
                    <p className="version-preset-desc">
                      Classic General Information layout with contract details
                      and Default, Billing and Shipping address cards.
                    </p>
                  </button>
                </div>
              </section>
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    ADD PHOTO LAYOUT
                  </span>
                  <span className="promo-settings-badge">
                    {addPhotoVersion.toUpperCase()} active
                  </span>
                </div>
                <div className="report-version-cards-grid">
                  <button
                    type="button"
                    className={`report-version-preset-card ${addPhotoVersion === 'v1' ? 'is-selected' : ''}`}
                    aria-pressed={addPhotoVersion === 'v1'}
                    onClick={() => setAddPhotoVersion('v1')}
                  >
                    <div className="version-preset-header">
                      <span className="version-preset-name">
                        Version 1 · 4-angle classic
                      </span>
                      <span className="version-preset-badge v1">
                        {addPhotoVersion === 'v1' ? 'Active' : 'V1'}
                      </span>
                    </div>
                    <p className="version-preset-desc">
                      Classic 4-card grid with Storefront Sign, Left View, Right
                      View and Street View.
                    </p>
                  </button>
                  <button
                    type="button"
                    className={`report-version-preset-card ${addPhotoVersion === 'v2' ? 'is-selected' : ''}`}
                    aria-pressed={addPhotoVersion === 'v2'}
                    onClick={() => setAddPhotoVersion('v2')}
                  >
                    <div className="version-preset-header">
                      <span className="version-preset-name">
                        Version 2 · 6-angle Khmer guide
                      </span>
                      <span className="version-preset-badge v2">
                        {addPhotoVersion === 'v2' ? 'Active' : 'V2'}
                      </span>
                    </div>
                    <p className="version-preset-desc">
                      Top-down layout map, 6 Khmer categories, profile photo
                      auto-sync and info tooltips.
                    </p>
                  </button>
                </div>
              </section>
            </div>
          )}
          {activeSettingsTab === 'navigation' && (
            <div className="global-settings-section-container">
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    CUSTOMER BOTTOM NAVIGATION
                  </span>
                  <span className="promo-settings-badge">
                    {
                      Object.values(customerNavVisibility).filter(Boolean)
                        .length
                    }
                    /4 Visible
                  </span>
                </div>
                <p
                  className="promo-settings-types-hint"
                  style={{ marginBottom: 16 }}
                >
                  Choose which items appear in the customer’s bottom menu.
                  Changes apply immediately.
                </p>
                <div className="promo-settings-card-group">
                  {CUSTOMER_NAVIGATION_ITEMS.map((item) => (
                    <div className="promo-settings-toggle-row" key={item.id}>
                      <div className="promo-settings-toggle-info">
                        <label
                          className="promo-settings-label"
                          htmlFor={`customer-nav-${item.id}`}
                        >
                          {item.label}
                        </label>
                        <span className="promo-settings-types-hint">
                          {item.description}
                        </span>
                      </div>
                      <label className="promo-settings-switch-label">
                        <input
                          id={`customer-nav-${item.id}`}
                          type="checkbox"
                          checked={customerNavVisibility[item.id]}
                          onChange={(event) => {
                            const visible = event.target.checked;
                            setCustomerNavVisibility((current) => ({
                              ...current,
                              [item.id]: visible,
                            }));
                          }}
                          className="promo-switch-input"
                          aria-label={`Show ${item.label} in customer bottom navigation`}
                        />
                        <span className="promo-switch-slider" />
                      </label>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
          {activeSettingsTab === 'promotions' && (
            <div className="global-settings-section-container">
              {/* Promotion Categories */}
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    PROMOTION CATEGORIES
                  </span>
                  <span className="promo-settings-badge">
                    {visibleCategories.length}/2 Active
                  </span>
                </div>

                <div className="global-settings-callout-box">
                  <span className="callout-icon">💡</span>
                  <p className="callout-text">
                    Hiding a category will automatically update the title in
                    Manual Promotion (e.g., hiding <strong>Gratis</strong>{' '}
                    changes the title to <strong>Special Promotion</strong>).
                  </p>
                </div>

                <div className="promo-settings-card-group">
                  {(['Special Promotion', 'Gratis'] as PromoDetailTab[]).map(
                    (cat) => {
                      const isChecked = promoSettings.categories[cat];
                      const canToggleOff = visibleCategories.length > 1;

                      return (
                        <div key={cat} className="promo-settings-toggle-row">
                          <div className="promo-settings-toggle-info">
                            <span className="promo-settings-label">{cat}</span>
                            <span className="promo-settings-types-hint">
                              {cat === 'Special Promotion'
                                ? 'FOC, TDL, ECT, TDO, TDP, TRA'
                                : 'TDI, TDD, RSD'}
                            </span>
                          </div>
                          <label className="promo-settings-switch-label">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isChecked && !canToggleOff}
                              onChange={(e) => {
                                if (!e.target.checked && !canToggleOff) return;
                                setPromoSettings((prev) => ({
                                  ...prev,
                                  categories: {
                                    ...prev.categories,
                                    [cat]: e.target.checked,
                                  },
                                }));
                              }}
                              className="promo-switch-input"
                            />
                            <span className="promo-switch-slider" />
                          </label>
                        </div>
                      );
                    },
                  )}
                </div>
              </section>

              {/* Special Promotion Types */}
              {promoSettings.categories['Special Promotion'] && (
                <section className="promo-settings-section">
                  <div className="promo-settings-section-header">
                    <span className="promo-settings-section-title">
                      SPECIAL PROMOTION TYPES
                    </span>
                    <span className="promo-settings-badge">
                      {promoSettings.types['Special Promotion'].length}/
                      {PROMO_CATALOG_TYPES['Special Promotion'].length} Enabled
                    </span>
                  </div>

                  <div className="promo-settings-card-group">
                    {PROMO_CATALOG_TYPES['Special Promotion'].map((item) => {
                      const isChecked = promoSettings.types[
                        'Special Promotion'
                      ].includes(item.code);
                      return (
                        <div
                          key={item.code}
                          className="promo-settings-toggle-row"
                        >
                          <div className="promo-settings-type-left">
                            <TransactionTypeTag code={item.code} />
                            <div className="promo-settings-type-info">
                              <span className="promo-settings-label">
                                {item.name}
                              </span>
                              <span className="promo-settings-desc">
                                {item.desc}
                              </span>
                            </div>
                          </div>
                          <label className="promo-settings-switch-label">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                const nextList = e.target.checked
                                  ? [
                                      ...promoSettings.types[
                                        'Special Promotion'
                                      ],
                                      item.code,
                                    ]
                                  : promoSettings.types[
                                      'Special Promotion'
                                    ].filter((c) => c !== item.code);
                                setPromoSettings((prev) => ({
                                  ...prev,
                                  types: {
                                    ...prev.types,
                                    'Special Promotion': nextList,
                                  },
                                }));
                              }}
                              className="promo-switch-input"
                            />
                            <span className="promo-switch-slider" />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Gratis Types */}
              {promoSettings.categories['Gratis'] && (
                <section className="promo-settings-section">
                  <div className="promo-settings-section-header">
                    <span className="promo-settings-section-title">
                      GRATIS TYPES
                    </span>
                    <span className="promo-settings-badge">
                      {promoSettings.types['Gratis'].length}/
                      {PROMO_CATALOG_TYPES['Gratis'].length} Enabled
                    </span>
                  </div>

                  <div className="promo-settings-card-group">
                    {PROMO_CATALOG_TYPES['Gratis'].map((item) => {
                      const isChecked = promoSettings.types['Gratis'].includes(
                        item.code,
                      );
                      return (
                        <div
                          key={item.code}
                          className="promo-settings-toggle-row"
                        >
                          <div className="promo-settings-type-left">
                            <TransactionTypeTag code={item.code} />
                            <div className="promo-settings-type-info">
                              <span className="promo-settings-label">
                                {item.name}
                              </span>
                              <span className="promo-settings-desc">
                                {item.desc}
                              </span>
                            </div>
                          </div>
                          <label className="promo-settings-switch-label">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                const nextList = e.target.checked
                                  ? [
                                      ...promoSettings.types['Gratis'],
                                      item.code,
                                    ]
                                  : promoSettings.types['Gratis'].filter(
                                      (c) => c !== item.code,
                                    );
                                setPromoSettings((prev) => ({
                                  ...prev,
                                  types: {
                                    ...prev.types,
                                    Gratis: nextList,
                                  },
                                }));
                              }}
                              className="promo-switch-input"
                            />
                            <span className="promo-switch-slider" />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {activeSettingsTab === 'reports' && (
            <div className="global-settings-section-container">
              {/* Report Version Presets */}
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    ACTIVE REPORT VERSION
                  </span>
                  <span className="promo-settings-badge">
                    {reportSettings.version === 'v2'
                      ? 'v2.0 Modern'
                      : 'v1.0 Classic'}
                  </span>
                </div>

                <div className="global-settings-callout-box">
                  <span className="callout-icon">📊</span>
                  <span className="callout-text">
                    Switch between Version 1 (Horizontal View) and Version 2
                    (Gauges & Carousel). You can also customize individual card
                    styles below.
                  </span>
                </div>

                <div className="report-version-cards-grid">
                  {/* V1 Card */}
                  <div
                    className={`report-version-preset-card ${reportSettings.version === 'v1' ? 'is-selected' : ''}`}
                    onClick={() => setReportVersion('v1')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="version-preset-header">
                      <div className="version-preset-title-row">
                        <span className="version-preset-name">
                          Version 1 (Classic)
                        </span>
                        <span className="version-preset-badge v1">
                          Gauge & 3 Stats
                        </span>
                      </div>
                      <div
                        className={`version-preset-radio ${reportSettings.version === 'v1' ? 'checked' : ''}`}
                      >
                        {reportSettings.version === 'v1' && (
                          <span className="radio-inner-dot" />
                        )}
                      </div>
                    </div>
                    <p className="version-preset-desc">
                      Centered semicircular gauge with Planned, Actual & Trend
                      stats. Outlets displayed in a structured breakdown table.
                    </p>
                    <div className="version-preset-features">
                      <span className="feature-chip">Centered Gauge</span>
                      <span className="feature-chip">3-Stat Grid</span>
                      <span className="feature-chip">Classic Table</span>
                    </div>
                  </div>

                  {/* V2 Card */}
                  <div
                    className={`report-version-preset-card ${reportSettings.version === 'v2' ? 'is-selected' : ''}`}
                    onClick={() => setReportVersion('v2')}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="version-preset-header">
                      <div className="version-preset-title-row">
                        <span className="version-preset-name">
                          Version 2 (Modern)
                        </span>
                        <span className="version-preset-badge v2">
                          Horizon & Gauges
                        </span>
                      </div>
                      <div
                        className={`version-preset-radio ${reportSettings.version === 'v2' ? 'checked' : ''}`}
                      >
                        {reportSettings.version === 'v2' && (
                          <span className="radio-inner-dot" />
                        )}
                      </div>
                    </div>
                    <p className="version-preset-desc">
                      50/50 horizontal split with semi-circular gauges & trend
                      pill. Horizontal swipeable carousel for Outlets (C, L, P
                      cards).
                    </p>
                    <div className="version-preset-features">
                      <span className="feature-chip">Semi Gauges</span>
                      <span className="feature-chip">C, L, P Carousel</span>
                      <span className="feature-chip">Trend Pills</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Individual Card Display Style */}
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    CUSTOMIZE CARD DISPLAY STYLES
                  </span>
                </div>

                <div className="promo-settings-card-group">
                  {/* Visit Rate Card Style */}
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Visit Rate Style
                      </span>
                      <span className="promo-settings-types-hint">
                        Choose horizon row or centered gauge layout
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.callRateStyle === 'gauge' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            callRateStyle: 'gauge',
                          }))
                        }
                      >
                        Horizon Row (V2)
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.callRateStyle === 'bar' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            callRateStyle: 'bar',
                          }))
                        }
                      >
                        Centered Gauge (V1)
                      </button>
                    </div>
                  </div>

                  {/* Productive Rate Card Style */}
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Productive Rate Style
                      </span>
                      <span className="promo-settings-types-hint">
                        Choose horizon row or centered gauge layout
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.productiveRateStyle === 'gauge' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            productiveRateStyle: 'gauge',
                          }))
                        }
                      >
                        Horizon Row (V2)
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.productiveRateStyle === 'bar' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            productiveRateStyle: 'bar',
                          }))
                        }
                      >
                        Centered Gauge (V1)
                      </button>
                    </div>
                  </div>

                  {/* Outlets Style */}
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Outlets Card Style
                      </span>
                      <span className="promo-settings-types-hint">
                        Horizontal swipeable carousel vs classic vertical table
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.outletsStyle === 'carousel' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            outletsStyle: 'carousel',
                          }))
                        }
                      >
                        Carousel (V2)
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.outletsStyle === 'classic' ? 'is-selected' : ''}`}
                        onClick={() =>
                          setReportSettings((prev) => ({
                            ...prev,
                            outletsStyle: 'classic',
                          }))
                        }
                      >
                        Classic (V1)
                      </button>
                    </div>
                  </div>

                  {/* Show Trend Indicators */}
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Trend Indicators
                      </span>
                      <span className="promo-settings-types-hint">
                        Display percentage change pills or indicators on cards
                      </span>
                    </div>
                    <label className="promo-settings-switch-label">
                      <input
                        type="checkbox"
                        checked={reportSettings.showTrends}
                        onChange={(e) =>
                          setReportSettings((prev) => ({
                            ...prev,
                            showTrends: e.target.checked,
                          }))
                        }
                        className="promo-switch-input"
                      />
                      <span className="promo-switch-slider" />
                    </label>
                  </div>
                </div>
              </section>

              {/* Card Visibility / Information display */}
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    VISIBLE METRICS & CARDS
                  </span>
                  <span className="promo-settings-badge">
                    {
                      Object.values(reportSettings.visibleCards).filter(Boolean)
                        .length
                    }
                    /7 Active
                  </span>
                </div>

                <div className="promo-settings-card-group">
                  {[
                    {
                      key: 'callRate',
                      label: 'Visit Rate Card',
                      hint: 'Planned vs Actual visits and progress',
                    },
                    {
                      key: 'productiveRate',
                      label: 'Productive Rate Card',
                      hint: 'Productive vs Manual visits',
                    },
                    {
                      key: 'outlets',
                      label: 'Outlets Breakdown',
                      hint: 'Customer types, active, inactive, new counts',
                    },
                    {
                      key: 'tdiContract',
                      label: 'TDI Customer & Contracts',
                      hint: 'Compliance, target achievements',
                    },
                    {
                      key: 'totalSales',
                      label: 'Total Sales Revenue',
                      hint: 'USD value, cases achieved vs target',
                    },
                    {
                      key: 'performanceLevel',
                      label: 'Performance Level',
                      hint: 'Total score and breakdown criteria',
                    },
                    {
                      key: 'balanceScoreCard',
                      label: 'Balance Scorecard',
                      hint: 'Working days, remaining days & BTG',
                    },
                  ].map((card) => {
                    const k =
                      card.key as keyof typeof reportSettings.visibleCards;
                    const isChecked = reportSettings.visibleCards[k];
                    return (
                      <div key={card.key} className="promo-settings-toggle-row">
                        <div className="promo-settings-toggle-info">
                          <span className="promo-settings-label">
                            {card.label}
                          </span>
                          <span className="promo-settings-types-hint">
                            {card.hint}
                          </span>
                        </div>
                        <label className="promo-settings-switch-label">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setReportSettings((prev) => ({
                                ...prev,
                                visibleCards: {
                                  ...prev.visibleCards,
                                  [k]: checked,
                                },
                              }));
                            }}
                            className="promo-switch-input"
                          />
                          <span className="promo-switch-slider" />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeSettingsTab === 'order' && (
            <div className="global-settings-section-container">
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    SALES & ORDER CONTROLS
                  </span>
                </div>

                <div className="promo-settings-card-group">
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Auto-evaluate Schemes
                      </span>
                      <span className="promo-settings-types-hint">
                        Automatically match highest discount tiers on quantity
                        thresholds
                      </span>
                    </div>
                    <label className="promo-settings-switch-label">
                      <input
                        type="checkbox"
                        checked={autoPromotions}
                        onChange={(e) => setAutoPromotions(e.target.checked)}
                        className="promo-switch-input"
                      />
                      <span className="promo-switch-slider" />
                    </label>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Order Notifications
                      </span>
                      <span className="promo-settings-types-hint">
                        Show confirmation toast messages when modifying carts
                      </span>
                    </div>
                    <label className="promo-settings-switch-label">
                      <input
                        type="checkbox"
                        checked={enableNotifications}
                        onChange={(e) =>
                          setEnableNotifications(e.target.checked)
                        }
                        className="promo-switch-input"
                      />
                      <span className="promo-switch-slider" />
                    </label>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Default Unit of Measure
                      </span>
                      <span className="promo-settings-types-hint">
                        Preferred unit when adding new items to order
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${defaultUom === 'Case' ? 'is-selected' : ''}`}
                        onClick={() => setDefaultUom('Case')}
                      >
                        Case
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${defaultUom === 'Pack' ? 'is-selected' : ''}`}
                        onClick={() => setDefaultUom('Pack')}
                      >
                        Pack
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {activeSettingsTab === 'device' && (
            <div className="global-settings-section-container">
              <section className="promo-settings-section">
                <div className="promo-settings-section-header">
                  <span className="promo-settings-section-title">
                    VIEWPORT & HARDWARE SIMULATION
                  </span>
                </div>

                <div className="promo-settings-card-group">
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Device Hardware Frame
                      </span>
                      <span className="promo-settings-types-hint">
                        Select device chassis profile and screen proportions
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${
                          deviceModel === 'iphone-16-pro-max'
                            ? 'is-selected'
                            : ''
                        }`}
                        onClick={() => setDeviceModel('iphone-16-pro-max')}
                      >
                        16 Pro Max
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${
                          deviceModel === 'iphone-13' ? 'is-selected' : ''
                        }`}
                        onClick={() => setDeviceModel('iphone-13')}
                      >
                        iPhone 13
                      </button>
                    </div>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">
                        Screen Orientation
                      </span>
                      <span className="promo-settings-types-hint">
                        Toggle between portrait and horizontal landscape mode
                      </span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${!isLandscape ? 'is-selected' : ''}`}
                        onClick={() => setIsLandscape(false)}
                      >
                        Portrait
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${isLandscape ? 'is-selected' : ''}`}
                        onClick={() => setIsLandscape(true)}
                      >
                        Landscape
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="promo-settings-footer settings-footer">
          <span className="settings-saved-note">
            <CheckCircle2 size={15} aria-hidden="true" />
            Changes apply immediately
          </span>
          <button
            type="button"
            className="confirm-promotion-cta-btn"
            onClick={() => setIsGlobalSettingsOpen(false)}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default GlobalSettingsModal;
