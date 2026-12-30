import { Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { Brother, BrotherGroup, FormationYear } from '../types/liturgy';
import { canBrotherRead, sortHumanistsForEucharisticHour } from '../utils/schedulerEngine';

interface RosterViewProps {
  brothers: Brother[];
  eucharisticHour?: [string, string];
  upcomingThursdays?: string[];
  onSelectEucharisticHour?: (index: 0 | 1, brotherName: string) => void;
  onToggleActive: (id: string) => void;
  onToggleExcludeAcolyte: (id: string) => void;
  onToggleCanRead: (id: string) => void;
  onTogglePreachedEucharisticHour: (id: string) => void;
  onUpdateBrotherSize?: (id: string, size: number | null) => void;
  onAddBrother: (brother: Brother) => void;
  onDeleteBrother: (id: string) => void;
  onResetRoster: () => void;
}

type RosterTab = 'all' | BrotherGroup | 'eucharistic_hour';

export function RosterView({
  brothers,
  eucharisticHour = ['', ''],
  upcomingThursdays = [],
  onSelectEucharisticHour,
  onToggleActive,
  onToggleExcludeAcolyte,
  onToggleCanRead,
  onTogglePreachedEucharisticHour,
  onUpdateBrotherSize,
  onAddBrother,
  onDeleteBrother,
  onResetRoster,
}: RosterViewProps) {
  const { language, t } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const [filter, setFilter] = useState<RosterTab>('all');
  const [selectedThuIdx, setSelectedThuIdx] = useState<0 | 1>(0);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [group, setGroup] = useState<BrotherGroup>('humanist');
  const [year, setYear] = useState<FormationYear>('H1');
  const [size, setSize] = useState<string>('2');
  const [excludeFromAcolyte, setExcludeFromAcolyte] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brothers.filter((b) => {
      if (filter === 'eucharistic_hour') return b.group === 'humanist';
      if (filter !== 'all' && b.group !== filter) return false;
      if (q && !b.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [brothers, filter, search]);

  const eucharisticSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = sortHumanistsForEucharisticHour(brothers);
    return q ? sorted.filter((b) => b.name.toLowerCase().includes(q)) : sorted;
  }, [brothers, search]);

  const eucharisticPending = useMemo(
    () => eucharisticSorted.filter((b) => !b.preachedEucharisticHour),
    [eucharisticSorted],
  );
  const eucharisticDone = useMemo(
    () => eucharisticSorted.filter((b) => b.preachedEucharisticHour),
    [eucharisticSorted],
  );

  const noviceCount = brothers.filter((b) => b.group === 'novice').length;
  const humanistCount = brothers.filter((b) => b.group === 'humanist').length;
  const preachedCount = brothers.filter(
    (b) => b.group === 'humanist' && b.preachedEucharisticHour,
  ).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const formattedName = cleanName.startsWith('Br.') ? cleanName : `Br. ${cleanName}`;
    onAddBrother({
      id: `custom-br-${Date.now()}`,
      name: formattedName,
      group,
      year,
      size: size ? Number(size) : null,
      excludeFromAcolyte,
      preachedEucharisticHour: false,
      active: true,
    });
    setName('');
    setExcludeFromAcolyte(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            {vTxt.rosterTitle}
          </h1>
          <p className="text-sm text-slate-600">
            {noviceCount} {vTxt.novice} · {humanistCount} {vTxt.humanist} · {preachedCount} {t.schedule.eucharisticHour}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetRoster}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.common.reset}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Filter + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${brothers.length})` },
                  { id: 'novice', label: `Novices (${noviceCount})` },
                  { id: 'humanist', label: `Humanists (${humanistCount})` },
                  { id: 'eucharistic_hour', label: `Eucharistic Hour (${humanistCount - preachedCount}/${humanistCount})` },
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
                placeholder="Search brother..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {filter === 'eucharistic_hour' ? (
            <div className="space-y-6">
              {/* Top "Select" Box */}
              {onSelectEucharisticHour && upcomingThursdays.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Select Eucharistic Hour Preacher
                      </h2>
                      <p className="text-xs text-slate-500">
                        Select a Thursday and click <strong>Select</strong> in the list below or choose from the dropdown.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {upcomingThursdays.map((thuLabel, idx) => {
                      const slotIdx = idx as 0 | 1;
                      const currentName = eucharisticHour[slotIdx] ?? '';
                      const isSelectedSlot = selectedThuIdx === slotIdx;
                      return (
                        <div
                          key={thuLabel}
                          onClick={() => setSelectedThuIdx(slotIdx)}
                          className={`p-3 rounded-md border transition-colors cursor-pointer space-y-2 ${
                            isSelectedSlot
                              ? 'border-indigo-600 bg-indigo-50/50'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800">{thuLabel}</span>
                            {isSelectedSlot && (
                              <span className="text-[11px] font-medium text-indigo-700">
                                Active slot
                              </span>
                            )}
                          </div>
                          <select
                            aria-label={`Select Eucharistic Hour ${thuLabel}`}
                            value={currentName}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedThuIdx(slotIdx);
                            }}
                            onChange={(e) => onSelectEucharisticHour(slotIdx, e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                          >
                            <option value="">Select brother...</option>
                            {eucharisticPending
                              .filter((b) => b.active && !b.excludeFromAcolyte)
                              .map((b) => (
                                <option key={b.id} value={b.name}>
                                  {b.name} ({b.year})
                                </option>
                              ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Section 1: Pending / In dropdown list */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Available for Eucharistic Hour ({eucharisticPending.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ordered alphabetically from Second Year (H2) to First Year (H1). Click <strong>Select</strong> to assign or check the box if already preached.
                    </p>
                  </div>
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2 px-4">Brother</th>
                      <th className="py-2 px-3">Year</th>
                      {onSelectEucharisticHour && (
                        <th className="py-2 px-3 text-right">Assign</th>
                      )}
                      <th className="py-2 px-4 text-right">Already preached?</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eucharisticPending.map((b) => {
                      const isChosen = eucharisticHour[selectedThuIdx] === b.name;
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2 px-4 font-medium text-slate-900">{b.name}</td>
                          <td className="py-2 px-3 text-xs text-slate-600">
                            {b.year === 'H2' ? 'Second Year (H2)' : 'First Year (H1)'}
                          </td>
                          {onSelectEucharisticHour && (
                            <td className="py-2 px-3 text-right">
                              {b.excludeFromAcolyte ? (
                                <span className="text-xs text-slate-400 italic">Excluded</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectEucharisticHour(selectedThuIdx, isChosen ? '' : b.name)
                                  }
                                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                                    isChosen
                                      ? 'bg-indigo-700 border-indigo-700 text-white'
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {isChosen ? 'Selected' : 'Select'}
                                </button>
                              )}
                            </td>
                          )}
                          <td className="py-2 px-4 text-right">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={Boolean(b.preachedEucharisticHour)}
                                onChange={() => onTogglePreachedEucharisticHour(b.id)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                              />
                              <span>On list</span>
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                    {eucharisticPending.length === 0 && (
                      <tr>
                        <td
                          colSpan={onSelectEucharisticHour ? 4 : 3}
                          className="py-6 text-center text-sm text-slate-500"
                        >
                          All humanists have preached Eucharistic Hour or no matches found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Section 2: Already gave Eucharistic Hour */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Already Preached Eucharistic Hour ({eucharisticDone.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Hidden from the Eucharistic Hour dropdown. Uncheck the box to include them again.
                  </p>
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2 px-4">Brother</th>
                      <th className="py-2 px-3">Year</th>
                      <th className="py-2 px-4 text-right">Preached</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eucharisticDone.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-4 font-medium text-slate-600">{b.name}</td>
                        <td className="py-2 px-3 text-xs text-slate-500">
                          {b.year === 'H2' ? 'Second Year (H2)' : 'First Year (H1)'}
                        </td>
                        <td className="py-2 px-4 text-right">
                          <label className="inline-flex items-center gap-2 text-xs text-indigo-800 font-medium cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={Boolean(b.preachedEucharisticHour)}
                              onChange={() => onTogglePreachedEucharisticHour(b.id)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                            />
                            <span>Preached</span>
                          </label>
                        </td>
                      </tr>
                    ))}
                    {eucharisticDone.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-sm text-slate-500">
                          No brothers marked in this section yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Standard Roster Table */
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="py-2.5 px-4">Brother</th>
                    <th className="py-2.5 px-3">Group & Year</th>
                    <th className="py-2.5 px-3 text-right">Size</th>
                    <th className="py-2.5 px-3">Liturgical Roles</th>
                    <th className="py-2.5 px-3">Reading</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((b) => {
                    const readable = canBrotherRead(b);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-4 font-medium text-slate-900">
                          {b.name}
                          {b.excludeFromAcolyte && (
                            <span className="ml-1 text-slate-400 font-normal">*</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {b.group === 'novice' ? 'Novice' : 'Humanist'} · {b.year}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                          {onUpdateBrotherSize ? (
                            <select
                              aria-label={`Size for ${b.name}`}
                              value={b.size !== null ? String(b.size) : ''}
                              onChange={(e) =>
                                onUpdateBrotherSize(
                                  b.id,
                                  e.target.value === '' ? null : Number(e.target.value),
                                )
                              }
                              className="bg-transparent border border-transparent hover:border-slate-300 focus:border-indigo-600 rounded px-1 py-0.5 text-right font-mono text-xs text-slate-700 focus:outline-none cursor-pointer"
                            >
                              <option value="">—</option>
                              <option value="3">3</option>
                              <option value="2.5">2.5</option>
                              <option value="2">2</option>
                              <option value="1.5">1.5</option>
                              <option value="1">1</option>
                            </select>
                          ) : b.size !== null ? (
                            b.size
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onToggleExcludeAcolyte(b.id)}
                            className={`text-xs font-medium px-2 py-0.5 rounded border transition-colors ${
                              b.excludeFromAcolyte
                                ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {b.excludeFromAcolyte ? 'Excluded' : 'Allowed'}
                          </button>
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => onToggleCanRead(b.id)}
                            className={`text-xs font-medium px-2 py-0.5 rounded border transition-colors ${
                              readable
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {readable ? 'Read' : 'No Read'}
                          </button>
                        </td>
                        <td className="py-2 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => onToggleActive(b.id)}
                            className={`text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                              b.active
                                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            {b.active ? 'Active' : 'Absent'}
                          </button>
                          {b.id.startsWith('custom-br-') && (
                            <button
                              type="button"
                              aria-label={`Delete ${b.name}`}
                              onClick={() => onDeleteBrother(b.id)}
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
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        No brothers match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Add Brother Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3 space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Add Brother</h2>
            <p className="text-xs text-slate-500">
              Add new members or update weekly availability for any brother.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Br. Tomás Mendoza"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Group</label>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value as BrotherGroup)}
                className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
              >
                <option value="novice">Novice</option>
                <option value="humanist">Humanist</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">Year</label>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value as FormationYear)}
                className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
              >
                <option value="H1">H1 (First Year)</option>
                <option value="H2">H2 (Second Year)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Size (Altar Servers / Cross-Bearer)
            </label>
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            >
              <option value="">Not set (—)</option>
              <option value="3">3 (Tallest)</option>
              <option value="2.5">2.5</option>
              <option value="2">2</option>
              <option value="1.5">1.5</option>
              <option value="1">1</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={excludeFromAcolyte}
              onChange={(e) => setExcludeFromAcolyte(e.target.checked)}
              className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
            />
            Exclude from Acolyte column unless explicitly requested
          </label>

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
