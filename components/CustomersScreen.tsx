'use client';

import './CustomerCard.css';
import { getCurrentLocation } from '@/lib/current-location';
import { customerRequest, mergeSyncedCustomer } from '@/lib/customer-api';
import additionalCustomers from '@/lib/demo/additional-customers.json';
import importedCustomers from '@/lib/demo/se-customers.json';
import './CustomerDiscovery.css';
import { CustomerDiscoveryMap } from './CustomerDiscoveryMap';
import { Map, List, SlidersHorizontal, X } from 'lucide-react';

import { useState, useMemo, useRef, useEffect } from 'react';
import { ProspectDetailScreen, type ProspectAttachment } from './ProspectDetailScreen';
import { CustomerVisitMapScreen } from './CustomerVisitMapScreen';
import { VisitLiveTimer } from './VisitLiveTimer';
import { DeviceStatusBar } from './DeviceStatusBar';
import { formatQuantity } from '@/lib/format-number';
import type { PromotionScheme } from './CartScreen';
import { BottomNavigation, NavTab } from './BottomNavigation';
import { TransactionTypeTag } from '@/components/ui/transaction-type-tag';

export interface ShippingAddress {
  image?: string;
  id: string;
  address: string;
  label?: string;
  account?: string;
  province?: string;
  area?: string;
  commune?: string;
  coordinates?: { lat: number; lng: number };
  hotspot?: string;
  direction?: string;
  isDefault?: boolean;
  distanceMeters?: number;
}

export interface GratisItem {
  id: string;
  productName: string;
  code: string;
  quantity: number;
  unit: string;
  schemeType: string;
  programName: string;
  criteria: string;
  image: string;
  validUntil?: string;
}

export const DEFAULT_GRATIS_ITEMS: GratisItem[] = [
  {
    id: 'g-default-1',
    productName: 'Vital 350 ml',
    code: 'FG000013',
    quantity: 5,
    unit: 'Case',
    schemeType: 'TDI',
    programName: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
    criteria: 'Order ≥ 20 Cases → Get 5 Cases Free',
    image: '/assets/vital-350.jpg',
    validUntil: '31-Dec-2026',
  },
  {
    id: 'g-default-2',
    productName: 'Vital 1.5 L',
    code: 'FG000010',
    quantity: 5,
    unit: 'Case',
    schemeType: 'TDI',
    programName: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
    criteria: 'Order ≥ 15 Cases → Get 5 Cases Free',
    image: '/assets/vital-1500.jpg',
    validUntil: '31-Dec-2026',
  },
  {
    id: 'g-default-3',
    productName: 'Vital 500 ml',
    code: 'FG000002',
    quantity: 2,
    unit: 'Case',
    schemeType: 'TDI',
    programName: 'ផលតិផលលើកទឹកចិត្តការលក់ (Target Bonus)',
    criteria: 'Quarterly Volume Bonus Tier',
    image: '/assets/vital-500.jpg',
    validUntil: '31-Dec-2026',
  },
];

export interface Customer {
  id: string;
  khmerName: string;
  name: string;
  code: string;
  phone: string;
  type: 'Direct' | 'Indirect';
  isProspect?: boolean;
  province?: string;
  contactEnglish?: string;
  contactKhmer?: string;
  phone2?: string;
  phone3?: string;
  status?: string;
  contractStatus?: string;
  contractType?: string;
  contractCode?: string;
  contractStart?: string;
  contractEnd?: string;
  contractTerm?: string;
  budgetCode?: string;
  paymentTerm?: string;
  creditLimit?: number | null;
  vat?: number | null;
  salespersonCode?: string;
  salespersonName?: string;
  section?: string;
  subSection?: string;
  sellingBrands?: string;
  vtSupplier?: string;
  mcSupplier?: string;
  soStatusVT?: string;
  soStatusMC?: string;
  openingDate?: string | null;
  closedDate?: string | null;
  alternateIds?: Record<string, string>;
  source?: string;
  billingAddresses?: ShippingAddress[];
  ownerEnglish?: string;
  ownerKhmer?: string;
  channel?: string;
  subChannel?: string;
  outletType?: string;
  region?: string;
  area?: string;
  commune?: string;
  coordinates?: { lat: number; lng: number };
  address?: string;
  distanceMeters?: number;
  shippingAddresses?: ShippingAddress[];
  selectedShippingAddress?: ShippingAddress;
  image?: string;
  photoIsDemo?: boolean;
  schemes?: PromotionScheme[];
  isGratisEligible?: boolean;
  gratisItems?: GratisItem[];
}

const sampleCustomers: Customer[] = [
  {
    id: 'c-2',
    region: 'Phnom Penh',
    area: 'Tuol Kouk',
    commune: 'Toul Kork',
    coordinates: { lat: 11.586, lng: 104.905 },
    khmerName: 'អា ដា',
    name: 'Ah Da',
    image: '/assets/customer-shop-ah-da.jpg',
    code: 'C000017',
    phone: '097 8050400',
    type: 'Direct',
    isGratisEligible: true,
    address: '#89, St 598, Sangkat Toul Kork, Khan Tuol Kouk, Phnom Penh',
    distanceMeters: 18,
    gratisItems: [
      {
        id: 'g-ahda-1',
        productName: 'Vital 250 ml',
        code: 'FG000012',
        quantity: 2,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'ប្រូម៉ូសិនលើកទឹកចិត្តប្រចាំសប្ដាហ៍',
        criteria: 'Weekly Order Incentive',
        image: '/assets/vital-250.jpg',
        validUntil: '31-Dec-2026',
      },
      {
        id: 'g-ahda-2',
        productName: 'Vital 350 ml',
        code: 'FG000013',
        quantity: 2,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'កម្មវិធីគាំទ្រអតិថិជនថ្មី',
        criteria: 'New Store Support Bonus',
        image: '/assets/vital-350.jpg',
        validUntil: '31-Dec-2026',
      },
    ],
    shippingAddresses: [
      {
        id: 'addr-2',
        address: '#89, St 598, Sangkat Toul Kork, Khan Tuol Kouk, Phnom Penh',
        isDefault: true,
        distanceMeters: 18,
      },
    ],
  },
  {
    id: 'c-1',
    region: 'Phnom Penh',
    area: 'Mean Chey',
    commune: 'Boeng Tumpun 1',
    coordinates: { lat: 11.53, lng: 104.91 },
    khmerName: 'បង តាប់',
    name: 'Bong Tab',
    image: '/assets/customer-shop-bong-tab.jpg',
    code: 'L903030',
    phone: '093 636332',
    type: 'Direct',
    isGratisEligible: true,
    address: 'In front of Khmer Soviet Friendship Hospital, Chamraeun Phal, Boeng Tumpun 1, Mean Chey, Phnom Penh',
    distanceMeters: 8000,
    gratisItems: [
      {
        id: 'g-bt-1',
        productName: 'Vital 350 ml',
        code: 'FG000013',
        quantity: 5,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
        criteria: 'Order ≥ 20 Cases → Get 5 Cases Free',
        image: '/assets/vital-350.jpg',
        validUntil: '31-Dec-2026',
      },
      {
        id: 'g-bt-2',
        productName: 'Vital 1.5 L',
        code: 'FG000010',
        quantity: 5,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026',
        criteria: 'Order ≥ 15 Cases → Get 5 Cases Free',
        image: '/assets/vital-1500.jpg',
        validUntil: '31-Dec-2026',
      },
      {
        id: 'g-bt-3',
        productName: 'Vital 500 ml',
        code: 'FG000002',
        quantity: 2,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'ផលតិផលលើកទឹកចិត្តការលក់ (Target Bonus)',
        criteria: 'Quarterly Volume Bonus Tier',
        image: '/assets/vital-500.jpg',
        validUntil: '31-Dec-2026',
      },
    ],
    schemes: [
      {
        id: 'whole-sales',
        name: 'Whole Sales',
        description: 'Whole Sales Promotion Scheme',
      },
      {
        id: 'key-account',
        name: 'Key Account',
        description: 'Key Account Promotion Scheme',
      },
      {
        id: 'retail-scheme',
        name: 'Retail Deal',
        description: 'Retail Deal Promotion Scheme',
      },
      {
        id: 'special-agent',
        name: 'Special Agent',
        description: 'Special Agent Promotion Scheme',
      },
      {
        id: 'no-scheme',
        name: 'No Scheme',
        description: '',
      },
    ],
    shippingAddresses: [
      {
        id: 'addr-1',
        address: 'In front of Khmer Soviet Friendship Hospital, Chamraeun Phal, Boeng Tumpun 1, Mean Chey, Phnom Penh',
        isDefault: true,
        distanceMeters: 8000,
      },
      {
        id: 'addr-1-b',
        address: '#128, St 271, Sangkat Boeng Tumpun, Khan Mean Chey, Phnom Penh',
        isDefault: false,
        distanceMeters: 8200,
      },
      {
        id: 'addr-1-c',
        address: 'Warehouse #5, National Road 2, Chak Angre Kraom, Mean Chey, Phnom Penh',
        isDefault: false,
        distanceMeters: 8500,
      },
      {
        id: 'addr-1-d',
        address: '#45A, St 371, Sangkat Stueng Mean Chey, Khan Mean Chey, Phnom Penh',
        isDefault: false,
        distanceMeters: 8100,
      },
    ],
  },
  {
    id: 'c-9',
    region: 'Kandal',
    area: 'Leuk Daek',
    commune: 'Preak Tonloab',
    coordinates: { lat: 11.16, lng: 105.13 },
    khmerName: 'ឈិន ពៅ',
    name: 'Chhin Pov',
    image: '/assets/customer-shop-chhin-pov.jpg',
    code: 'L902255',
    phone: '077 554422',
    type: 'Direct',
    address: 'Street St 01, Spean Daek, Preak Tonloab, Leuk Daek, Kandal',
    distanceMeters: 22,
    shippingAddresses: [
      {
        id: 'addr-9',
        address: 'Street St 01, Spean Daek, Preak Tonloab, Leuk Daek, Kandal',
        isDefault: true,
        distanceMeters: 22,
      },
      {
        id: 'addr-9-b',
        address: 'Street St 01, Spean Daek, Preak Tonloab, Leuk Daek, Kandal',
        isDefault: false,
        distanceMeters: 35,
      },
    ],
  },
  {
    id: 'c-3',
    region: 'Phnom Penh',
    area: 'Sen Sok',
    commune: 'Teuk Thla',
    coordinates: { lat: 11.568, lng: 104.868 },
    khmerName: 'អាន សេង',
    name: 'An Seng',
    image: '/assets/customer-shop-an-seng.jpg',
    code: 'L905421',
    phone: '012 914330',
    type: 'Indirect',
    address: 'Russian Blvd, Sangkat Teuk Thla, Khan Sen Sok, Phnom Penh',
    distanceMeters: 8060,
  },
  {
    id: 'c-4',
    region: 'Phnom Penh',
    area: 'Daun Penh',
    commune: 'Phsar Thmei',
    coordinates: { lat: 11.572, lng: 104.921 },
    khmerName: 'អាំង កញ្ញា',
    name: 'Ang Kanha',
    image: '/assets/customer-shop-ang-kanha.jpg',
    code: 'L908812',
    phone: '088 776655',
    type: 'Direct',
    address: 'St 130, Central Market, Phnom Penh',
    distanceMeters: 25,
  },
  {
    id: 'c-5',
    region: 'Phnom Penh',
    area: 'Sen Sok',
    commune: 'Phnom Penh Thmei',
    coordinates: { lat: 11.604, lng: 104.885 },
    khmerName: 'ប៊ុន សុភារ',
    name: 'Bun Sophear',
    image: '/assets/customer-shop-bun-sophear.jpg',
    code: 'L901020',
    phone: '012 345678',
    type: 'Direct',
    isGratisEligible: true,
    address: 'St 1003, Aeon Sen Sok, Phnom Penh',
    distanceMeters: 5500,
    gratisItems: [
      {
        id: 'g-bs-1',
        productName: 'Vital 350 ml',
        code: 'FG000013',
        quantity: 4,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'កម្មវិធីលើកទឹកចិត្តអតិថិជនពិសេស',
        criteria: 'Order ≥ 15 Cases → Get 4 Cases Free',
        image: '/assets/vital-350.jpg',
        validUntil: '31-Dec-2026',
      },
      {
        id: 'g-bs-2',
        productName: 'Mee Chiet Beef Stew (Cup)',
        code: 'MC000001',
        quantity: 3,
        unit: 'Carton',
        schemeType: 'Trade Deal',
        programName: 'ការផ្ដល់ជូនពិសេសសម្រាប់ផលិតផលថ្មី',
        criteria: 'New Product Trial Allowance',
        image: '/assets/mc-cup-beef-stew.jpg',
        validUntil: '31-Dec-2026',
      },
    ],
  },
  {
    id: 'c-6',
    region: 'Phnom Penh',
    area: 'Tuol Kouk',
    commune: 'Boeung Kak 2',
    coordinates: { lat: 11.589, lng: 104.897 },
    khmerName: 'ចាន់ ធីតា',
    name: 'Chan Thida',
    image: '/assets/customer-shop-chan-thida.jpg',
    code: 'C000045',
    phone: '096 554433',
    type: 'Indirect',
    address: 'St 315, Boeung Kak 2, Phnom Penh',
    distanceMeters: 180,
  },
  {
    id: 'c-7',
    region: 'Phnom Penh',
    area: 'Boeung Keng Kang',
    commune: 'Boeung Keng Kang 1',
    coordinates: { lat: 11.546, lng: 104.925 },
    khmerName: 'ហេង សុខា',
    name: 'Heng Sokha',
    image: '/assets/customer-shop-heng-sokha.jpg',
    code: 'L904499',
    phone: '085 221199',
    type: 'Direct',
    isGratisEligible: true,
    address: 'St 51, Boeung Keng Kang 1, Phnom Penh',
    distanceMeters: 3500,
    gratisItems: [
      {
        id: 'g-hs-1',
        productName: 'Vital 500 ml',
        code: 'FG000002',
        quantity: 3,
        unit: 'Case',
        schemeType: 'TDD',
        programName: 'Delivery Reward Gratis Allowance',
        criteria: 'Direct Delivery Loyalty Tier',
        image: '/assets/vital-500.jpg',
        validUntil: '31-Dec-2026',
      },
      {
        id: 'g-hs-2',
        productName: 'Vital 1.5 L',
        code: 'FG000010',
        quantity: 2,
        unit: 'Case',
        schemeType: 'TDI',
        programName: 'Seasonal Trade Bonus',
        criteria: 'Quarterly Volume Bonus',
        image: '/assets/vital-1500.jpg',
        validUntil: '31-Dec-2026',
      },
    ],
  },
  {
    id: 'c-8',
    region: 'Phnom Penh',
    area: 'Chroy Changvar',
    commune: 'Chroy Changvar',
    coordinates: { lat: 11.594, lng: 104.939 },
    khmerName: 'គឹម ស៊ាង',
    name: 'Kim Seang',
    image: '/assets/customer-shop-kim-seang.jpg',
    code: 'C000088',
    phone: '078 998877',
    type: 'Indirect',
    address: 'National Road 6A, Chroy Changvar, Phnom Penh',
  },
  {
    id: 'p-1',
    area: 'Mean Chey',
    commune: 'Boeng Tumpun',
    coordinates: { lat: 11.527, lng: 104.91 },
    khmerName: 'សុខ លី',
    name: 'Sok Ly Mart',
    ownerEnglish: 'Sok Ly',
    channel: 'Retail',
    subChannel: 'Mini Mart',
    outletType: 'Mini Mart',
    region: 'Phnom Penh',
    image: '/assets/customer-shop-ah-da.jpg',
    code: 'P000001',
    phone: '012 456789',
    type: 'Direct',
    isProspect: true,
    address: 'St 271, Sangkat Boeng Tumpun, Phnom Penh',
    distanceMeters: 250,
    shippingAddresses: [
      {
        id: 'p-1-address-1',
        address: 'St 271, Sangkat Boeng Tumpun, Phnom Penh',
        isDefault: true,
        distanceMeters: 250,
      },
      {
        id: 'p-1-address-2',
        address: '#45, St 598, Sangkat Tuol Sangkae 2, Khan Russey Keo, Phnom Penh',
        distanceMeters: 4200,
      },
      {
        id: 'p-1-address-3',
        address: 'Warehouse #12, St 2004, Sangkat Kakab 1, Khan Por Sen Chey, Phnom Penh',
        distanceMeters: 6800,
      },
    ],
  },
  {
    id: 'p-2',
    area: 'Sen Sok',
    commune: 'Teuk Thla',
    coordinates: { lat: 11.56, lng: 104.869 },
    khmerName: 'ចាន់ ដារ៉ា',
    name: 'Chan Dara Grocery',
    ownerEnglish: 'Chan Dara',
    channel: 'Retail',
    subChannel: 'Grocery',
    outletType: 'Grocery Store',
    region: 'Phnom Penh',
    image: '/assets/customer-shop-bong-tab.jpg',
    code: 'P000002',
    phone: '098 654321',
    type: 'Indirect',
    isProspect: true,
    address: 'St 2004, Sangkat Teuk Thla, Phnom Penh',
    distanceMeters: 1200,
  },
  {
    id: 'p-3',
    area: 'Chroy Changvar',
    commune: 'Chroy Changvar',
    coordinates: { lat: 11.603, lng: 104.942 },
    khmerName: 'ស្រី ពៅ',
    name: 'Srey Pov Shop',
    ownerEnglish: 'Srey Pov',
    channel: 'Retail',
    subChannel: 'Traditional Trade',
    outletType: 'General Store',
    region: 'Phnom Penh',
    image: '/assets/customer-shop-an-seng.jpg',
    code: 'P000003',
    phone: '077 345678',
    type: 'Direct',
    isProspect: true,
    address: 'National Road 6A, Chroy Changvar, Phnom Penh',
    distanceMeters: 3500,
  },
];

export const initialCustomers: Customer[] = [
  ...(importedCustomers as Customer[]),
  ...(additionalCustomers as Customer[]),
  ...sampleCustomers.filter((customer) => customer.isProspect),
];

type PrimaryFilterTab = 'Customers' | 'Prospect';
type SubFilterType = 'All' | 'Direct' | 'Indirect';

interface CustomersScreenProps {
  onSelectCustomer?: (customer: Customer) => void;
  onNavigateTab?: (tab: NavTab) => void;
  activeNavTab?: NavTab;
  onCustomerCall?: (customer: Customer) => void;
  onSalesCall?: (customer: Customer) => void;
  checkedInCustomerIds?: string[];
  activeMapCustomer?: Customer | null;
  onCheckInCustomer?: (customer: Customer) => void;
  onCheckOutCustomer?: (customer: Customer) => void;
  onCloseMapCustomer?: () => void;
  cartItemCountsByCustomer?: Record<string, number>;
  onTrigger15MinAlert?: (customer?: Customer) => void;
  checkInStartTimes?: Record<string, number>;
}

/** Placeholder image icon matching design */
function ImagePlaceholderIcon() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#9ca3af"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="18" x="3" y="3" rx="4" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  );
}

interface SwipeableCustomerCardProps {
  customer: Customer;
  disabled?: boolean;
  isSwiped: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  onSelect: () => void;
  onVisit: () => void;
  onCustomerCall?: () => void;
  onSalesCall?: () => void;
  cartItemCount?: number;
  isCheckedIn?: boolean;
  checkInStartTime?: number;
  onOpenProfile: () => void;
  onOpenGratisList?: (customer: Customer) => void;
}

function SwipeableCustomerCard({
  customer,
  disabled = false,
  isSwiped,
  onSwipeLeft,
  onSwipeRight,
  onSelect,
  onVisit,
  onCustomerCall,
  onSalesCall,
  cartItemCount = 0,
  isCheckedIn = false,
  checkInStartTime,
  onOpenGratisList,
  onOpenProfile,
}: SwipeableCustomerCardProps) {
  const pointerStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isDraggingRef = useRef(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    const target = e.target as HTMLElement;
    if (target.closest('.customer-swipe-btn')) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    isDraggingRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const deltaX = e.clientX - pointerStartRef.current.x;
    const deltaY = e.clientY - pointerStartRef.current.y;
    if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
      isDraggingRef.current = true;
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const deltaX = e.clientX - pointerStartRef.current.x;
    const deltaY = e.clientY - pointerStartRef.current.y;
    const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY) * 0.6;

    if (Math.abs(deltaX) > 20 && isHorizontal) {
      if (deltaX < 0) {
        onSwipeLeft();
      } else {
        onSwipeRight();
      }
    }
    pointerStartRef.current = null;
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 150);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (disabled) return;
    const target = e.target as HTMLElement;
    if (target.closest('.customer-swipe-btn')) return;
    pointerStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
    };
    isDraggingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!pointerStartRef.current) return;
    const deltaX = e.touches[0].clientX - pointerStartRef.current.x;
    const deltaY = e.touches[0].clientY - pointerStartRef.current.y;
    if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
      isDraggingRef.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!pointerStartRef.current) return;
    const deltaX = e.changedTouches[0].clientX - pointerStartRef.current.x;
    const deltaY = e.changedTouches[0].clientY - pointerStartRef.current.y;
    const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY) * 0.6;

    if (Math.abs(deltaX) > 20 && isHorizontal) {
      if (deltaX < 0) {
        onSwipeLeft();
      } else {
        onSwipeRight();
      }
    }
    pointerStartRef.current = null;
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 150);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (disabled) return;
    if (isDraggingRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (isSwiped) {
      onSwipeRight();
    } else {
      onSelect();
    }
  };

  return (
    <div
      className={`customer-swipe-row-container ${isSwiped ? 'is-swiped' : ''} ${disabled ? 'is-disabled' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerStartRef.current = null;
        isDraggingRef.current = false;
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <article
        className={`customer-card-item ${isSwiped ? 'is-swiped-left' : ''} ${disabled ? 'is-disabled' : ''}`}
        onClick={handleCardClick}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ') {
            if (isSwiped) onSwipeRight();
            else onSelect();
          }
        }}
        aria-disabled={disabled}
        aria-label={`Customer ${customer.name}, code ${customer.code}${disabled ? ', unavailable' : ''}${cartItemCount > 0 ? `, ${formatQuantity(cartItemCount)} items in cart` : ''}`}
      >
        {/* Top-Right Action Badges (Gratis promo & Cart count) */}
        {(customer.isGratisEligible || cartItemCount > 0) && (
          <div className="customer-top-right-actions">
            {customer.isGratisEligible && (
              <button
                type="button"
                className="customer-gratis-badge"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onOpenGratisList) onOpenGratisList(customer);
                }}
                title={`View Gratis list for ${customer.name}`}
                aria-label={`View Gratis list for ${customer.name}`}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="customer-gratis-icon"
                  aria-hidden="true"
                >
                  <polyline points="20 12 20 22 4 22 4 12" />
                  <rect x="2" y="7" width="20" height="5" />
                  <line x1="12" y1="22" x2="12" y2="7" />
                  <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                  <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                </svg>
                <span>Gratis</span>
              </button>
            )}
            {cartItemCount > 0 && (
              <div className="customer-cart-badge" aria-label={`${formatQuantity(cartItemCount)} items in cart`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="9" cy="20" r="1" />
                  <circle cx="18" cy="20" r="1" />
                  <path d="M3 3h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6" />
                </svg>
                <span>{formatQuantity(cartItemCount)}</span>
              </div>
            )}
          </div>
        )}

        {/* Left Image Placeholder */}
        <button
          type="button"
          className="customer-avatar-box customer-swipe-btn customer-profile-button"
          aria-label={`View details for ${customer.name}`}
          disabled={disabled}
          onClick={(event) => { event.stopPropagation(); onOpenProfile(); }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {customer.image ? (
            <img src={customer.image} alt={customer.name} className="customer-avatar-img" />
          ) : (
            <div className="customer-avatar-placeholder">
              <ImagePlaceholderIcon />
            </div>
          )}
        </button>

        {/* Right Details */}
        <div className="customer-card-details">
          <div className="customer-names-block">
            <div className="customer-khmer-name">{customer.khmerName}</div>
            <div className="customer-title-timer-row">
              <h2 className="customer-latin-name">{customer.name}</h2>
              {isCheckedIn && checkInStartTime && (
                <VisitLiveTimer
                  startTime={checkInStartTime}
                  variant="compact"
                  showLimit={false}
                />
              )}
            </div>
          </div>

          <div className="customer-meta-row">
            {/* Document / SKU Code */}
            <div className="customer-code-meta">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6b7280"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="meta-svg-icon"
              >
                <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                <path d="M10 9H8" />
                <path d="M16 13H8" />
                <path d="M16 17H8" />
              </svg>
              <span>{customer.code}</span>
            </div>

            {/* Phone & Telegram Action Buttons */}
            {customer.phone && (
              <div className="customer-contact-buttons-row">
                {/* Phone Call Button */}
                <a
                  href={`tel:${customer.phone.replace(/\s+/g, '')}`}
                  className="customer-phone-action-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  title={`Call ${customer.phone}`}
                  aria-label={`Call ${customer.name} at ${customer.phone}`}
                >
                  <div className="contact-btn-icon-wrap is-phone">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <span className="contact-phone-text">{customer.phone}</span>
                </a>

                {/* Telegram Button */}
                <a
                  href={`https://t.me/+${customer.phone.replace(/\D/g, '').startsWith('0') ? `855${customer.phone.replace(/\D/g, '').slice(1)}` : customer.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="customer-telegram-action-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  title={`Open Telegram with ${customer.name}`}
                  aria-label={`Open Telegram with ${customer.name}`}
                >
                  <div className="contact-btn-icon-wrap is-telegram">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" fill="#0284c7" fillOpacity="0.25" />
                    </svg>
                  </div>
                  <span className="contact-telegram-text">Telegram</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Swipe Actions Panel: Customer Call, Sales Call, Visit */}
      <div className={`customer-swipe-action-panel ${isSwiped ? 'is-visible' : ''}`}>
        {/* Customer Call Button */}
        <button
          type="button"
          className="customer-swipe-btn is-customer-call"
          onClick={(e) => {
            e.stopPropagation();
            if (onCustomerCall) onCustomerCall();
          }}
          aria-label={`Customer Call ${customer.name}`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            <path d="M22 2l-6 6" />
            <path d="M16 2v6h6" />
          </svg>
          <span className="customer-swipe-btn-label">Customer<br />Call</span>
        </button>

        {/* Sales Call Button */}
        <button
          type="button"
          className="customer-swipe-btn is-sales-call"
          onClick={(e) => {
            e.stopPropagation();
            if (onSalesCall) onSalesCall();
          }}
          aria-label={`Sales Call ${customer.name}`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            <path d="M16 8l6-6" />
            <path d="M16 2h6v6" />
          </svg>
          <span className="customer-swipe-btn-label">Sales<br />Call</span>
        </button>

        {/* Visit Button */}
        <button
          type="button"
          className="customer-swipe-btn is-visit"
          onClick={(e) => {
            e.stopPropagation();
            onVisit();
          }}
          aria-label={`Visit ${customer.name}`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span className="customer-swipe-btn-label">Visit</span>
        </button>
      </div>
    </div>
  );
}

interface GratisFloatBottomSheetProps {
  customer: Customer;
  onClose: () => void;
}

function GratisFloatBottomSheet({ customer, onClose }: GratisFloatBottomSheetProps) {
  const items: GratisItem[] =
    customer.gratisItems && customer.gratisItems.length > 0
      ? customer.gratisItems
      : DEFAULT_GRATIS_ITEMS;

  return (
    <div
      className="gratis-bottom-sheet-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Gratis promotions for ${customer.name}`}
    >
      <div className="gratis-float-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Top Drag Handle */}
        <div className="gratis-sheet-handle" />

        {/* Header */}
        <div className="gratis-sheet-header">
          <div className="gratis-header-left">
            <div className="gratis-header-icon-box" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 12 20 22 4 22 4 12" />
                <rect x="2" y="7" width="20" height="5" />
                <line x1="12" y1="22" x2="12" y2="7" />
                <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
              </svg>
            </div>
            <div className="gratis-header-text">
              <h2 className="gratis-sheet-title">Gratis List</h2>
              <p className="gratis-sheet-subtitle">
                {customer.name} ({customer.code})
              </p>
            </div>
          </div>

          <div className="gratis-header-right">
            <button
              type="button"
              className="gratis-sheet-close-btn"
              onClick={onClose}
              aria-label="Close Gratis details"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Customer Information Banner Above Gratis List */}
        <div className="gratis-customer-banner">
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
            <div className="gratis-customer-name-row">
              <span className="gratis-customer-name">{customer.name}</span>
              {customer.khmerName && (
                <span className="gratis-customer-khmer">({customer.khmerName})</span>
              )}
            </div>
          </div>
          <div className="gratis-customer-code-badge">{customer.code}</div>
        </div>

        {/* Items Scrollable List (View Only matching Cart Gratis style) */}
        <div className="gratis-items-scroll-list">
          {items.map((item) => (
            <article className="gratis-promotion-card is-view-only" key={item.id}>
              <div className="gratis-promotion-info">
                <p className="gratis-remark-line">
                  {item.programName || 'ផលតិផលលើកទឹកចិត្តការលក់ប្រចាំខែ 1,0,3 ឆ្នាំ 2026'}
                </p>
                <div className="gratis-item-row">
                  <span className="gratis-item-title">{item.productName}</span>
                  <span className="gratis-item-qty">
                    +{item.quantity} {item.unit}
                  </span>
                  <TransactionTypeTag code={item.schemeType || 'TDI'} />
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Footer Action (View Only - Close Button) */}
        <div className="gratis-sheet-footer">
          <button
            type="button"
            className="gratis-footer-close-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomersScreen({
  onSelectCustomer,
  onNavigateTab,
  activeNavTab = 'Customer',
  onCustomerCall,
  onSalesCall,
  checkedInCustomerIds = [],
  activeMapCustomer = null,
  onCheckInCustomer,
  onCheckOutCustomer,
  onCloseMapCustomer,
  cartItemCountsByCustomer = {},
  onTrigger15MinAlert,
  checkInStartTimes = {},
}: CustomersScreenProps) {
  const [sharedCustomers, setSharedCustomers] = useState<Customer[]>(initialCustomers);
  useEffect(() => {
    let active = true;
    const reload = async () => {
      try {
        const data = await customerRequest<{ customers: Customer[] }>('customers', 'GET', undefined, 'se');
        if (active) setSharedCustomers(initialCustomers.map(c => mergeSyncedCustomer(c, data.customers.find(updated => updated.id === c.id))));
      } catch { /* Profile editor displays connection errors; keep the discovery list available. */ }
    };
    void reload();
    const timer = window.setInterval(() => { void reload(); }, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const [prospectAttachments, setProspectAttachments] = useState<Record<string, ProspectAttachment[]>>({});
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [primaryTab, setPrimaryTab] = useState<PrimaryFilterTab>('Customers');
  const [subFilter, setSubFilter] = useState<SubFilterType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [discoveryView, setDiscoveryView] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [locationFilter, setLocationFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [communeFilter, setCommuneFilter] = useState('');
  const [radius, setRadius] = useState('');
  const [nearbyRadius, setNearbyRadius] = useState(5000);
  const [nearbyCenter, setNearbyCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [swipedCustomerId, setSwipedCustomerId] = useState<string | null>(null);
  const [visitCustomer, setVisitCustomer] = useState<Customer | null>(null);
  const [activeMapVisitCustomer, setActiveMapVisitCustomer] = useState<Customer | null>(activeMapCustomer);
  const [activeGratisCustomer, setActiveGratisCustomer] = useState<Customer | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setActiveMapVisitCustomer(activeMapCustomer);
  }, [activeMapCustomer]);

  async function filterNearby(value: string) {
    if (!value) { setRadius(''); setNearbyCenter(null); return; }
    if (!navigator.geolocation) { notify('Location is unavailable in this browser.'); return; }
    try {
      const { coords } = await getCurrentLocation(navigator.geolocation);
      setNearbyRadius(Number(value));
      setNearbyCenter({ lat: coords.latitude, lng: coords.longitude });
      setRadius(value);
    } catch { notify('Allow location access to find nearby customers, then try again.'); }
  }

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }

  const tabCustomers = useMemo(
    () => sharedCustomers.filter((customer) => Boolean(customer.isProspect) === (primaryTab === 'Prospect')),
    [primaryTab, sharedCustomers],
  );
  const locationOptions = tabCustomers.flatMap((customer) => customer.shippingAddresses?.length ? customer.shippingAddresses.map((address) => ({ province: address.province || customer.province || customer.region, area: address.area || customer.area, commune: address.commune || customer.commune })) : [{ province: customer.province || customer.region, area: customer.area, commune: customer.commune }]);
  const allCount = tabCustomers.length;
  const directCount = tabCustomers.filter((customer) => customer.type === 'Direct').length;
  const indirectCount = tabCustomers.filter((customer) => customer.type === 'Indirect').length;

  const filteredCustomerLocations = useMemo(() => {
    const distance = (c: Customer) => {
      if (!nearbyCenter) return c.distanceMeters ?? Infinity;
      if (!c.coordinates) return Infinity;
      const rad = (n: number) => n * Math.PI / 180;
      const a = Math.sin(rad(c.coordinates.lat - nearbyCenter.lat) / 2) ** 2 + Math.cos(rad(nearbyCenter.lat)) * Math.cos(rad(c.coordinates.lat)) * Math.sin(rad(c.coordinates.lng - nearbyCenter.lng) / 2) ** 2;
      return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
    };
    return tabCustomers.flatMap((customer) => {
      const addresses = customer.shippingAddresses?.length ? customer.shippingAddresses : [null];
      const matches = addresses.map((address) => address ? { ...customer, address: address.address, province: address.province || customer.province, area: address.area || customer.area, commune: address.commune || customer.commune, coordinates: address.coordinates || customer.coordinates, distanceMeters: address.distanceMeters ?? customer.distanceMeters, selectedShippingAddress: address } : customer).filter((c) =>
        (!locationFilter || (c.province || c.region) === locationFilter) && (!areaFilter || c.area === areaFilter) && (!communeFilter || c.commune === communeFilter) && (nearbyCenter ? distance(c) <= nearbyRadius : !radius || distance(c) <= Number(radius))
      );
      matches.sort((a, b) => distance(a) - distance(b));
      return matches;
    }).filter((c) => {
      // Sub filter
      if (subFilter !== 'All' && c.type !== subFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.khmerName.includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.phone.includes(q) || (c.address || '').toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => radius || nearbyCenter ? distance(a) - distance(b) : 0);
  }, [tabCustomers, subFilter, searchQuery, locationFilter, areaFilter, communeFilter, radius, nearbyCenter, nearbyRadius]);

  const filteredCustomers = useMemo(() => filteredCustomerLocations.filter((customer, index, all) => all.findIndex((entry) => entry.id === customer.id) === index), [filteredCustomerLocations]);

  if (detailCustomer) {
    return <ProspectDetailScreen customer={detailCustomer} onBack={() => setDetailCustomer(null)} attachments={prospectAttachments[detailCustomer.id] || []} onAttachmentsChange={(attachments) => setProspectAttachments((current) => ({ ...current, [detailCustomer.id]: attachments }))} />;
  }

  if (activeMapVisitCustomer) {
    const isCheckedIn = checkedInCustomerIds.includes(activeMapVisitCustomer.id);
    const customerCartCount = cartItemCountsByCustomer?.[activeMapVisitCustomer.id] ?? 0;
    const hasCartItems = customerCartCount > 0;
    const checkInStartTime = checkInStartTimes[activeMapVisitCustomer.id];

    return (
      <CustomerVisitMapScreen
        customer={activeMapVisitCustomer}
        isCheckedIn={isCheckedIn}
        cartItemCount={customerCartCount}
        hasCartItems={hasCartItems}
        checkInStartTime={checkInStartTime}
        onTrigger15MinAlert={() => {
          if (onTrigger15MinAlert) {
            onTrigger15MinAlert(activeMapVisitCustomer);
          }
        }}
        onBack={() => {
          setActiveMapVisitCustomer(null);
          setVisitCustomer(null);
          setSwipedCustomerId(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
        }}
        onGoToCustomer={() => {
          setActiveMapVisitCustomer(null);
          setVisitCustomer(null);
          setSwipedCustomerId(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
        }}
        onGoToOrder={(cust) => {
          setActiveMapVisitCustomer(null);
          setVisitCustomer(null);
          setSwipedCustomerId(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
          if (onSelectCustomer) {
            onSelectCustomer(cust);
          }
        }}
        onCheckIn={(cust) => {
          if (onCheckInCustomer) {
            onCheckInCustomer(cust);
          } else if (onSelectCustomer) {
            onSelectCustomer(cust);
          } else {
            notify(`Checked in at ${cust.name}`);
          }
        }}
        onCheckOut={(cust) => {
          setActiveMapVisitCustomer(null);
          setVisitCustomer(null);
          setSwipedCustomerId(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
          if (onCheckOutCustomer) {
            onCheckOutCustomer(cust);
          } else {
            notify(`Checked out from ${cust.name}`);
          }
        }}
        onViewOutletDetail={(cust) => {
          setActiveMapVisitCustomer(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
          if (onSelectCustomer) {
            onSelectCustomer(cust);
          }
        }}
        onCustomerCall={(cust) => {
          setActiveMapVisitCustomer(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
          if (onCustomerCall) {
            onCustomerCall(cust);
          } else if (onSelectCustomer) {
            onSelectCustomer(cust);
          }
        }}
        onSalesCall={(cust) => {
          setActiveMapVisitCustomer(null);
          if (onCloseMapCustomer) onCloseMapCustomer();
          if (onSalesCall) {
            onSalesCall(cust);
          } else if (onSelectCustomer) {
            onSelectCustomer(cust);
          }
        }}
      />
    );
  }

  return (
    <div className="customers-screen-container" role="region" aria-label="Customers list screen">
      {/* Top Header Section */}
      <header className="customers-app-header">
        {/* Device Status Bar */}
        <DeviceStatusBar time="3:09" />

        {/* Title Bar with STAGING badge & Action buttons */}
        <div className="customers-top-bar">
          <div className="customers-title-left">
            <h1 className="customers-main-title">Customers</h1>
            <span className="staging-pill-badge">STAGING</span>
          </div>

          <div className="customers-top-actions">
            <button
              type="button"
              className="customers-icon-btn"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              aria-label="Search customers"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#18181b"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <button
              type="button"
              className="customers-icon-btn se-header-filter"
              onClick={() => setFiltersOpen(!filtersOpen)}
              aria-label="Filter customers"
              title="Filter customers"
              aria-expanded={filtersOpen}
              aria-controls="se-customer-filters"
              data-active={Boolean(locationFilter || areaFilter || communeFilter || radius)}
            >
              <SlidersHorizontal size={22} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Search input if toggled */}
        {isSearchOpen && (
          <div className="customers-search-input-wrap">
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
              className="customers-search-field"
              placeholder="Search name, code, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* Primary Segmented Tab Switcher (Customers | Prospect) */}
        <div className="customers-segmented-tab-container">
          <div className="customers-segmented-tab-track">
            <button
              type="button"
              className={`segmented-tab-btn ${primaryTab === 'Customers' ? 'is-active' : ''}`}
              onClick={() => {
                setPrimaryTab('Customers');
                setSwipedCustomerId(null);
              }}
            >
              Customers
            </button>
            <button
              type="button"
              className={`segmented-tab-btn ${primaryTab === 'Prospect' ? 'is-active' : ''}`}
              onClick={() => {
                setPrimaryTab('Prospect');
                setSwipedCustomerId(null);
              }}
            >
              Prospect
            </button>
          </div>
        </div>

        {/* Counts for the selected customer or prospect list */}
        <div className="se-customer-type-toolbar">
        <div className="customers-sub-chips-row">
          <button
            type="button"
            className={`customer-sub-chip ${subFilter === 'All' ? 'is-active' : ''}`}
            onClick={() => setSubFilter('All')}
          >
            All<span className="chip-count">({allCount})</span>
          </button>

          <button
            type="button"
            className={`customer-sub-chip ${subFilter === 'Direct' ? 'is-active' : ''}`}
            onClick={() => setSubFilter('Direct')}
          >
            Direct<span className="chip-count">({directCount})</span>
          </button>

          <button
            type="button"
            className={`customer-sub-chip ${subFilter === 'Indirect' ? 'is-active' : ''}`}
            onClick={() => setSubFilter('Indirect')}
          >
            Indirect<span className="chip-count">({indirectCount})</span>
          </button>
        </div>
          <div className="se-view-toggle" role="group" aria-label="Customer view">
            <button type="button" aria-label="List view" title="List view" aria-pressed={discoveryView === 'list'} onClick={() => setDiscoveryView('list')}><List size={16} aria-hidden="true" /></button>
            <button type="button" aria-label="Map view" title="Map view" aria-pressed={discoveryView === 'map'} onClick={() => setDiscoveryView('map')}><Map size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </header>

      {filtersOpen && <dialog
        className="se-filter-sheet"
        aria-labelledby="se-filter-title"
        onCancel={() => setFiltersOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) setFiltersOpen(false); }}
        ref={(node) => {
          if (!node) return;
          const parent = node.closest('.customers-screen-container');
          const position = () => {
            const bounds = parent?.getBoundingClientRect();
            if (bounds) { node.style.left = `${bounds.left}px`; node.style.width = `${bounds.width}px`; node.style.bottom = `${Math.max(0, window.innerHeight - bounds.bottom)}px`; node.style.maxHeight = `${bounds.height * 0.88}px`; }
          };
          position();
          if (!node.open) node.showModal();
          const observer = new ResizeObserver(position);
          if (parent) observer.observe(parent);
          window.addEventListener('resize', position);
          return () => { observer.disconnect(); window.removeEventListener('resize', position); };
        }}
      >
        <div className="se-filter-sheet-content">
        <span className="se-filter-sheet-handle" aria-hidden="true" />
        <header><h2 id="se-filter-title">Filter customers</h2><button type="button" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><X size={20} /></button></header>
        <div id="se-customer-filters" className="se-discovery-filters">
        <label>Province / city<select value={locationFilter} onChange={(e) => { setLocationFilter(e.target.value); setAreaFilter(''); setCommuneFilter(''); }}><option value="">All locations</option>{[...new Set(locationOptions.map((c) => c.province).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b)).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Area / district<select value={areaFilter} onChange={(e) => { setAreaFilter(e.target.value); setCommuneFilter(''); }}><option value="">All areas</option>{[...new Set(locationOptions.filter((c) => !locationFilter || c.province === locationFilter).map((c) => c.area).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b)).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Commune / sangkat<select value={communeFilter} onChange={(e) => setCommuneFilter(e.target.value)}><option value="">All communes</option>{[...new Set(locationOptions.filter((c) => (!locationFilter || c.province === locationFilter) && (!areaFilter || c.area === areaFilter)).map((c) => c.commune).filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b)).map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Nearby<select value={radius} onChange={(e) => { void filterNearby(e.target.value); }}><option value="">Any distance</option><option value="500">Within 500 m</option><option value="1000">Within 1 km</option><option value="5000">Within 5 km</option><option value="10000">Within 10 km</option></select></label>
        </div>
        <footer><button type="button" className="se-clear-filters" onClick={() => { setLocationFilter(''); setAreaFilter(''); setCommuneFilter(''); setRadius(''); setNearbyCenter(null); }}>Clear filters</button><button type="button" className="shop-primary" onClick={() => setFiltersOpen(false)}>Done</button></footer>
        </div>
      </dialog>}
      {/* Scrollable Customer Cards List */}
      <div className={`customers-list-scroll-body ${discoveryView === 'map' ? 'se-map-full-body' : ''}`}>
        {discoveryView === 'map' && <CustomerDiscoveryMap customers={filteredCustomerLocations} onSelect={setActiveMapVisitCustomer} nearbyActive={Boolean(nearbyCenter)} nearbyRadius={nearbyRadius} nearbyCenter={nearbyCenter} onRadiusChange={setNearbyRadius} onNearby={(point) => { setNearbyCenter(point); setRadius(''); }} onClearNearby={() => setNearbyCenter(null)} />}
        {filteredCustomers.length === 0 && discoveryView === 'list' ? (
          <div className="customers-empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No customers found</div>
            <div className="empty-state-desc">Try changing your search or filter selection.</div>
          </div>
        ) : (
          discoveryView === 'list' && filteredCustomers.map((cust) => (
            <SwipeableCustomerCard
              key={cust.id}
              customer={cust}
              isSwiped={swipedCustomerId === cust.id}
              onSwipeLeft={() => setSwipedCustomerId(cust.id)}
              onSwipeRight={() => setSwipedCustomerId(null)}
              onSelect={() => {
                setSwipedCustomerId(null);
                setDetailCustomer(cust);
              }}
              onVisit={() => {
                setSwipedCustomerId(null);
                if (cust.shippingAddresses && cust.shippingAddresses.length > 1) {
                  setVisitCustomer(cust);
                } else {
                  const defaultAddr =
                    cust.selectedShippingAddress || cust.shippingAddresses?.find((a) => a.isDefault) ||
                    cust.shippingAddresses?.[0];
                  setActiveMapVisitCustomer({
                    ...cust,
                    selectedShippingAddress: defaultAddr,
                    address: defaultAddr?.address || cust.address,
                  });
                }
              }}
              onCustomerCall={() => {
                if (onCustomerCall) {
                  onCustomerCall(cust);
                } else if (onSelectCustomer) {
                  onSelectCustomer(cust);
                } else {
                  notify(`Customer Call: ${cust.name}`);
                }
              }}
              onSalesCall={() => {
                if (onSalesCall) {
                  onSalesCall(cust);
                } else if (onSelectCustomer) {
                  onSelectCustomer(cust);
                } else {
                  notify(`Sales Call: ${cust.name}`);
                }
              }}
              cartItemCount={cartItemCountsByCustomer[cust.id] ?? 0}
              isCheckedIn={checkedInCustomerIds.includes(cust.id)}
              checkInStartTime={checkInStartTimes[cust.id]}
              onOpenProfile={() => { setSwipedCustomerId(null); setDetailCustomer(cust); }}
              onOpenGratisList={(customer) => setActiveGratisCustomer(customer)}
            />
          ))
        )}
        {discoveryView === 'list' && <a href="/assets/customer-shop-credits.html" target="_blank" rel="noreferrer" style={{ display: 'block', textAlign: 'center', fontSize: 11, color: '#6b7280', padding: '12px' }}>Shop photo credits</a>}
      </div>

      {/* Floating Action Button (FAB) */}
      <button
        type="button"
        className="customer-fab-btn"
        onClick={() => notify('Add New Customer opened')}
        aria-label="Add new customer"
        title="Add Customer"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <line x1="19" y1="8" x2="19" y2="14" />
          <line x1="22" y1="11" x2="16" y2="11" />
        </svg>
      </button>

      {/* Bottom Navigation Bar */}
      <BottomNavigation
        activeNavTab={activeNavTab}
        onNavigateTab={onNavigateTab}
        notify={notify}
      />

      {/* Shipping Address Bottom Sheet for Visit */}
      {visitCustomer && (
        <div
          className="customer-bottom-sheet-backdrop"
          onClick={() => setVisitCustomer(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Choose Shipping Address for Visit"
        >
          <div
            className="customer-bottom-sheet-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="bottom-sheet-handle" />

            {/* Shipping Address Card List */}
            <div className="shipping-address-list">
              {(visitCustomer.shippingAddresses && visitCustomer.shippingAddresses.length > 0
                ? visitCustomer.shippingAddresses
                : [
                    {
                      id: 'addr-default',
                      address:
                        visitCustomer.address ||
                        'In front of Khmer Soviet Friendship Hospital, Chamraeun Phal, Boeng Tumpun 1, Mean Chey, Phnom Penh',
                      isDefault: true,
                    },
                  ]
              ).map((addr, idx) => (
                <div
                  key={addr.id || idx}
                  className="shipping-address-card"
                  onClick={() => {
                    const cust = {
                      ...visitCustomer,
                      selectedShippingAddress: addr,
                      address: addr.address,
                      distanceMeters: addr.distanceMeters ?? visitCustomer.distanceMeters,
                    };
                    setVisitCustomer(null);
                    setActiveMapVisitCustomer(cust);
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className="shipping-address-left">
                    <div className="shipping-map-icon">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#B49A00"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                        <line x1="9" y1="3" x2="9" y2="18" />
                        <line x1="15" y1="6" x2="15" y2="21" />
                      </svg>
                    </div>
                    <div className="shipping-address-text-group">
                      <div className="shipping-address-title-row">
                        <h3 className="shipping-customer-name">
                          {visitCustomer.name} {addr.isDefault ? '(Default)' : `#${idx + 1}`}
                        </h3>
                        {addr.distanceMeters !== undefined && (
                          <span
                            className={`shipping-dist-badge ${
                              addr.distanceMeters <= 30 ? 'is-in-range' : 'is-out-range'
                            }`}
                          >
                            {addr.distanceMeters >= 1000
                              ? `${(addr.distanceMeters / 1000).toFixed(2)} km`
                              : `${addr.distanceMeters} m`}{' '}
                            • {addr.distanceMeters <= 30 ? '≤30m' : '>30m'}
                          </span>
                        )}
                      </div>
                      <p className="shipping-customer-address">{addr.address}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="shipping-badge-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      const cust = {
                        ...visitCustomer,
                        selectedShippingAddress: addr,
                        address: addr.address,
                        distanceMeters: addr.distanceMeters ?? visitCustomer.distanceMeters,
                      };
                      setVisitCustomer(null);
                      setActiveMapVisitCustomer(cust);
                    }}
                    aria-label={`Confirm shipping address #${idx + 1} for ${visitCustomer.name}`}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                      <path d="M15 18H9" />
                      <path d="M19 18h2a1 1 0 0 0 1-1v-5l-3-4h-4" />
                      <circle cx="7" cy="18" r="2" />
                      <circle cx="17" cy="18" r="2" />
                    </svg>
                    <span>Shipping</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Sheet for Gratis Promotion List */}
      {activeGratisCustomer && (
        <GratisFloatBottomSheet
          customer={activeGratisCustomer}
          onClose={() => setActiveGratisCustomer(null)}
        />
      )}

      {toast && (
        <div className="toast-message" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
