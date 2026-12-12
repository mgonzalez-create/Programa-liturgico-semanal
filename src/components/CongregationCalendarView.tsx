import { BookOpen, Calendar, Download, ExternalLink, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  isLcNotableDay,
  LC_CALENDAR_MONTHS,
  LC_CALENDAR_PDF_PATH,
  LcCalendarDay,
} from '../data/lcCalendar2027';
import { LiturgicalColor } from '../types/liturgy';
import { addDays, formatIsoDate, getMondayOfWeek, parseIsoDate } from '../utils/liturgicalCalendar';

interface CongregationCalendarViewProps {
  activeStartDate: string;
  onSelectWeek: (isoDate: string) => void;
}

type DayFilter = 'all' | 'feasts' | 'latin' | 'devotions';

const COLOR_DOT: Record<LiturgicalColor, string> = {
  violet: 'bg-purple-700',
  rose: 'bg-rose-400',
  white: 'bg-amber-100 border border-slate-300',
  green: 'bg-emerald-600',
  red: 'bg-red-600',
};

const COLOR_LABEL_ES: Record<LiturgicalColor, string> = {
  violet: 'Morado',
  rose: 'Rosa',
  white: 'Blanco',
  green: 'Verde',
  red: 'Rojo',
};

const DAY_ES_SHORT: Record<string, string> = {
  Mon: 'Lun',
  Tue: 'Mar',
  Wed: 'Mié',
  Thu: 'Jue',
  Fri: 'Vie',
  Sat: 'Sáb',
  Sun: 'Dom',
};

const MONTH_SHORT_LABELS: Record<string, string> = {
  '2026-12': 'Dic 2026',
  '2027-01': 'Ene 2027',
  '2027-02': 'Feb 2027',
  '2027-03': 'Mar 2027',
  '2027-04': 'Abr 2027',
  '2027-05': 'May 2027',
  '2027-06': 'Jun 2027',
  '2027-07': 'Jul 2027',
  '2027-08': 'Ago 2027',
  '2027-09': 'Sep 2027',
  '2027-10': 'Oct 2027',
  '2027-11': 'Nov 2027',
};

export function CongregationCalendarView({
  activeStartDate,
  onSelectWeek,
}: CongregationCalendarViewProps) {
  const initialYm = useMemo(() => {
    const ym = activeStartDate.slice(0, 7);
    if (LC_CALENDAR_MONTHS.some((m) => m.yearMonth === ym)) return ym;
    return '2026-12';
  }, [activeStartDate]);

  const [selectedYm, setSelectedYm] = useState<string>(initialYm);
  const [filter, setFilter] = useState<DayFilter>('all');
  const [search, setSearch] = useState('');

  const monthObj =
    LC_CALENDAR_MONTHS.find((m) => m.yearMonth === selectedYm) ?? LC_CALENDAR_MONTHS[0];

  const activeEndDate = useMemo(() => {
    const mon = getMondayOfWeek(parseIsoDate(activeStartDate));
    return formatIsoDate(addDays(mon, 6));
  }, [activeStartDate]);

  const filteredDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthObj.days.filter((d) => {
      if (filter === 'feasts') {
        const isMajor =
          d.isFeastday ||
          d.rank === 'solemnity' ||
          d.rank === 'lc_solemnity' ||
          d.rank === 'feast' ||
          d.rank === 'triduum';
        if (!isMajor) return false;
      } else if (filter === 'latin') {
        if (!d.cmLatin && !d.cmLatinOptional && !d.cmSolemnMass && !d.threeReadingsOrSequence) {
          return false;
        }
      } else if (filter === 'devotions') {
        const hasDevotion =
          d.litanyOfSacredHeart ||
          d.sacredHeartFirstFriday ||
          d.devotionalRenewalOfVows ||
          d.consecrationAndAnthem ||
          d.plenaryIndulgence ||
          Boolean(d.middayHymn) ||
          Boolean(d.flowersOrganNote) ||
          d.fastAndAbstinence ||
          d.noAbstinence;
        if (!hasDevotion) return false;
      }

      if (!q) return true;
      const haystack = [
        d.title,
        d.dateIso,
        d.middayHymn ?? '',
        d.flowersOrganNote ?? '',
        ...(d.notes ?? []),
        ...(d.deceasedLc ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [monthObj, filter, search]);

  const renderBadges = (d: LcCalendarDay) => {
    const badges: Array<{ label: string; tone: string }> = [];
    if (d.isFeastday) {
      badges.push({
        label: d.feastScope ? `FEASTDAY (${d.feastScope})` : 'FEASTDAY',
        tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      });
    } else if (d.rank === 'lc_solemnity' || d.rank === 'solemnity') {
      badges.push({
        label: d.rank === 'lc_solemnity' ? 'Solemnidad LC' : 'Solemnidad',
        tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      });
    }
    if (d.cmLatin) {
      badges.push({ label: 'CM: En Latín', tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    } else if (d.cmLatinOptional) {
      badges.push({ label: 'CM: Opcional Latín', tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    } else if (d.cmSolemnMass) {
      badges.push({ label: 'CM: Misa Solemne', tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    }
    if (d.threeReadingsOrSequence) {
      badges.push({ label: '3 Lecturas / Secuencia', tone: 'bg-rose-50 text-rose-800 border-rose-200' });
    }
    if (d.devotionalRenewalOfVows) {
      badges.push({ label: 'Renovación de votos', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' });
    }
    if (d.consecrationAndAnthem) {
      badges.push({ label: 'Consagración e Himno', tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.litanyOfSacredHeart) {
      badges.push({ label: 'Letanías Sag. Corazón', tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.sacredHeartFirstFriday) {
      badges.push({ label: '1er Viernes (CM Sag. Corazón)', tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.fastAndAbstinence) {
      badges.push({ label: 'Ayuno y abstinencia', tone: 'bg-purple-50 text-purple-800 border-purple-200' });
    }
    if (d.noAbstinence) {
      badges.push({ label: 'Sin abstinencia obligatoria', tone: 'bg-slate-50 text-slate-600 border-slate-200' });
    }
    if (d.plenaryIndulgence) {
      badges.push({ label: 'Indulgencia Plenaria', tone: 'bg-slate-50 text-slate-700 border-slate-200' });
    }
    return badges;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-700">
              <BookOpen className="w-3.5 h-3.5" />
              <span>NA Apostolate Houses · Guía de Liturgia Congregacional</span>
            </div>
            <h1 className="font-serif text-2xl font-bold text-slate-900">
              Calendario Mensual 2026–2027
            </h1>
            <p className="text-xs text-slate-600">{monthObj.liturgicalCycleNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={LC_CALENDAR_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ver PDF original
            </a>
            <a
              href={LC_CALENDAR_PDF_PATH}
              download="Calendario_Liturgico_LC_2027_NA.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar PDF
            </a>
          </div>
        </div>

        {/* 12 Months selector */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5 pt-2 border-t border-slate-100">
          {LC_CALENDAR_MONTHS.map((m) => {
            const active = m.yearMonth === monthObj.yearMonth;
            const containsActiveWeek =
              activeStartDate.slice(0, 7) === m.yearMonth ||
              activeEndDate.slice(0, 7) === m.yearMonth;
            return (
              <button
                key={m.yearMonth}
                type="button"
                onClick={() => setSelectedYm(m.yearMonth)}
                className={`px-2.5 py-2 text-xs font-medium rounded-md border text-center transition-colors relative ${
                  active
                    ? 'bg-indigo-700 border-indigo-700 text-white'
                    : containsActiveWeek
                      ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900 hover:bg-indigo-100/70'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {MONTH_SHORT_LABELS[m.yearMonth] ?? m.monthNameEs}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seasonal Directives */}
      {monthObj.directives.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {monthObj.directives.map((block) => (
            <div
              key={block.title}
              className="bg-white border border-slate-200 rounded-lg p-4 space-y-2"
            >
              <h2 className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                {block.title}
              </h2>
              <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                {block.items.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Todos (${monthObj.days.length})` },
              { id: 'feasts', label: 'Feastdays / Solemnidades' },
              { id: 'latin', label: 'CM Latín / 3 Lecturas' },
              { id: 'devotions', label: 'Devociones / Votos / Flores' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                filter === f.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar santo, himno, nota..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Month Days Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">{monthObj.monthNameEs}</h2>
          <span className="text-xs text-slate-500">
            Mostrando {filteredDays.length} de {monthObj.days.length} días
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredDays.map((day) => {
            const isInActiveWeek =
              day.dateIso >= activeStartDate && day.dateIso <= activeEndDate;
            const notable = isLcNotableDay(day);
            const badges = renderBadges(day);
            const dayNum = day.dateIso.slice(8, 10);

            return (
              <div
                key={day.dateIso}
                className={`px-5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors ${
                  isInActiveWeek
                    ? 'bg-indigo-50/50'
                    : notable
                      ? 'bg-white hover:bg-slate-50/70'
                      : 'bg-slate-50/30 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {/* Date column */}
                  <div className="w-16 shrink-0 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {dayNum}
                      </span>
                      <span className="text-xs text-slate-500">
                        {DAY_ES_SHORT[day.dayOfWeekEn] ?? day.dayOfWeekEn}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        title={COLOR_LABEL_ES[day.color]}
                        className={`inline-block w-2.5 h-2.5 rounded-full ${COLOR_DOT[day.color]}`}
                      />
                      <span className="text-[11px] text-slate-500">
                        {COLOR_LABEL_ES[day.color]}
                      </span>
                    </div>
                  </div>

                  {/* Celebration details */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm ${
                          day.isFeastday || day.rank === 'solemnity' || day.rank === 'lc_solemnity'
                            ? 'font-bold text-slate-900'
                            : day.rank === 'sunday' || day.rank === 'feast'
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-800'
                        }`}
                      >
                        {day.title}
                      </span>
                      {isInActiveWeek && (
                        <span className="text-[11px] font-semibold text-indigo-700">
                          · Semana activa
                        </span>
                      )}
                    </div>

                    {badges.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {badges.map((b, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border ${b.tone}`}
                          >
                            {b.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {(day.middayHymn || day.flowersOrganNote || (day.notes && day.notes.length > 0)) && (
                      <div className="text-xs text-slate-600 space-y-0.5">
                        {day.flowersOrganNote && (
                          <div className="text-amber-800 font-medium">{day.flowersOrganNote}</div>
                        )}
                        {day.middayHymn && (
                          <div>
                            <span className="text-slate-500">Himno mediodía:</span>{' '}
                            <span className="italic">{day.middayHymn}</span>
                          </div>
                        )}
                        {day.notes?.map((n, nIdx) => (
                          <div key={nIdx}>{n}</div>
                        ))}
                      </div>
                    )}

                    {day.deceasedLc && day.deceasedLc.length > 0 && (
                      <div className="text-[11px] text-slate-500">
                        Aniversario LC: {day.deceasedLc.join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Jump to week */}
                <button
                  type="button"
                  onClick={() => onSelectWeek(day.dateIso)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-slate-200 rounded-md hover:bg-indigo-50 hover:border-indigo-200 transition-colors shrink-0 self-start"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Ir a esta semana
                </button>
              </div>
            );
          })}

          {filteredDays.length === 0 && (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              No hay días que coincidan con el filtro seleccionado.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
