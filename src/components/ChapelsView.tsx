import { RotateCcw } from 'lucide-react';
import { EXTRA_UI_STRINGS, SHEET_EXPORT_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { AcolytePolicy, ChapelSlot, Priest } from '../types/liturgy';

interface ChapelsViewProps {
  chapels: ChapelSlot[];
  priests: Priest[];
  onUpdateSlot: (slotId: string, patch: Partial<ChapelSlot>) => void;
  onResetChapels: () => void;
}

export function ChapelsView({ chapels, priests, onUpdateSlot, onResetChapels }: ChapelsViewProps) {
  const { language, t } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const pTxt = EXTRA_UI_STRINGS[language].acolytePolicy;
  const sExp = SHEET_EXPORT_STRINGS[language];

  const getSlotPolicy = (slot: ChapelSlot): AcolytePolicy => {
    if (slot.acolytePolicy === 'always' || slot.acolytePolicy === 'assign' || slot.acolytePolicy === 'none') {
      return slot.acolytePolicy;
    }
    return slot.needsAcolyte ? 'assign' : 'none';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            {vTxt.chapelsTitle}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {vTxt.chapelsSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetChapels}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.common.reset}
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-4 w-48">{sExp.place}</th>
              <th className="py-2.5 px-3 w-24">{sExp.time}</th>
              <th className="py-2.5 px-3">{sExp.priest}</th>
              <th className="py-2.5 px-4 text-right">{sExp.acolyte}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {chapels.map((slot) => {
              const priestNames = priests.map((p) => p.name);
              const isOpen = slot.priest.trim().toLowerCase() === 'open';
              const options =
                slot.priest.trim() && !isOpen && !priestNames.includes(slot.priest)
                  ? [...priestNames, slot.priest]
                  : priestNames;
              const currentPolicy = getSlotPolicy(slot);

              return (
                <tr key={slot.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2 px-4">
                    <div className="font-medium text-slate-900 whitespace-nowrap">
                      {slot.place.trim() || '— (continuation)'}
                    </div>
                    {slot.isMainChapel && (
                      <div className="text-[11px] text-slate-500 mt-0.5 max-w-[220px]">
                        {pTxt.mainChapelNote}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={slot.time}
                      onChange={(e) => onUpdateSlot(slot.id, { time: e.target.value })}
                      className="w-16 font-mono text-xs tabular-nums bg-transparent border border-transparent hover:border-slate-200 focus:border-indigo-600 focus:bg-white rounded px-2 py-1 focus:outline-none"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <select
                      aria-label={`Default celebrant for ${slot.place.trim() || 'Oratory'} ${slot.time}`}
                      value={slot.priest}
                      onChange={(e) => {
                        const nextPriest = e.target.value;
                        const wasOpen = slot.priest.trim().toLowerCase() === 'open';
                        const willBeOpen = nextPriest.trim().toLowerCase() === 'open';
                        if (slot.isMainChapel) {
                          onUpdateSlot(slot.id, { priest: nextPriest });
                        } else if (willBeOpen) {
                          onUpdateSlot(slot.id, {
                            priest: 'Open',
                            needsAcolyte: false,
                            acolytePolicy: 'none',
                          });
                        } else if (wasOpen && !slot.isRcmcChapel) {
                          onUpdateSlot(slot.id, {
                            priest: nextPriest,
                            needsAcolyte: true,
                            acolytePolicy: 'assign',
                          });
                        } else {
                          onUpdateSlot(slot.id, { priest: nextPriest });
                        }
                      }}
                      className="w-full max-w-xs bg-white border border-slate-200 hover:border-slate-300 focus:border-indigo-600 rounded px-2 py-1 text-sm text-slate-900 focus:outline-none cursor-pointer"
                    >
                      {!slot.isMainChapel && <option value="Open">Open</option>}
                      {options.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-4 text-right whitespace-nowrap">
                    <div
                      className="inline-flex items-center rounded-md border border-slate-200 overflow-hidden bg-white"
                      role="group"
                      aria-label={`${sExp.acolyte} — ${slot.place.trim() || 'Oratory'} ${slot.time}`}
                    >
                      {(
                        [
                          { value: 'always' as const, label: pTxt.always },
                          { value: 'assign' as const, label: pTxt.assign },
                          { value: 'none' as const, label: pTxt.none },
                        ]
                      ).map((opt) => {
                        const active = currentPolicy === opt.value;
                        const activeTone =
                          opt.value === 'none'
                            ? 'bg-slate-700 text-white'
                            : opt.value === 'always'
                              ? 'bg-indigo-700 text-white'
                              : 'bg-indigo-100 text-indigo-900 font-semibold';
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateSlot(slot.id, {
                                acolytePolicy: opt.value,
                                needsAcolyte: opt.value !== 'none',
                              })
                            }
                            className={`px-2.5 py-1 text-[11px] font-medium transition-colors border-r last:border-r-0 border-slate-200 ${
                              active
                                ? activeTone
                                : 'bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
