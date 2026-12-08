'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createCustomerTranslator,
  type CustomerLanguage,
} from '@/lib/customer-language';

const english = createCustomerTranslator('en');
type CustomerLanguageState = {
  language: CustomerLanguage;
  setLanguage: (language: CustomerLanguage) => void;
  t: typeof english;
};
const CustomerLanguageContext = createContext<CustomerLanguageState>({
  language: 'en',
  setLanguage: () => {},
  t: english,
});
export const CustomerLanguageProvider = CustomerLanguageContext.Provider;
export const useCustomerLanguage = () => useContext(CustomerLanguageContext);

export function useCustomerLanguageController(): CustomerLanguageState {
  const [language, setCurrentLanguage] = useState<CustomerLanguage>('en');
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem('sfa-customer-language');
        if (saved === 'en' || saved === 'km') setCurrentLanguage(saved);
      } catch {
        /* Language switching still works without browser storage. */
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const setLanguage = useCallback((next: CustomerLanguage) => {
    setCurrentLanguage(next);
    try {
      localStorage.setItem('sfa-customer-language', next);
    } catch {
      /* Optional persistence. */
    }
  }, []);
  const t = useMemo(() => createCustomerTranslator(language), [language]);
  return useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );
}
