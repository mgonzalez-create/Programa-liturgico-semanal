import { CalendarPlus, Check, Minus, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HomilyAssignment, Priest } from '../types/liturgy';
import { formatHomilyDateLabel } from '../utils/liturgicalCalendar';

interface PriestsViewProps {
  priests: Priest[];
  homilies: HomilyAssignment[];
  weekStartDate: string;
  weekEndDate: string;
  onToggleActive: (id: string) => void;
  onToggleNeedsAcolyte: (id: string) => void;
  onToggleHomilyEligible: (id: string) => void;
  onAddHomily: (date: string, priestName: string) => void;
  onRemoveHomily: (homilyId: string) => void;
  onAddPriest: (priest: Priest) => void;
  onDeletePriest: (id: string) => void;
  onResetPriests: () => void;
}

type PriestsFilter = 'all' | 'active' | 'inactive' | 'homily';

export function PriestsView({
  priests,
  homilies,
  weekStartDate,
  weekEndDate,
  onToggleActive,
  onToggleNeedsAcolyte,
  onToggleHomilyEligible,
  onAddHomily,
  onRemoveHomily,
  onAddPriest,
  onDeletePriest,
  onResetPriests,
}: PriestsViewProps) {
  const [filter, setFilter] = useState<PriestsFilter>('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [defaultChapel, setDefaultChapel] = useState('');
  const [rowDates, setRowDates] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return priests.filter((p) => {
      if (filter === 'active' && !p.active) return false;
      if (filter === 'inactive' && p.active) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [priests, filter, search]);

  const activeCount = priests.filter((p) => p.active).length;
  const inactiveCount = priests.length - activeCount;
  const homilyEligibleCount = priests.filter((p) => p.homilyEligible !== false).length;

  const sortedHomilies = useMemo(
    () => [...homilies].sort((a, b) => a.date.localeCompare(b.date)),
    [homilies],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    const formatted = clean.startsWith('Fr.') ? clean : `Fr. ${clean}`;
    onAddPriest({
      id: `custom-pr-${Date.now()}`,
      name: formatted,
      active: true,
      needsAcolyte: true,
      homilyEligible: true,
      defaultChapel: defaultChapel.trim() || undefined,
    });
    setName('');
    setDefaultChapel('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            Official Priests Roster
          </h1>
          <p className="text-sm text-slate-600">
            {activeCount} Active · {inactiveCount} Absent · {homilyEligibleCount} eligible for Homily. Under <strong>Homily</strong>, you can assign any eligible priest as many times as needed with a date.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetPriests}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restore Official Roster
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Filter + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${priests.length})` },
                  { id: 'active', label: `Active (${activeCount})` },
                  { id: 'inactive', label: `Absent (${inactiveCount})` },
                  { id: 'homily', label: `Homily (${homilyEligibleCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search priest..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {filter === 'homily' ? (
            <div className="space-y-5">
              {/* Active week homilies summary */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Assigned Homilies This Week ({sortedHomilies.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Shown under <strong>Homilies</strong> below Gifts. The same priest can be selected multiple times.
                    </p>
                  </div>
                </div>
                {sortedHomilies.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-slate-500">
                    No homilies assigned for this week yet. Check an eligible priest, choose a date, and click <strong>Select</strong>.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {sortedHomilies.map((h) => (
                      <div
                        key={h.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                            {formatHomilyDateLabel(h.date)} ({h.date})
                          </span>
                          <span className="font-medium text-slate-900 truncate">{h.priest}</span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove homily by ${h.priest}`}
                          onClick={() => onRemoveHomily(h.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Homily Eligibility + Date Table (Fr. Icaro [✓] _Date_) */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Homily · Eligible Priests & Date
                  </h2>
                  <p className="text-xs text-slate-500">
                    Check the box to mark a priest as eligible (unlimited reuse) and pick the date of the homily.
                  </p>
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-4">Priest</th>
                      <th className="py-2.5 px-3 text-center">Eligible</th>
                      <th className="py-2.5 px-4 text-right">Date & Assignment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const eligible = p.homilyEligible !== false;
                      const dateVal = rowDates[p.id] ?? weekStartDate;
                      const priestHomilies = sortedHomilies.filter((h) => h.priest === p.name);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-slate-900">
                              {p.name}
                              {!p.active && (
                                <span className="ml-2 text-xs font-normal text-slate-400">
                                  (Absent)
                                </span>
                              )}
                            </div>
                            {priestHomilies.length > 0 && (
                              <div className="text-xs text-indigo-700 mt-0.5">
                                Assigned: {priestHomilies.map((h) => formatHomilyDateLabel(h.date)).join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <label className="inline-flex items-center justify-center cursor-pointer">
                              <input
                                type="checkbox"
                                aria-label={`Eligible for homily ${p.name}`}
                                checked={eligible}
                                onChange={() => onToggleHomilyEligible(p.id)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                              />
                            </label>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="date"
                                aria-label={`Homily date for ${p.name}`}
                                value={dateVal}
                                min={weekStartDate}
                                max={weekEndDate}
                                disabled={!eligible || !p.active}
                                onChange={(e) =>
                                  setRowDates((prev) => ({ ...prev, [p.id]: e.target.value }))
                                }
                                className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400"
                              />
                              <button
                                type="button"
                                disabled={!eligible || !p.active || !dateVal}
                                onClick={() => onAddHomily(dateVal, p.name)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                Select
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                          No priests match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Standard Priests Table */
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="py-2.5 px-4">Priest</th>
                    <th className="py-2.5 px-3">Usual Chapel / Oratory</th>
                    <th className="py-2.5 px-4 text-right">Status & Acolyte</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => {
                    const needsAcolyte = p.needsAcolyte !== false;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 font-medium text-slate-900">{p.name}</td>
                        <td className="py-2.5 px-3 text-xs text-slate-600">
                          {p.defaultChapel || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            aria-pressed={needsAcolyte}
                            title={
                              needsAcolyte
                                ? 'Requires acolyte (click to leave acolyte blank)'
                                : 'Active without acolyte (left blank)'
                            }
                            onClick={() => onToggleNeedsAcolyte(p.id)}
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                              needsAcolyte
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200/70'
                            }`}
                          >
                            {needsAcolyte ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Minus className="w-3 h-3" />
                            )}
                            Acolyte
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleActive(p.id)}
                            className={`text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                              p.active
                                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            {p.active ? 'Active' : 'Absent'}
                          </button>
                          {p.id.startsWith('custom-pr-') && (
                            <button
                              type="button"
                              aria-label={`Delete ${p.name}`}
                              onClick={() => onDeletePriest(p.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                        No priests match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Add Priest Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3 space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Add Priest</h2>
            <p className="text-xs text-slate-500">
              Add new or visiting priests and manage whether they are active or absent this week.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fr. Carlos Méndez"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Usual Chapel or Oratory (optional)
            </label>
            <input
              type="text"
              value={defaultChapel}
              onChange={(e) => setDefaultChapel(e.target.value)}
              placeholder="e.g. Oratory IV (6:35)"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add to Roster
          </button>
        </form>
      </div>
    </div>
  );
}
