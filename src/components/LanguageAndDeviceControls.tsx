import { Check, ChevronDown, Globe, Monitor, Smartphone, Tablet } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { AppLanguage, DeviceViewMode, LANGUAGE_OPTIONS } from '../i18n/types';

interface LanguageSelectorProps {
  compact?: boolean;
}

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { language, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const activeOpt =
    LANGUAGE_OPTIONS.find((o) => o.code === language) ?? LANGUAGE_OPTIONS[0];

  const handleSelect = (code: AppLanguage) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={t.chooseLanguage}
        className={`inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap ${
          compact ? 'px-2 py-1.5 text-[11px] font-medium' : 'px-2.5 py-1.5 text-xs font-medium'
        }`}
      >
        <Globe className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
        <span className="hidden sm:inline">{compact ? activeOpt.shortCode : t.chooseLanguage}</span>
        <span className="sm:hidden">{activeOpt.shortCode}</span>
        <span className="hidden md:inline text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded">
          {activeOpt.shortCode}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.chooseLanguage}
          className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50"
        >
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400 border-b border-slate-100">
            {t.chooseLanguage}
          </div>
          {LANGUAGE_OPTIONS.map((opt) => {
            const isSelected = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.code)}
                className={`w-full px-3 py-2 text-xs flex items-center justify-between transition-colors ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-400 w-5">
                    {opt.shortCode}
                  </span>
                  <span>{opt.nativeName}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-indigo-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface DeviceModeSwitcherProps {
  compact?: boolean;
}

export function DeviceModeSwitcher({ compact = false }: DeviceModeSwitcherProps) {
  const { deviceMode, setDeviceMode, t } = useI18n();

  const items: Array<{ id: DeviceViewMode; label: string; icon: typeof Monitor }> = [
    { id: 'phone', label: t.devicePhone, icon: Smartphone },
    { id: 'tablet', label: t.deviceTablet, icon: Tablet },
    { id: 'desktop', label: t.deviceDesktop, icon: Monitor },
  ];

  return (
    <div
      role="group"
      aria-label={`${t.devicePhone} / ${t.deviceTablet} / ${t.deviceDesktop}`}
      className="inline-flex items-center p-0.5 rounded-md border border-slate-200 bg-slate-100 shrink-0"
    >
      {items.map(({ id, label, icon: Icon }) => {
        const active = deviceMode === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setDeviceMode(id)}
            className={`inline-flex items-center gap-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
              compact ? 'px-1.5 py-1' : 'px-2 py-1'
            } ${
              active
                ? 'bg-white text-indigo-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {!compact && <span className="hidden lg:inline">{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
