import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { Brother } from '../types/liturgy';
import { canBrotherRead } from '../utils/schedulerEngine';

interface ReadersViewProps {
  brothers: Brother[];
  onToggleCanRead: (id: string) => void;
  onToggleCanReadEs: (id: string) => void;
  onToggleCanReadEn: (id: string) => void;
  onToggleCanSing: (id: string) => void;
}

export function ReadersView({
  brothers,
  onToggleCanRead,
  onToggleCanReadEs,
  onToggleCanReadEn,
  onToggleCanSing,
}: ReadersViewProps) {
  const { language, t } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const [search, setSearch] = useState('');

  const stripPrefix = (name: string) => name.replace(/^Br\.\s*/i, '').trim();

  const sortGroup = (list: Brother[]) =>
    [...list].sort((a, b) => {
      if (a.year !== b.year) return a.year === 'H2' ? -1 : 1;
      return stripPrefix(a.name).localeCompare(stripPrefix(b.name), 'es', { sensitivity: 'base' });
    });

  const q = search.trim().toLowerCase();

  const humanists = useMemo(
    () =>
      sortGroup(
        brothers.filter(
          (b) => b.group === 'humanist' && (!q || b.name.toLowerCase().includes(q)),
        ),
      ),
    [brothers, q],
  );

  const novices = useMemo(
    () =>
      sortGroup(
        brothers.filter(
          (b) => b.group === 'novice' && (!q || b.name.toLowerCase().includes(q)),
        ),
      ),
    [brothers, q],
  );

  const activeReadersCount = brothers.filter((b) => b.active && canBrotherRead(b)).length;
  const esCount = brothers.filter(
    (b) => b.active && canBrotherRead(b) && b.canReadEs !== false,
  ).length;
  const enCount = brothers.filter(
    (b) => b.active && canBrotherRead(b) && b.canReadEn !== false,
  ).length;
  const singerCount = brothers.filter(
    (b) => b.active && canBrotherRead(b) && Boolean(b.canSing),
  ).length;

  const renderSection = (title: string, subtitle: string, list: Brother[]) => (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {title} ({list.length})
          </h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
              <th className="py-2.5 px-4">Brother</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Year</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Spanish (Tue)</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">English (Wed–Sun)</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Aleluya on Sundays</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Reading</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((b) => {
              const readable = canBrotherRead(b);
              const esChecked = b.canReadEs !== false;
              const enChecked = b.canReadEn !== false;
              const singChecked = Boolean(b.canSing);

              return (
                <tr
                  key={b.id}
                  className={`transition-colors ${
                    readable && b.active ? 'hover:bg-slate-50/70' : 'bg-slate-50/40'
                  }`}
                >
                  <td className="py-2.5 px-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-medium ${
                          readable && b.active ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {b.name}
                      </span>
                      {!b.active && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                          Absent
                        </span>
                      )}
                      {b.excludeFromAcolyte && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                          Excluded from roles
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {b.year === 'H2' ? 'Second Year (H2)' : 'First Year (H1)'}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`Spanish for ${b.name}`}
                        checked={esChecked}
                        onChange={() => onToggleCanReadEs(b.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                      />
                    </label>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`English for ${b.name}`}
                        checked={enChecked}
                        onChange={() => onToggleCanReadEn(b.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                      />
                    </label>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`Aleluya on Sundays ${b.name}`}
                        checked={singChecked}
                        onChange={() => onToggleCanSing(b.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                      />
                    </label>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          readable ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {readable ? 'Active' : 'Disabled'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleCanRead(b.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                          readable
                            ? 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                            : 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                        }`}
                      >
                        {readable ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-sm text-slate-500">
                  No brothers match the search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">{vTxt.readersTitle}</h1>
          <p className="text-sm text-slate-600">
            {vTxt.readersSubtitle} ({activeReadersCount} {t.common.active.toLowerCase()} · ES: {esCount} · EN: {enCount} · Aleluya: {singerCount})
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Rules summary bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 text-xs text-slate-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <span className="font-semibold text-slate-900">Mon & Fri · Latin:</span>{' '}
          All active readers can read (no language exclusion).
        </div>
        <div>
          <span className="font-semibold text-slate-900">Tuesday · Spanish:</span>{' '}
          Requires <strong>Spanish</strong> checkbox (among novices, 2nd year only for now).
        </div>
        <div>
          <span className="font-semibold text-slate-900">Wed, Thu, Sat, Sun · English:</span>{' '}
          Requires <strong>English</strong> checkbox.
        </div>
        <div>
          <span className="font-semibold text-slate-900">Sunday 2nd Reader (*):</span>{' '}
          Also reads <em>Prayers of the Faithful</em> and requires <strong>Aleluya on Sundays</strong>.
        </div>
      </div>

      <div className="space-y-6">
        {renderSection(
          'Humanists',
          'Ordered from Second Year (H2) to First Year (H1).',
          humanists,
        )}
        {renderSection(
          'Novices',
          'On novices week, novices read (and in the 2nd section during humanists week). On Tuesdays in Spanish, only H2 read for now.',
          novices,
        )}
      </div>
    </div>
  );
}
