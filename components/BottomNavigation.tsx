'use client';

import React from 'react';

export type NavTab = 'Home' | 'Visit' | 'Order' | 'Customer' | 'Reports';

export interface BottomNavigationProps {
  activeNavTab: NavTab;
  onNavigateTab?: (tab: NavTab) => void;
  notify?: (msg: string) => void;
  className?: string;
}

export function BottomNavigation({
  activeNavTab,
  onNavigateTab,
  notify,
  className = '',
}: BottomNavigationProps) {
  const handleTabClick = (tab: NavTab, disabled = false) => {
    if (disabled) {
      notify?.(`${tab} tab unavailable`);
      return;
    }
    if (onNavigateTab) {
      onNavigateTab(tab);
    } else {
      notify?.(`${tab} tab`);
    }
  };

  return (
    <nav className={`customers-bottom-nav ${className}`} aria-label="Main Navigation">
      {/* Home */}
      <button
        type="button"
        className={`bottom-nav-item ${activeNavTab === 'Home' ? 'is-active' : ''}`}
        disabled
        onClick={() => handleTabClick('Home', true)}
        aria-label="Home unavailable"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5651C3 9.99071 3 9.70353 3.07403 9.43907C3.1396 9.2048 3.24737 8.98446 3.39203 8.78887C3.55534 8.56807 3.78202 8.39176 4.23539 8.03914L11.0177 2.76401C11.369 2.49076 11.5447 2.35414 11.7387 2.30162C11.9098 2.25528 12.0902 2.25528 12.2613 2.30162C12.4553 2.35414 12.631 2.49076 12.9823 2.76402L19.7646 8.03914C20.218 8.39176 20.4447 8.56807 20.608 8.78887C20.7526 8.98446 20.8604 9.2048 20.926 9.43907C21 9.70353 21 9.99071 21 10.5651V17.8C21 18.9201 21 19.4802 20.782 19.908C20.5903 20.2843 20.2843 20.5903 19.908 20.782C19.4802 21 18.9201 21 17.8 21H6.2C5.07989 21 4.51984 21 4.09202 20.782C3.71569 20.5903 3.40973 20.2843 3.21799 19.908C3 19.4802 3 18.9201 3 17.8V10.5651Z" />
        </svg>
        <span className="bottom-nav-label">Home</span>
      </button>

      {/* Visit */}
      <button
        type="button"
        className={`bottom-nav-item ${activeNavTab === 'Visit' ? 'is-active' : ''}`}
        disabled
        onClick={() => handleTabClick('Visit', true)}
        aria-label="Visit unavailable"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 13C13.6569 13 15 11.6569 15 10C15 8.34315 13.6569 7 12 7C10.3431 7 9 8.34315 9 10C9 11.6569 10.3431 13 12 13Z" />
          <path d="M12 22C16 18 20 14.4183 20 10C20 5.58172 16.4183 2 12 2C7.58172 2 4 5.58172 4 10C4 14.4183 8 18 12 22Z" />
        </svg>
        <span className="bottom-nav-label">Visit</span>
      </button>

      {/* Orders */}
      <button
        type="button"
        className={`bottom-nav-item ${activeNavTab === 'Order' ? 'is-active' : ''}`}
        onClick={() => handleTabClick('Order')}
        aria-label="Orders"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="8" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        <span className="bottom-nav-label">Orders</span>
      </button>

      {/* Customer */}
      <button
        type="button"
        className={`bottom-nav-item ${activeNavTab === 'Customer' ? 'is-active' : ''}`}
        onClick={() => handleTabClick('Customer')}
        aria-label="Customer"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span className="bottom-nav-label">Customer</span>
      </button>

      {/* Reports */}
      <button
        type="button"
        className={`bottom-nav-item ${activeNavTab === 'Reports' ? 'is-active' : ''}`}
        onClick={() => handleTabClick('Reports')}
        aria-label="Reports"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="4" y1="20" x2="4" y2="16" />
          <line x1="9" y1="20" x2="9" y2="12" />
          <line x1="14" y1="20" x2="14" y2="8" />
          <line x1="19" y1="20" x2="19" y2="4" />
        </svg>
        <span className="bottom-nav-label">Reports</span>
      </button>
    </nav>
  );
}

export default BottomNavigation;
