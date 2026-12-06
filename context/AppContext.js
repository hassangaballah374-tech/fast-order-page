'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

/* لغة لوحة التاجر/الأدمن/التسجيل منفصلة عن لغة زوّار المتاجر: عشان تبديل الزائر للإنجليزي
   في أي متجر ما يقلبش لوحة التاجر. الافتراضي للوحة: عربي لحد ما التاجر نفسه يبدّل. */
const OWN_PATHS = ['/dashboard', '/admin', '/super-admin', '/register', '/login', '/reset-password'];
const langKey = () => {
  try {
    const p = window.location.pathname;
    return OWN_PATHS.some((x) => p === x || p.startsWith(`${x}/`)) ? 'spike_lang_dash' : 'spike_lang';
  } catch { return 'spike_lang'; }
};

export function AppProvider({ children, initialLang = 'ar' }) {
  const [lang, setLang] = useState(initialLang === 'en' ? 'en' : 'ar');
  const [theme, setTheme] = useState('light');
  const [isMobileView, setIsMobileView] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const k = langKey();
      const savedLang = localStorage.getItem(k) || (k === 'spike_lang_dash' ? 'ar' : (initialLang || 'ar'));
      const savedTheme = localStorage.getItem('spike_theme') || 'light';
      const savedMobile = localStorage.getItem('spike_mobile_view') === 'true';

      setLang(savedLang);
      setTheme(savedTheme);
      setIsMobileView(savedMobile);
      syncDom(savedTheme, savedLang);
    } catch (e) {
      console.error(e);
    }
    setMounted(true);
  }, []);

  const syncDom = (currentTheme, currentLang) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    if (currentTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    try { document.cookie = `spike_lang=${currentLang}; path=/; max-age=31536000; samesite=lax`; } catch { /* تجاهل */ }
    root.setAttribute('lang', currentLang);
    root.setAttribute('dir', currentLang === 'ar' ? 'rtl' : 'ltr');
  };

  const toggleLanguage = () => {
    const nextLang = lang === 'ar' ? 'en' : 'ar';
    setLang(nextLang);
    try {
      localStorage.setItem(langKey(), nextLang);
      syncDom(theme, nextLang);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('spike_theme', nextTheme);
      syncDom(nextTheme, lang);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleMobileView = () => {
    setIsMobileView((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('spike_mobile_view', String(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        theme,
        toggleLanguage,
        toggleTheme,
        isDark: theme === 'dark',
        isMobileView,
        toggleMobileView,
      }}
    >
      <div className={theme === 'dark' ? 'dark' : ''} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        {children}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    return {
      lang: 'ar',
      theme: 'light',
      isDark: false,
      isMobileView: false,
      toggleLanguage: () => {},
      toggleTheme: () => {},
      toggleMobileView: () => {},
    };
  }
  return ctx;
}
