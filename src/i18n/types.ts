export type AppLanguage = 'en' | 'es' | 'pl' | 'pt' | 'fr';
export type DeviceViewMode = 'desktop' | 'tablet' | 'phone';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  shortCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'es', nativeName: 'Español', shortCode: 'ES' },
  { code: 'en', nativeName: 'English', shortCode: 'EN' },
  { code: 'pl', nativeName: 'Polski', shortCode: 'PL' },
  { code: 'pt', nativeName: 'Português', shortCode: 'PT' },
  { code: 'fr', nativeName: 'Français', shortCode: 'FR' },
];
