'use client';

import React, { useState, useRef } from 'react';
import { DeviceStatusBar } from '@/components/DeviceStatusBar';
import { BottomNavigation, NavTab } from '@/components/BottomNavigation';
import { useSettings } from '@/context/SettingsContext';
import { CallRateDetailScreen } from '@/components/CallRateDetailScreen';
import { OutletsDetailScreen } from '@/components/OutletsDetailScreen';
import { BalancedScorecardDetailScreen } from '@/components/BalancedScorecardDetailScreen';
import { TotalSalesDetailScreen } from '@/components/TotalSalesDetailScreen';

interface ReportsScreenProps {
  onNavigateTab?: (tab: NavTab) => void;
  activeNavTab?: NavTab;
  notify?: (msg: string) => void;
}

type TimePeriod = 'DTD' | 'MTD' | 'QTD' | 'YTD';

export interface OutletTypeItem {
  type: 'C' | 'L' | 'P';
  typeName: string;
  total: number;
  active: number;
  inactive: number;
  newCount: number;
}

const OUTLET_TYPE_CONFIG: Record<
  'C' | 'L' | 'P',
  { color: string; bg: string; borderColor: string; label: string }
> = {
  C: {
    color: '#c47c05',
    bg: 'rgba(244, 157, 12, 0.12)',
    borderColor: '#fcd34d',
    label: 'Customer Type C',
  },
  L: {
    color: '#6366f1',
    bg: 'rgba(99, 102, 241, 0.12)',
    borderColor: '#c7d2fe',
    label: 'Customer Type L',
  },
  P: {
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
    borderColor: '#bae6fd',
    label: 'Customer Type P',
  },
};

export interface PerformanceKPIItem {
  kpi: string;
  target: string;
  achievement: string;
  score: string;
}

export interface PerformanceLevelData {
  totalScore: number;
  items: PerformanceKPIItem[];
}

const DEFAULT_PERFORMANCE_ITEMS: PerformanceKPIItem[] = [
  { kpi: 'Visit Rate', target: '100', achievement: '20%', score: '0.20' },
  { kpi: 'Productive Rate', target: '70', achievement: '69%', score: '0.20' },
  { kpi: 'Sales Team', target: '80', achievement: '47%', score: '1.50' },
  { kpi: 'Salse Individual', target: '85', achievement: '78%', score: '1.50' },
  { kpi: 'Active Customers', target: '80', achievement: '79%', score: '0.20' },
  { kpi: 'New Customers', target: '80', achievement: '77%', score: '0.20' },
  { kpi: 'TDI Achieve Rate', target: '85', achievement: '78%', score: '0.20' },
  { kpi: 'Exclusive Customer', target: '90', achievement: '82%', score: '0.20' },
  { kpi: 'Prospect Visit', target: '90', achievement: '86%', score: '0.20' },
  { kpi: 'Working Day', target: '85', achievement: '78%', score: '0.20' },
  { kpi: 'PICOS', target: '95', achievement: '92%', score: '0.20' },
  { kpi: 'Corporate Chanel', target: '90', achievement: '87%', score: '0.20' },
];

interface PeriodData {
  callRate: {
    percentage: number;
    planned: number;
    actual: number;
    trend: number;
    isUp: boolean;
  };
  productiveRate: {
    percentage: number;
    productive: number;
    manualActual: number;
    manualTotal: number;
    trend: number;
    isUp: boolean;
  };
  outlets: {
    total: number;
    category?: string;
    catTotal?: number;
    active?: number;
    inactive?: number;
    newCount?: number;
    types: OutletTypeItem[];
  };
  tdiCustomer: {
    total: number;
    achieve: number;
    active: number;
    inactive: number;
  };
  contract: {
    total: number;
    achieve: number;
    compliance: number;
    inactive: number;
  };
  totalSales: {
    usd: string;
    casesAchieved: string;
    casesTarget: string;
    achievePercent: number;
  };
  performanceLevel: PerformanceLevelData;
  balanceScoreCard: {
    workingDay: number;
    timeGone: string;
    remainingDays: number;
    btg: string;
  };
}

const REPORT_DATA: Record<TimePeriod, PeriodData> = {
  DTD: {
    callRate: { percentage: 20, planned: 100, actual: 20, trend: 12.5, isUp: true },
    productiveRate: { percentage: 64, productive: 60, manualActual: 10, manualTotal: 15, trend: 2.8, isUp: false },
    outlets: {
      total: 37,
      category: 'C',
      catTotal: 10,
      active: 9,
      inactive: 1,
      newCount: 2,
      types: [
        { type: 'C', typeName: 'Type C', total: 10, active: 9, inactive: 1, newCount: 2 },
        { type: 'L', typeName: 'Type L', total: 15, active: 12, inactive: 3, newCount: 1 },
        { type: 'P', typeName: 'Type P', total: 12, active: 10, inactive: 2, newCount: 3 },
      ],
    },
    tdiCustomer: { total: 8, achieve: 2, active: 3, inactive: 3 },
    contract: { total: 15, achieve: 3, compliance: 8, inactive: 5 },
    totalSales: { usd: '150,230', casesAchieved: '50,000', casesTarget: '150,000', achievePercent: 33 },
    performanceLevel: {
      totalScore: 3,
      items: DEFAULT_PERFORMANCE_ITEMS,
    },
    balanceScoreCard: { workingDay: 26, timeGone: '77%', remainingDays: 6, btg: '$2,047' },
  },
  MTD: {
    callRate: { percentage: 86, planned: 2400, actual: 2064, trend: 5.4, isUp: true },
    productiveRate: { percentage: 72, productive: 1486, manualActual: 240, manualTotal: 300, trend: 3.1, isUp: true },
    outlets: {
      total: 184,
      category: 'C',
      catTotal: 52,
      active: 48,
      inactive: 4,
      newCount: 8,
      types: [
        { type: 'C', typeName: 'Type C', total: 52, active: 48, inactive: 4, newCount: 8 },
        { type: 'L', typeName: 'Type L', total: 76, active: 69, inactive: 7, newCount: 5 },
        { type: 'P', typeName: 'Type P', total: 56, active: 50, inactive: 6, newCount: 9 },
      ],
    },
    tdiCustomer: { total: 42, achieve: 18, active: 16, inactive: 8 },
    contract: { total: 76, achieve: 28, compliance: 36, inactive: 12 },
    totalSales: { usd: '984,500', casesAchieved: '325,000', casesTarget: '450,000', achievePercent: 72 },
    performanceLevel: {
      totalScore: 4,
      items: [
        { kpi: 'Visit Rate', target: '85', achievement: '86%', score: '0.40' },
        { kpi: 'Productive Rate', target: '70', achievement: '72%', score: '0.40' },
        { kpi: 'Sales Team', target: '75', achievement: '75%', score: '1.50' },
        { kpi: 'Salse Individual', target: '80', achievement: '82%', score: '1.50' },
        { kpi: 'Active Customers', target: '80', achievement: '85%', score: '0.20' },
        { kpi: 'New Customers', target: '80', achievement: '80%', score: '0.20' },
        { kpi: 'TDI Achieve Rate', target: '80', achievement: '84%', score: '0.20' },
        { kpi: 'Exclusive Customer', target: '85', achievement: '88%', score: '0.20' },
        { kpi: 'Prospect Visit', target: '88', achievement: '90%', score: '0.20' },
        { kpi: 'Working Day', target: '82', achievement: '85%', score: '0.20' },
        { kpi: 'PICOS', target: '92', achievement: '95%', score: '0.20' },
        { kpi: 'Corporate Chanel', target: '88', achievement: '90%', score: '0.20' },
      ],
    },
    balanceScoreCard: { workingDay: 26, timeGone: '77%', remainingDays: 6, btg: '$12,450' },
  },
  QTD: {
    callRate: { percentage: 84, planned: 7200, actual: 6048, trend: 8.2, isUp: true },
    productiveRate: { percentage: 69, productive: 4173, manualActual: 620, manualTotal: 850, trend: 1.5, isUp: true },
    outlets: {
      total: 210,
      category: 'C',
      catTotal: 65,
      active: 58,
      inactive: 7,
      newCount: 14,
      types: [
        { type: 'C', typeName: 'Type C', total: 65, active: 58, inactive: 7, newCount: 14 },
        { type: 'L', typeName: 'Type L', total: 85, active: 77, inactive: 8, newCount: 10 },
        { type: 'P', typeName: 'Type P', total: 60, active: 53, inactive: 7, newCount: 11 },
      ],
    },
    tdiCustomer: { total: 54, achieve: 26, active: 20, inactive: 8 },
    contract: { total: 98, achieve: 42, compliance: 45, inactive: 11 },
    totalSales: { usd: '2,840,000', casesAchieved: '940,000', casesTarget: '1,350,000', achievePercent: 70 },
    performanceLevel: {
      totalScore: 4,
      items: [
        { kpi: 'Visit Rate', target: '82', achievement: '84%', score: '0.40' },
        { kpi: 'Productive Rate', target: '68', achievement: '69%', score: '0.35' },
        { kpi: 'Sales Team', target: '70', achievement: '70%', score: '1.50' },
        { kpi: 'Salse Individual', target: '80', achievement: '80%', score: '1.50' },
        { kpi: 'Active Customers', target: '80', achievement: '82%', score: '0.20' },
        { kpi: 'New Customers', target: '75', achievement: '78%', score: '0.20' },
        { kpi: 'TDI Achieve Rate', target: '78', achievement: '80%', score: '0.20' },
        { kpi: 'Exclusive Customer', target: '82', achievement: '85%', score: '0.20' },
        { kpi: 'Prospect Visit', target: '85', achievement: '88%', score: '0.20' },
        { kpi: 'Working Day', target: '80', achievement: '82%', score: '0.20' },
        { kpi: 'PICOS', target: '90', achievement: '94%', score: '0.20' },
        { kpi: 'Corporate Chanel', target: '85', achievement: '89%', score: '0.20' },
      ],
    },
    balanceScoreCard: { workingDay: 78, timeGone: '82%', remainingDays: 14, btg: '$38,200' },
  },
  YTD: {
    callRate: { percentage: 89, planned: 28800, actual: 25632, trend: 14.1, isUp: true },
    productiveRate: { percentage: 76, productive: 19480, manualActual: 2150, manualTotal: 2800, trend: 4.8, isUp: true },
    outlets: {
      total: 245,
      category: 'C',
      catTotal: 78,
      active: 72,
      inactive: 6,
      newCount: 22,
      types: [
        { type: 'C', typeName: 'Type C', total: 78, active: 72, inactive: 6, newCount: 22 },
        { type: 'L', typeName: 'Type L', total: 98, active: 90, inactive: 8, newCount: 16 },
        { type: 'P', typeName: 'Type P', total: 69, active: 62, inactive: 7, newCount: 15 },
      ],
    },
    tdiCustomer: { total: 68, achieve: 38, active: 22, inactive: 8 },
    contract: { total: 130, achieve: 65, compliance: 52, inactive: 13 },
    totalSales: { usd: '11,420,000', casesAchieved: '3,800,000', casesTarget: '5,000,000', achievePercent: 76 },
    performanceLevel: {
      totalScore: 4,
      items: [
        { kpi: 'Visit Rate', target: '88', achievement: '89%', score: '0.50' },
        { kpi: 'Productive Rate', target: '75', achievement: '76%', score: '0.40' },
        { kpi: 'Sales Team', target: '75', achievement: '76%', score: '1.50' },
        { kpi: 'Salse Individual', target: '82', achievement: '85%', score: '1.50' },
        { kpi: 'Active Customers', target: '85', achievement: '88%', score: '0.20' },
        { kpi: 'New Customers', target: '82', achievement: '85%', score: '0.20' },
        { kpi: 'TDI Achieve Rate', target: '85', achievement: '86%', score: '0.20' },
        { kpi: 'Exclusive Customer', target: '88', achievement: '90%', score: '0.20' },
        { kpi: 'Prospect Visit', target: '90', achievement: '92%', score: '0.20' },
        { kpi: 'Working Day', target: '85', achievement: '88%', score: '0.20' },
        { kpi: 'PICOS', target: '95', achievement: '96%', score: '0.20' },
        { kpi: 'Corporate Chanel', target: '90', achievement: '92%', score: '0.20' },
      ],
    },
    balanceScoreCard: { workingDay: 312, timeGone: '75%', remainingDays: 78, btg: '$95,400' },
  },
};

/** Semicircular Gauge Component */
function SemiGauge({
  percentage,
  color,
  label,
  width = 116,
  height = 70,
  strokeWidth = 11,
}: {
  percentage: number;
  color: string;
  label?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
}) {
  const radius = 52;
  const circumference = Math.PI * radius; // ~163.36
  const strokeDashoffset = circumference * (1 - Math.min(Math.max(percentage, 0), 100) / 100);

  return (
    <div
      className="report-gauge-wrapper"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 136 80"
        className="report-gauge-svg"
      >
        {/* Background track */}
        <path
          d="M 16 68 A 52 52 0 0 1 120 68"
          fill="none"
          stroke="#E7E7E7"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Active colored arc */}
        <path
          d="M 16 68 A 52 52 0 0 1 120 68"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <div className="report-gauge-center">
        <span className="report-gauge-value">{percentage}%</span>
        {label && <span className="report-gauge-sublabel">{label}</span>}
      </div>
    </div>
  );
}

/** Centered Semi Gauge for V1 Card matching user reference */
function CenteredGauge({
  percentage,
  color,
  width = 196,
  height = 108,
  strokeWidth = 14,
}: {
  percentage: number;
  color: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
}) {
  const radius = 76;
  const circumference = Math.PI * radius; // ~238.76
  const strokeDashoffset = circumference * (1 - Math.min(Math.max(percentage, 0), 100) / 100);

  return (
    <div
      className="report-centered-gauge-wrap"
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 196 108"
        className="report-centered-gauge-svg"
      >
        {/* Background track with flat baseline ends */}
        <path
          d="M 22 96 A 76 76 0 0 1 174 96"
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
        />
        {/* Active colored arc with flat cut */}
        <path
          d="M 22 96 A 76 76 0 0 1 174 96"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <div className="report-centered-gauge-val">
        <span className="gauge-big-num">{percentage}%</span>
      </div>
    </div>
  );
}

export function ReportsScreen({
  onNavigateTab,
  activeNavTab = 'Reports',
  notify,
}: ReportsScreenProps) {
  const {
    reportSettings,
    setReportSettings,
    setReportVersion,
    openGlobalSettings,
  } = useSettings();
  const [timeFilter, setTimeFilter] = useState<TimePeriod>('DTD');
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [isCustomizeSheetOpen, setIsCustomizeSheetOpen] = useState(false);
  const [isPerformanceExpanded, setIsPerformanceExpanded] = useState(true);
  const [isCallRateDetailOpen, setIsCallRateDetailOpen] = useState(false);
  const [isOutletsDetailOpen, setIsOutletsDetailOpen] = useState(false);
  const [isBalancedScorecardDetailOpen, setIsBalancedScorecardDetailOpen] = useState(false);
  const [isTotalSalesDetailOpen, setIsTotalSalesDetailOpen] = useState(false);
  const [activeOutletIndex, setActiveOutletIndex] = useState(0);
  const outletScrollRef = useRef<HTMLDivElement>(null);

  const data = REPORT_DATA[timeFilter];

  const isCallRateV1 = reportSettings.version === 'v1' ? reportSettings.callRateStyle !== 'gauge' : reportSettings.callRateStyle === 'bar';
  const isProductiveRateV1 = reportSettings.version === 'v1' ? reportSettings.productiveRateStyle !== 'gauge' : reportSettings.productiveRateStyle === 'bar';

  const handleSelectFilter = (period: TimePeriod) => {
    setTimeFilter(period);
    setIsFilterDropdownOpen(false);
    notify?.(`Showing ${period} report`);
  };

  const handleOutletScroll = () => {
    if (!outletScrollRef.current) return;
    const el = outletScrollRef.current;
    const firstCard = el.children[0] as HTMLElement | undefined;
    if (!firstCard) return;
    const cardWidth = firstCard.offsetWidth + 10;
    const newIndex = Math.min(
      Math.max(0, Math.round(el.scrollLeft / cardWidth)),
      data.outlets.types.length - 1
    );
    if (newIndex !== activeOutletIndex) {
      setActiveOutletIndex(newIndex);
    }
  };

  const scrollToOutletCard = (index: number) => {
    if (outletScrollRef.current) {
      const cards = outletScrollRef.current.children;
      const targetCard = cards[index] as HTMLElement | undefined;
      if (targetCard) {
        outletScrollRef.current.scrollTo({
          left: targetCard.offsetLeft,
          behavior: 'smooth',
        });
        setActiveOutletIndex(index);
      }
    }
  };

  if (isCallRateDetailOpen) {
    return (
      <CallRateDetailScreen
        onBack={() => setIsCallRateDetailOpen(false)}
        onNavigateTab={onNavigateTab}
        activeNavTab={activeNavTab}
        notify={notify}
        period={timeFilter}
      />
    );
  }

  if (isOutletsDetailOpen) {
    return (
      <OutletsDetailScreen
        onBack={() => setIsOutletsDetailOpen(false)}
        onNavigateTab={onNavigateTab}
        activeNavTab={activeNavTab}
        notify={notify}
        period={timeFilter}
      />
    );
  }

  if (isBalancedScorecardDetailOpen) {
    return (
      <BalancedScorecardDetailScreen
        onBack={() => setIsBalancedScorecardDetailOpen(false)}
        onNavigateTab={onNavigateTab}
        activeNavTab={activeNavTab}
        notify={notify}
        period={timeFilter}
      />
    );
  }

  if (isTotalSalesDetailOpen) {
    return (
      <TotalSalesDetailScreen
        onBack={() => setIsTotalSalesDetailOpen(false)}
        onNavigateTab={onNavigateTab}
        activeNavTab={activeNavTab}
        notify={notify}
        period={timeFilter}
      />
    );
  }

  return (
    <div className="reports-screen-container">
      {/* Top Header */}
      <header className="reports-header">
        <DeviceStatusBar time="9:30" showSettingsBtn={false} />

        <div className="reports-title-row">
          <h1 className="reports-title">Reports</h1>

          <div className="reports-header-actions">
            {/* DTD Period Filter Pill & Dropdown */}
            <div className="reports-filter-dropdown-wrap">
              <button
                type="button"
                className="reports-filter-pill-btn"
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                aria-expanded={isFilterDropdownOpen}
                aria-label="Select report time period"
              >
                <span>{timeFilter}</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`reports-filter-chevron ${isFilterDropdownOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {isFilterDropdownOpen && (
                <>
                  <div
                    className="reports-filter-backdrop"
                    onClick={() => setIsFilterDropdownOpen(false)}
                  />
                  <div className="reports-filter-menu" role="menu">
                    {(['DTD', 'MTD', 'QTD', 'YTD'] as TimePeriod[]).map((period) => (
                      <button
                        key={period}
                        type="button"
                        className={`reports-filter-menu-item ${timeFilter === period ? 'is-selected' : ''}`}
                        onClick={() => handleSelectFilter(period)}
                      >
                        <span className="filter-item-code">{period}</span>
                        <span className="filter-item-desc">
                          {period === 'DTD' && 'Daily To Date'}
                          {period === 'MTD' && 'Month To Date'}
                          {period === 'QTD' && 'Quarter To Date'}
                          {period === 'YTD' && 'Year To Date'}
                        </span>
                        {timeFilter === period && (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#B49A00"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="reports-content-scroll">
        {/* KPI Cards: Visit Rate & Productive Rate */}
        <section className="reports-cards-list">
          {/* 1. Visit Rate Card */}
          {reportSettings.visibleCards.callRate && (
            <article
              className="report-card report-card-clickable"
              onClick={() => setIsCallRateDetailOpen(true)}
              role="button"
              tabIndex={0}
              aria-label="Open Visit Rate Detail"
            >
              <div className="report-card-header">
                <div className="report-icon-badge badge-gold">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="#8A6F09"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="10" cy="8.33" r="2.5" />
                    <path d="M10 18.33C13.33 15 16.67 12 16.67 8.33a6.67 6.67 0 1 0-13.34 0C3.33 12 6.67 15 10 18.33z" />
                  </svg>
                </div>
                <h2 className="report-card-title">Visit Rate</h2>
                <button
                  type="button"
                  className="report-info-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    notify?.('Visit Rate: Percentage of planned visits achieved');
                  }}
                  aria-label="Visit rate info"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="#6D6D6D"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="10" cy="10" r="8.33" />
                    <line x1="10" y1="10" x2="10" y2="13.33" />
                    <line x1="10" y1="6.67" x2="10.01" y2="6.67" />
                  </svg>
                </button>
              </div>

              {!isCallRateV1 ? (
                /* V2 Gauge Layout */
                <div className="report-horizontal-row">
                  <div className="report-progress-col">
                    <SemiGauge
                      percentage={data.callRate.percentage}
                      color="#27AD60"
                      width={128}
                      height={74}
                    />
                    {reportSettings.showTrends && (
                      <div className={`progress-trend-pill ${data.callRate.isUp ? 'text-green' : 'text-red'}`}>
                        {data.callRate.isUp ? (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="#1D9C53"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14.67 4.67L9.42 9.91a1.2 1.2 0 0 1-1.7 0L6.09 8.09a1.2 1.2 0 0 0-1.7 0L1.33 11.33" />
                            <polyline points="10 4.67 14.67 4.67 14.67 9.33" />
                          </svg>
                        ) : (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="#E74C3C"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14.67 11.33L9.42 6.09a1.2 1.2 0 0 0-1.7 0L6.09 7.91a1.2 1.2 0 0 1-1.7 0L1.33 4.67" />
                            <polyline points="10 11.33 14.67 11.33 14.67 6.67" />
                          </svg>
                        )}
                        <span>{data.callRate.trend.toFixed(2)}%</span>
                      </div>
                    )}
                  </div>

                  <div className="report-row-divider" aria-hidden="true" />

                  <div className="report-info-pane">
                    <div className="info-stat-item">
                      <span className="info-stat-label">Planned</span>
                      <span className="info-stat-val">{data.callRate.planned.toLocaleString()}</span>
                    </div>
                    <div className="info-stat-item">
                      <span className="info-stat-label">Actual</span>
                      <span className="info-stat-val text-green">{data.callRate.actual.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* V1 Centered Gauge Layout (User Reference Screenshot) */
                <div className="report-v1-card-body">
                  <div className="report-gauge-centered-container">
                    <CenteredGauge
                      percentage={data.callRate.percentage}
                      color="#1D9C53"
                      width={196}
                      height={108}
                      strokeWidth={14}
                    />
                  </div>

                  <div className="report-v1-stats-row">
                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Planned</span>
                      <span className="v1-stat-value">{data.callRate.planned.toLocaleString()}</span>
                    </div>

                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Actual</span>
                      <span className="v1-stat-value text-green">{data.callRate.actual.toLocaleString()}</span>
                    </div>

                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Trend</span>
                      <div className={`v1-stat-trend ${data.callRate.isUp ? 'text-green' : 'text-red'}`}>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {data.callRate.isUp ? (
                            <>
                              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                              <polyline points="17 6 23 6 23 12" />
                            </>
                          ) : (
                            <>
                              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                              <polyline points="17 18 23 18 23 12" />
                            </>
                          )}
                        </svg>
                        <span>{data.callRate.trend.toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </article>
          )}

          {/* 2. Productive Rate Card */}
          {reportSettings.visibleCards.productiveRate && (
            <article className="report-card">
              <div className="report-card-header">
                <div className="report-icon-badge badge-blue">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1976D2"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 2a10 10 0 1 0 10 10" />
                    <path d="M12 6a6 6 0 1 0 6 6" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="m4.93 4.93 4.24 4.24" />
                    <path d="m3.5 6.5 3-3" />
                  </svg>
                </div>
                <h2 className="report-card-title">Productive Rate</h2>
                <button
                  type="button"
                  className="report-info-btn"
                  onClick={() => notify?.('Productive Rate: Percentage of visits resulting in orders')}
                  aria-label="Productive rate info"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="#6D6D6D"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="10" cy="10" r="8.33" />
                    <line x1="10" y1="10" x2="10" y2="13.33" />
                    <line x1="10" y1="6.67" x2="10.01" y2="6.67" />
                  </svg>
                </button>
              </div>

              {!isProductiveRateV1 ? (
                /* V2 Gauge Layout */
                <div className="report-horizontal-row">
                  <div className="report-progress-col">
                    <SemiGauge
                      percentage={data.productiveRate.percentage}
                      color="#B49A00"
                      width={128}
                      height={74}
                    />
                    {reportSettings.showTrends && (
                      <div className={`progress-trend-pill ${data.productiveRate.isUp ? 'text-green' : 'text-red'}`}>
                        {data.productiveRate.isUp ? (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="#1D9C53"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14.67 4.67L9.42 9.91a1.2 1.2 0 0 1-1.7 0L6.09 8.09a1.2 1.2 0 0 0-1.7 0L1.33 11.33" />
                            <polyline points="10 4.67 14.67 4.67 14.67 9.33" />
                          </svg>
                        ) : (
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="#E74C3C"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14.67 11.33L9.42 6.09a1.2 1.2 0 0 0-1.7 0L6.09 7.91a1.2 1.2 0 0 1-1.7 0L1.33 4.67" />
                            <polyline points="10 11.33 14.67 11.33 14.67 6.67" />
                          </svg>
                        )}
                        <span>{data.productiveRate.trend.toFixed(2)}%</span>
                      </div>
                    )}
                  </div>

                  <div className="report-row-divider" aria-hidden="true" />

                  <div className="report-info-pane">
                    <div className="info-stat-item">
                      <span className="info-stat-label">Productive</span>
                      <span className="info-stat-val text-green">{data.productiveRate.productive.toLocaleString()}</span>
                    </div>
                    <div className="info-stat-item">
                      <span className="info-stat-label">Manual</span>
                      <span className="info-stat-val">
                        <span className="text-green">{data.productiveRate.manualActual}</span>
                        <span>/{data.productiveRate.manualTotal}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* V1 Centered Gauge Layout (User Reference Screenshot) */
                <div className="report-v1-card-body">
                  <div className="report-gauge-centered-container">
                    <CenteredGauge
                      percentage={data.productiveRate.percentage}
                      color="#BA9000"
                      width={196}
                      height={108}
                      strokeWidth={14}
                    />
                  </div>

                  <div className="report-v1-stats-row">
                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Productive</span>
                      <span className="v1-stat-value text-green">{data.productiveRate.productive.toLocaleString()}</span>
                    </div>

                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Manual</span>
                      <span className="v1-stat-value">
                        <span className="text-green">{data.productiveRate.manualActual}</span>
                        <span>/{data.productiveRate.manualTotal}</span>
                      </span>
                    </div>

                    <div className="v1-stat-col">
                      <span className="v1-stat-label">Trend</span>
                      <div className={`v1-stat-trend ${data.productiveRate.isUp ? 'text-green' : 'text-red'}`}>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          {data.productiveRate.isUp ? (
                            <>
                              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                              <polyline points="17 6 23 6 23 12" />
                            </>
                          ) : (
                            <>
                              <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                              <polyline points="17 18 23 18 23 12" />
                            </>
                          )}
                        </svg>
                        <span>{data.productiveRate.trend.toFixed(2)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </article>
          )}

          {/* 3. Outlets Card */}
          {reportSettings.visibleCards.outlets && (
            <article
              className="report-card report-card-clickable"
              style={{ padding: '16px' }}
              onClick={() => setIsOutletsDetailOpen(true)}
              role="button"
              tabIndex={0}
              aria-label="Open Outlets Detail"
            >
              <div className="report-card-header">
                <div className="report-icon-badge badge-orange">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="#F49D0C"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12.5 17.5V13a1.2 1.2 0 0 0-1.2-1.2H8.7a1.2 1.2 0 0 0-1.2 1.2v4.5" />
                    <path d="M2.5 5.83a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0" />
                    <rect x="2.5" y="2.5" width="15" height="15" rx="2.5" />
                  </svg>
                </div>
                <h2 className="report-card-title flex-1">Outlets</h2>
                <span className="report-hero-metric">{data.outlets.total}</span>
              </div>

              {reportSettings.outletsStyle === 'carousel' ? (
                /* V2 Horizontal Swipeable Carousel for Customer Types C, L, P */
                <div className="outlet-carousel-wrapper">
                  <div
                    ref={outletScrollRef}
                    className="outlet-carousel-track"
                    onScroll={handleOutletScroll}
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'stretch',
                      gap: '10px',
                      overflowX: 'auto',
                      scrollSnapType: 'x mandatory',
                      WebkitOverflowScrolling: 'touch',
                      marginLeft: 0,
                      marginRight: '-16px',
                      paddingLeft: 0,
                      paddingRight: '16px',
                      paddingTop: '2px',
                      paddingBottom: '4px',
                      scrollbarWidth: 'none',
                    }}
                  >
                    {data.outlets.types.map((item, idx) => {
                      const cfg = OUTLET_TYPE_CONFIG[item.type];
                      const isCurrent = activeOutletIndex === idx;
                      return (
                        <div
                          key={item.type}
                          className={`outlet-mini-card ${isCurrent ? 'active' : ''}`}
                          onClick={() => scrollToOutletCard(idx)}
                          style={{
                            flex: '0 0 calc(100% - 36px)',
                            maxWidth: '320px',
                            minWidth: '250px',
                            scrollSnapAlign: 'start',
                            background: '#f9fafb',
                            border: '1.5px solid #ebecee',
                            borderRadius: '12px',
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            cursor: 'pointer',
                            boxShadow: 'none',
                            transition: 'border-color 160ms ease, box-shadow 160ms ease',
                          }}
                        >
                          {/* Top row: Type name | Sub-total */}
                          <div
                            className="outlet-mini-header"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                            }}
                          >
                            <div
                              className="outlet-mini-type-info"
                              style={{ display: 'flex', alignItems: 'center' }}
                            >
                              <span
                                className="outlet-type-name"
                                style={{
                                  fontSize: '15px',
                                  fontWeight: 700,
                                  color: '#111827',
                                  letterSpacing: '-0.2px',
                                }}
                              >
                                {item.type}
                              </span>
                            </div>
                            <div
                              className="outlet-mini-total"
                              style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}
                            >
                              <span
                                className="outlet-mini-total-val"
                                style={{
                                  fontSize: '16px',
                                  fontWeight: 700,
                                  color: '#111827',
                                  lineHeight: 1,
                                }}
                              >
                                {item.total}
                              </span>
                              <span
                                className="outlet-mini-total-label"
                                style={{
                                  fontSize: '11px',
                                  color: '#6b7280',
                                  fontWeight: 500,
                                }}
                              >
                                outlets
                              </span>
                            </div>
                          </div>

                          <div
                            className="outlet-mini-divider"
                            style={{ width: '100%', height: '1px', background: '#ebecee' }}
                          />

                          {/* Bottom row: Active | Inactive | New */}
                          <div
                            className="outlet-mini-metrics-row"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              gap: '4px',
                            }}
                          >
                            {/* Active */}
                            <div
                              className="outlet-metric-item"
                              style={{
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                textAlign: 'center',
                                minWidth: 0,
                              }}
                            >
                              <div
                                className="outlet-metric-label-group"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  color: '#6b7280',
                                  fontWeight: 400,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <span className="dot dot-green" />
                                <span>Active</span>
                              </div>
                              <span
                                className="outlet-metric-val text-green"
                                style={{
                                  fontSize: '15px',
                                  fontWeight: 600,
                                  lineHeight: 1,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.active}
                              </span>
                            </div>

                            <div
                              className="outlet-metric-divider"
                              style={{
                                width: '1px',
                                height: '26px',
                                background: '#ebecee',
                                flexShrink: 0,
                              }}
                            />

                            {/* Inactive */}
                            <div
                              className="outlet-metric-item"
                              style={{
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                textAlign: 'center',
                                minWidth: 0,
                              }}
                            >
                              <div
                                className="outlet-metric-label-group"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  color: '#6b7280',
                                  fontWeight: 400,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <span className="dot dot-gray" />
                                <span>Inactive</span>
                              </div>
                              <span
                                className="outlet-metric-val"
                                style={{
                                  fontSize: '15px',
                                  fontWeight: 600,
                                  color: '#111827',
                                  lineHeight: 1,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.inactive}
                              </span>
                            </div>

                            <div
                              className="outlet-metric-divider"
                              style={{
                                width: '1px',
                                height: '26px',
                                background: '#ebecee',
                                flexShrink: 0,
                              }}
                            />

                            {/* New */}
                            <div
                              className="outlet-metric-item"
                              style={{
                                flex: 1,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                textAlign: 'center',
                                minWidth: 0,
                              }}
                            >
                              <div
                                className="outlet-metric-label-group"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '4px',
                                  fontSize: '11px',
                                  color: '#6b7280',
                                  fontWeight: 400,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <span className="dot dot-blue" />
                                <span>New</span>
                              </div>
                              <span
                                className="outlet-metric-val text-blue"
                                style={{
                                  fontSize: '15px',
                                  fontWeight: 600,
                                  lineHeight: 1,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {item.newCount}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Carousel Indicators (Dots) */}
                  <div
                    className="outlet-carousel-dots"
                    role="tablist"
                    aria-label="Customer Types"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      paddingTop: '2px',
                    }}
                  >
                    {data.outlets.types.map((item, idx) => {
                      const isCurrent = activeOutletIndex === idx;
                      const cfg = OUTLET_TYPE_CONFIG[item.type];
                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => scrollToOutletCard(idx)}
                          className={`outlet-carousel-dot ${isCurrent ? 'active' : ''}`}
                          style={{
                            height: '5px',
                            width: isCurrent ? '16px' : '5px',
                            borderRadius: '9999px',
                            background: isCurrent ? cfg.color : '#d1d5db',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                          }}
                          aria-label={`Customer Type ${item.type}`}
                          role="tab"
                          aria-selected={isCurrent}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* V1 Classic Vertical Table Box */
                <div className="report-table-box">
                  <div className="report-table-header">
                    <span className="table-header-title">C</span>
                    <span className="table-header-total">{data.outlets.catTotal ?? 10}</span>
                  </div>
                  <div className="report-table-rows">
                    <div className="report-table-row">
                      <div className="row-label-group">
                        <span className="dot dot-green" />
                        <span>Active</span>
                      </div>
                      <span className="row-val text-green">{data.outlets.active ?? 9}</span>
                    </div>
                    <div className="report-table-row">
                      <div className="row-label-group">
                        <span className="dot dot-gray" />
                        <span>Inactive</span>
                      </div>
                      <span className="row-val">{data.outlets.inactive ?? 1}</span>
                    </div>
                    <div className="report-table-row">
                      <div className="row-label-group">
                        <span className="dot dot-blue" />
                        <span>New</span>
                      </div>
                      <span className="row-val text-blue">{data.outlets.newCount ?? 2}</span>
                    </div>
                  </div>
                </div>
              )}
            </article>
          )}

          {/* 4. Side-by-Side: TDI Customer & Contract */}
          {reportSettings.visibleCards.tdiContract && (
            <div className="report-grid-two-col">
              {/* TDI Customer Card */}
              <article className="report-card-mini">
                <div className="mini-card-header">
                  <div className="report-icon-badge badge-orange mini">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#F49D0C"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2.5" y="2.5" width="15" height="15" rx="2.5" />
                      <path d="M2.5 7.5h15" />
                    </svg>
                  </div>
                  <span className="mini-card-title">TDI Customer</span>
                </div>

                <div className="mini-card-metric-row">
                  <span className="mini-metric-label">Total</span>
                  <span className="mini-metric-val">{data.tdiCustomer.total}</span>
                </div>

                <div className="mini-card-breakdown">
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-blue" />
                      <span>Achieve</span>
                    </div>
                    <span className="mini-val">{data.tdiCustomer.achieve}</span>
                  </div>
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-green" />
                      <span>Active</span>
                    </div>
                    <span className="mini-val">{data.tdiCustomer.active}</span>
                  </div>
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-gray" />
                      <span>Inactive</span>
                    </div>
                    <span className="mini-val">{data.tdiCustomer.inactive}</span>
                  </div>
                </div>
              </article>

              {/* Contract Card */}
              <article className="report-card-mini">
                <div className="mini-card-header">
                  <div className="report-icon-badge badge-orange mini">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#F49D0C"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2.5" y="2.5" width="15" height="15" rx="2.5" />
                      <path d="M2.5 7.5h15" />
                    </svg>
                  </div>
                  <span className="mini-card-title">Contract</span>
                </div>

                <div className="mini-card-metric-row">
                  <span className="mini-metric-label">Total</span>
                  <span className="mini-metric-val">{data.contract.total}</span>
                </div>

                <div className="mini-card-breakdown">
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-blue" />
                      <span>Achieve</span>
                    </div>
                    <span className="mini-val">{data.contract.achieve}</span>
                  </div>
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-green" />
                      <span>Compliance</span>
                    </div>
                    <span className="mini-val">{data.contract.compliance}</span>
                  </div>
                  <div className="mini-breakdown-row">
                    <div className="row-label-group">
                      <span className="dot dot-gray" />
                      <span>Inactive</span>
                    </div>
                    <span className="mini-val">{data.contract.inactive}</span>
                  </div>
                </div>
              </article>
            </div>
          )}

          {/* 5. Total Sales Card */}
          {reportSettings.visibleCards.totalSales && (
            <article
              className="report-card"
              onClick={() => setIsTotalSalesDetailOpen(true)}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              aria-label="Open Total Sales Detail"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsTotalSalesDetailOpen(true);
                }
              }}
            >
              <div className="report-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="report-icon-badge badge-green">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#1D9C53"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="10" cy="10" r="8.33" />
                      <path d="M7 12.2a2 2 0 0 0 2 2h1.8a2 2 0 0 0 0-4H9.2a2 2 0 0 1 0-4H11a2 2 0 0 1 2 2" />
                      <line x1="10" y1="4.5" x2="10" y2="6" />
                      <line x1="10" y1="14" x2="10" y2="15.5" />
                    </svg>
                  </div>
                  <h2 className="report-card-title">Total Sales</h2>
                </div>

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>

              <div className="report-sales-values">
                <div className="sales-amount-row">
                  <span className="sales-currency-tag">USD</span>
                  <span className="sales-amount-main">{data.totalSales.usd}</span>
                </div>

                <div className="sales-cases-row">
                  <span className="cases-tag">Case</span>
                  <span className="cases-val">{data.totalSales.casesAchieved}</span>
                  <span className="cases-slash">/</span>
                  <span className="cases-target">{data.totalSales.casesTarget}</span>
                </div>

                <div className="sales-progress-group">
                  <div className="sales-progress-meta">
                    <span className="progress-label">Achieve</span>
                    <span className="progress-percent text-green">{data.totalSales.achievePercent}%</span>
                  </div>
                  <div className="sales-progress-track">
                    <div
                      className="sales-progress-fill"
                      style={{ width: `${Math.min(data.totalSales.achievePercent, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* 6. Performance Level Card (Accordion) */}
          {reportSettings.visibleCards.performanceLevel && (
            <article className="report-card">
              <button
                type="button"
                className="report-accordion-header-btn"
                onClick={() => setIsPerformanceExpanded(!isPerformanceExpanded)}
                aria-expanded={isPerformanceExpanded}
              >
                <div className="report-icon-badge badge-green">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1D9C53"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
                    <path d="M12 18V6" />
                  </svg>
                </div>
                <h2 className="report-card-title flex-1 text-left">Performance Level</h2>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#b45309"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`accordion-chevron ${isPerformanceExpanded ? '' : 'rotate-180'}`}
                >
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </button>

              <div className="performance-summary-row">
                <span className="perf-label">Total Score</span>
                <span className="perf-val">{data.performanceLevel.totalScore}</span>
              </div>

              {isPerformanceExpanded && (
                <div className="performance-table-container">
                  <div className="performance-table-header">
                    <span className="perf-col-kpi">KPI</span>
                    <span className="perf-col-target">Target</span>
                    <span className="perf-col-achieve">Achievement</span>
                    <span className="perf-col-score">Score</span>
                  </div>

                  <div className="performance-table-body">
                    {data.performanceLevel.items.map((item, idx) => (
                      <div key={idx} className="performance-table-row">
                        <span className="perf-row-kpi">+ {item.kpi}</span>
                        <span className="perf-row-target">{item.target}</span>
                        <span className="perf-row-achieve">{item.achievement}</span>
                        <span className="perf-row-score">{item.score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          )}

          {/* 7. Balance Score Card */}
          {reportSettings.visibleCards.balanceScoreCard && (
            <article
              className="report-card cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setIsBalancedScorecardDetailOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setIsBalancedScorecardDetailOpen(true);
                }
              }}
              aria-label="Open Balanced Scorecard details"
            >
              <div className="report-card-header flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="report-icon-badge badge-green">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="#1D9C53"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="10" cy="10" r="8.33" />
                      <path d="M7 12.2a2 2 0 0 0 2 2h1.8a2 2 0 0 0 0-4H9.2a2 2 0 0 1 0-4H11a2 2 0 0 1 2 2" />
                      <line x1="10" y1="4.5" x2="10" y2="6" />
                      <line x1="10" y1="14" x2="10" y2="15.5" />
                    </svg>
                  </div>
                  <h2 className="report-card-title">Balance Score Card</h2>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#9ca3af"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>

              <div className="balance-summary-grid">
                <div className="balance-stat-col">
                  <span className="balance-label">Working Day</span>
                  <span className="balance-val text-blue">{data.balanceScoreCard.workingDay}</span>
                </div>
                <div className="balance-stat-col">
                  <span className="balance-label">Time Gone</span>
                  <span className="balance-val text-blue">{data.balanceScoreCard.timeGone}</span>
                </div>
                <div className="balance-stat-col">
                  <span className="balance-label">Remaining</span>
                  <span className="balance-val text-orange">{data.balanceScoreCard.remainingDays} Days</span>
                </div>
                <div className="balance-stat-col">
                  <span className="balance-label">BTG</span>
                  <span className="balance-val text-black">{data.balanceScoreCard.btg}</span>
                </div>
              </div>
            </article>
          )}
        </section>
      </main>

      {/* Report Quick Customize Bottom Sheet Modal */}
      {isCustomizeSheetOpen && (
        <div
          className="report-customize-backdrop"
          onClick={() => setIsCustomizeSheetOpen(false)}
        >
          <div
            className="report-customize-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Customize Report UI"
          >
            <div className="sheet-drag-handle" />

            <div className="report-customize-header">
              <div className="report-customize-title-group">
                <h3 className="report-customize-title">Customize Report UI</h3>
                <span className="report-customize-subtitle">
                  Switch version layout, styles and visible metrics
                </span>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsCustomizeSheetOpen(false)}
                aria-label="Close customization"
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

            <div className="report-customize-body">
              {/* Version Switcher */}
              <div className="report-customize-section">
                <span className="report-customize-sec-title">Report Layout Version</span>
                <div className="report-version-segmented">
                  <button
                    type="button"
                    className={`report-version-seg-btn ${reportSettings.version === 'v1' ? 'is-active' : ''}`}
                    onClick={() => {
                      setReportVersion('v1');
                      notify?.('Switched to Report Version 1 (Classic Centered Gauge)');
                    }}
                  >
                    <span className="seg-btn-title">V1 Classic</span>
                    <span className="seg-btn-subtitle">Centered Gauge & 3 Stats</span>
                  </button>
                  <button
                    type="button"
                    className={`report-version-seg-btn ${reportSettings.version === 'v2' ? 'is-active' : ''}`}
                    onClick={() => {
                      setReportVersion('v2');
                      notify?.('Switched to Report Version 2 (Modern Horizon)');
                    }}
                  >
                    <span className="seg-btn-title">V2 Modern</span>
                    <span className="seg-btn-subtitle">Horizon Gauges & Carousel</span>
                  </button>
                </div>
              </div>

              {/* Card Display Styles */}
              <div className="report-customize-section">
                <span className="report-customize-sec-title">Card Display Styles</span>
                <div className="promo-settings-card-group">
                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">Visit Rate Style</span>
                      <span className="promo-settings-types-hint">Horizon row or centered gauge</span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.callRateStyle === 'gauge' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, callRateStyle: 'gauge' }))}
                      >
                        Horizon Row (V2)
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.callRateStyle === 'bar' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, callRateStyle: 'bar' }))}
                      >
                        Centered Gauge (V1)
                      </button>
                    </div>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">Productive Rate Style</span>
                      <span className="promo-settings-types-hint">Horizon row or centered gauge</span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.productiveRateStyle === 'gauge' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, productiveRateStyle: 'gauge' }))}
                      >
                        Horizon Row (V2)
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.productiveRateStyle === 'bar' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, productiveRateStyle: 'bar' }))}
                      >
                        Centered Gauge (V1)
                      </button>
                    </div>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">Outlets Display Style</span>
                      <span className="promo-settings-types-hint">Carousel or classic table</span>
                    </div>
                    <div className="global-settings-pill-selector">
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.outletsStyle === 'carousel' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, outletsStyle: 'carousel' }))}
                      >
                        Carousel
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${reportSettings.outletsStyle === 'classic' ? 'is-selected' : ''}`}
                        onClick={() => setReportSettings(prev => ({ ...prev, outletsStyle: 'classic' }))}
                      >
                        Table
                      </button>
                    </div>
                  </div>

                  <div className="promo-settings-toggle-row">
                    <div className="promo-settings-toggle-info">
                      <span className="promo-settings-label">Trend Indicators</span>
                      <span className="promo-settings-types-hint">Show percentage trend pills</span>
                    </div>
                    <label className="promo-settings-switch-label">
                      <input
                        type="checkbox"
                        checked={reportSettings.showTrends}
                        onChange={(e) =>
                          setReportSettings(prev => ({ ...prev, showTrends: e.target.checked }))
                        }
                        className="promo-switch-input"
                      />
                      <span className="promo-switch-slider" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Visible Metrics */}
              <div className="report-customize-section">
                <span className="report-customize-sec-title">Visible Cards & Metrics</span>
                <div className="promo-settings-card-group">
                  {[
                    { key: 'callRate', label: 'Visit Rate Card' },
                    { key: 'productiveRate', label: 'Productive Rate Card' },
                    { key: 'outlets', label: 'Outlets Card' },
                    { key: 'tdiContract', label: 'TDI Customer & Contracts' },
                    { key: 'totalSales', label: 'Total Sales Card' },
                    { key: 'performanceLevel', label: 'Performance Level' },
                    { key: 'balanceScoreCard', label: 'Balance Score Card' },
                  ].map(item => {
                    const k = item.key as keyof typeof reportSettings.visibleCards;
                    const isChecked = reportSettings.visibleCards[k];
                    return (
                      <div key={item.key} className="promo-settings-toggle-row">
                        <div className="promo-settings-toggle-info">
                          <span className="promo-settings-label">{item.label}</span>
                        </div>
                        <label className="promo-settings-switch-label">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setReportSettings(prev => ({
                                ...prev,
                                visibleCards: { ...prev.visibleCards, [k]: checked },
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
              </div>
            </div>

            <div className="report-customize-footer">
              <button
                type="button"
                className="report-customize-adv-btn"
                onClick={() => {
                  setIsCustomizeSheetOpen(false);
                  openGlobalSettings('reports');
                }}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                More Settings
              </button>
              <button
                type="button"
                className="report-customize-done-btn"
                onClick={() => setIsCustomizeSheetOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNavigation
        activeNavTab={activeNavTab}
        onNavigateTab={onNavigateTab}
        notify={notify}
      />
    </div>
  );
}

export default ReportsScreen;
