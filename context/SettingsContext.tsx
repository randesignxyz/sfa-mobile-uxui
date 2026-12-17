'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
} from 'react';
import { PromoTypeCode, PromoDetailTab } from '@/components/CartScreen';
import {
  DEFAULT_CUSTOMER_NAVIGATION,
  normalizeCustomerNavigation,
  type CustomerNavigationVisibility,
} from '@/lib/customer-navigation';

export interface PromoTypeCatalogItem {
  code: PromoTypeCode;
  name: string;
  desc: string;
}

export const PROMO_CATALOG_TYPES: Record<
  PromoDetailTab,
  PromoTypeCatalogItem[]
> = {
  'Special Promotion': [
    {
      code: 'FOC',
      name: 'Free of Charge',
      desc: 'Bonus items attached to order',
    },
    {
      code: 'TDL',
      name: 'Trade Discount Line',
      desc: 'Line item trade discount',
    },
    {
      code: 'ECT',
      name: 'Empty Container',
      desc: 'Returnable container discount',
    },
    {
      code: 'TDO',
      name: 'Trade Discount Order',
      desc: 'Order-level trade discount',
    },
    {
      code: 'TDP',
      name: 'Trade Discount Product',
      desc: 'Product-level trade discount',
    },
    {
      code: 'TRA',
      name: 'Trade Allowance',
      desc: 'General trade promotion allowance',
    },
  ],
  Gratis: [
    {
      code: 'TDI',
      name: 'Trade Discount Invoice',
      desc: 'Invoice gratis promotion',
    },
    {
      code: 'TDD',
      name: 'Trade Discount Delivery',
      desc: 'Delivery reward gratis allowance',
    },
    {
      code: 'RSD',
      name: 'Retail Special Discount',
      desc: 'Special retail incentive',
    },
  ],
};

export interface PromoDisplaySettings {
  categories: {
    'Special Promotion': boolean;
    Gratis: boolean;
  };
  types: {
    'Special Promotion': PromoTypeCode[];
    Gratis: PromoTypeCode[];
  };
}

export const DEFAULT_PROMO_SETTINGS: PromoDisplaySettings = {
  categories: {
    'Special Promotion': true,
    Gratis: true,
  },
  types: {
    'Special Promotion': ['FOC', 'TDL', 'ECT'],
    Gratis: ['TDI', 'TDD', 'RSD'],
  },
};

export type ReportUiVersion = 'v1' | 'v2';

export interface ReportCardStyleSettings {
  version: ReportUiVersion;
  callRateStyle: 'gauge' | 'bar';
  productiveRateStyle: 'gauge' | 'bar';
  outletsStyle: 'carousel' | 'classic';
  showTrends: boolean;
  visibleCards: {
    callRate: boolean;
    productiveRate: boolean;
    outlets: boolean;
    tdiContract: boolean;
    totalSales: boolean;
    performanceLevel: boolean;
    balanceScoreCard: boolean;
  };
}

export const DEFAULT_REPORT_SETTINGS: ReportCardStyleSettings = {
  version: 'v1',
  callRateStyle: 'bar',
  productiveRateStyle: 'bar',
  outletsStyle: 'classic',
  showTrends: true,
  visibleCards: {
    callRate: true,
    productiveRate: true,
    outlets: true,
    tdiContract: true,
    totalSales: true,
    performanceLevel: true,
    balanceScoreCard: true,
  },
};

export type GlobalSettingsTab =
  | 'promotions'
  | 'order'
  | 'reports'
  | 'navigation'
  | 'customer-profile'
  | 'shop-mode'
  | 'device';

export interface SettingsContextType {
  // Promotion settings
  promoSettings: PromoDisplaySettings;
  setPromoSettings: React.Dispatch<React.SetStateAction<PromoDisplaySettings>>;
  resetPromoSettings: () => void;
  visibleCategories: PromoDetailTab[];
  promoDetailsTitle: string;

  // Report customization settings
  reportSettings: ReportCardStyleSettings;
  setReportSettings: React.Dispatch<
    React.SetStateAction<ReportCardStyleSettings>
  >;
  setReportVersion: (version: ReportUiVersion) => void;
  resetReportSettings: () => void;

  customerShopMode: 'local' | 'static';
  setCustomerShopMode: (mode: 'local' | 'static') => void;
  shopModeLoaded: boolean;
  customerProfileVersion: 'v1' | 'v2';
  setCustomerProfileVersion: (version: 'v1' | 'v2') => void;
  addPhotoVersion: 'v1' | 'v2';
  setAddPhotoVersion: (version: 'v1' | 'v2') => void;

  customerNavVisibility: CustomerNavigationVisibility;
  setCustomerNavVisibility: React.Dispatch<
    React.SetStateAction<CustomerNavigationVisibility>
  >;
  resetCustomerNavigation: () => void;

  // Global settings modal controls
  isGlobalSettingsOpen: boolean;
  setIsGlobalSettingsOpen: (open: boolean) => void;
  activeSettingsTab: GlobalSettingsTab;
  setActiveSettingsTab: (tab: GlobalSettingsTab) => void;
  openGlobalSettings: (tab?: GlobalSettingsTab) => void;

  // General App & Order Controls
  deviceModel: 'iphone-16-pro-max' | 'iphone-13';
  setDeviceModel: (model: 'iphone-16-pro-max' | 'iphone-13') => void;
  isLandscape: boolean;
  setIsLandscape: (landscape: boolean) => void;
  autoPromotions: boolean;
  setAutoPromotions: (enabled: boolean) => void;
  defaultUom: 'Case' | 'Pack';
  setDefaultUom: (uom: 'Case' | 'Pack') => void;
  enableNotifications: boolean;
  setEnableNotifications: (enabled: boolean) => void;
  resetAllSettings: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(
  undefined,
);

export function SettingsProvider({
  children,
  initialDeviceModel = 'iphone-16-pro-max',
  initialIsLandscape = false,
  onDeviceModelChange,
  onOrientationChange,
}: {
  children: React.ReactNode;
  initialDeviceModel?: 'iphone-16-pro-max' | 'iphone-13';
  initialIsLandscape?: boolean;
  onDeviceModelChange?: (model: 'iphone-16-pro-max' | 'iphone-13') => void;
  onOrientationChange?: (landscape: boolean) => void;
}) {
  // Promo settings with localStorage persistence
  const [promoSettings, setPromoSettings] = useState<PromoDisplaySettings>(
    () => {
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('sfa_promo_display_settings');
          if (saved) {
            const parsed = JSON.parse(saved);
            return {
              categories: {
                'Special Promotion':
                  parsed?.categories?.['Special Promotion'] ?? true,
                Gratis: parsed?.categories?.Gratis ?? true,
              },
              types: {
                'Special Promotion': Array.isArray(
                  parsed?.types?.['Special Promotion'],
                )
                  ? parsed.types['Special Promotion']
                  : DEFAULT_PROMO_SETTINGS.types['Special Promotion'],
                Gratis: Array.isArray(parsed?.types?.Gratis)
                  ? parsed.types.Gratis
                  : DEFAULT_PROMO_SETTINGS.types.Gratis,
              },
            };
          }
        } catch (e) {
          // Fallback to default
        }
      }
      return DEFAULT_PROMO_SETTINGS;
    },
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          'sfa_promo_display_settings',
          JSON.stringify(promoSettings),
        );
      } catch (e) {
        // ignore
      }
    }
  }, [promoSettings]);

  // Report settings with localStorage persistence
  const [reportSettings, setReportSettings] = useState<ReportCardStyleSettings>(
    () => {
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('sfa_report_display_settings');
          if (saved) {
            const parsed = JSON.parse(saved);
            return {
              version: parsed?.version === 'v2' ? 'v2' : 'v1',
              callRateStyle:
                parsed?.callRateStyle === 'gauge' ? 'gauge' : 'bar',
              productiveRateStyle:
                parsed?.productiveRateStyle === 'gauge' ? 'gauge' : 'bar',
              outletsStyle:
                parsed?.outletsStyle === 'carousel' ? 'carousel' : 'classic',
              showTrends: parsed?.showTrends ?? true,
              visibleCards: {
                callRate: parsed?.visibleCards?.callRate ?? true,
                productiveRate: parsed?.visibleCards?.productiveRate ?? true,
                outlets: parsed?.visibleCards?.outlets ?? true,
                tdiContract: parsed?.visibleCards?.tdiContract ?? true,
                totalSales: parsed?.visibleCards?.totalSales ?? true,
                performanceLevel:
                  parsed?.visibleCards?.performanceLevel ?? true,
                balanceScoreCard:
                  parsed?.visibleCards?.balanceScoreCard ?? true,
              },
            };
          }
        } catch (e) {
          // Fallback to default
        }
      }
      return DEFAULT_REPORT_SETTINGS;
    },
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          'sfa_report_display_settings',
          JSON.stringify(reportSettings),
        );
      } catch (e) {
        // ignore
      }
    }
  }, [reportSettings]);

  const setReportVersion = (version: ReportUiVersion) => {
    setReportSettings((prev) => ({
      ...prev,
      version,
      callRateStyle: version === 'v1' ? 'bar' : 'gauge',
      productiveRateStyle: version === 'v1' ? 'bar' : 'gauge',
      outletsStyle: version === 'v1' ? 'classic' : 'carousel',
    }));
  };

  const resetReportSettings = () => {
    setReportSettings(DEFAULT_REPORT_SETTINGS);
  };

  // Persist customer bottom navigation visibility.
  const [customerNavVisibility, setCustomerNavVisibility] = useState(
    DEFAULT_CUSTOMER_NAVIGATION,
  );
  const [navigationLoaded, setNavigationLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('sfa_customer_navigation');
        setCustomerNavVisibility(
          normalizeCustomerNavigation(saved ? JSON.parse(saved) : null),
        );
      } catch {
        setCustomerNavVisibility(DEFAULT_CUSTOMER_NAVIGATION);
      }
      setNavigationLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!navigationLoaded) return;
    try {
      localStorage.setItem(
        'sfa_customer_navigation',
        JSON.stringify(customerNavVisibility),
      );
    } catch {
      /* Navigation settings still work without browser storage. */
    }
  }, [customerNavVisibility, navigationLoaded]);
  const resetCustomerNavigation = () =>
    setCustomerNavVisibility(DEFAULT_CUSTOMER_NAVIGATION);

  const [customerShopMode, setCustomerShopMode] = useState<'local' | 'static'>('local');
  const [shopModeLoaded, setShopModeLoaded] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get('shopMode');
    let saved: string | null = null;
    try { saved = localStorage.getItem('sfa-customer-shop-mode'); } catch { /* Use URL or host default. */ }
    const fallback = ['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'local' : 'static';
    setCustomerShopMode(query === 'static' || query === 'local' ? query : saved === 'static' || saved === 'local' ? saved : fallback);
    setShopModeLoaded(true);
  }, []);
  useEffect(() => {
    if (!shopModeLoaded) return;
    try { localStorage.setItem('sfa-customer-shop-mode', customerShopMode); } catch { /* Selection works without persistence. */ }
  }, [customerShopMode, shopModeLoaded]);

  const [customerProfileVersion, setCustomerProfileVersion] = useState<'v1' | 'v2'>('v2');
  const [profileVersionLoaded, setProfileVersionLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('sfa_se_customer_profile_version');
        setCustomerProfileVersion(saved === 'v1' ? 'v1' : 'v2');
      } catch { /* Use the current layout when storage is unavailable. */ }
      setProfileVersionLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!profileVersionLoaded) return;
    try { localStorage.setItem('sfa_se_customer_profile_version', customerProfileVersion); }
    catch { /* The layout still works when storage is unavailable. */ }
  }, [customerProfileVersion, profileVersionLoaded]);

  const [addPhotoVersion, setAddPhotoVersion] = useState<'v1' | 'v2'>('v1');
  const [addPhotoVersionLoaded, setAddPhotoVersionLoaded] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('sfa_se_add_photo_version');
        setAddPhotoVersion(saved === 'v2' ? 'v2' : 'v1');
      } catch { /* Use V1 by default when storage is unavailable. */ }
      setAddPhotoVersionLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!addPhotoVersionLoaded) return;
    try { localStorage.setItem('sfa_se_add_photo_version', addPhotoVersion); }
    catch { /* Selection still works when storage is unavailable. */ }
  }, [addPhotoVersion, addPhotoVersionLoaded]);

  // Modal UI state
  const [isGlobalSettingsOpen, setIsGlobalSettingsOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] =
    useState<GlobalSettingsTab>('promotions');

  // App & Device Controls
  const [deviceModel, setDeviceModelState] = useState<
    'iphone-16-pro-max' | 'iphone-13'
  >(initialDeviceModel);
  const [isLandscape, setIsLandscapeState] = useState(initialIsLandscape);
  const [autoPromotions, setAutoPromotions] = useState(true);
  const [defaultUom, setDefaultUom] = useState<'Case' | 'Pack'>('Case');
  const [enableNotifications, setEnableNotifications] = useState(true);

  const setDeviceModel = (model: 'iphone-16-pro-max' | 'iphone-13') => {
    setDeviceModelState(model);
    if (onDeviceModelChange) onDeviceModelChange(model);
  };

  const setIsLandscape = (landscape: boolean) => {
    setIsLandscapeState(landscape);
    if (onOrientationChange) onOrientationChange(landscape);
  };

  const openGlobalSettings = (tab?: GlobalSettingsTab) => {
    if (tab) setActiveSettingsTab(tab);
    setIsGlobalSettingsOpen(true);
  };

  const resetPromoSettings = () => {
    setPromoSettings(DEFAULT_PROMO_SETTINGS);
  };

  const resetAllSettings = () => {
    setPromoSettings(DEFAULT_PROMO_SETTINGS);
    setReportSettings(DEFAULT_REPORT_SETTINGS);
    resetCustomerNavigation();
    setCustomerProfileVersion('v2');
    setAddPhotoVersion('v1');
    setAutoPromotions(true);
    setDefaultUom('Case');
    setEnableNotifications(true);
  };

  // Compute visibleCategories
  const visibleCategories = useMemo(() => {
    const list: PromoDetailTab[] = [];
    if (promoSettings.categories['Special Promotion'])
      list.push('Special Promotion');
    if (promoSettings.categories['Gratis']) list.push('Gratis');
    return list;
  }, [promoSettings.categories]);

  // Dynamic promo details title based on active categories
  const promoDetailsTitle = useMemo(() => {
    if (visibleCategories.length === 1) {
      return visibleCategories[0];
    }
    return 'Promotion Details';
  }, [visibleCategories]);

  return (
    <SettingsContext.Provider
      value={{
        promoSettings,
        setPromoSettings,
        resetPromoSettings,
        visibleCategories,
        promoDetailsTitle,
        reportSettings,
        setReportSettings,
        setReportVersion,
        resetReportSettings,
        customerShopMode,
        setCustomerShopMode,
        shopModeLoaded,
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
        openGlobalSettings,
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
        resetAllSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
