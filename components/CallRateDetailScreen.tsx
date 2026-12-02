'use client';

import React, { useState } from 'react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { NavTab } from './BottomNavigation';

export type CallRateFilter = 'All' | 'Planned' | 'Actual' | 'Miss' | 'Unplaned';

export interface MonthlySalesItem {
  month: string;
  code: string;
  amount: number;
}

export interface MapPinItem {
  id: string;
  x: number;
  y: number;
  status: 'Actual' | 'Miss' | 'Planned' | 'Unplaned';
  label?: string;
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

// Helper to generate the exact pin quantity matching Planned (100: 80 Actual + 20 Miss) + 15 Unplanned = 115 Total
function generateCallRatePins(): MapPinItem[] {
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
    'Stung Meanchey Market',
    'Chroy Changvar Super',
    'Prek Pnov Mart',
    'Doun Penh Grocer',
    'Prampir Makara Store',
  ];
  const salesReps = ['Dy Vannak', 'Sok Mean', 'Kim Heng', 'Meng Horn', 'Veasna Seng', 'Sokchea Pov', 'Chantha Lim'];
  const sections = ['A01', 'A02', 'A03', 'B01', 'B02', 'C01', 'C02', 'D01'];

  const pins: MapPinItem[] = [];

  // 1. Primary Bayon Super Market (id: pin-1)
  pins.push({
    id: 'pin-1',
    x: 180,
    y: 190,
    status: 'Actual',
    label: 'Actual Visit',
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

  // Deterministic seed coordinate generator for remaining pins
  for (let i = 2; i <= 115; i++) {
    // 80 Actual (pins 1..80), 20 Miss (pins 81..100), 15 Unplanned (pins 101..115)
    let status: 'Actual' | 'Miss' | 'Unplaned';
    let label: string;
    if (i <= 80) {
      status = 'Actual';
      label = 'Actual Visit';
    } else if (i <= 100) {
      status = 'Miss';
      label = 'Miss Visit';
    } else {
      status = 'Unplaned';
      label = 'Unplanned Visit';
    }

    const seedX = Math.abs((Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1);
    const seedY = Math.abs((Math.cos(i * 4.898 + 19.345) * 23421.6312) % 1);

    const x = Math.round(28 + seedX * (332 - 28));
    const y = Math.round(38 + seedY * (575 - 38));

    const nameIdx = (i - 1) % storeNames.length;
    const repIdx = (i - 1) % salesReps.length;
    const secIdx = (i - 1) % sections.length;
    const storeName = `${storeNames[nameIdx]} #${Math.floor((i - 1) / storeNames.length) + 1}`;
    const codeNum = (1000 + i).toString().padStart(7, '0');

    const tdi = 1500 + Math.round(seedX * 3000);
    const targetCaseTotal = 2000 + Math.round(seedY * 3000);
    const achievePct = status === 'Actual' ? Math.round(50 + seedX * 45) : Math.round(20 + seedX * 25);
    const targetCaseCurrent = Math.round((targetCaseTotal * achievePct) / 100);

    pins.push({
      id: `pin-${i}`,
      x,
      y,
      status,
      label,
      name: storeName,
      code: `C${codeNum}`,
      statusText: 'Active',
      lastVisited: `${Math.floor(1 + seedX * 28)}-Jul-26`,
      nextVisit: `${Math.floor(1 + seedY * 28)}-Aug-26`,
      lastOrder: `${Math.floor(1 + seedX * 28)}-Jul-26`,
      subSection: sections[secIdx],
      salesPerson: salesReps[repIdx],
      contract: i % 3 === 0 ? 'Exclusive' : 'Standard',
      tdi,
      targetCaseCurrent,
      targetCaseTotal,
      achievePct,
      monthlySales: [
        { month: 'Feb', code: '26', amount: 1500 + Math.round(seedX * 2000) },
        { month: 'Mar', code: '62', amount: 2200 + Math.round(seedY * 3000) },
        { month: 'Apr', code: '76', amount: 2800 + Math.round(seedX * 3500) },
        { month: 'May', code: '23', amount: 2100 + Math.round(seedY * 2500) },
        { month: 'Jun', code: '40', amount: 3000 + Math.round(seedX * 2800) },
        { month: 'Jul', code: '65', amount: 3500 + Math.round(seedY * 3200) },
      ],
    });
  }

  return pins;
}

const FIGMA_MAP_PINS: MapPinItem[] = generateCallRatePins();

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

export interface CallRateDetailScreenProps {
  onBack: () => void;
  onNavigateTab?: (tab: NavTab) => void;
  activeNavTab?: NavTab;
  notify?: (message: string) => void;
  period?: 'DTD' | 'MTD' | 'QTD' | 'YTD';
}

export function CallRateDetailScreen({
  onBack,
  notify,
  period = 'DTD',
}: CallRateDetailScreenProps) {
  const [activeFilter, setActiveFilter] = useState<CallRateFilter>('All');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const selectedOutlet = FIGMA_MAP_PINS.find((p) => p.id === selectedPinId) || null;

  const handleFilterClick = (filter: CallRateFilter) => {
    if (activeFilter === filter) {
      setActiveFilter('All');
      notify?.('Showing all locations on map');
    } else {
      setActiveFilter(filter);
      notify?.(
        `Showing ${filter} locations (${
          filter === 'Planned' ? 100 : filter === 'Actual' ? 80 : filter === 'Miss' ? 20 : 15
        })`,
      );
    }
  };

  const getPinColor = (status: string) => {
    switch (status) {
      case 'Actual':
        return '#1D9C53'; // Green
      case 'Miss':
        return '#E74C3C'; // Red
      case 'Planned':
      case 'Unplaned':
      default:
        return '#F49D0C'; // Amber / Gold
    }
  };

  const totalSalesAmount =
    selectedOutlet?.monthlySales.reduce((acc, curr) => acc + curr.amount, 0) ?? 29200;

  return (
    <div className="call-rate-detail-container" role="region" aria-label="Visit Rate Detail">
      {/* Top Header & Summary Bar */}
      <header className="call-rate-detail-header">
        <DeviceStatusBar time="9:30" showSettingsBtn={false} />

        {/* Top Nav Bar */}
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

          <h1 className="call-rate-nav-title">Visit Rate Detail</h1>

          <div className="call-rate-nav-right-placeholder" />
        </div>

        {/* Summary Bar Card */}
        <div className="call-rate-summary-bar-wrap">
          <div className="call-rate-summary-card">
            {/* Planned */}
            <button
              type="button"
              className={`call-rate-stat-btn ${activeFilter === 'Planned' ? 'is-active' : ''}`}
              onClick={() => handleFilterClick('Planned')}
              aria-label="Filter Planned 100"
            >
              <span className="call-rate-stat-label">Planned</span>
              <span className="call-rate-stat-num">100</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* Actual */}
            <button
              type="button"
              className={`call-rate-stat-btn ${activeFilter === 'Actual' ? 'is-active' : ''}`}
              onClick={() => handleFilterClick('Actual')}
              aria-label="Filter Actual 80"
            >
              <span className="call-rate-stat-label">Actual</span>
              <span className="call-rate-stat-num text-green">80</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* Miss */}
            <button
              type="button"
              className={`call-rate-stat-btn ${activeFilter === 'Miss' ? 'is-active' : ''}`}
              onClick={() => handleFilterClick('Miss')}
              aria-label="Filter Miss 20"
            >
              <span className="call-rate-stat-label">Miss</span>
              <span className="call-rate-stat-num text-red">20</span>
            </button>

            <div className="call-rate-stat-divider" aria-hidden="true" />

            {/* Unplanned */}
            <button
              type="button"
              className={`call-rate-stat-btn ${activeFilter === 'Unplaned' ? 'is-active' : ''}`}
              onClick={() => handleFilterClick('Unplaned')}
              aria-label="Filter Unplanned 15"
            >
              <span className="call-rate-stat-label">Unplaned</span>
              <span className="call-rate-stat-num">15</span>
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
            if (selectedPinId) {
              setSelectedPinId(null);
            }
          }}
        >
          <defs>
            <filter id="pinShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.2" />
            </filter>
          </defs>

          {/* Map Land Background */}
          <rect width="360" height="620" fill="#f6f6f6" />

          {/* Building Blocks */}
          <g fill="#eceff1" opacity="0.85">
            <rect x="10" y="70" width="85" height="110" rx="4" />
            <rect x="110" y="50" width="130" height="90" rx="4" />
            <rect x="255" y="60" width="95" height="130" rx="4" />
            <rect x="15" y="230" width="70" height="95" rx="4" />
            <rect x="105" y="190" width="115" height="120" rx="4" />
            <rect x="240" y="220" width="105" height="130" rx="4" />
          </g>

          {/* Road Network Lines */}
          <g stroke="#ffffff" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 370 70 L 190 330 L 140 410 L 50 590" />
            <path d="M -20 130 L 380 380" />
            <path d="M 60 30 L 290 590" />
          </g>

          {/* Interactive Map Pins */}
          {FIGMA_MAP_PINS.map((pin) => {
            const isMatch =
              activeFilter === 'All'
                ? true
                : activeFilter === 'Planned'
                ? pin.status === 'Actual' || pin.status === 'Miss'
                : pin.status === activeFilter;
            const isSelected = selectedPinId === pin.id;
            const color = getPinColor(pin.status);

            return (
              <g
                key={pin.id}
                className="call-rate-map-pin"
                transform={`translate(${pin.x - 16}, ${pin.y - 38})`}
                filter="url(#pinShadow)"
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

        {/* Floating Bottom Sheet */}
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

export default CallRateDetailScreen;
