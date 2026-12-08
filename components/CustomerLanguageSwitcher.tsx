'use client';

import './CustomerLanguageSwitcher.css';
import { useCustomerLanguage } from '@/context/CustomerLanguageContext';

export function CustomerLanguageSwitcher() {
  const { language, setLanguage } = useCustomerLanguage();
  const label = language === 'en' ? 'ប្ដូរទៅភាសាខ្មែរ' : 'Switch to English';
  return (
    <div className="customer-language-switcher">
      <button
        type="button"
        className="customer-language-trigger"
        onClick={() => setLanguage(language === 'en' ? 'km' : 'en')}
        aria-label={label}
        title={label}
      >
        <span className="customer-language-flag" aria-hidden="true">
          {language === 'km' ? '🇰🇭' : '🇬🇧'}
        </span>
      </button>
    </div>
  );
}
