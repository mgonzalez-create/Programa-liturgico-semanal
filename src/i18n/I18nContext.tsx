import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { TranslationDict, TRANSLATIONS } from './translations';
import { AppLanguage, DeviceViewMode } from './types';

const LS_LANG_KEY = 'ordo_user_lang_v1';
const LS_DEVICE_KEY = 'ordo_user_device_mode_v1';

interface I18nContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDict;
  deviceMode: DeviceViewMode;
  setDeviceMode: (mode: DeviceViewMode) => void;
  viewSchedulesInOwnLanguage: boolean;
  setViewSchedulesInOwnLanguage: (val: boolean) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const VALID_LANGS: AppLanguage[] = ['es', 'en', 'pl', 'pt', 'fr'];
const VALID_DEVICES: DeviceViewMode[] = ['desktop', 'tablet', 'phone'];

function readInitialLanguage(): AppLanguage {
  try {
    const saved = localStorage.getItem(LS_LANG_KEY) as AppLanguage | null;
    if (saved && VALID_LANGS.includes(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'es';
}

function readInitialDeviceMode(): DeviceViewMode {
  try {
    const saved = localStorage.getItem(LS_DEVICE_KEY) as DeviceViewMode | null;
    if (saved && VALID_DEVICES.includes(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'desktop';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(readInitialLanguage);
  const [deviceMode, setDeviceModeState] = useState<DeviceViewMode>(readInitialDeviceMode);
  const [viewSchedulesInOwnLanguage, setViewSchedulesInOwnLanguage] = useState<boolean>(false);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LS_LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const setDeviceMode = (mode: DeviceViewMode) => {
    setDeviceModeState(mode);
    try {
      localStorage.setItem(LS_DEVICE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      t: TRANSLATIONS[language],
      deviceMode,
      setDeviceMode,
      viewSchedulesInOwnLanguage,
      setViewSchedulesInOwnLanguage,
    }),
    [language, deviceMode, viewSchedulesInOwnLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      language: 'es',
      setLanguage: () => {},
      t: TRANSLATIONS.es,
      deviceMode: 'desktop',
      setDeviceMode: () => {},
      viewSchedulesInOwnLanguage: false,
      setViewSchedulesInOwnLanguage: () => {},
    };
  }
  return ctx;
}
