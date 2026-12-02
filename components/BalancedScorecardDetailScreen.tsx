'use client';

import React, { useState } from 'react';
import { DeviceStatusBar } from './DeviceStatusBar';
import { NavTab } from './BottomNavigation';

import { SEDetailScreen, SEDetailData } from './SEDetailScreen';

export interface SEPerformanceItem {
  id: string;
  name: string;
  image?: string;
  avatarBg?: string;
  avatarInitials?: string;
  completion: string;
  completed: string;
  soValue: string;
  btgAchieve: string;
  isPositive: boolean;
  progressPercent: number;
}

interface KPISummaryItem {
  title: string;
  target: string;
  actual: string;
  percentage: string;
  btg: string;
  isRed: boolean;
}

interface BalancedScorecardDetailScreenProps {
  onBack: () => void;
  period?: string;
  notify?: (msg: string) => void;
  activeNavTab?: NavTab;
  onNavigateTab?: (tab: NavTab) => void;
}

const DEFAULT_KPI_SUMMARY: KPISummaryItem[] = [
  {
    title: 'Visit Rate',
    target: '2,089',
    actual: '1,547',
    percentage: '74%',
    btg: '542',
    isRed: true,
  },
  {
    title: 'Productive Rate',
    target: '1,461',
    actual: '1,023',
    percentage: '70%',
    btg: '438',
    isRed: true,
  },
  {
    title: 'SO Value',
    target: '$99,950',
    actual: '$97,903',
    percentage: '98%',
    btg: '$2,047',
    isRed: true,
  },
];

const DEFAULT_SE_LIST: SEPerformanceItem[] = [
  {
    id: 'se-1',
    name: 'Meng Horn',
    image: '/assets/se-meng-horn.jpg',
    avatarBg: '#e0f2fe',
    avatarInitials: 'MH',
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
    avatarBg: '#fee2e2',
    avatarInitials: 'VS',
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
    avatarBg: '#dcfce7',
    avatarInitials: 'SC',
    completion: '94%',
    completed: '78%',
    soValue: '$37,300',
    btgAchieve: '107%',
    isPositive: true,
    progressPercent: 100,
  },
  {
    id: 'se-4',
    name: 'Sokha Mean',
    image: '/assets/se-sokha.jpg',
    avatarBg: '#fef3c7',
    avatarInitials: 'SM',
    completion: '88%',
    completed: '82%',
    soValue: '$34,900',
    btgAchieve: '102%',
    isPositive: true,
    progressPercent: 100,
  },
  {
    id: 'se-5',
    name: 'Chan Thida',
    image: '/assets/se-veasna.jpg',
    avatarBg: '#f3e8ff',
    avatarInitials: 'CT',
    completion: '62%',
    completed: '58%',
    soValue: '$24,800',
    btgAchieve: '72%',
    isPositive: false,
    progressPercent: 72,
  },
];

const SE_DETAIL_MAP: Record<string, SEDetailData> = {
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

/** Avatar illustration component */
function RepAvatar({
  image,
  name,
  bg = '#e0f2fe',
}: {
  image?: string;
  name?: string;
  bg?: string;
}) {
  return (
    <div className="bsc-rep-avatar-box" style={{ backgroundColor: bg }}>
      {image ? (
        <img
          src={image}
          alt={name || 'Sales Executive'}
          className="bsc-rep-avatar-img"
        />
      ) : (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      )}
    </div>
  );
}

export function BalancedScorecardDetailScreen({
  onBack,
  notify,
}: BalancedScorecardDetailScreenProps) {
  const [showAll, setShowAll] = useState(false);
  const [selectedSEData, setSelectedSEData] = useState<SEDetailData | null>(null);
  const seList = showAll ? DEFAULT_SE_LIST : DEFAULT_SE_LIST.slice(0, 3);

  const handleCardClick = (se: SEPerformanceItem) => {
    const detailData = SE_DETAIL_MAP[se.id] || {
      id: se.id,
      name: se.name,
      breakdown: SE_DETAIL_MAP['se-1'].breakdown,
      kpiSummary: SE_DETAIL_MAP['se-1'].kpiSummary,
    };
    setSelectedSEData(detailData);
  };

  if (selectedSEData) {
    return (
      <SEDetailScreen
        seData={selectedSEData}
        onBack={() => setSelectedSEData(null)}
        notify={notify}
      />
    );
  }

  return (
    <div className="bsc-detail-screen-container">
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
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ca8a04"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <h1 className="bsc-title">Balanced Scorecard</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="bsc-main-content">
        {/* Section 1: KPI Summary */}
        <section className="bsc-section">
          <h2 className="bsc-section-title">KPI Summary</h2>

          <div className="bsc-kpi-summary-card">
            {DEFAULT_KPI_SUMMARY.map((kpi, index) => (
              <div
                key={kpi.title}
                className={`bsc-kpi-sub-item ${index > 0 ? 'has-divider' : ''}`}
              >
                <h3 className="bsc-kpi-sub-title">{kpi.title}</h3>

                <div className="bsc-kpi-metrics-grid">
                  <div className="bsc-kpi-col">
                    <span className="bsc-kpi-col-label">Target</span>
                    <span className="bsc-kpi-col-val">{kpi.target}</span>
                  </div>

                  <div className="bsc-kpi-col">
                    <span className="bsc-kpi-col-label">Actual</span>
                    <span className={`bsc-kpi-col-val ${kpi.isRed ? 'is-red' : ''}`}>
                      {kpi.actual}
                    </span>
                  </div>

                  <div className="bsc-kpi-col">
                    <span className="bsc-kpi-col-label">%</span>
                    <span className={`bsc-kpi-col-val ${kpi.isRed ? 'is-red' : ''}`}>
                      {kpi.percentage}
                    </span>
                  </div>

                  <div className="bsc-kpi-col">
                    <span className="bsc-kpi-col-label">BTG</span>
                    <span className="bsc-kpi-col-val">{kpi.btg}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: SE Performance List */}
        <section className="bsc-section">
          <div className="bsc-section-header-row">
            <h2 className="bsc-section-title">SE Performance List</h2>
            <button
              type="button"
              className="bsc-see-all-btn"
              onClick={() => setShowAll(!showAll)}
              aria-label={showAll ? 'Show top performers' : 'See all performers'}
            >
              <span>{showAll ? 'Show Less' : 'See All'}</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          <div className="bsc-se-card-list">
            {seList.map((se) => (
              <article
                key={se.id}
                className="bsc-se-card"
                onClick={() => handleCardClick(se)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    handleCardClick(se);
                  }
                }}
              >
                {/* Top Row: Avatar, Name, Chevron */}
                <div className="bsc-se-header">
                  <div className="bsc-se-identity">
                    <RepAvatar image={se.image} name={se.name} bg={se.avatarBg} />
                    <span className="bsc-se-name">{se.name}</span>
                  </div>

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ca8a04"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="bsc-se-chevron"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>

                {/* 3 Metrics: Completion, Completed, SO Value */}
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

                {/* BTG Achieve Row & Progress Bar */}
                <div className="bsc-se-btg-row">
                  <span className="bsc-se-btg-label">BTG Achieve</span>
                  <span
                    className={`bsc-se-btg-val ${se.isPositive ? 'is-green' : 'is-red'}`}
                  >
                    {se.btgAchieve}
                  </span>
                </div>

                <div className="bsc-se-progress-track">
                  <div
                    className={`bsc-se-progress-bar ${se.isPositive ? 'is-green' : 'is-red'}`}
                    style={{ width: `${Math.min(se.progressPercent, 100)}%` }}
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
