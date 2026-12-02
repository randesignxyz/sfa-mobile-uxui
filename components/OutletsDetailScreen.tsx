'use client';

import React, { useState } from 'react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { NavTab } from './BottomNavigation';

export type OutletCategoryFilter = 'All' | 'C' | 'L' | 'P';

export interface MonthlySalesItem {
  month: string;
  code: string;
  amount: number;
}

export interface OutletMapPin {
  id: string;
  x: number;
  y: number;
  category: 'C' | 'L' | 'P';
  status: 'Actual' | 'Miss' | 'Planned';
  name: string;
  code: string;
  statusText: 'Active' | 'Inactive';
  lastVisited: string;
  nextVisit: string;
  lastOrder: string;
  subSection: string;
  salesPerson: string;
  contract: string;
  tdi: number;
  targetCaseCurrent: number;
  targetCaseTotal: number;
  achievePct: number;
  monthlySales: MonthlySalesItem[];
}

// Helper to generate the exact outlet pins matching category breakdown (C: 10, L: 10, P: 25 = 45 pins)
function generateOutletPins(): OutletMapPin[] {
  const storeNames = [
    'Bayon Super Market',
    'Aeon Sen Sok',
    'Central Market Mart',
    'Super Duper Mart',
    'Makro Chroy Changvar',
    'Chip Mong Noro Mall',
    'Lucky Supermarket Sihanouk',
    'Kiwi Mart BKK1',
    'Circle K Riverside',
    'FairPlus Toul Tompoung',
    'Angkor Market TTP',
    'Tela Mart Russian Blvd',
    'Total Bonjour St 271',
    'Caltex Star Mart Mao Tse Toung',
    'Phsar Chas Mart',
    'Pochentong Minimart',
    'Takhmao Super Store',
    'Phnom Penh Mart 51',
    'Boeung Keng Kang Mart',
    'Vanda Store',
    'Olympic Mart',
    'Tuol Kork Groceries',
    'Chbar Ampov Mart',
    'Russey Keo Store',
    'Sen Sok Fresh Mart',
  ];
  const salesReps = ['Dy Vannak', 'Sok Mean', 'Kim Heng', 'Meng Horn', 'Veasna Seng', 'Sokchea Pov', 'Chantha Lim'];
  const sections = ['A01', 'A02', 'A03', 'B01', 'B02', 'C01', 'C02', 'D01'];

  const pins: OutletMapPin[] = [];

  // 1. Primary Bayon Super Market (id: pin-6)
  pins.push({
    id: 'pin-6',
    x: 180,
    y: 190,
    category: 'L',
    status: 'Actual',
    name: 'Bayon Super Market',
    code: 'C0001234',
    statusText: 'Active',
    lastVisited: '12-Jul-26',
    nextVisit: '19-Aug-26',
    lastOrder: '12-Jul-26',
    subSection: 'A01',
    salesPerson: 'Dy Vannak',
    contract: 'Exclusive',
    tdi: 2500,
    targetCaseCurrent: 1750,
    targetCaseTotal: 3500,
    achievePct: 50,
    monthlySales: [
      { month: 'Feb', code: '26', amount: 2600 },
      { month: 'Mar', code: '62', amount: 6200 },
      { month: 'Apr', code: '76', amount: 7600 },
      { month: 'May', code: '23', amount: 2300 },
      { month: 'Jun', code: '40', amount: 4000 },
      { month: 'Jul', code: '65', amount: 6500 },
    ],
  });

  // Generate C: 10 (pins 1..10), L: 10 (pin-6 + 9 pins = 11..19), P: 25 (pins 20..44)
  const categoryPlan: Array<{ category: 'C' | 'L' | 'P'; count: number }> = [
    { category: 'C', count: 10 },
    { category: 'L', count: 9 }, // since pin-6 is already 1 L
    { category: 'P', count: 25 },
  ];

  let pinCounter = 1;
  for (const group of categoryPlan) {
    for (let c = 0; c < group.count; c++) {
      const idx = pinCounter;
      const seedX = Math.abs((Math.sin(idx * 14.898 + 43.123) * 38472.19) % 1);
      const seedY = Math.abs((Math.cos(idx * 7.123 + 61.876) * 19283.45) % 1);

      const x = Math.round(30 + seedX * (330 - 30));
      const y = Math.round(42 + seedY * (570 - 42));

      const nameIdx = (idx - 1) % storeNames.length;
      const repIdx = (idx - 1) % salesReps.length;
      const secIdx = (idx - 1) % sections.length;
      const storeName = `${storeNames[nameIdx]} (${group.category}-${c + 1})`;
      const codeNum = (2000 + idx).toString().padStart(7, '0');

      const status: 'Actual' | 'Miss' | 'Planned' = idx % 3 === 0 ? 'Actual' : idx % 5 === 0 ? 'Miss' : 'Planned';
      const tdi = 1600 + Math.round(seedX * 2800);
      const targetCaseTotal = 2200 + Math.round(seedY * 2600);
      const achievePct = status === 'Actual' ? Math.round(55 + seedX * 40) : Math.round(25 + seedX * 30);
      const targetCaseCurrent = Math.round((targetCaseTotal * achievePct) / 100);

      pins.push({
        id: `pin-out-${idx}`,
        x,
        y,
        category: group.category,
        status,
        name: storeName,
        code: `${group.category}${codeNum}`,
        statusText: 'Active',
        lastVisited: `${Math.floor(1 + seedX * 28)}-Jul-26`,
        nextVisit: `${Math.floor(1 + seedY * 28)}-Aug-26`,
        lastOrder: `${Math.floor(1 + seedX * 28)}-Jul-26`,
        subSection: sections[secIdx],
        salesPerson: salesReps[repIdx],
        contract: idx % 2 === 0 ? 'Exclusive' : 'Standard',
        tdi,
        targetCaseCurrent,
        targetCaseTotal,
        achievePct,
        monthlySales: [
          { month: 'Feb', code: '26', amount: 1600 + Math.round(seedX * 1800) },
          { month: 'Mar', code: '62', amount: 2400 + Math.round(seedY * 2200) },
          { month: 'Apr', code: '76', amount: 3100 + Math.round(seedX * 2500) },
          { month: 'May', code: '23', amount: 2200 + Math.round(seedY * 1900) },
          { month: 'Jun', code: '40', amount: 2900 + Math.round(seedX * 2100) },
          { month: 'Jul', code: '65', amount: 3400 + Math.round(seedY * 2600) },
        ],
      });

      pinCounter++;
    }
  }

  return pins;
}

// Exactly matches pins & the user's Bayon Super Market screenshot
const FIGMA_OUTLET_PINS: OutletMapPin[] = generateOutletPins();

// Crisp Angkor Wat / Bayon Pagoda Silhouette Emblem
function BayonBrandLogo() {
  return (
    <div className="outlet-sheet-brand-logo" aria-hidden="true">
      <svg width="24" height="20" viewBox="0 0 32 26" fill="none">
        <path
          d="M16 1L18 6H22L20 9L25 14H19V20H13V14H7L12 9L10 6H14L16 1Z"
          fill="#c5221f"
        />
        <path
          d="M6 10L8 14H4L6 10ZM26 10L28 14H24L26 10Z"
          fill="#c5221f"
        />
        <rect x="2" y="21" width="28" height="2.5" rx="0.5" fill="#c5221f" />
      </svg>
      <span
        style={{
          fontSize: '5.5px',
          fontWeight: 800,
          color: '#c5221f',
          lineHeight: 1,
          marginTop: '2px',
          letterSpacing: '-0.2px',
        }}
      >
        BAYON
      </span>
    </div>
  );
}

export interface OutletsDetailScreenProps {
  onBack: () => void;
  onNavigateTab?: (tab: NavTab) => void;
  activeNavTab?: NavTab;
  notify?: (message: string) => void;
  period?: 'DTD' | 'MTD' | 'QTD' | 'YTD';
}

export function OutletsDetailScreen({
  onBack,
  notify,
  period = 'DTD',
}: OutletsDetailScreenProps) {
  const [activeCategory, setActiveCategory] = useState<OutletCategoryFilter>('All');
  // Default to pin-6 (Bayon Super Market) so user sees the exact bottom sheet on entry or click
  const [selectedPinId, setSelectedPinId] = useState<string | null>('pin-6');

  const selectedOutlet = FIGMA_OUTLET_PINS.find((p) => p.id === selectedPinId) || null;

  const allCount = FIGMA_OUTLET_PINS.length;
  const cCount = FIGMA_OUTLET_PINS.filter((p) => p.category === 'C').length;
  const lCount = FIGMA_OUTLET_PINS.filter((p) => p.category === 'L').length;
  const pCount = FIGMA_OUTLET_PINS.filter((p) => p.category === 'P').length;

  const handleCategoryClick = (category: OutletCategoryFilter) => {
    setActiveCategory(category);
    if (category === 'All') {
      notify?.(`Showing all ${allCount} outlets on map`);
    } else {
      const count = category === 'C' ? cCount : category === 'L' ? lCount : pCount;
      notify?.(`Filtered by Category ${category} (${count} outlets)`);
    }
  };

  const getPinColor = (status: string) => {
    switch (status) {
      case 'Actual':
        return '#1D9C53'; // Green
      case 'Miss':
        return '#E74C3C'; // Red
      case 'Planned':
      default:
        return '#F49D0C'; // Amber / Gold
    }
  };

  const totalSalesAmount =
    selectedOutlet?.monthlySales.reduce((acc, curr) => acc + curr.amount, 0) ?? 29200;

  return (
    <div className="call-rate-detail-container" role="region" aria-label="Outlets Detail">
      {/* Top Header & Filter Bar (Matching user screenshot) */}
      <header className="call-rate-detail-header">
        <DeviceStatusBar time="9:30" showSettingsBtn={false} />

        {/* Top Nav Bar with Gold Arrow */}
        <div className="call-rate-nav-bar">
          <button
            type="button"
            className="call-rate-back-btn"
            onClick={onBack}
            aria-label="Back to Reports"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#B49A00"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <h1 className="call-rate-nav-title">Outlets Detail</h1>

          <div className="call-rate-nav-right-placeholder" />
        </div>

        {/* Summary / Category Filter Card (All: 45, C: 10, L: 10, P: 25) */}
        <div className="call-rate-summary-bar-wrap">
          <div className="call-rate-summary-card">
            {/* All */}
            <button
              type="button"
              className={`outlets-stat-btn ${activeCategory === 'All' ? 'is-active' : ''}`}
              onClick={() => handleCategoryClick('All')}
              aria-label={`Filter All ${allCount}`}
            >
              <span className="outlets-stat-label">All</span>
              <span className="outlets-stat-num">{allCount}</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* C */}
            <button
              type="button"
              className={`outlets-stat-btn ${activeCategory === 'C' ? 'is-active' : ''}`}
              onClick={() => handleCategoryClick('C')}
              aria-label={`Filter Category C ${cCount}`}
            >
              <span className="outlets-stat-label">C</span>
              <span className="outlets-stat-num">{cCount}</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* L */}
            <button
              type="button"
              className={`outlets-stat-btn ${activeCategory === 'L' ? 'is-active' : ''}`}
              onClick={() => handleCategoryClick('L')}
              aria-label={`Filter Category L ${lCount}`}
            >
              <span className="outlets-stat-label">L</span>
              <span className="outlets-stat-num">{lCount}</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* P */}
            <button
              type="button"
              className={`outlets-stat-btn ${activeCategory === 'P' ? 'is-active' : ''}`}
              onClick={() => handleCategoryClick('P')}
              aria-label={`Filter Category P ${pCount}`}
            >
              <span className="outlets-stat-label">P</span>
              <span className="outlets-stat-num">{pCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Full Map View Area */}
      <main className="call-rate-map-canvas-wrap">
        <svg
          className="call-rate-map-vector"
          viewBox="0 0 360 620"
          preserveAspectRatio="xMidYMid slice"
          onClick={() => {
            // Dismiss bottom sheet if tapping on empty map
            if (selectedPinId) {
              setSelectedPinId(null);
            }
          }}
        >
          <defs>
            <filter id="outletPinShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.2" />
            </filter>
          </defs>

          {/* Map Land Background */}
          <rect width="360" height="620" fill="#f6f6f6" />

          {/* Building Blocks / Urban Footprints */}
          <g fill="#eceff1" opacity="0.85">
            <rect x="10" y="70" width="85" height="110" rx="4" />
            <rect x="110" y="50" width="130" height="90" rx="4" />
            <rect x="255" y="60" width="95" height="130" rx="4" />
            <rect x="15" y="230" width="70" height="95" rx="4" />
            <rect x="105" y="190" width="115" height="120" rx="4" />
            <rect x="240" y="220" width="105" height="130" rx="4" />
          </g>

          {/* Road Network Lines (White main streets) */}
          <g stroke="#ffffff" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 370 70 L 190 330 L 140 410 L 50 590" />
            <path d="M -20 130 L 380 380" />
            <path d="M 60 30 L 290 590" />
            <path d="M -20 290 L 380 290" />
          </g>

          {/* Road Center Line Guides */}
          <g stroke="#ffffff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 370 70 L 190 330 L 140 410 L 50 590" />
            <path d="M -20 130 L 380 380" />
            <path d="M 60 30 L 290 590" />
          </g>

          {/* Street Name Typography */}
          <g fill="#9e9e9e" fontSize="9.5" fontFamily="Inter, system-ui, sans-serif" fontWeight="500">
            <text x="18" y="190" transform="rotate(-15 18 190)">Alexanderplatz</text>
            <text x="195" y="290" transform="rotate(54 195 290)">Otto-Braun-Straße</text>
            <text x="125" y="395" transform="rotate(40 125 395)">Dircksenstraße</text>
          </g>

          {/* Interactive Map Pins (Matching User Screenshot: Green pin with golden outer ring when selected) */}
          {FIGMA_OUTLET_PINS.map((pin) => {
            const isMatch = activeCategory === 'All' || pin.category === activeCategory;
            const isSelected = selectedPinId === pin.id;
            const color = getPinColor(pin.status);

            return (
              <g
                key={pin.id}
                className="call-rate-map-pin"
                transform={`translate(${pin.x - 16}, ${pin.y - 38})`}
                filter="url(#outletPinShadow)"
                opacity={isMatch ? 1 : 0.25}
                style={{
                  cursor: 'pointer',
                  transition: 'opacity 200ms ease',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPinId(pin.id);
                  notify?.(pin.name);
                }}
              >
                {/* Golden halo ring matching screenshot when selected */}
                {isSelected && (
                  <circle
                    cx="16"
                    cy="16"
                    r="23"
                    fill="#b49a00"
                    fillOpacity="0.22"
                    stroke="#b49a00"
                    strokeWidth="2.5"
                  />
                )}

                {/* Solid Teardrop Pin Shape */}
                <path
                  d="M16 0C7.16 0 0 7.16 0 16C0 27.5 16 40 16 40C16 40 32 27.5 32 16C32 7.16 24.84 0 16 0Z"
                  fill={color}
                  stroke={isSelected ? '#ffffff' : 'none'}
                  strokeWidth={isSelected ? '2' : '0'}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Bottom Sheet (Matching user screenshot exactly) */}
        {selectedOutlet && (
          <div
            className="outlet-float-sheet"
            role="dialog"
            aria-label={`Outlet details for ${selectedOutlet.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: Brand Logo, Store Name, Code, Active Badge & Close Button */}
            <div className="outlet-sheet-header">
              <div className="outlet-sheet-logo-group">
                <BayonBrandLogo />
                <div>
                  <h2 className="outlet-sheet-title">{selectedOutlet.name}</h2>
                  <p className="outlet-sheet-code">{selectedOutlet.code}</p>
                </div>
              </div>

              <div className="outlet-sheet-actions">
                <span className="outlet-sheet-badge-active">{selectedOutlet.statusText}</span>
                <button
                  type="button"
                  className="outlet-sheet-close-btn"
                  onClick={() => setSelectedPinId(null)}
                  aria-label="Close bottom sheet"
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

            {/* Visit & Order Dates Row (3 Columns) */}
            <div className="outlet-sheet-grid-3">
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">Last Visited</span>
                <span className="outlet-metric-value">{selectedOutlet.lastVisited}</span>
              </div>
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">Next Visit</span>
                <span className="outlet-metric-value">{selectedOutlet.nextVisit}</span>
              </div>
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">Last Order</span>
                <span className="outlet-metric-value">{selectedOutlet.lastOrder}</span>
              </div>
            </div>

            {/* SubSection, SalesPerson, Contract, TDI Row (4 Columns) */}
            <div className="outlet-sheet-grid-4">
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">SubSection</span>
                <span className="outlet-metric-value">{selectedOutlet.subSection}</span>
              </div>
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">SalesPerson</span>
                <span className="outlet-metric-value">{selectedOutlet.salesPerson}</span>
              </div>
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">Contract</span>
                <span className="outlet-metric-value">{selectedOutlet.contract}</span>
              </div>
              <div className="outlet-metric-col">
                <span className="outlet-metric-label">TDI</span>
                <span className="outlet-metric-value">{selectedOutlet.tdi}</span>
              </div>
            </div>

            {/* Target Card */}
            <div className="outlet-target-card">
              <h3 className="outlet-target-header">Target</h3>
              <div className="outlet-target-val-row">
                <span className="outlet-target-unit">Case</span>
                <span className="outlet-target-current">{selectedOutlet.targetCaseCurrent}</span>
                <span className="outlet-target-divider">/</span>
                <span className="outlet-target-total">{selectedOutlet.targetCaseTotal}</span>
              </div>
              <div className="outlet-achieve-row">
                <span className="outlet-achieve-label">Achieve</span>
                <span className="outlet-achieve-pct">{selectedOutlet.achievePct}%</span>
              </div>
              <div className="outlet-progress-track">
                <div
                  className="outlet-progress-bar"
                  style={{ width: `${selectedOutlet.achievePct}%` }}
                />
              </div>
            </div>

            {/* 6 Month Sales Card */}
            <div className="outlet-sales-card">
              <h3 className="outlet-sales-title">6 Month Sales</h3>
              <div className="outlet-sales-list">
                {selectedOutlet.monthlySales.map((item, idx) => (
                  <div key={idx} className="outlet-sales-row">
                    <div className="outlet-sales-month-group">
                      <span className="outlet-sales-month">{item.month}</span>
                      <span className="outlet-sales-code">{item.code}</span>
                    </div>
                    <span className="outlet-sales-amount">{item.amount}</span>
                  </div>
                ))}
              </div>

              <div className="outlet-sales-divider" aria-hidden="true" />

              <div className="outlet-sales-total-row">
                <span className="outlet-sales-total-label">Total</span>
                <span className="outlet-sales-total-val">{totalSalesAmount}</span>
              </div>
            </div>
          </div>
        )}

        {/* Floating iOS Home Indicator */}
        <div className="call-rate-home-indicator-floating" aria-hidden="true">
          <div className="call-rate-home-indicator" />
        </div>
      </main>
    </div>
  );
}

export default OutletsDetailScreen;
