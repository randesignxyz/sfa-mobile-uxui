'use client';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  TransactionTypeTag,
  TransactionTypeBadge,
} from '@/components/ui/transaction-type-tag';
import { PriceTier, ProductItem } from './AddToCartScreen';
import { OrderInvoicePreview } from './OrderInvoicePreview';
import { DeviceStatusBar } from './DeviceStatusBar';
import { useSettings } from '@/context/SettingsContext';
import { formatMoney, formatQuantity } from '@/lib/format-number';
import { getAutomaticPromotions } from '@/lib/automatic-promotions';

export interface CartLineItem {
  id: string;
  productId: number;
  productName: string;
  productCode: string;
  productImage: string;
  imageFit?: 'contain' | 'cover';
  unit: string;
  tier: PriceTier;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export type LinePromotionItem = {
  productName: string;
  type: PromoTypeCode;
  quantity: number;
  unit: string;
  isManual?: boolean;
};

export type ComboGroup = {
  id: string;
  lineIds: string[];
};

export type LinePromotionsMap = Record<string, LinePromotionItem[]>;

interface CartScreenProps {
  showScheme?: boolean;
  showCustomerName?: boolean;
  showTransactionBadges?: boolean;
  showItemAmount?: boolean;
  showProductCodes?: boolean;
  showPreview?: boolean;
  reviewOrderLabel?: string;
  allowManualPromotions?: boolean;
  cartLines: CartLineItem[];
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  isGratisEligible?: boolean;
  onBack: () => void;
  onReviewOrder: () => void;
  onAddMoreItems?: () => void;
  onPreview?: () => void;
  onSelectPromotion?: () => void;
  onManualPromotion?: () => void;
  onOrientationChange?: (isLandscape: boolean) => void;
  onEditProduct?: (productId: number) => void;
  onRemoveProduct?: (productId: number) => void;
  initialLinePromotions?: LinePromotionsMap;
  onUpdateLinePromotions?: (promotions: LinePromotionsMap) => void;
  initialComboGroups?: ComboGroup[];
  onUpdateComboGroups?: (groups: ComboGroup[]) => void;
  initialSelectedSchemeId?: string;
  onUpdateSelectedSchemeId?: (schemeId: string) => void;
  initialAppliedGratisIds?: string[];
  onUpdateAppliedGratisIds?: (ids: string[]) => void;
  initialAppliedGratisQuantities?: Record<string, number>;
  onUpdateAppliedGratisQuantities?: (
    quantities: Record<string, number>,
  ) => void;
  schemes?: PromotionScheme[];
}

/** Placeholder SVG icon matching image placeholders */
function PlaceholderIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="48" height="48" rx="8" fill="#ECEBED" />
      <circle cx="34" cy="16" r="4" fill="#D4D2D8" />
      <path
        d="M8 38L22 22L32 32L38 26L44 32V38C44 40.2091 42.2091 42 40 42H12C9.79086 42 8 40.2091 8 38Z"
        fill="#D4D2D8"
      />
    </svg>
  );
}

const promoProductCatalog: ProductItem[] = [
  {
    id: 1,
    category: 'Vital',
    name: 'Vital 250 mL',
    code: 'FG000012',
    pack: 'x40 bottles',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/vital-250.jpg',
    imageFit: 'contain',
  },
  {
    id: 2,
    category: 'Vital',
    name: 'Vital 350 mL',
    code: 'FG000013',
    pack: 'x24 bottles',
    count: 0,
    price: 2.75,
    unit: 'Case',
    image: '/assets/vital-350.jpg',
    imageFit: 'contain',
  },
  {
    id: 3,
    category: 'Vital',
    name: 'Vital 350 mL, OEM (AM)',
    code: 'FG000001',
    pack: 'x24 bottles',
    count: 0,
    price: 2.75,
    unit: 'Case',
    image: '/assets/vital-350.jpg',
    imageFit: 'contain',
  },
  {
    id: 4,
    category: 'Vital',
    name: 'Vital 500 mL',
    code: 'FG000002',
    pack: 'x24 bottles',
    count: 0,
    price: 3.0,
    unit: 'Case',
    image: '/assets/vital-500.jpg',
    imageFit: 'contain',
  },
  {
    id: 5,
    category: 'Vital',
    name: 'Vital 1.5 L',
    code: 'FG000010',
    pack: 'x12 bottles',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/vital-1500.jpg',
    imageFit: 'contain',
  },
  {
    id: 8,
    category: 'Vital',
    name: 'Baby 1.0 L',
    code: 'FG000017',
    pack: 'x12 bottles',
    count: 0,
    price: 3.8,
    unit: 'Case',
    image: '',
  },
  {
    id: 11,
    category: 'Mee Chiet',
    name: 'MC Pack - Minced Pork',
    code: 'OMM0008',
    pack: 'x24 packs',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/mc-pack-minced-pork.jpg',
    imageFit: 'contain',
  },
  {
    id: 12,
    category: 'Mee Chiet',
    name: 'MC Pack - Chicken Egg',
    code: 'OMM0015',
    pack: 'x24 packs',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/mc-pack-chicken-egg.jpg',
    imageFit: 'contain',
  },
  {
    id: 13,
    category: 'Mee Chiet',
    name: 'MC Pack - Beef Stew Original',
    code: 'OMM0011',
    pack: 'x24 packs',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/mc-pack-beef-stew.jpg',
    imageFit: 'contain',
  },
  {
    id: 14,
    category: 'Mee Chiet',
    name: 'MC Pack - Shrimp Sour Soup',
    code: 'OMM0004',
    pack: 'x24 packs',
    count: 0,
    price: 4.0,
    unit: 'Case',
    image: '/assets/mc-pack-shrimp-sour-soup.jpg',
    imageFit: 'contain',
  },
  {
    id: 16,
    category: 'Mee Chiet',
    name: 'MC Pack - Spicy Seafood',
    code: 'OMM0019',
    pack: 'x24 packs',
    count: 0,
    price: 5,
    unit: 'Case',
    image: '/assets/mc-pack-spicy-seafood.jpg',
    imageFit: 'contain',
  },
  {
    id: 19,
    category: 'Mee Chiet',
    name: 'MC Cup - Minced Pork',
    code: 'OMM0029',
    pack: 'x24 cups',
    count: 0,
    price: 9,
    unit: 'Case',
    image: '/assets/mc-cup-minced-pork.jpg',
    imageFit: 'contain',
  },
  {
    id: 20,
    category: 'Mee Chiet',
    name: 'MC Cup - Beef Stew Original',
    code: 'OMM0030',
    pack: 'x24 cups',
    count: 0,
    price: 9,
    unit: 'Case',
    image: '/assets/mc-cup-beef-stew.jpg',
    imageFit: 'contain',
  },
  {
    id: 37,
    category: 'Mee Chiet',
    name: 'MC Cup - Shrimp Sour Soup',
    code: 'OMM0028',
    pack: 'x24 cups',
    count: 0,
    price: 9,
    unit: 'Case',
    image: '/assets/mc-cup-shrimp-sour-soup.jpg',
    imageFit: 'contain',
  },
  {
    id: 38,
    category: 'Mee Chiet',
    name: 'MC Cup - Spicy Seafood',
    code: 'OMM0031',
    pack: 'x24 cups',
    count: 0,
    price: 9,
    unit: 'Case',
    image: '/assets/mc-cup-spicy-seafood.jpg',
    imageFit: 'contain',
  },
  {
    id: 39,
    category: 'Mee Chiet',
    name: 'MC Sa-Sei Egg Noodle 500g',
    code: 'OMM0040',
    pack: 'x20 packs',
    count: 0,
    price: 6,
    unit: 'Case',
    alternateUnit: 'Pcs',
    image: '/assets/mc-sa-sei-egg-noodle-500g.jpg',
    imageFit: 'contain',
  },
  {
    id: 7,
    category: 'OM',
    name: 'OM Drinking Water 500ML',
    code: 'FG000030',
    pack: 'x24 bottles',
    count: 0,
    price: 3.2,
    unit: 'Case',
    image: '/assets/vital-500.jpg',
  },
  {
    id: 23,
    category: 'OM',
    name: 'OM - Oyster Sauce 250g',
    code: 'FD02-OM010001',
    pack: 'x24 bottles',
    count: 0,
    price: 12.5,
    unit: 'Case',
    image: '/assets/om-oyster-sauce-250g.jpg',
    imageFit: 'contain',
  },
  {
    id: 24,
    category: 'OM',
    name: 'OM - Oyster Sauce 600g',
    code: 'FD02-OM010002',
    pack: 'x24 bottles',
    count: 0,
    price: 27.5,
    unit: 'Case',
    image: '/assets/om-oyster-sauce-600g.jpg',
    imageFit: 'contain',
  },
  {
    id: 26,
    category: 'OM',
    name: 'OM - Chili Sauce 250g',
    code: 'FD02-OM010003',
    pack: 'x24 bottles',
    count: 0,
    price: 12.5,
    unit: 'Case',
    image: '/assets/om-chili-sauce-250g.jpg',
    imageFit: 'contain',
  },
  {
    id: 27,
    category: 'OM',
    name: 'OM - Chili Sauce 500g',
    code: 'FD02-OM010004',
    pack: 'x24 bottles',
    count: 0,
    price: 22.5,
    unit: 'Case',
    image: '/assets/om-chili-sauce-500g.jpg',
    imageFit: 'contain',
  },
  {
    id: 31,
    category: 'OM',
    name: 'OM - Pork Powder 165g',
    code: 'FD02-OM010008',
    pack: 'x72 packs',
    count: 0,
    price: 14.5,
    unit: 'Case',
    image: '/assets/om-pork-powder-165g.jpg',
    imageFit: 'contain',
  },
  {
    id: 32,
    category: 'OM',
    name: 'OM - Pork Powder 400g',
    code: 'FD02-OM010009',
    pack: 'x36 packs',
    count: 0,
    price: 18.5,
    unit: 'Case',
    image: '/assets/om-pork-powder-400g.jpg',
    imageFit: 'contain',
  },
  {
    id: 33,
    category: 'OM',
    name: 'OM - Chicken Powder 165g',
    code: 'FD02-OM010010',
    pack: 'x72 packs',
    count: 0,
    price: 14.5,
    unit: 'Case',
    image: '/assets/om-chicken-powder-165g.jpg',
    imageFit: 'contain',
  },
  {
    id: 34,
    category: 'OM',
    name: 'OM - Chicken Powder 400g',
    code: 'FD02-OM010011',
    pack: 'x36 packs',
    count: 0,
    price: 18.5,
    unit: 'Case',
    image: '/assets/om-chicken-powder-400g.jpg',
    imageFit: 'contain',
  },
  {
    id: 35,
    category: 'OM',
    name: 'OM - Vegetable Powder 165g',
    code: 'FD02-OM010012',
    pack: 'x72 packs',
    count: 0,
    price: 14.5,
    unit: 'Case',
    image: '/assets/om-vegetable-powder-165g.jpg',
    imageFit: 'contain',
  },
  {
    id: 36,
    category: 'OM',
    name: 'OM - Vegetable Powder 400g',
    code: 'FD02-OM010013',
    pack: 'x36 packs',
    count: 0,
    price: 18.5,
    unit: 'Case',
    image: '/assets/om-vegetable-powder-400g.jpg',
    imageFit: 'contain',
  },
];

export type PromoTypeCode =
  | 'FOC'
  | 'TDL'
  | 'ECT'
  | 'RSD'
  | 'TDI'
  | 'TDD'
  | 'TDO'
  | 'TDP'
  | 'TRA'
  | string;

export type PromoDetailTab = 'Special Promotion' | 'Gratis';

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

export const PROMO_TAB_TYPES: Record<PromoDetailTab, PromoTypeCode[]> = {
  'Special Promotion': ['FOC', 'TDL', 'ECT'],
  Gratis: ['TDI', 'TDD', 'RSD'],
};

const PROMOTION_DISPLAY_ORDER: PromoTypeCode[] = [
  'TDO',
  'TDP',
  'FOC',
  'TDL',
  'TRA',
  'ECT',
  'TDI',
  'TDD',
  'RSD',
];

const PROMOTION_TYPES: PromoTypeCode[] = [
  'TDO',
  'TDP',
  'FOC',
  'TDL',
  'TRA',
  'ECT',
  'TDI',
  'TDD',
  'RSD',
];

export interface PromotionScheme {
  id: string;
  name: string;
  description: string;
  appliedPromotions?: {
    productName: string;
    type: PromoTypeCode;
    quantity: number;
    unit: string;
  }[];
}

const PROMOTION_SCHEMES: PromotionScheme[] = [
  {
    id: 'whole-sales',
    name: 'Whole Sales',
    description: 'Whole Sales Promotion Scheme',
  },
  {
    id: 'no-scheme',
    name: 'No Scheme',
    description: '',
  },
];

type GratisPromotion = {
  id: string;
  productName: string;
  quantity: number;
  unit: string;
  type: PromoTypeCode;
  remark?: string;
};

const GRATIS_PROMOTIONS: GratisPromotion[] = [
  {
    id: 'gratis-vital-350-tdi',
    productName: 'Vital 350 ml',
    quantity: 5,
    unit: 'Case',
    type: 'TDI',
    remark: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
  },
  {
    id: 'gratis-vital-1500-tdi',
    productName: 'Vital 1.5 L',
    quantity: 5,
    unit: 'Case',
    type: 'TDI',
    remark: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
  },
  {
    id: 'gratis-vital-500-tdi',
    productName: 'Vital 500 ml',
    quantity: 2,
    unit: 'Case',
    type: 'TDI',
    remark: 'ផលតិផលលើកទឹកចិត្តការលក់',
  },
];

export function CartScreen({
  showScheme = true,
  showCustomerName = true,
  showTransactionBadges = true,
  showItemAmount = true,
  showProductCodes = true,
  showPreview = true,
  reviewOrderLabel = 'Review Order',
  allowManualPromotions = true,
  cartLines,
  customerId,
  customerName = 'Bun Sophear',
  customerPhone,
  isGratisEligible = false,
  onBack,
  onReviewOrder,
  onAddMoreItems,
  onPreview,
  onSelectPromotion,
  onManualPromotion,
  onOrientationChange,
  onEditProduct,
  onRemoveProduct,
  initialLinePromotions,
  onUpdateLinePromotions,
  initialComboGroups,
  onUpdateComboGroups,
  initialSelectedSchemeId,
  onUpdateSelectedSchemeId,
  initialAppliedGratisIds,
  onUpdateAppliedGratisIds,
  initialAppliedGratisQuantities,
  onUpdateAppliedGratisQuantities,
  schemes,
}: CartScreenProps) {
  const { t } = useCustomerLanguage();
  const [toast, setToast] = useState('');
  const [isManualPromoMode, setIsManualPromoMode] = useState(false);
  const [selectedLineIds, setSelectedLineIds] = useState<string[]>([]);
  const [comboGroups, setComboGroups] = useState<ComboGroup[]>(
    initialComboGroups ?? [],
  );
  const [isSelectProductModalOpen, setIsSelectProductModalOpen] =
    useState(false);
  const [isPromoDetailsModalOpen, setIsPromoDetailsModalOpen] = useState(false);
  const [isInvoicePreviewOpen, setIsInvoicePreviewOpen] = useState(false);
  const [swipedCardId, setSwipedCardId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    cardId: string;
    offsetX: number;
  } | null>(null);
  const swipeStartRef = useRef<{
    cardId: string;
    x: number;
    y: number;
    baseOffset: number;
    maxOffset: number;
    source: 'pointer' | 'touch';
  } | null>(null);
  const isSwipeDraggingRef = useRef(false);

  useEffect(() => {
    if (!swipedCardId) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.cart-swipe-row.is-swiped')) return;
      setSwipedCardId(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSwipedCardId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [swipedCardId]);
  const [isSelectSchemeModalOpen, setIsSelectSchemeModalOpen] = useState(false);
  const [searchSchemeQuery, setSearchSchemeQuery] = useState('');
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(
    initialSelectedSchemeId ?? 'whole-sales',
  );
  const [isGratisExpanded, setIsGratisExpanded] = useState(false);
  const [appliedGratisIds, setAppliedGratisIds] = useState<string[]>(
    initialAppliedGratisIds ?? [],
  );
  const [gratisQuantities, setGratisQuantities] = useState<
    Record<string, number>
  >(() => {
    const base = Object.fromEntries(
      GRATIS_PROMOTIONS.map((promotion) => [promotion.id, promotion.quantity]),
    );
    return { ...base, ...(initialAppliedGratisQuantities ?? {}) };
  });
  const [appliedGratisQuantities, setAppliedGratisQuantities] = useState<
    Record<string, number>
  >(initialAppliedGratisQuantities ?? {});
  const [selectedPromoProduct, setSelectedPromoProduct] =
    useState<ProductItem | null>(null);
  const [searchPromoQuery, setSearchPromoQuery] = useState('');
  const [promoCategory, setPromoCategory] = useState<
    'All' | 'Vital' | 'Mee Chiet' | 'OM'
  >('All');
  const {
    promoSettings,
    visibleCategories,
    promoDetailsTitle,
    openGlobalSettings,
  } = useSettings();

  const [promoDetailTab, setPromoDetailTab] = useState<PromoDetailTab>(() => {
    return visibleCategories[0] || 'Special Promotion';
  });

  // Keep promoDetailTab aligned with available categories
  useEffect(() => {
    if (
      !visibleCategories.includes(promoDetailTab) &&
      visibleCategories.length > 0
    ) {
      setPromoDetailTab(visibleCategories[0]);
    }
  }, [visibleCategories, promoDetailTab]);

  const [promoQuantities, setPromoQuantities] = useState<
    Record<PromoTypeCode, number>
  >({
    FOC: 0,
    TDL: 0,
    ECT: 0,
    RSD: 0,
    TDI: 0,
    TDD: 0,
    TDO: 0,
    TDP: 0,
    TRA: 0,
  });

  const [linePromotions, setLinePromotions] = useState<LinePromotionsMap>(
    initialLinePromotions ?? {},
  );

  const availableSchemesList = useMemo(
    () => schemes ?? PROMOTION_SCHEMES,
    [schemes],
  );
  const activeSchemes = useMemo(
    () => availableSchemesList.filter((s) => s.id !== 'no-scheme'),
    [availableSchemesList],
  );
  const canChangeScheme = activeSchemes.length > 1;

  const selectedScheme = useMemo(() => {
    return availableSchemesList.find(
      (scheme) => scheme.id === selectedSchemeId,
    );
  }, [availableSchemesList, selectedSchemeId]);
  const hasActiveScheme = Boolean(
    selectedScheme && selectedScheme.id !== 'no-scheme',
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  const subtotal = useMemo(() => {
    return cartLines.reduce((sum, item) => sum + item.totalPrice, 0);
  }, [cartLines]);
  const discount = 0;
  const total = subtotal - discount;

  const displayedLinePromotions = useMemo(() => {
    const merged: Record<string, LinePromotionItem[]> = Object.fromEntries(
      Object.entries(linePromotions).map(([lineId, promotions]) => [
        lineId,
        promotions.map((p) => ({ ...p, isManual: true })),
      ]),
    );

    cartLines.forEach((item) => {
      if (item.tier !== 'STD') return;

      const automaticPromotions: LinePromotionItem[] = getAutomaticPromotions(
        customerId,
        item.productName,
        item.quantity,
      ).map((promotion) => ({
        productName: item.productName,
        type: promotion.type as PromoTypeCode,
        quantity: promotion.quantity,
        unit: item.unit || 'Case',
        isManual: false,
      }));

      if (automaticPromotions.length > 0) {
        merged[item.id] = [...automaticPromotions, ...(merged[item.id] || [])];
      }
    });

    Object.values(merged).forEach((promotions) => {
      promotions.sort((a, b) => {
        const aIndex = PROMOTION_DISPLAY_ORDER.indexOf(a.type);
        const bIndex = PROMOTION_DISPLAY_ORDER.indexOf(b.type);
        const aOrder = aIndex === -1 ? PROMOTION_DISPLAY_ORDER.length : aIndex;
        const bOrder = bIndex === -1 ? PROMOTION_DISPLAY_ORDER.length : bIndex;
        return aOrder - bOrder;
      });
    });

    return merged;
  }, [cartLines, customerId, linePromotions, selectedScheme]);

  const filteredPromoProducts = useMemo(() => {
    return promoProductCatalog.filter((product) => {
      const matchCategory =
        promoCategory === 'All' || product.category === promoCategory;
      const q = searchPromoQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.code.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [promoCategory, searchPromoQuery]);

  const filteredSchemes = useMemo(() => {
    const q = searchSchemeQuery.trim().toLowerCase();
    const list = availableSchemesList.filter((s) => s.id !== 'no-scheme');
    if (!q) return list;
    return list.filter((s) => s.name.toLowerCase().includes(q));
  }, [availableSchemesList, searchSchemeQuery]);

  const handleApplyScheme = (scheme: PromotionScheme) => {
    setSelectedSchemeId(scheme.id);
    if (onUpdateSelectedSchemeId) {
      onUpdateSelectedSchemeId(scheme.id);
    }
    setIsSelectSchemeModalOpen(false);
  };

  const handleSelectPromoProduct = (product: ProductItem) => {
    setSelectedPromoProduct(product);
    setPromoDetailTab(visibleCategories[0] || 'Special Promotion');

    // If any selected line already has confirmed promotions, load them; otherwise start with 0 (no auto-select)
    const targetId =
      selectedLineIds[0] ||
      cartLines.find((l) => l.tier === 'STD')?.id ||
      (cartLines.length > 0 ? cartLines[0].id : '1-std');

    const existing = linePromotions[targetId]?.filter(
      (promotion) => promotion.productName === product.name,
    );
    if (existing && existing.length > 0) {
      const initialMap: Record<PromoTypeCode, number> = {
        FOC: 0,
        TDL: 0,
        ECT: 0,
        RSD: 0,
        TDI: 0,
        TDD: 0,
        TDO: 0,
        TDP: 0,
        TRA: 0,
      };
      existing.forEach((p) => {
        if (p.quantity > 0) {
          initialMap[p.type] = (initialMap[p.type] || 0) + p.quantity;
        }
      });
      setPromoQuantities(initialMap);
    } else {
      // Do not auto-select: start with 0 for all promotion types
      setPromoQuantities({
        FOC: 0,
        TDL: 0,
        ECT: 0,
        RSD: 0,
        TDI: 0,
        TDD: 0,
        TDO: 0,
        TDP: 0,
        TRA: 0,
      });
    }

    setIsSelectProductModalOpen(false);
    setIsPromoDetailsModalOpen(true);
  };

  const handleUpdatePromoQty = (type: PromoTypeCode, delta: number) => {
    setPromoQuantities((prev) => {
      const current = prev[type] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [type]: next };
    });
  };

  const handleSetPromoQty = (type: PromoTypeCode, newQty: number) => {
    setPromoQuantities((prev) => {
      const next = Math.max(0, Math.floor(newQty || 0));
      return { ...prev, [type]: next };
    });
  };

  const handleConfirmPromotion = () => {
    if (selectedLineIds.length === 0) return;

    const isMultipleLinesSelected = selectedLineIds.length > 1;
    const primaryTargetId = selectedLineIds[0];

    const promoProductName = selectedPromoProduct?.name || 'Vital 250 mL';
    const promoItems: {
      productName: string;
      type: PromoTypeCode;
      quantity: number;
      unit: string;
    }[] = [];

    Object.entries(promoQuantities).forEach(([typeKey, qty]) => {
      if (qty > 0) {
        promoItems.push({
          productName: promoProductName,
          type: typeKey as PromoTypeCode,
          quantity: qty,
          unit: selectedPromoProduct?.unit || 'Case',
        });
      }
    });

    // If multiple UoM lines selected and promo items confirmed, create/update a combined ComboGroup
    if (isMultipleLinesSelected && promoItems.length > 0) {
      const newComboId = `combo-${Date.now()}`;
      setComboGroups((prev) => {
        const filtered = prev.filter(
          (c) => !c.lineIds.some((id) => selectedLineIds.includes(id)),
        );
        const updatedCombos = [
          ...filtered,
          { id: newComboId, lineIds: [...selectedLineIds] },
        ];
        if (onUpdateComboGroups) {
          onUpdateComboGroups(updatedCombos);
        }
        return updatedCombos;
      });
    } else if (promoItems.length === 0) {
      // If promo removed, uncombine any combo group containing these lines
      setComboGroups((prev) => {
        const updatedCombos = prev.filter(
          (c) => !c.lineIds.some((id) => selectedLineIds.includes(id)),
        );
        if (onUpdateComboGroups) {
          onUpdateComboGroups(updatedCombos);
        }
        return updatedCombos;
      });
    }

    setLinePromotions((prev) => {
      const next: LinePromotionsMap = { ...prev };

      // Clear promotions from other selected lines in this combo
      selectedLineIds.forEach((lineId) => {
        if (lineId !== primaryTargetId) {
          delete next[lineId];
        }
      });

      const otherSkuPromotions = (prev[primaryTargetId] || []).filter(
        (promotion) => promotion.productName !== promoProductName,
      );
      const updatedPromotions = [...otherSkuPromotions, ...promoItems];

      if (updatedPromotions.length === 0) {
        delete next[primaryTargetId];
      } else {
        next[primaryTargetId] = updatedPromotions;
      }

      if (onUpdateLinePromotions) {
        onUpdateLinePromotions(next);
      }
      return next;
    });

    if (promoItems.length > 0) {
      notify(
        isMultipleLinesSelected
          ? 'Selected UoMs combined into 1 card with promotion applied'
          : 'Promotion confirmed and attached to item',
      );
    }

    setIsPromoDetailsModalOpen(false);
    setIsManualPromoMode(false);
    setSelectedLineIds([]);
  };

  const handleRemoveLinePromotion = (
    lineId: string,
    promoProductName: string,
    promoType: PromoTypeCode,
  ) => {
    setLinePromotions((prev) => {
      const next: LinePromotionsMap = { ...prev };
      const currentList = next[lineId] || [];
      const updated = currentList.filter(
        (p) => !(p.productName === promoProductName && p.type === promoType),
      );
      if (updated.length === 0) {
        delete next[lineId];
      } else {
        next[lineId] = updated;
      }
      if (onUpdateLinePromotions) {
        onUpdateLinePromotions(next);
      }
      return next;
    });
    notify('Promotion removed');
  };

  const groupedCartProducts = useMemo(() => {
    const groups: {
      productId: number;
      productName: string;
      productCode: string;
      productImage?: string;
      imageFit?: 'contain' | 'cover';
      lines: CartLineItem[];
      totalAmount: number;
    }[] = [];
    const seen = new Set<number>();

    cartLines.forEach((item) => {
      if (!seen.has(item.productId)) {
        seen.add(item.productId);
        const lines = cartLines
          .filter((l) => l.productId === item.productId)
          .sort((a, b) => {
            if (a.unit === 'Case' && b.unit !== 'Case') return -1;
            if (a.unit !== 'Case' && b.unit === 'Case') return 1;
            return 0;
          });
        const totalAmount = lines.reduce((sum, l) => sum + l.totalPrice, 0);
        groups.push({
          productId: item.productId,
          productName: item.productName,
          productCode: item.productCode,
          productImage: item.productImage,
          imageFit: item.imageFit,
          lines,
          totalAmount,
        });
      }
    });

    return groups;
  }, [cartLines]);

  const cardGroups = useMemo(() => {
    const result: {
      id: string;
      isCombo: boolean;
      productGroups: typeof groupedCartProducts;
      allLineIds: string[];
      totalAmount: number;
      promotions: {
        productName: string;
        type: PromoTypeCode;
        quantity: number;
        unit: string;
      }[];
    }[] = [];

    const processedLineIds = new Set<string>();

    // 1. Process active combo groups
    comboGroups.forEach((combo) => {
      const matchingLines = cartLines.filter((l) =>
        combo.lineIds.includes(l.id),
      );
      if (matchingLines.length > 0) {
        matchingLines.forEach((l) => processedLineIds.add(l.id));
        const comboLineIds = matchingLines.map((l) => l.id);

        // Group matching lines by product
        const productGroups: typeof groupedCartProducts = [];
        const seenProd = new Set<number>();
        matchingLines.forEach((item) => {
          if (!seenProd.has(item.productId)) {
            seenProd.add(item.productId);
            const pLines = matchingLines
              .filter((l) => l.productId === item.productId)
              .sort((a, b) => {
                if (a.unit === 'Case' && b.unit !== 'Case') return -1;
                if (a.unit !== 'Case' && b.unit === 'Case') return 1;
                return 0;
              });
            productGroups.push({
              productId: item.productId,
              productName: item.productName,
              productCode: item.productCode,
              productImage: item.productImage,
              imageFit: item.imageFit,
              lines: pLines,
              totalAmount: pLines.reduce((sum, l) => sum + l.totalPrice, 0),
            });
          }
        });

        const comboAmount = productGroups.reduce(
          (sum, g) => sum + g.totalAmount,
          0,
        );
        const comboPromos = comboLineIds.flatMap(
          (id) => displayedLinePromotions[id] || [],
        );

        result.push({
          id: combo.id,
          isCombo: productGroups.length > 1 || comboLineIds.length > 1,
          productGroups,
          allLineIds: comboLineIds,
          totalAmount: comboAmount,
          promotions: comboPromos,
        });
      }
    });

    // 2. Process remaining single product groups (lines not in any combo)
    const remainingSeen = new Set<number>();
    cartLines.forEach((item) => {
      if (
        !processedLineIds.has(item.id) &&
        !remainingSeen.has(item.productId)
      ) {
        remainingSeen.add(item.productId);
        const pLines = cartLines
          .filter(
            (l) =>
              l.productId === item.productId && !processedLineIds.has(l.id),
          )
          .sort((a, b) => {
            if (a.unit === 'Case' && b.unit !== 'Case') return -1;
            if (a.unit !== 'Case' && b.unit === 'Case') return 1;
            return 0;
          });
        if (pLines.length > 0) {
          const groupLineIds = pLines.map((l) => l.id);
          const promos = groupLineIds.flatMap(
            (id) => displayedLinePromotions[id] || [],
          );
          const groupAmount = pLines.reduce((sum, l) => sum + l.totalPrice, 0);

          result.push({
            id: `product-${item.productId}`,
            isCombo: false,
            productGroups: [
              {
                productId: item.productId,
                productName: item.productName,
                productCode: item.productCode,
                productImage: item.productImage,
                imageFit: item.imageFit,
                lines: pLines,
                totalAmount: groupAmount,
              },
            ],
            allLineIds: groupLineIds,
            totalAmount: groupAmount,
            promotions: promos,
          });
        }
      }
    });

    return result;
  }, [cartLines, comboGroups, displayedLinePromotions]);

  return (
    <div className="cart-view-screen" aria-label={t('Shopping Cart')}>
      {/* Top Device Status Bar with Global Settings button */}
      <DeviceStatusBar time="8:21" />

      {/* Screen Navigation Header */}
      <div className={`cart-view-nav${onAddMoreItems && !isManualPromoMode ? ' has-add-more' : ''}`}>
        {isManualPromoMode ? (
          <button
            type="button"
            className="nav-back-button-with-name"
            onClick={() => {
              setIsManualPromoMode(false);
              setSelectedLineIds([]);
            }}
            aria-label={t('Back to Cart')}
          >
            <img
              src="/assets/arrow-left.svg"
              alt="Back"
              className="nav-back-arrow"
            />
            <span className="nav-customer-name">{t('Cart')}</span>
          </button>
        ) : (
          <button
            type="button"
            className="nav-back-button-with-name"
            onClick={onBack}
            aria-label={
              showCustomerName && customerName
                ? `Back to ${customerName}`
                : t('Go back')
            }
          >
            <img
              src="/assets/arrow-left.svg"
              alt="Back"
              className="nav-back-arrow"
            />
            {showCustomerName && customerName && (
              <span className="nav-customer-name">{customerName}</span>
            )}
          </button>
        )}

        <div className="cart-title-group">
          <h1 className="cart-header-title">
            {isManualPromoMode ? t('Manual Promotion') : t('Carts')}
          </h1>
        </div>

        {!isManualPromoMode && onAddMoreItems ? (
          <button type="button" className="customer-cart-add-more" onClick={onAddMoreItems}>
            {t('Add more items')}
          </button>
        ) : !isManualPromoMode && allowManualPromotions ? (
          <button
            type="button"
            className="manual-promotion-btn"
            onClick={() => {
              setIsManualPromoMode(true);
              setSelectedLineIds([]);
            }}
          >
            Manual Promotion
          </button>
        ) : (
          <div className="nav-spacer" />
        )}
      </div>

      <div className="cart-view-content">
        {/* Promotion and Gratis Card (Hidden in Manual Promotion mode) */}
        {!isManualPromoMode && (showScheme || isGratisEligible) && (
          <section
            className="promotion-gratis-card"
            aria-label="Promotions and Gratis"
          >
            {showScheme && (
              <div className="promotion-gratis-row">
                <div className="promotions-info">
                  <div className="promotions-title-row">
                    <span className="promotions-label">Scheme</span>
                    <span className="promotions-count">
                      ({hasActiveScheme ? 1 : 0})
                    </span>
                  </div>
                  {hasActiveScheme && selectedScheme && (
                    <span className="selected-scheme-badge">
                      {selectedScheme.name}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className="select-promotion-btn"
                  disabled={!canChangeScheme}
                  onClick={() => {
                    if (!canChangeScheme) return;
                    if (onSelectPromotion) onSelectPromotion();
                    setIsSelectSchemeModalOpen(true);
                  }}
                >
                  Select Scheme
                </button>
              </div>
            )}

            {isGratisEligible && (
              <>
                {showScheme && <div className="promotion-gratis-divider" />}

                <div className="promotion-gratis-row is-gratis-row">
                  <div className="promotion-gratis-heading-row">
                    <div className="promotions-title-row">
                      <span className="promotions-label">Gratis</span>
                      <span className="promotions-count">
                        ({appliedGratisIds.length}/{GRATIS_PROMOTIONS.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="select-promotion-btn"
                      disabled={!isGratisEligible}
                      onClick={() => setIsGratisExpanded(true)}
                    >
                      Select Gratis
                    </button>
                  </div>

                  {appliedGratisIds.length > 0 && (
                    <div className="applied-gratis-list">
                      {(() => {
                        const appliedList = appliedGratisIds
                          .map((id) =>
                            GRATIS_PROMOTIONS.find((item) => item.id === id),
                          )
                          .filter((p): p is GratisPromotion => Boolean(p));

                        const groupedByRemark: GratisPromotion[] = [];
                        const groups = new Map<string, GratisPromotion[]>();
                        appliedList.forEach((p) => {
                          const rk = p.remark || '';
                          if (!groups.has(rk)) groups.set(rk, []);
                          groups.get(rk)!.push(p);
                        });
                        groups.forEach((items) =>
                          groupedByRemark.push(...items),
                        );

                        return groupedByRemark.map((promotion, gIdx) => {
                          const prevPromotion =
                            gIdx > 0 ? groupedByRemark[gIdx - 1] : null;
                          const showRemark = Boolean(
                            promotion.remark &&
                            (!prevPromotion ||
                              prevPromotion.remark !== promotion.remark),
                          );
                          return (
                            <div
                              className="applied-gratis-row"
                              key={promotion.id}
                            >
                              <div className="applied-gratis-product-info">
                                {showRemark && (
                                  <span className="applied-gratis-remark">
                                    {promotion.remark}
                                  </span>
                                )}
                                <span className="applied-gratis-product">
                                  {promotion.productName}
                                </span>
                              </div>
                              <div className="applied-gratis-details">
                                {showTransactionBadges && (
                                  <TransactionTypeTag code={promotion.type} />
                                )}
                                <span className="applied-gratis-quantity">
                                  +
                                  {formatQuantity(
                                    appliedGratisQuantities[promotion.id] ??
                                      promotion.quantity,
                                  )}{' '}
                                  {promotion.unit}
                                </span>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {/* Cart Line Item Cards */}
        <div className="cart-lines-list">
          {cardGroups.map((card) => {
            const hasSwipeActions =
              !allowManualPromotions && Boolean(onEditProduct || onRemoveProduct);
            const actionCount =
              (onEditProduct ? 1 : 0) + (onRemoveProduct ? 1 : 0);
            const maxSwipeOffset = actionCount === 1 ? 76 : 148;
            const isCardSwiped = hasSwipeActions && swipedCardId === card.id;
            const isDraggingThisCard = dragState?.cardId === card.id;
            const showSwipeActions =
              isCardSwiped ||
              (isDraggingThisCard && dragState.offsetX < -4);
            const primaryProduct = card.productGroups[0];

            const cardElement = (
              <article
                key={hasSwipeActions ? undefined : card.id}
                className={`cart-item-card ${isCardSwiped ? 'is-swiped-left' : ''} ${actionCount === 1 ? 'has-single-swipe-action' : ''}`}
                style={
                  isDraggingThisCard
                    ? {
                        transform: `translateX(${dragState.offsetX}px)`,
                        transition: 'none',
                      }
                    : undefined
                }
              >
                {isCardSwiped && (
                  <button
                    type="button"
                    className="cart-swipe-close-overlay"
                    aria-label={t('Close')}
                    onClick={() => {
                      if (!isSwipeDraggingRef.current) {
                        setSwipedCardId(null);
                      }
                    }}
                  />
                )}
                {card.productGroups.map((group, pIdx) => {
                  return (
                    <div key={group.productId} className="combo-sub-product">
                      {pIdx > 0 && <div className="combo-product-divider" />}

                      <div className="cart-item-top">
                        <div className="cart-item-thumb">
                          {group.productImage ? (
                            <img
                              src={group.productImage}
                              alt={group.productName}
                              draggable={false}
                              className={`cart-thumb-img ${
                                group.imageFit === 'cover' ? 'is-cover' : ''
                              }`}
                            />
                          ) : (
                            <PlaceholderIcon className="cart-thumb-svg" />
                          )}
                        </div>

                        <div className="cart-item-details">
                          <div className="cart-item-name-row">
                            <h2 className="cart-item-name">
                              {group.productName}
                            </h2>
                            {hasSwipeActions && pIdx === 0 && (
                              <button
                                type="button"
                                className="customer-cart-more-btn"
                                aria-label={t('More actions for {name}', {
                                  name: group.productName,
                                })}
                                aria-expanded={isCardSwiped}
                                title={t('More actions')}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setSwipedCardId((current) =>
                                    current === card.id ? null : card.id,
                                  );
                                }}
                              >
                                <MoreVertical size={17} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          {showProductCodes && <span className="cart-item-sku">
                            {group.productCode}
                          </span>}
                        </div>
                      </div>

                      {/* UoM Rows with individual selection and linked promotions */}
                      {group.lines.map((line) => {
                        const isLineSelected = selectedLineIds.includes(
                          line.id,
                        );
                        const linePromos =
                          displayedLinePromotions[line.id] || [];

                        return (
                          <div key={line.id} className="cart-uom-item-block">
                            <div
                              className={`cart-item-meta-row ${
                                isManualPromoMode ? 'is-uom-selectable' : ''
                              } ${isLineSelected ? 'is-uom-selected' : ''}`}
                              onClick={() => {
                                if (isManualPromoMode) {
                                  if (isLineSelected) {
                                    setSelectedLineIds((prev) =>
                                      prev.filter((id) => id !== line.id),
                                    );
                                  } else {
                                    setSelectedLineIds((prev) => [
                                      ...prev,
                                      line.id,
                                    ]);
                                  }
                                }
                              }}
                            >
                              <div className="meta-left">
                                {isManualPromoMode && (
                                  <div
                                    className={`manual-promo-checkbox ${
                                      isLineSelected ? 'is-selected' : ''
                                    }`}
                                    aria-label={
                                      isLineSelected
                                        ? t('Selected')
                                        : t('Not selected')
                                    }
                                  >
                                    {isLineSelected && (
                                      <svg
                                        width="13"
                                        height="13"
                                        viewBox="0 0 14 14"
                                        fill="none"
                                      >
                                        <path
                                          d="M2.5 7.5L5.5 10.5L11.5 3.5"
                                          stroke="#ffffff"
                                          strokeWidth="2.2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </svg>
                                    )}
                                  </div>
                                )}

                                <span className="meta-rate-calc">
                                  {formatQuantity(line.quantity)}{' '}
                                  {t(line.unit || 'Case')} × ${formatMoney(line.unitPrice)}
                                </span>
                                {showTransactionBadges && (
                                  <TransactionTypeTag code={line.tier} />
                                )}
                              </div>

                              <span className="meta-right-price">
                                ${formatMoney(line.totalPrice)}
                              </span>
                            </div>

                            {/* Attached Promotions directly linked under this specific UoM */}
                            {linePromos.length > 0 && (
                              <div
                                className="uom-attached-promotions"
                                aria-label={`Promotions for ${line.quantity} ${t(line.unit || 'Case')}`}
                              >
                                {linePromos.map((promo, pIdx) => {
                                  const isManual = (
                                    linePromotions[line.id] || []
                                  ).some(
                                    (mp) =>
                                      mp.productName === promo.productName &&
                                      mp.type === promo.type,
                                  );

                                  return (
                                    <div
                                      key={`${promo.type}-${promo.productName}-${pIdx}`}
                                      className="uom-promo-row"
                                    >
                                      <div className="uom-promo-left">
                                        <svg
                                          className="uom-promo-branch-icon"
                                          width="14"
                                          height="14"
                                          viewBox="0 0 16 16"
                                          fill="none"
                                          aria-hidden="true"
                                        >
                                          <path
                                            d="M3 2v7a3 3 0 0 0 3 3h7"
                                            stroke="#9ca3af"
                                            strokeWidth="1.6"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                        <span
                                          className="uom-promo-name"
                                          title={promo.productName}
                                        >
                                          {promo.productName}
                                        </span>
                                      </div>

                                      <div className="uom-promo-right">
                                        <span className="uom-promo-qty">
                                          +{formatQuantity(promo.quantity)}{' '}
                                          {promo.unit}
                                        </span>
                                        {showTransactionBadges && (
                                          <TransactionTypeTag
                                            code={promo.type}
                                          />
                                        )}
                                        {isManual && (
                                          <button
                                            type="button"
                                            className="uom-promo-remove-btn"
                                            aria-label={`Remove promotion ${promo.productName}`}
                                            title="Remove promotion"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleRemoveLinePromotion(
                                                line.id,
                                                promo.productName,
                                                promo.type,
                                              );
                                            }}
                                          >
                                            <svg
                                              width="12"
                                              height="12"
                                              viewBox="0 0 24 24"
                                              fill="none"
                                              stroke="currentColor"
                                              strokeWidth="2.4"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                            >
                                              <line
                                                x1="18"
                                                y1="6"
                                                x2="6"
                                                y2="18"
                                              />
                                              <line
                                                x1="6"
                                                y1="6"
                                                x2="18"
                                                y2="18"
                                              />
                                            </svg>
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {showItemAmount && <div className="cart-item-amount-row">
                  <span className="amount-label">{t('Amount')}</span>
                  <span className="amount-val">
                    ${formatMoney(card.totalAmount)}
                  </span>
                </div>}
              </article>
            );

            if (!hasSwipeActions) {
              return cardElement;
            }

            const startSwipe = (
              x: number,
              y: number,
              source: 'pointer' | 'touch',
              target: EventTarget | null,
            ) => {
              if (
                (target as HTMLElement | null)?.closest(
                  '.cart-swipe-action-btn, .customer-cart-more-btn',
                )
              ) {
                return;
              }
              if (swipeStartRef.current && swipeStartRef.current.source !== source) {
                return;
              }
              swipeStartRef.current = {
                cardId: card.id,
                x,
                y,
                baseOffset: isCardSwiped ? -maxSwipeOffset : 0,
                maxOffset: maxSwipeOffset,
                source,
              };
              isSwipeDraggingRef.current = false;
            };

            const moveSwipe = (
              x: number,
              y: number,
              source: 'pointer' | 'touch',
              onLockHorizontal?: () => void,
            ) => {
              const start = swipeStartRef.current;
              if (!start || start.cardId !== card.id || start.source !== source) {
                return;
              }
              const deltaX = x - start.x;
              const deltaY = y - start.y;
              if (!isSwipeDraggingRef.current) {
                if (Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
                  isSwipeDraggingRef.current = true;
                  onLockHorizontal?.();
                } else {
                  return;
                }
              }
              const nextOffset = Math.max(
                -start.maxOffset - 12,
                Math.min(0, start.baseOffset + deltaX),
              );
              setDragState({ cardId: card.id, offsetX: nextOffset });
            };

            const endSwipe = (
              x: number,
              y: number,
              source: 'pointer' | 'touch',
            ) => {
              const start = swipeStartRef.current;
              if (!start || start.cardId !== card.id || start.source !== source) {
                return;
              }
              const deltaX = x - start.x;
              const deltaY = y - start.y;
              const nextOffset = Math.max(
                -start.maxOffset,
                Math.min(0, start.baseOffset + deltaX),
              );
              const isHorizontalSwipe =
                isSwipeDraggingRef.current ||
                (Math.abs(deltaX) > 20 &&
                  Math.abs(deltaX) > Math.abs(deltaY) * 0.7);
              if (isHorizontalSwipe) {
                if (deltaX < -20) {
                  setSwipedCardId(card.id);
                } else if (deltaX > 20) {
                  setSwipedCardId(null);
                } else {
                  setSwipedCardId(
                    nextOffset <= -start.maxOffset * 0.4 ? card.id : null,
                  );
                }
              }
              swipeStartRef.current = null;
              setDragState(null);
              window.setTimeout(() => {
                isSwipeDraggingRef.current = false;
              }, 150);
            };

            return (
              <div
                key={card.id}
                className={`cart-swipe-row ${showSwipeActions ? 'is-swiped' : ''}`}
                onPointerDown={(event) => {
                  if (event.button !== 0 && event.pointerType === 'mouse') return;
                  startSwipe(
                    event.clientX,
                    event.clientY,
                    'pointer',
                    event.target,
                  );
                }}
                onPointerMove={(event) => {
                  moveSwipe(event.clientX, event.clientY, 'pointer', () => {
                    try {
                      event.currentTarget.setPointerCapture(event.pointerId);
                    } catch {
                      /* Capture can be unavailable. */
                    }
                  });
                }}
                onPointerUp={(event) => {
                  endSwipe(event.clientX, event.clientY, 'pointer');
                }}
                onPointerCancel={() => {
                  if (swipeStartRef.current?.source === 'pointer') {
                    swipeStartRef.current = null;
                    setDragState(null);
                    isSwipeDraggingRef.current = false;
                  }
                }}
                onTouchStart={(event) => {
                  startSwipe(
                    event.touches[0].clientX,
                    event.touches[0].clientY,
                    'touch',
                    event.target,
                  );
                }}
                onTouchMove={(event) => {
                  moveSwipe(
                    event.touches[0].clientX,
                    event.touches[0].clientY,
                    'touch',
                  );
                }}
                onTouchEnd={(event) => {
                  endSwipe(
                    event.changedTouches[0].clientX,
                    event.changedTouches[0].clientY,
                    'touch',
                  );
                }}
                onTouchCancel={() => {
                  if (swipeStartRef.current?.source === 'touch') {
                    swipeStartRef.current = null;
                    setDragState(null);
                    isSwipeDraggingRef.current = false;
                  }
                }}
              >
                <div className="cart-swipe-actions" aria-hidden={!isCardSwiped}>
                  {onEditProduct && primaryProduct && (
                    <button
                      type="button"
                      className="cart-swipe-action-btn is-edit"
                      tabIndex={isCardSwiped ? 0 : -1}
                      aria-label={t('Edit quantity for {name}', {
                        name: primaryProduct.productName,
                      })}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSwipedCardId(null);
                        onEditProduct(primaryProduct.productId);
                      }}
                    >
                      <Pencil size={16} aria-hidden="true" />
                      <span>{t('Edit')}</span>
                    </button>
                  )}
                  {onRemoveProduct && primaryProduct && (
                    <button
                      type="button"
                      className="cart-swipe-action-btn is-remove"
                      tabIndex={isCardSwiped ? 0 : -1}
                      aria-label={t('Remove {name} from cart', {
                        name: primaryProduct.productName,
                      })}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSwipedCardId(null);
                        onRemoveProduct(primaryProduct.productId);
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span>{t('Remove')}</span>
                    </button>
                  )}
                </div>
                {cardElement}
              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Bottom Order Summary & CTA */}
      <div className="cart-summary-footer">
        {!isManualPromoMode && (
          <div className="summary-calc-row total-row-bold">
            <span className="summary-total-label">{t('Total')}</span>
            <span className="summary-total-amount">${formatMoney(total)}</span>
          </div>
        )}

        {isManualPromoMode ? (
          <div className="manual-promo-actions-row">
            <button
              type="button"
              className="promo-cancel-btn"
              onClick={() => {
                setIsManualPromoMode(false);
                setSelectedLineIds([]);
              }}
            >
              {t('Cancel')}{' '}
            </button>

            <button
              type="button"
              className={`promo-select-item-btn ${
                selectedLineIds.length > 0 ? 'is-active' : 'is-disabled'
              }`}
              onClick={() => {
                if (selectedLineIds.length > 0) {
                  setIsSelectProductModalOpen(true);
                }
              }}
              disabled={selectedLineIds.length === 0}
            >
              {t('Select Item')}{' '}
            </button>
          </div>
        ) : (
          <div className="cart-main-actions-row">
            {showPreview && <button
              type="button"
              className="cart-preview-btn"
              onClick={() => {
                if (onPreview) onPreview();
                setIsInvoicePreviewOpen(true);
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              {t('Preview')}{' '}
            </button>}

            <button
              type="button"
              className="review-order-btn"
              onClick={onReviewOrder}
            >
              {t(reviewOrderLabel)}{' '}
            </button>
          </div>
        )}
      </div>

      {/* Select Product Bottom Sheet Modal */}
      {isSelectProductModalOpen && (
        <div
          className="select-promo-modal-backdrop"
          onClick={() => setIsSelectProductModalOpen(false)}
        >
          <div
            className="select-promo-modal-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Select Product"
          >
            <div className="sheet-drag-handle" />

            {/* Modal Header */}
            <div className="select-promo-modal-header">
              <div className="modal-title-wrap">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#b49a00"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="promo-tag-icon"
                >
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
                <h2 className="modal-title-text">Select Product</h2>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsSelectProductModalOpen(false)}
                aria-label={t('Close')}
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

            <div className="modal-header-divider" />

            {/* Search Input Bar */}
            <div className="modal-search-box">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchPromoQuery}
                onChange={(e) => setSearchPromoQuery(e.target.value)}
                placeholder="Search by name or code..."
                className="modal-search-input"
              />
              {searchPromoQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchPromoQuery('')}
                  aria-label={t('Clear search')}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6b7280"
                    strokeWidth="2"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            {/* Category Filter Chips */}
            <div className="modal-category-chips">
              {(['All', 'Vital', 'Mee Chiet', 'OM'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`modal-cat-chip ${
                    promoCategory === cat ? 'is-active' : ''
                  }`}
                  onClick={() => setPromoCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Products List */}
            <div className="modal-products-list">
              {filteredPromoProducts.map((product) => {
                const targetLineId = selectedLineIds[0];
                const activePromotions = targetLineId
                  ? (linePromotions[targetLineId] || []).filter(
                      (promotion) => promotion.productName === product.name,
                    )
                  : [];
                const isActiveProduct = activePromotions.length > 0;

                return (
                  <article
                    key={product.id}
                    className={`modal-product-card ${isActiveProduct ? 'is-active' : ''}`}
                    onClick={() => handleSelectPromoProduct(product)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${product.name}${isActiveProduct ? ', active promotion' : ''}`}
                  >
                    <div className="modal-product-thumb">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className={`modal-thumb-img ${
                            product.imageFit === 'cover' ? 'is-cover' : ''
                          }`}
                        />
                      ) : (
                        <PlaceholderIcon className="modal-thumb-placeholder" />
                      )}
                    </div>

                    <div className="modal-product-info">
                      <h3 className="modal-product-name">{product.name}</h3>
                      {showProductCodes && <span className="modal-product-sku">{product.code}</span>}
                    </div>

                    {isActiveProduct && (
                      <div
                        className="modal-product-promo-badges"
                        aria-label="Active promotions"
                      >
                        {(() => {
                          const rows = [];
                          for (let i = 0; i < activePromotions.length; i += 3) {
                            rows.push(activePromotions.slice(i, i + 3));
                          }
                          return rows.map((row, rIdx) => (
                            <div
                              key={rIdx}
                              className="modal-product-promo-badges-row"
                            >
                              {row.map(
                                (promotion) =>
                                  showTransactionBadges && (
                                    <TransactionTypeTag
                                      code={`${promotion.type} x ${formatQuantity(promotion.quantity)}`}
                                      className="modal-product-promo-badge"
                                      key={`${promotion.type}-${promotion.quantity}`}
                                    />
                                  ),
                              )}
                            </div>
                          ));
                        })()}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Promotion Details Bottom Sheet Modal */}
      {isPromoDetailsModalOpen && (
        <div
          className="select-promo-modal-backdrop"
          onClick={() => setIsPromoDetailsModalOpen(false)}
        >
          <div
            className="select-promo-modal-sheet promo-details-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={promoDetailsTitle}
          >
            <div className="sheet-drag-handle" />

            {/* Modal Header */}
            <div className="promo-details-modal-header">
              <button
                type="button"
                className="promo-back-box-btn"
                onClick={() => {
                  setIsPromoDetailsModalOpen(false);
                  setIsSelectProductModalOpen(true);
                }}
                aria-label="Back to select product"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#18181b"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <h2 className="promo-details-title-text">{promoDetailsTitle}</h2>

              <div className="promo-details-header-actions">
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => {
                    setIsPromoDetailsModalOpen(false);
                    setIsManualPromoMode(false);
                  }}
                  aria-label={t('Close')}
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

            <div className="modal-header-divider" />

            {/* Promotion Details Category Tabs (Only when > 1 category is active) */}
            {visibleCategories.length > 1 && (
              <div
                className="promo-details-tabs-bar"
                role="tablist"
                aria-label="Promotion categories"
              >
                {visibleCategories.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={promoDetailTab === tab}
                    className={`promo-details-tab-btn ${
                      promoDetailTab === tab ? 'is-active' : ''
                    }`}
                    onClick={() => setPromoDetailTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            )}

            {/* Promotion Types Stepper List for Selected Tab */}
            <div className="promo-types-list">
              {(promoSettings.types[promoDetailTab] || []).length === 0 ? (
                <div className="promo-empty-types-state">
                  <div className="promo-empty-icon-wrap">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#a1a1aa"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  </div>
                  <p className="promo-empty-title">No types enabled</p>
                  <p className="promo-empty-sub">
                    Enable types for {promoDetailTab} in settings.
                  </p>
                  <button
                    type="button"
                    className="promo-manage-types-btn"
                    onClick={() => openGlobalSettings('promotions')}
                  >
                    Configure Types
                  </button>
                </div>
              ) : (
                (promoSettings.types[promoDetailTab] || []).map((type) => {
                  const qty = promoQuantities[type] || 0;
                  const isActive = qty > 0;

                  return (
                    <div
                      key={type}
                      className={`promo-type-card ${
                        isActive ? 'is-active' : ''
                      }`}
                    >
                      {showTransactionBadges && (
                        <TransactionTypeTag
                          code={type}
                          active={isActive}
                          onClick={() =>
                            handleSetPromoQty(type, qty === 0 ? 1 : 0)
                          }
                          ariaLabel={`Toggle ${type}`}
                        />
                      )}

                      <div className="promo-qty-input-wrap">
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          className="promo-qty-input"
                          value={qty === 0 ? '' : qty}
                          placeholder="0"
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(
                              /[^0-9]/g,
                              '',
                            );
                            const val =
                              cleaned === '' ? 0 : parseInt(cleaned, 10);
                            handleSetPromoQty(type, isNaN(val) ? 0 : val);
                          }}
                          onFocus={(e) => e.target.select()}
                          aria-label={`Quantity for ${type}`}
                        />
                        <span className="promo-unit-label">
                          {selectedPromoProduct?.unit || 'Case'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Confirm Promotion CTA */}
            <button
              type="button"
              className="confirm-promotion-cta-btn"
              onClick={handleConfirmPromotion}
            >
              Confirm Promotion
            </button>
          </div>
        </div>
      )}

      {/* Select Promotion Scheme Bottom Sheet Modal */}
      {isSelectSchemeModalOpen && (
        <div
          className="select-promo-modal-backdrop"
          onClick={() => setIsSelectSchemeModalOpen(false)}
        >
          <div
            className="select-promo-modal-sheet scheme-modal-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Select Scheme"
          >
            <div className="sheet-drag-handle" />

            <div className="select-promo-modal-header">
              <h2 className="modal-title-text select-scheme-title">
                Select Scheme
              </h2>
              <div className="gratis-modal-header-actions">
                {selectedSchemeId && (
                  <button
                    type="button"
                    className="gratis-clear-btn"
                    onClick={() => {
                      setSelectedSchemeId('');
                      if (onUpdateSelectedSchemeId) {
                        onUpdateSelectedSchemeId('');
                      }
                      notify('Scheme cleared');
                    }}
                  >
                    {t('Clear')}{' '}
                  </button>
                )}
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsSelectSchemeModalOpen(false)}
                  aria-label={t('Close')}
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

            {/* Search Input Bar */}
            <div className="modal-search-box scheme-search-box">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="modal-search-icon"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>

              <input
                type="text"
                className="modal-search-input"
                placeholder="Search by name..."
                value={searchSchemeQuery}
                onChange={(e) => setSearchSchemeQuery(e.target.value)}
              />

              {searchSchemeQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchSchemeQuery('')}
                  aria-label={t('Clear search')}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9ca3af"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            {/* Schemes List */}
            <div className="schemes-list">
              {filteredSchemes.map((scheme) => {
                const isCurrent = selectedSchemeId === scheme.id;

                return (
                  <article
                    key={scheme.id}
                    className={`scheme-card ${isCurrent ? 'is-selected' : ''}`}
                  >
                    <div className="scheme-info">
                      <h3 className="scheme-name">{scheme.name}</h3>
                    </div>

                    <button
                      type="button"
                      className={`scheme-apply-btn ${isCurrent ? 'is-applied' : ''}`}
                      onClick={() => handleApplyScheme(scheme)}
                      disabled={isCurrent}
                    >
                      {isCurrent ? 'Applied' : 'Apply'}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {isGratisExpanded && isGratisEligible && (
        <div
          className="select-promo-modal-backdrop"
          onClick={() => setIsGratisExpanded(false)}
        >
          <div
            className="select-promo-modal-sheet scheme-modal-sheet"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-label="Select Gratis"
          >
            <div className="sheet-drag-handle" />
            <div className="select-promo-modal-header">
              <h2 className="modal-title-text select-scheme-title">
                Select Gratis
              </h2>
              <div className="gratis-modal-header-actions">
                {appliedGratisIds.length > 0 ? (
                  <button
                    type="button"
                    className="gratis-clear-btn"
                    onClick={() => {
                      setAppliedGratisIds([]);
                      setAppliedGratisQuantities({});
                      if (onUpdateAppliedGratisIds)
                        onUpdateAppliedGratisIds([]);
                      if (onUpdateAppliedGratisQuantities)
                        onUpdateAppliedGratisQuantities({});
                      notify('Gratis promotions cleared');
                    }}
                  >
                    {appliedGratisIds.length > 1 ? 'Clear All' : t('Clear')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="gratis-apply-all-btn"
                    onClick={() => {
                      const nextIds = GRATIS_PROMOTIONS.map(
                        (promotion) => promotion.id,
                      );
                      const nextQuantities = Object.fromEntries(
                        GRATIS_PROMOTIONS.map((promotion) => [
                          promotion.id,
                          promotion.quantity,
                        ]),
                      );
                      setAppliedGratisIds(nextIds);
                      setAppliedGratisQuantities(nextQuantities);
                      if (onUpdateAppliedGratisIds)
                        onUpdateAppliedGratisIds(nextIds);
                      if (onUpdateAppliedGratisQuantities)
                        onUpdateAppliedGratisQuantities(nextQuantities);
                      notify('All Gratis promotions applied');
                    }}
                  >
                    Apply All
                  </button>
                )}
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsGratisExpanded(false)}
                  aria-label={t('Close')}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#52525b"
                    strokeWidth="2"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="modal-header-divider" />

            {customerName && (
              <div className="gratis-modal-customer-banner">
                <div className="gratis-customer-avatar" aria-hidden="true">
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
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div className="gratis-customer-info">
                  <span className="gratis-customer-label">Customer</span>
                  <span className="gratis-customer-name">{customerName}</span>
                </div>
                {customerId && (
                  <div className="gratis-customer-code-badge">{customerId}</div>
                )}
              </div>
            )}

            <div className="gratis-promotion-list">
              {GRATIS_PROMOTIONS.map((promotion) => {
                const isApplied = appliedGratisIds.includes(promotion.id);
                return (
                  <article
                    className={`gratis-promotion-card ${isApplied ? 'is-applied' : ''}`}
                    key={promotion.id}
                  >
                    <div className="gratis-promotion-info">
                      <p className="gratis-remark-line">
                        {promotion.remark ||
                          'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026'}
                      </p>
                      <div className="gratis-item-row">
                        <span className="gratis-item-title">
                          {promotion.productName}
                        </span>
                        <div className="gratis-qty-input-wrap">
                          <span className="gratis-qty-prefix">+</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            className="gratis-qty-input"
                            value={
                              appliedGratisQuantities[promotion.id] ??
                              promotion.quantity
                            }
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(
                                /[^0-9]/g,
                                '',
                              );
                              const parsed =
                                cleaned === '' ? 0 : parseInt(cleaned, 10);
                              const newQty = isNaN(parsed) ? 0 : parsed;
                              const nextQuantities = {
                                ...appliedGratisQuantities,
                                [promotion.id]: newQty,
                              };
                              setAppliedGratisQuantities(nextQuantities);
                              if (onUpdateAppliedGratisQuantities) {
                                onUpdateAppliedGratisQuantities(nextQuantities);
                              }
                            }}
                            onFocus={(e) => e.target.select()}
                            aria-label={`Quantity for ${promotion.productName}`}
                          />
                          <span className="gratis-unit-label">
                            {promotion.unit}
                          </span>
                        </div>
                        {showTransactionBadges && (
                          <TransactionTypeBadge code={promotion.type} />
                        )}
                      </div>
                    </div>
                    <div className="gratis-card-actions">
                      {isApplied && (
                        <button
                          type="button"
                          className="gratis-card-clear-btn"
                          onClick={() => {
                            const nextIds = appliedGratisIds.filter(
                              (id) => id !== promotion.id,
                            );
                            const nextQuantities = {
                              ...appliedGratisQuantities,
                            };
                            delete nextQuantities[promotion.id];
                            setAppliedGratisIds(nextIds);
                            setAppliedGratisQuantities(nextQuantities);
                            if (onUpdateAppliedGratisIds)
                              onUpdateAppliedGratisIds(nextIds);
                            if (onUpdateAppliedGratisQuantities)
                              onUpdateAppliedGratisQuantities(nextQuantities);
                            notify('Gratis promotion cleared');
                          }}
                        >
                          {t('Clear')}{' '}
                        </button>
                      )}
                      <button
                        type="button"
                        className={`scheme-apply-btn ${isApplied ? 'is-applied' : ''}`}
                        onClick={() => {
                          if (isApplied) return;
                          const currentVal =
                            appliedGratisQuantities[promotion.id] ??
                            promotion.quantity;
                          const nextIds = [...appliedGratisIds, promotion.id];
                          const nextQuantities = {
                            ...appliedGratisQuantities,
                            [promotion.id]: currentVal,
                          };
                          setAppliedGratisIds(nextIds);
                          setAppliedGratisQuantities(nextQuantities);
                          if (onUpdateAppliedGratisIds)
                            onUpdateAppliedGratisIds(nextIds);
                          if (onUpdateAppliedGratisQuantities)
                            onUpdateAppliedGratisQuantities(nextQuantities);
                          notify('Gratis promotion applied');
                        }}
                      >
                        {isApplied ? 'Applied' : 'Apply'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Order Invoice / PDF Form Preview Screen */}
      {isInvoicePreviewOpen && (
        <OrderInvoicePreview
          cartLines={cartLines}
          linePromotions={displayedLinePromotions}
          appliedGratisPromotions={appliedGratisIds
            .map((id) => {
              const promo = GRATIS_PROMOTIONS.find((p) => p.id === id);
              if (!promo) return null;
              return {
                id: promo.id,
                productName: promo.productName,
                type: promo.type,
                remark: promo.remark || 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
                quantity: appliedGratisQuantities[id] ?? promo.quantity,
                unit: promo.unit,
              };
            })
            .filter((item): item is NonNullable<typeof item> => Boolean(item))}
          subtotal={subtotal}
          discount={discount}
          total={total}
          outletName={customerName || 'Bun Sophear'}
          customerPhone={
            customerPhone ||
            (customerId === 'c-1' ? '012 345678' : '089 554433')
          }
          onClose={() => {
            if (onOrientationChange) onOrientationChange(false);
            setIsInvoicePreviewOpen(false);
          }}
          onConfirmOrder={onReviewOrder}
          onOrientationChange={onOrientationChange}
        />
      )}

      {toast && (
        <div className="toast-message" role="status">
          {toast}
        </div>
      )}

      {/* Home Indicator */}
      <footer className="home-indicator" aria-hidden="true">
        <span />
      </footer>
    </div>
  );
}
