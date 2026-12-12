import { RotateCcw } from 'lucide-react';
import { ChapelSlot, Priest } from '../types/liturgy';

interface ChapelsViewProps {
  chapels: ChapelSlot[];
  priests: Priest[];
  onUpdateSlot: (slotId: string, patch: Partial<ChapelSlot>) => void;
  onResetChapels: () => void;
}

export function ChapelsView({ chapels, priests, onUpdateSlot, onResetChapels }: ChapelsViewProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            Capillas, Oratorios y Sacerdotes Fijos
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Estructura base de Mass Schedule. Ningún padre tiene acólito fijo: solo se mantiene el grupo (novicio o humanista según la regla) y los acólitos rotan entre semanas y al regenerar.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetChapels}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restaurar plantilla base
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-4 w-44">Lugar</th>
              <th className="py-2.5 px-3 w-24">Hora</th>
              <th className="py-2.5 px-3">Sacerdote asignado</th>
              <th className="py-2.5 px-4 text-right">Asignar Acolyte</th>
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

              return (
                <tr key={slot.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {slot.place.trim() || '— (continuación)'}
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
                      aria-label={`Celebrante por defecto para ${slot.place.trim() || 'Oratory'} ${slot.time}`}
                      value={slot.priest}
                      onChange={(e) => {
                        const nextPriest = e.target.value;
                        const wasOpen = slot.priest.trim().toLowerCase() === 'open';
                        const willBeOpen = nextPriest.trim().toLowerCase() === 'open';
                        if (slot.isMainChapel) {
                          onUpdateSlot(slot.id, { priest: nextPriest, needsAcolyte: true });
                        } else if (willBeOpen) {
                          onUpdateSlot(slot.id, { priest: 'Open', needsAcolyte: false });
                        } else if (wasOpen && !slot.isRcmcChapel) {
                          onUpdateSlot(slot.id, { priest: nextPriest, needsAcolyte: true });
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
                  <td className="py-2 px-4 text-right">
                    {slot.isRcmcChapel ? (
                      <span className="text-xs text-slate-400 italic">En blanco por regla</span>
                    ) : slot.isMainChapel ? (
                      <span className="inline-block px-3 py-1 text-xs font-medium rounded border bg-indigo-50 text-indigo-800 border-indigo-200">
                        Siempre asigna
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateSlot(slot.id, { needsAcolyte: !slot.needsAcolyte })}
                        className={`px-3 py-1 text-xs font-medium rounded border transition-colors ${
                          slot.needsAcolyte
                            ? 'bg-indigo-700 text-white border-indigo-700'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {slot.needsAcolyte ? 'Sí asigna' : 'Sin acólito'}
                      </button>
                    )}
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
