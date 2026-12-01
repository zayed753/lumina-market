'use client';

import { useState, useRef, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { locales, type Locale } from '@/i18n/config';

const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  ar: 'العربية',
};

const LOCALE_FLAGS: Record<Locale, string> = {
  en: '🇬🇧',
  es: '🇪🇸',
  fr: '🇫🇷',
  ar: '🇸🇦',
};

interface Props {
  currentLocale?: string;
}

export default function LanguageSelector({ currentLocale = 'en' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
  }, []);

  async function switchLocale(locale: Locale) {
    setOpen(false);
    await fetch('/api/locale', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale }),
    });
    // Reload to apply new locale (RTL direction and translations)
    window.location.reload();
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select language. Current: ${LOCALE_LABELS[currentLocale as Locale] ?? currentLocale}`}
        className="flex items-center gap-1 border border-transparent hover:border-white p-2 rounded text-sm"
      >
        <Globe className="w-4 h-4" />
        <span className="hidden md:inline font-bold">{(currentLocale || "en").toUpperCase()}</span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Language"
          className="absolute right-0 mt-1 w-40 bg-white text-black rounded shadow-lg z-50 py-1"
        >
          {locales.map((locale) => (
            <li key={locale} role="option" aria-selected={locale === currentLocale}>
              <button
                onClick={() => switchLocale(locale)}
                className={`w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-sm ${locale === currentLocale ? 'font-semibold bg-gray-50' : ''
                  }`}
              >
                <span>{LOCALE_FLAGS[locale]}</span>
                <span>{LOCALE_LABELS[locale]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
