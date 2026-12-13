import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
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
              <th className="py-2.5 px-4">Hermano</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Año</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Español (Mar)</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Inglés (Mié–Dom)</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Canta bien (Dom 2º *)</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Lectura</th>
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
                          Ausente
                        </span>
                      )}
                      {b.excludeFromAcolyte && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                          Excluido de actos
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {b.year === 'H2' ? 'Segundo año (H2)' : 'Primer año (H1)'}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`Español para ${b.name}`}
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
                        aria-label={`Inglés para ${b.name}`}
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
                        aria-label={`Canta bien ${b.name}`}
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
                        {readable ? 'Activo' : 'Desactivado'}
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
                        {readable ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-sm text-slate-500">
                  No hay hermanos que coincidan con la búsqueda.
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
          <h1 className="font-serif text-3xl font-bold text-slate-900">Readers (Lectores)</h1>
          <p className="text-sm text-slate-600">
            {activeReadersCount} activos · {esCount} en Español (martes) · {enCount} en Inglés ·{' '}
            {singerCount > 0
              ? `${singerCount} cantan bien (2º lector domingo *)`
              : 'Lista de cantores abierta (2º lector domingo *)'}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar lector..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Rules summary bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 text-xs text-slate-700 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <span className="font-semibold text-slate-900">Lunes y Viernes · Latín:</span>{' '}
          Todos los lectores activos pueden leer (sin exclusión de idioma).
        </div>
        <div>
          <span className="font-semibold text-slate-900">Martes · Español:</span>{' '}
          Requiere casilla <strong>Español</strong> (en novicios, solo 2º año por el momento).
        </div>
        <div>
          <span className="font-semibold text-slate-900">Mié, Jue, Sáb, Dom · Inglés:</span>{' '}
          Requiere casilla <strong>Inglés</strong>.
        </div>
        <div>
          <span className="font-semibold text-slate-900">Domingo 2º lector (*):</span>{' '}
          Lee también <em>Prayers of the Faithful</em> y requiere <strong>Canta bien</strong>.
        </div>
      </div>

      <div className="space-y-6">
        {renderSection(
          'Humanistas',
          'Ordenados de Segundo año (H2) a Primer año (H1).',
          humanists,
        )}
        {renderSection(
          'Novicios',
          'En semana de novicios leen los novicios (y en la 2ª parte durante semana de humanistas). Los martes en español solo leen H2 por el momento.',
          novices,
        )}
      </div>
    </div>
  );
}
