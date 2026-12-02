'use client';

import React from 'react';
import { DeviceStatusBar } from './DeviceStatusBar';

export interface BreakdownRow {
  category: string;
  target: string;
  actual: string;
  percentage: string;
  btg: string;
  isAchieved?: boolean;
}

export interface SEKPISummaryItem {
  title: string;
  target: string;
  actual: string;
  percentage: string;
  btg: string;
  isGreen?: boolean;
}

export interface SEDetailData {
  id: string;
  name: string;
  image?: string;
  breakdown: BreakdownRow[];
  kpiSummary: SEKPISummaryItem[];
}

interface SEDetailScreenProps {
  seData: SEDetailData;
  onBack: () => void;
  notify?: (msg: string) => void;
}

export function SEDetailScreen({ seData, onBack }: SEDetailScreenProps) {
  return (
    <div className="se-detail-screen-container">
      {/* Top Header */}
      <header className="se-detail-header">
        <DeviceStatusBar time="9:30" showSettingsBtn={false} />

        <div className="se-detail-title-row">
          <button
            type="button"
            className="se-detail-back-btn"
            onClick={onBack}
            aria-label="Back to Balanced Scorecard"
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

          <div className="se-detail-header-identity">
            <h1 className="se-detail-title">{seData.name}</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="se-detail-main-content">
        {/* Profile Hero Card with 72px Avatar */}
        {seData.image && (
          <div className="se-detail-profile-hero">
            <div className="se-detail-hero-avatar-box">
              <img
                src={seData.image}
                alt={seData.name}
                className="se-detail-hero-avatar-img"
              />
            </div>
            <div className="se-detail-hero-info">
              <h2 className="se-detail-hero-name">{seData.name}</h2>
              <span className="se-detail-hero-role">Sales Executive (SE)</span>
            </div>
          </div>
        )}

        {/* Section 1: Breakdown Summary */}
        <section className="se-detail-section">
          <h2 className="se-detail-section-title">Breakdown Summary</h2>

          <div className="se-breakdown-table-card">
            {/* Table Header */}
            <div className="se-breakdown-table-header">
              <span className="se-col-category">Category</span>
              <span className="se-col-target">Target</span>
              <span className="se-col-actual">Actual</span>
              <span className="se-col-percent">%</span>
              <span className="se-col-btg">BTG</span>
            </div>

            {/* Table Rows */}
            <div className="se-breakdown-table-body">
              {seData.breakdown.map((row, idx) => (
                <div key={idx} className="se-breakdown-table-row">
                  <span className="se-row-category">{row.category}</span>
                  <span className="se-row-target">{row.target}</span>
                  <span
                    className={`se-row-actual ${row.isAchieved ? 'is-green' : 'is-red'}`}
                  >
                    {row.actual}
                  </span>
                  <span
                    className={`se-row-percent ${row.isAchieved ? 'is-green' : 'is-red'}`}
                  >
                    {row.percentage}
                  </span>
                  <span className="se-row-btg">{row.btg}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: KPI Summary */}
        <section className="se-detail-section">
          <h2 className="se-detail-section-title">KPI Summary</h2>

          <div className="se-kpi-summary-card">
            {seData.kpiSummary.map((kpi, idx) => (
              <div
                key={kpi.title}
                className={`se-kpi-sub-item ${idx > 0 ? 'has-divider' : ''}`}
              >
                <h3 className="se-kpi-sub-title">{kpi.title}</h3>

                <div className="se-kpi-metrics-grid">
                  <div className="se-kpi-col">
                    <span className="se-kpi-col-label">Target</span>
                    <span className="se-kpi-col-val">{kpi.target}</span>
                  </div>

                  <div className="se-kpi-col">
                    <span className="se-kpi-col-label">Actual</span>
                    <span
                      className={`se-kpi-col-val ${kpi.isGreen ? 'is-green' : 'is-red'}`}
                    >
                      {kpi.actual}
                    </span>
                  </div>

                  <div className="se-kpi-col">
                    <span className="se-kpi-col-label">%</span>
                    <span
                      className={`se-kpi-col-val ${kpi.isGreen ? 'is-green' : 'is-red'}`}
                    >
                      {kpi.percentage}
                    </span>
                  </div>

                  <div className="se-kpi-col">
                    <span className="se-kpi-col-label">BTG</span>
                    <span className="se-kpi-col-val">{kpi.btg}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
