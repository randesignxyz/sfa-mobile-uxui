'use client';

import React, { useState } from 'react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { NavTab } from './BottomNavigation';
import { SEDetailScreen, SEDetailData } from './SEDetailScreen';

export interface TotalSalesDetailScreenProps {
  onBack: () => void;
  period?: 'DTD' | 'MTD' | 'QTD' | 'YTD';
  notify?: (msg: string) => void;
  activeNavTab?: NavTab;
  onNavigateTab?: (tab: NavTab) => void;
}

interface BreakdownRow {
  category: string;
  target: string;
  actual: string;
  percentage: string;
  btg: string;
  isAchieved?: boolean;
}

interface SEPerformanceItem {
  id: string;
  name: string;
  image?: string;
  completion: string;
  completed: string;
  soValue: string;
  btgAchieve: string;
  isPositive: boolean;
  progressPercent: number;
}

const BREAKDOWN_DATA: BreakdownRow[] = [
  { category: 'VT', target: '20,000', actual: '17,000', percentage: '85%', btg: '3,000', isAchieved: false },
  { category: 'MC', target: '41,000', actual: '43,000', percentage: '105%', btg: '(2,000)', isAchieved: true },
  { category: 'OM', target: '21,200', actual: '21,200', percentage: '100%', btg: '0', isAchieved: true },
  { category: 'GT', target: '67,900', actual: '84,200', percentage: '124%', btg: '(16,300)', isAchieved: true },
  { category: 'HC', target: '4,000', actual: '4,000', percentage: '100%', btg: '0', isAchieved: true },
  { category: 'CS', target: '5,400', actual: '2,700', percentage: '50%', btg: '2,700', isAchieved: false },
  { category: 'WS', target: '9,000', actual: '1,000', percentage: '11%', btg: '8,000', isAchieved: false },
  { category: 'SP', target: '2,000', actual: '10,000', percentage: '500%', btg: '(8,000)', isAchieved: true },
];

const SE_PERFORMANCE_LIST: SEPerformanceItem[] = [
  {
    id: 'se-1',
    name: 'Meng Horn',
    image: '/assets/se-meng-horn.jpg',
    completion: '79%',
    completed: '79%',
    soValue: '$32,483',
    btgAchieve: '108%',
    isPositive: true,
    progressPercent: 100,
  },
  {
    id: 'se-2',
    name: 'Veasna',
    image: '/assets/se-veasna.jpg',
    completion: '50%',
    completed: '53%',
    soValue: '$28,120',
    btgAchieve: '65%',
    isPositive: false,
    progressPercent: 65,
  },
  {
    id: 'se-3',
    name: 'Sokchea',
    image: '/assets/se-sokchea.jpg',
    completion: '94%',
    completed: '78%',
    soValue: '$37,300',
    btgAchieve: '107%',
    isPositive: true,
    progressPercent: 100,
  },
];

const SIX_MONTH_SALES = [
  { month: 'Feb', code: '26', amount: '26,000' },
  { month: 'Mar', code: '62', amount: '62,000' },
  { month: 'Apr', code: '76', amount: '76,000' },
  { month: 'May', code: '23', amount: '23,000' },
  { month: 'Jun', code: '40', amount: '40,000' },
  { month: 'Jul', code: '65', amount: '65,000' },
];

// Mock SE details for drill-down
const SE_DETAILS_MAP: Record<string, SEDetailData> = {
  'se-1': {
    id: 'se-1',
    name: 'Meng Horn',
    image: '/assets/se-meng-horn.jpg',
    breakdown: [
      { category: 'VT', target: '20', actual: '17', percentage: '85%', btg: '3', isAchieved: false },
      { category: 'MC', target: '41', actual: '43', percentage: '105%', btg: '(2)', isAchieved: true },
      { category: 'OM', target: '212', actual: '212', percentage: '100%', btg: '0', isAchieved: true },
      { category: 'MC', target: '679', actual: '842', percentage: '124%', btg: '(163)', isAchieved: true },
      { category: 'VT', target: '4', actual: '4', percentage: '100%', btg: '0', isAchieved: true },
      { category: 'MC', target: '54', actual: '27', percentage: '50%', btg: '3', isAchieved: false },
      { category: 'OM', target: '9', actual: '1', percentage: '11%', btg: '(1)', isAchieved: false },
      { category: 'VT', target: '(2)', actual: '10', percentage: '500%', btg: '11', isAchieved: true },
    ],
    kpiSummary: [
      { title: 'Visit Rate', target: '691', actual: '546', percentage: '79%', btg: '145', isGreen: false },
      { title: 'Productive Rate', target: '483', actual: '383', percentage: '79%', btg: '100', isGreen: false },
      { title: 'SO Value', target: '$26,985', actual: '$32,483', percentage: '120%', btg: '$5,498', isGreen: true },
    ],
  },
  'se-2': {
    id: 'se-2',
    name: 'Veasna',
    image: '/assets/se-veasna.jpg',
    breakdown: [
      { category: 'VT', target: '18', actual: '9', percentage: '50%', btg: '9', isAchieved: false },
      { category: 'MC', target: '38', actual: '20', percentage: '53%', btg: '18', isAchieved: false },
      { category: 'OM', target: '190', actual: '120', percentage: '63%', btg: '70', isAchieved: false },
      { category: 'MC', target: '600', actual: '420', percentage: '70%', btg: '180', isAchieved: false },
      { category: 'VT', target: '4', actual: '2', percentage: '50%', btg: '2', isAchieved: false },
      { category: 'MC', target: '48', actual: '28', percentage: '58%', btg: '20', isAchieved: false },
      { category: 'OM', target: '8', actual: '5', percentage: '63%', btg: '3', isAchieved: false },
      { category: 'VT', target: '10', actual: '6', percentage: '60%', btg: '4', isAchieved: false },
    ],
    kpiSummary: [
      { title: 'Visit Rate', target: '580', actual: '290', percentage: '50%', btg: '290', isGreen: false },
      { title: 'Productive Rate', target: '420', actual: '222', percentage: '53%', btg: '198', isGreen: false },
      { title: 'SO Value', target: '$43,260', actual: '$28,120', percentage: '65%', btg: '$15,140', isGreen: false },
    ],
  },
  'se-3': {
    id: 'se-3',
    name: 'Sokchea',
    image: '/assets/se-sokchea.jpg',
    breakdown: [
      { category: 'VT', target: '24', actual: '25', percentage: '104%', btg: '(1)', isAchieved: true },
      { category: 'MC', target: '45', actual: '48', percentage: '107%', btg: '(3)', isAchieved: true },
      { category: 'OM', target: '230', actual: '245', percentage: '107%', btg: '(15)', isAchieved: true },
      { category: 'MC', target: '710', actual: '760', percentage: '107%', btg: '(50)', isAchieved: true },
      { category: 'VT', target: '5', actual: '5', percentage: '100%', btg: '0', isAchieved: true },
      { category: 'MC', target: '60', actual: '65', percentage: '108%', btg: '(5)', isAchieved: true },
      { category: 'OM', target: '10', actual: '11', percentage: '110%', btg: '(1)', isAchieved: true },
      { category: 'VT', target: '12', actual: '14', percentage: '117%', btg: '(2)', isAchieved: true },
    ],
    kpiSummary: [
      { title: 'Visit Rate', target: '720', actual: '676', percentage: '94%', btg: '44', isGreen: false },
      { title: 'Productive Rate', target: '510', actual: '398', percentage: '78%', btg: '112', isGreen: false },
      { title: 'SO Value', target: '$34,860', actual: '$37,300', percentage: '107%', btg: '$2,440', isGreen: true },
    ],
  },
};

export function TotalSalesDetailScreen({
  onBack,
  period = 'DTD',
  notify,
}: TotalSalesDetailScreenProps) {
  const [selectedSEId, setSelectedSEId] = useState<string | null>(null);

  // If viewing an SE's details
  if (selectedSEId && SE_DETAILS_MAP[selectedSEId]) {
    return (
      <SEDetailScreen
        seData={SE_DETAILS_MAP[selectedSEId]}
        onBack={() => setSelectedSEId(null)}
        notify={notify}
      />
    );
  }

  const periodSummary = {
    DTD: { usd: '150,230', casesCurrent: '50,000', casesTarget: '150,000', achievePct: 33, targetUsd: '$180,000', btg: '$29,770' },
    MTD: { usd: '984,500', casesCurrent: '325,000', casesTarget: '450,000', achievePct: 72, targetUsd: '$1,200,000', btg: '$215,500' },
    QTD: { usd: '2,840,000', casesCurrent: '940,000', casesTarget: '1,350,000', achievePct: 70, targetUsd: '$3,500,000', btg: '$660,000' },
    YTD: { usd: '11,420,000', casesCurrent: '3,800,000', casesTarget: '5,000,000', achievePct: 76, targetUsd: '$15,000,000', btg: '$3,580,000' },
  }[period];

  return (
    <div className="bsc-screen-container" role="region" aria-label="Total Sales Detail">
      {/* Top Header */}
      <header className="bsc-header">
        <DeviceStatusBar time="9:30" showSettingsBtn={false} />

        <div className="bsc-title-row">
          <button
            type="button"
            className="bsc-back-btn"
            onClick={onBack}
            aria-label="Back to Reports"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ca8a04"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <h1 className="bsc-title">Total Sales</h1>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="bsc-main-content">
        {/* Section 1: Target / Case Achievement Card (Matching Figma Outlets & Reports style) */}
        <section className="bsc-section">
          <div className="total-sales-target-card">
            <div className="total-sales-target-header">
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
              <h2 className="total-sales-target-title">Target Sales</h2>
            </div>

            <div className="total-sales-amount-row">
              <span className="total-sales-amount-currency">USD</span>
              <span className="total-sales-amount-digits">{periodSummary.usd}</span>
            </div>

            {/* Case Progress Block */}
            <div className="total-sales-case-block">
              <div className="total-sales-case-labels">
                <div className="total-sales-case-vals">
                  <span className="total-sales-case-label">Case</span>
                  <span className="total-sales-case-current">{periodSummary.casesCurrent}</span>
                  <span className="total-sales-case-slash">/</span>
                  <span className="total-sales-case-target">{periodSummary.casesTarget}</span>
                </div>
                <span className="total-sales-achieve-pct text-green">{periodSummary.achievePct}%</span>
              </div>

              <div className="total-sales-case-track">
                <div
                  className="total-sales-case-bar"
                  style={{ width: `${Math.min(periodSummary.achievePct, 100)}%` }}
                />
              </div>
            </div>

            {/* 3 Metric Summary Row */}
            <div className="total-sales-kpi-summary-grid">
              <div className="total-sales-kpi-col">
                <span className="total-sales-kpi-label">Target</span>
                <span className="total-sales-kpi-val">{periodSummary.targetUsd}</span>
              </div>
              <div className="total-sales-kpi-col">
                <span className="total-sales-kpi-label">Actual</span>
                <span className="total-sales-kpi-val text-green">${periodSummary.usd}</span>
              </div>
              <div className="total-sales-kpi-col">
                <span className="total-sales-kpi-label">%</span>
                <span className="total-sales-kpi-val text-green">{periodSummary.achievePct}%</span>
              </div>
              <div className="total-sales-kpi-col">
                <span className="total-sales-kpi-label">BTG</span>
                <span className="total-sales-kpi-val">{periodSummary.btg}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Breakdown Summary Table (Matching Meng Horn Figma table) */}
        <section className="bsc-section">
          <h2 className="bsc-section-title">Breakdown Summary</h2>

          <div className="se-breakdown-table-card">
            <div className="se-breakdown-table-header">
              <span className="se-col-category">Category</span>
              <span className="se-col-target">Target</span>
              <span className="se-col-actual">Actual</span>
              <span className="se-col-pct">%</span>
              <span className="se-col-btg">BTG</span>
            </div>

            <div className="se-breakdown-table-body">
              {BREAKDOWN_DATA.map((row, idx) => {
                const pctNumber = parseInt(row.percentage.replace('%', ''), 10);
                const isGreen = !isNaN(pctNumber) && pctNumber >= 100;
                return (
                  <div key={idx} className="se-breakdown-row">
                    <span className="se-col-category se-cat-name">{row.category}</span>
                    <span className="se-col-target">{row.target}</span>
                    <span className={`se-col-actual ${isGreen ? 'is-green' : 'is-red'}`}>
                      {row.actual}
                    </span>
                    <span className={`se-col-pct ${isGreen ? 'is-green' : 'is-red'}`}>
                      {row.percentage}
                    </span>
                    <span className="se-col-btg se-btg-val">{row.btg}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: SE Performance List (Matching Balanced Scorecard cards) */}
        <section className="bsc-section">
          <div className="bsc-section-header">
            <h2 className="bsc-section-title">SE Performance List</h2>
            <button
              type="button"
              className="bsc-see-all-btn"
              onClick={() => notify?.('Showing all Sales Executives')}
            >
              See All
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="bsc-se-list">
            {SE_PERFORMANCE_LIST.map((se) => (
              <div
                key={se.id}
                className="bsc-se-card"
                onClick={() => setSelectedSEId(se.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedSEId(se.id);
                  }
                }}
              >
                {/* Top Row: Avatar, Name, Chevron */}
                <div className="bsc-se-header-row">
                  <div className="bsc-se-identity">
                    <div className="bsc-rep-avatar-box">
                      <img
                        src={se.image}
                        alt={se.name}
                        className="bsc-rep-avatar-img"
                      />
                    </div>
                    <span className="bsc-se-name">{se.name}</span>
                  </div>

                  <svg
                    className="bsc-se-chevron"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ca8a04"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>

                {/* Metrics 3-column Grid */}
                <div className="bsc-se-metrics-grid">
                  <div className="bsc-se-metric-col">
                    <span className="bsc-se-metric-label">Completion</span>
                    <span className="bsc-se-metric-val">{se.completion}</span>
                  </div>
                  <div className="bsc-se-metric-col">
                    <span className="bsc-se-metric-label">Completed</span>
                    <span className="bsc-se-metric-val">{se.completed}</span>
                  </div>
                  <div className="bsc-se-metric-col">
                    <span className="bsc-se-metric-label">SO Value</span>
                    <span className="bsc-se-metric-val">{se.soValue}</span>
                  </div>
                </div>

                {/* BTG Progress Row */}
                <div className="bsc-se-btg-row">
                  <span className="bsc-se-btg-label">BTG Achieve</span>
                  <span className={`bsc-se-btg-val ${se.isPositive ? 'is-green' : 'is-red'}`}>
                    {se.btgAchieve}
                  </span>
                </div>

                {/* Progress bar track */}
                <div className="bsc-se-progress-track">
                  <div
                    className={`bsc-se-progress-bar ${se.isPositive ? 'is-green' : 'is-red'}`}
                    style={{ width: `${Math.min(se.progressPercent, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: 6 Month Sales (Matching Outlets Detail Figma card) */}
        <section className="bsc-section">
          <div className="total-sales-history-card">
            <h2 className="total-sales-history-title">6 Month Sales</h2>

            <div className="total-sales-history-list">
              {SIX_MONTH_SALES.map((item) => (
                <div key={item.month} className="total-sales-history-row">
                  <div className="total-sales-month-group">
                    <span className="total-sales-month-name">{item.month}</span>
                    <span className="total-sales-month-code">{item.code}</span>
                  </div>
                  <span className="total-sales-month-amount">{item.amount}</span>
                </div>
              ))}
            </div>

            <div className="total-sales-history-divider" />

            <div className="total-sales-history-total-row">
              <span className="total-sales-history-total-label">Total</span>
              <span className="total-sales-history-total-amount">292,000</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
