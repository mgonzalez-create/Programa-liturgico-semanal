import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileSearch,
  FileText,
  Flame,
  Flower2,
  Music,
  Palette,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  GUIDE_CHAPTERS_2024,
  LC_LITURGY_GUIDE_PDF_PATH,
  SACRISTY_QUICK_CATEGORIES,
  SACRISTY_QUICK_RULES,
  SIX_FIRST_VESPERS_N203,
  SacristyQuickCategoryId,
  TWENTY_FIVE_SOLEMN_MASSES_N151,
} from '../data/lcLiturgyGuide2024';
import { LiturgyGuideParagraph } from '../data/lcLiturgyGuideEntries2024';
import {
  normalizeLiturgicalText,
  runLiturgicalGuideSearch,
} from '../utils/liturgyGuideSearch';

const EXAMPLE_SEARCHES: Array<{ label: string; query: string }> = [
  { label: '¿Cuántas velas encender?', query: 'velas encender' },
  { label: 'n. 234', query: 'n. 234' },
  { label: 'OGMR 117', query: 'OGMR 117' },
  { label: '«sobre el altar»', query: '"sobre el altar"' },
  { label: 'Estola Viernes Santo', query: 'estola viernes santo' },
  { label: 'Incienso Virgen', query: 'incienso virgen' },
  { label: 'Flores en Cuaresma', query: 'flores cuaresma' },
  { label: 'Estipendios (Apéndice)', query: 'estipendio' },
  { label: 'p. 79', query: 'p. 79' },
];

const CHAPTER_FILTER_OPTIONS = [
  { id: 'all', label: 'Todos los capítulos' },
  { id: 'decreto', label: 'Decreto (p. 7)' },
  { id: 'siglas', label: 'Siglas y abreviaturas (pp. 9–10)' },
  { id: 'naturaleza', label: 'Naturaleza y finalidad (nn. 1–4)' },
  { id: 'cap-1', label: 'Cap. I · Principios generales (nn. 5–16)' },
  { id: 'cap-2', label: 'Cap. II · Protagonistas (nn. 17–26)' },
  { id: 'cap-3', label: 'Cap. III · Calendario y fórmulas (nn. 27–45)' },
  { id: 'cap-4', label: 'Cap. IV · Palabra, cantos e instrumentos (nn. 46–70)' },
  { id: 'cap-5', label: 'Cap. V · Celebración Eucarística (nn. 70–164)' },
  { id: 'cap-6', label: 'Cap. VI · Culto fuera de la misa (nn. 165–188)' },
  { id: 'cap-7', label: 'Cap. VII · Liturgia de las Horas (nn. 189–212)' },
  { id: 'cap-8', label: 'Cap. VIII · Rosario y Viacrucis (nn. 213–223)' },
  { id: 'cap-9', label: 'Cap. IX · Capilla, velas y ornamentos (nn. 224–248)' },
  { id: 'apendice', label: 'Apéndice · Estipendios (nn. 1–18)' },
];

function getCategoryIcon(cat: SacristyQuickCategoryId) {
  switch (cat) {
    case 'velas':
      return <Flame className="w-4 h-4 text-amber-600 shrink-0" />;
    case 'colores':
      return <Palette className="w-4 h-4 text-indigo-600 shrink-0" />;
    case 'cantos':
      return <Music className="w-4 h-4 text-emerald-700 shrink-0" />;
    case 'incienso':
      return <Sparkles className="w-4 h-4 text-rose-700 shrink-0" />;
    case 'altar':
      return <Flower2 className="w-4 h-4 text-teal-700 shrink-0" />;
    case 'adoracion':
      return <BookOpen className="w-4 h-4 text-violet-700 shrink-0" />;
  }
}

function formatEntryBadge(entry: LiturgyGuideParagraph): string {
  if (entry.kind === 'decree') return 'Decreto';
  if (entry.kind === 'sigla') return entry.sectionTitle;
  if (entry.kind === 'appendix') {
    return entry.appendixNumeral ? `Apéndice n. ${entry.appendixNumeral}` : 'Apéndice';
  }
  return entry.numeral ? `n. ${entry.numeral}` : entry.sectionTitle;
}

function HighlightedText({
  text,
  terms,
}: {
  text: string;
  terms: string[];
}) {
  if (!terms.length || !text) return <>{text}</>;

  // Build normalized string alongside a map from normalized index -> original index
  let normStr = '';
  const origStartMap: number[] = [];
  const origEndMap: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const mapped =
      ch === 'æ' || ch === 'Æ'
        ? 'ae'
        : ch === 'œ' || ch === 'Œ'
        ? 'oe'
        : ch
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    for (let k = 0; k < mapped.length; k += 1) {
      normStr += mapped[k];
      origStartMap.push(i);
      origEndMap.push(i + 1);
    }
  }

  const intervals: Array<[number, number]> = [];
  const uniqueTerms = Array.from(
    new Set(terms.map((t) => normalizeLiturgicalText(t)).filter((t) => t.length >= 2)),
  ).sort((a, b) => b.length - a.length);

  for (const term of uniqueTerms) {
    let idx = normStr.indexOf(term);
    while (idx !== -1) {
      const origS = origStartMap[idx];
      const origE = origEndMap[idx + term.length - 1];
      if (origS !== undefined && origE !== undefined) {
        intervals.push([origS, origE]);
      }
      idx = normStr.indexOf(term, idx + term.length);
    }
  }

  if (intervals.length === 0) return <>{text}</>;

  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: Array<[number, number]> = [];
  for (const iv of intervals) {
    const last = merged[merged.length - 1];
    if (!last || iv[0] > last[1]) {
      merged.push([...iv]);
    } else if (iv[1] > last[1]) {
      last[1] = iv[1];
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([s, e], i) => {
    if (s > cursor) {
      parts.push(<span key={`t-${i}`}>{text.slice(cursor, s)}</span>);
    }
    parts.push(
      <mark
        key={`m-${i}`}
        className="bg-amber-200/80 text-stone-950 rounded px-0.5 font-medium"
      >
        {text.slice(s, e)}
      </mark>,
    );
    cursor = e;
  });
  if (cursor < text.length) {
    parts.push(<span key="t-end">{text.slice(cursor)}</span>);
  }
  return <>{parts}</>;
}

export const LiturgyGuideView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SacristyQuickCategoryId | 'all'>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'lookup' | 'fulltext' | 'solemn' | 'chapters' | 'pdf'>('lookup');
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfPageInput, setPdfPageInput] = useState<string>('1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const searchResult = useMemo(
    () => runLiturgicalGuideSearch(searchQuery, chapterFilter),
    [searchQuery, chapterFilter],
  );

  const hasActiveQuery = searchResult.query.normalized.length > 0;

  const filteredQuickRules = useMemo(() => {
    if (activeCategory === 'all') return searchResult.quickRules;
    return searchResult.quickRules.filter((r) => r.rule.category === activeCategory);
  }, [activeCategory, searchResult.quickRules]);

  const openPdfAtPage = (page: number) => {
    const clamped = Math.max(1, Math.min(87, Math.round(page)));
    setPdfPage(clamped);
    setPdfPageInput(String(clamped));
    setViewMode('pdf');
  };

  const handleCopyEntry = (entry: LiturgyGuideParagraph) => {
    const badge = formatEntryBadge(entry);
    const citationStr = entry.citations?.length ? ` [${entry.citations.join('; ')}]` : '';
    const fullCopy = `Guía de liturgia y oración en común (LC, 2024), ${badge} (p. ${entry.page})${citationStr}: «${entry.text}»`;
    navigator.clipboard?.writeText(fullCopy).then(() => {
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === entry.id ? null : cur));
      }, 2200);
    }).catch(() => {
      // Clipboard fallback ignored quietly
    });
  };

  const parsedBadges = useMemo(() => {
    const items: string[] = [];
    if (searchResult.query.numeralTargets.length > 0) {
      items.push(
        `Numeral: ${searchResult.query.numeralTargets.map((n) => `n. ${n}`).join(', ')}`,
      );
    }
    if (searchResult.query.appendixTargets.length > 0) {
      items.push(
        `Apéndice: ${searchResult.query.appendixTargets.map((n) => `n. ${n}`).join(', ')}`,
      );
    }
    if (searchResult.query.pageTargets.length > 0) {
      items.push(`Página: ${searchResult.query.pageTargets.join(', ')}`);
    }
    if (searchResult.query.citationTargets.length > 0) {
      items.push(
        `Cita eclesial: ${searchResult.query.citationTargets
          .filter((c) => c.includes(' ') || searchResult.query.citationTargets.length === 1)
          .slice(0, 3)
          .map((c) => c.toUpperCase())
          .join(', ')}`,
      );
    }
    if (searchResult.query.quotedPhrases.length > 0) {
      items.push(
        `Frase exacta: "${searchResult.query.quotedPhrases.join('", "')}"`,
      );
    }
    return items;
  }, [searchResult.query]);

  return (
    <div className="space-y-6">
      {/* Header & Smart Full-Document Search */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Congregación de los Legionarios de Cristo · Segunda Edición 2024 · Vigente 24 nov 2024
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 mt-1">
              Guía de Liturgia y Oración en Común
            </h2>
            <p className="text-sm text-stone-600 mt-1 max-w-3xl">
              Buscador íntegro de los 248 numerales, Apéndice de estipendios, Siglas y Decreto oficial. Busca por palabras clave, preguntas naturales, numerales (<span className="font-mono text-xs">n. 234</span>), páginas (<span className="font-mono text-xs">p. 79</span>), citas eclesiales (<span className="font-mono text-xs">OGMR 117</span>, <span className="font-mono text-xs">CE 85</span>) o frases exactas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openPdfAtPage(pdfPage)}
              className="px-4 py-2 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              Leer PDF oficial (pág. {pdfPage})
            </button>
            <a
              href={`${LC_LITURGY_GUIDE_PDF_PATH}#page=${pdfPage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir en nueva pestaña
            </a>
          </div>
        </div>

        {/* Search Input + Chapter Filter */}
        <div className="mt-5 space-y-3">
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewMode === 'pdf' || viewMode === 'solemn') {
                    setViewMode('lookup');
                  }
                }}
                placeholder="Ej: velas jueves, n. 234, OGMR 117, «sobre el altar», flores cuaresma, p. 79, estipendios..."
                className="w-full pl-10 pr-10 py-3 rounded-lg border border-stone-300 bg-stone-50/70 focus:bg-white focus:border-stone-900 focus:outline-none text-sm text-stone-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1.5 rounded-md text-stone-400 hover:text-stone-700 absolute right-2 top-1/2 -translate-y-1/2"
                  title="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              value={chapterFilter}
              onChange={(e) => {
                setChapterFilter(e.target.value);
                if (viewMode === 'pdf') setViewMode('fulltext');
              }}
              aria-label="Filtrar por capítulo o sección"
              className="md:w-72 px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm text-stone-800 focus:border-stone-900 focus:outline-none"
            >
              {CHAPTER_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Detected Intent / Reference Tags */}
          {parsedBadges.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-stone-500">Búsqueda detectada:</span>
              {parsedBadges.map((b) => (
                <span
                  key={b}
                  className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px]"
                >
                  {b}
                </span>
              ))}
            </div>
          )}

          {/* Example Search Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-stone-500 mr-1">Prueba buscar:</span>
            {EXAMPLE_SEARCHES.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setChapterFilter('all');
                  setSearchQuery(item.query);
                  if (viewMode === 'pdf' || viewMode === 'solemn') setViewMode('lookup');
                }}
                className="px-2.5 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs text-stone-700 transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Segmented Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('lookup')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'lookup'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {hasActiveQuery ? 'Resultados de búsqueda' : 'Consulta rápida de sacristía'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('fulltext')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                viewMode === 'fulltext'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <FileSearch className="w-3.5 h-3.5" />
              Texto completo y citas ({searchResult.paragraphs.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('solemn')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'solemn'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              25 Misas solemnes y Vísperas
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chapters')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'chapters'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Índice por capítulos
            </button>
            <button
              type="button"
              onClick={() => openPdfAtPage(pdfPage)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'pdf'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Visor PDF oficial
            </button>
          </div>

          <span className="text-xs text-stone-500 tabular-nums">
            {viewMode === 'lookup' &&
              (hasActiveQuery
                ? `${filteredQuickRules.length} rápidas · ${searchResult.paragraphs.length} numerales/citas`
                : `${filteredQuickRules.length} fichas clave de sacristía`)}
            {viewMode === 'fulltext' && `${searchResult.paragraphs.length} apartados indexados`}
            {viewMode === 'solemn' && '25 Misas solemnes (n. 151) · 6 Primeras Vísperas (n. 203)'}
            {viewMode === 'chapters' && `${searchResult.chapters.length} secciones de la Guía`}
            {viewMode === 'pdf' && `Página ${pdfPage} de 87 · Decreto DG-LC 3429-2024`}
          </span>
        </div>
      </section>

      {/* Mode 1: Unified Smart Search Results + Quick Sacristy Cards */}
      {viewMode === 'lookup' && (
        <div className="space-y-6">
          {/* Category Quick Filter Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                activeCategory === 'all'
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
              }`}
            >
              <div className="text-xs font-semibold">Todo</div>
              <div
                className={`text-[11px] mt-0.5 ${
                  activeCategory === 'all' ? 'text-stone-300' : 'text-stone-500'
                }`}
              >
                {searchResult.quickRules.length} fichas clave
              </div>
            </button>
            {SACRISTY_QUICK_CATEGORIES.map((cat) => {
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    selected
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {!selected && getCategoryIcon(cat.id)}
                    <span className="truncate">{cat.label}</span>
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 line-clamp-1 ${
                      selected ? 'text-stone-300' : 'text-stone-500'
                    }`}
                  >
                    {cat.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Empty state only if BOTH quick rules AND full-text entries are 0 */}
          {hasActiveQuery &&
          filteredQuickRules.length === 0 &&
          searchResult.paragraphs.length === 0 &&
          searchResult.solemnMasses.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-medium text-stone-800">
                No se encontraron coincidencias para «{searchQuery}».
              </p>
              <p className="text-xs text-stone-500">
                Prueba otra palabra clave, quita el filtro de capítulo o abre el Visor PDF oficial para revisar el documento completo.
              </p>
            </div>
          ) : (
            <>
              {/* Quick Sacristy Answers */}
              {filteredQuickRules.length > 0 && (
                <div className="space-y-3">
                  {hasActiveQuery && (
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Respuestas rápidas de sacristía ({filteredQuickRules.length})
                      </h3>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredQuickRules.map(({ rule }) => {
                      const catLabel =
                        SACRISTY_QUICK_CATEGORIES.find((c) => c.id === rule.category)?.label ??
                        rule.category;
                      return (
                        <article
                          key={rule.id}
                          className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                              <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
                                {getCategoryIcon(rule.category)}
                                {catLabel}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSearchQuery(rule.reference.split('·')[0].trim())}
                                className="font-mono text-[11px] text-stone-600 hover:text-red-900 underline decoration-stone-300"
                                title="Ver numerales exactos"
                              >
                                {rule.reference}
                              </button>
                            </div>
                            <h4 className="text-sm font-semibold text-stone-900">
                              <HighlightedText
                                text={rule.occasion}
                                terms={searchResult.matchedTermsForHighlight}
                              />
                            </h4>
                            <p className="text-base font-serif font-semibold text-red-900">
                              <HighlightedText
                                text={rule.quickAnswer}
                                terms={searchResult.matchedTermsForHighlight}
                              />
                            </p>
                            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                              <HighlightedText
                                text={rule.details}
                                terms={searchResult.matchedTermsForHighlight}
                              />
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Full-Text Exact Matches (Displayed automatically whenever searching!) */}
              {hasActiveQuery && searchResult.paragraphs.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Coincidencias exactas en la Guía oficial ({searchResult.paragraphs.length})
                    </h3>
                    {searchResult.paragraphs.length > 15 && (
                      <button
                        type="button"
                        onClick={() => setViewMode('fulltext')}
                        className="text-xs font-medium text-red-900 hover:underline"
                      >
                        Ver las {searchResult.paragraphs.length} coincidencias en Texto completo →
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {searchResult.paragraphs.slice(0, 15).map(({ entry, matchReasons }) => (
                      <article
                        key={entry.id}
                        className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-red-50 text-red-900 border border-red-200">
                                {formatEntryBadge(entry)}
                              </span>
                              <span className="font-mono text-[11px] text-stone-500">
                                pág. {entry.page}
                              </span>
                              <span className="text-xs text-stone-500">{entry.chapterTitle}</span>
                            </div>
                            <h4 className="text-sm sm:text-base font-serif font-semibold text-stone-900 mt-1.5">
                              <HighlightedText
                                text={entry.sectionTitle}
                                terms={searchResult.matchedTermsForHighlight}
                              />
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopyEntry(entry)}
                              className="px-2.5 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 text-[11px] font-medium text-stone-700 inline-flex items-center gap-1"
                              title="Copiar numeral y cita"
                            >
                              {copiedId === entry.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-700" />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Copiar cita
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openPdfAtPage(entry.page)}
                              className="px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 text-[11px] font-medium text-stone-800 inline-flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              PDF p. {entry.page}
                            </button>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                          <HighlightedText
                            text={entry.text}
                            terms={searchResult.matchedTermsForHighlight}
                          />
                        </p>

                        {entry.footnoteText && (
                          <p className="text-xs text-stone-600 bg-stone-50 border-l-2 border-stone-300 pl-3 py-1">
                            <HighlightedText
                              text={entry.footnoteText}
                              terms={searchResult.matchedTermsForHighlight}
                            />
                          </p>
                        )}

                        {(entry.citations?.length || matchReasons.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                            {entry.citations?.map((cit) => (
                              <button
                                key={cit}
                                type="button"
                                onClick={() => setSearchQuery(cit)}
                                className="px-2 py-0.5 rounded border border-stone-200 bg-stone-50 hover:bg-stone-100 font-mono text-stone-700"
                                title={`Buscar otras referencias a ${cit}`}
                              >
                                <HighlightedText
                                  text={cit}
                                  terms={searchResult.matchedTermsForHighlight}
                                />
                              </button>
                            ))}
                            {matchReasons.slice(0, 3).map((reason) => (
                              <span
                                key={reason}
                                className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200"
                              >
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Matched Solemn Masses (when searching) */}
              {hasActiveQuery && searchResult.solemnMasses.length > 0 && (
                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-600">
                      Misas solemnes (n. 151) relacionadas ({searchResult.solemnMasses.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => openPdfAtPage(55)}
                      className="text-xs text-stone-600 hover:text-stone-900 underline"
                    >
                      Ver pág. 55–56 en PDF
                    </button>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {searchResult.solemnMasses.slice(0, 6).map((m) => (
                      <div
                        key={m.num}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <span className="text-stone-900">
                          <span className="font-mono text-stone-500 mr-2">
                            {String(m.num).padStart(2, '0')}.
                          </span>
                          <HighlightedText
                            text={m.title}
                            terms={searchResult.matchedTermsForHighlight}
                          />
                        </span>
                        <span className="text-xs text-stone-500 shrink-0">{m.language}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Mode 2: Full-Text & Citations Explorer */}
      {viewMode === 'fulltext' && (
        <div className="space-y-3">
          {searchResult.paragraphs.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-stone-800">
                No hay numerales que coincidan con «{searchQuery}» en el capítulo seleccionado.
              </p>
              <button
                type="button"
                onClick={() => {
                  setChapterFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 px-3 py-1.5 rounded-md border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            searchResult.paragraphs.map(({ entry, matchReasons }) => (
              <article
                key={entry.id}
                className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-red-50 text-red-900 border border-red-200">
                        {formatEntryBadge(entry)}
                      </span>
                      <span className="font-mono text-[11px] text-stone-500">
                        pág. {entry.page}
                      </span>
                      <span className="text-xs text-stone-500">{entry.chapterTitle}</span>
                    </div>
                    <h4 className="text-sm sm:text-base font-serif font-semibold text-stone-900 mt-1.5">
                      <HighlightedText
                        text={entry.sectionTitle}
                        terms={searchResult.matchedTermsForHighlight}
                      />
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyEntry(entry)}
                      className="px-2.5 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 text-[11px] font-medium text-stone-700 inline-flex items-center gap-1"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copiar cita
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openPdfAtPage(entry.page)}
                      className="px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-50 text-[11px] font-medium text-stone-800 inline-flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" />
                      Ver PDF p. {entry.page}
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  <HighlightedText
                    text={entry.text}
                    terms={searchResult.matchedTermsForHighlight}
                  />
                </p>

                {entry.footnoteText && (
                  <p className="text-xs text-stone-600 bg-stone-50 border-l-2 border-stone-300 pl-3 py-1">
                    <HighlightedText
                      text={entry.footnoteText}
                      terms={searchResult.matchedTermsForHighlight}
                    />
                  </p>
                )}

                {(entry.citations?.length || matchReasons.length > 0) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                    {entry.citations?.map((cit) => (
                      <button
                        key={cit}
                        type="button"
                        onClick={() => setSearchQuery(cit)}
                        className="px-2 py-0.5 rounded border border-stone-200 bg-stone-50 hover:bg-stone-100 font-mono text-stone-700"
                      >
                        <HighlightedText
                          text={cit}
                          terms={searchResult.matchedTermsForHighlight}
                        />
                      </button>
                    ))}
                    {matchReasons.slice(0, 3).map((reason) => (
                      <span
                        key={reason}
                        className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200"
                      >
                        {reason}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* Mode 3: 25 Solemn Masses & 6 First Vespers */}
      {viewMode === 'solemn' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-stone-200 rounded-xl p-5">
            <div className="pb-3 mb-4 border-b border-stone-200 flex items-start justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-widest text-stone-500">n. 151 · nn. 152–156</p>
                <h3 className="text-lg font-serif font-semibold text-stone-900 mt-0.5">
                  Las 25 Misas Solemnes en la Legión
                </h3>
                <p className="text-xs text-stone-600 mt-1">
                  Toda la comunidad viste sobrepelliz · Incienso en entrada, Evangelio, ofrendas y Plegaria Eucarística · 4 o 6 ceroferarios en la Plegaria.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openPdfAtPage(55)}
                className="px-2.5 py-1 rounded-md border border-stone-300 text-xs text-stone-700 hover:bg-stone-50 shrink-0"
              >
                PDF p. 55
              </button>
            </div>
            <div className="divide-y divide-stone-100">
              {(hasActiveQuery
                ? searchResult.solemnMasses
                : TWENTY_FIVE_SOLEMN_MASSES_N151.map((m) => ({ ...m, score: 1 }))
              ).map((item) => (
                <div
                  key={item.num}
                  className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs sm:text-sm"
                >
                  <div className="text-stone-900">
                    <span className="font-mono text-stone-500 mr-2 tabular-nums">
                      {String(item.num).padStart(2, '0')}.
                    </span>
                    <span className="font-medium">
                      <HighlightedText
                        text={item.title}
                        terms={searchResult.matchedTermsForHighlight}
                      />
                    </span>
                  </div>
                  <span className="text-xs text-stone-500 shrink-0">{item.language}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-widest text-stone-500">nn. 203–204</p>
                  <h3 className="text-lg font-serif font-semibold text-stone-900 mt-0.5">
                    6 Primeras Vísperas Solemnes
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openPdfAtPage(68)}
                  className="px-2.5 py-1 rounded-md border border-stone-300 text-xs text-stone-700 hover:bg-stone-50 shrink-0"
                >
                  PDF p. 68
                </button>
              </div>
              <p className="text-xs text-stone-600 mt-1 mb-3">
                En casas de formación se cantan en latín. Presidente con alba, estola y capa pluvial; diácono con dalmática; toda la comunidad con sobrepelliz; incienso en el Magnificat.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-stone-800">
                {(hasActiveQuery && searchResult.firstVespers.length > 0
                  ? searchResult.firstVespers
                  : SIX_FIRST_VESPERS_N203
                ).map((line) => (
                  <li key={line} className="pb-2 border-b border-stone-100 last:border-b-0 last:pb-0">
                    <HighlightedText
                      text={line}
                      terms={searchResult.matchedTermsForHighlight}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
              <p className="text-xs uppercase tracking-widest text-stone-500">nn. 206–207 · 83–84</p>
              <h4 className="text-sm font-semibold text-stone-900">Secuencias y Triduo Sacro</h4>
              <p className="text-xs text-stone-600 leading-relaxed">
                Secuencias obligatorias tras la 2.ª lectura en Resurrección, Pentecostés, Corpus Christi y Ntra. Sra. de los Dolores (omitir «Amen/Alleluia» final). Viernes y Sábado Santo: Oficio de Lecturas + Laudes cantado en latín en casas de formación, sin incienso y con <span className="italic">Christus factus est</span> de rodillas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Mode 4: Structured Chapters */}
      {viewMode === 'chapters' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {searchResult.chapters.map(({ chapter: ch }) => (
            <section
              key={ch.id}
              className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-stone-100">
                <div>
                  <span className="text-xs uppercase tracking-widest text-stone-500">
                    {ch.chapterLabel} · {ch.numbersRange}
                  </span>
                  <h3 className="text-base font-serif font-semibold text-stone-900 mt-0.5">
                    <HighlightedText
                      text={ch.title}
                      terms={searchResult.matchedTermsForHighlight}
                    />
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setChapterFilter(ch.id);
                    setViewMode('fulltext');
                  }}
                  className="text-xs font-medium text-red-900 hover:underline whitespace-nowrap shrink-0"
                >
                  Leer numerales →
                </button>
              </div>
              <div className="space-y-2.5">
                {ch.highlights.map((hl) => (
                  <div key={hl.ref} className="text-xs sm:text-sm leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-red-900 mr-2">
                      {hl.ref}
                    </span>
                    <span className="text-stone-700">
                      <HighlightedText
                        text={hl.summary}
                        terms={searchResult.matchedTermsForHighlight}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Mode 5: Official Embedded PDF Viewer with Direct Page Jump */}
      {viewMode === 'pdf' && (
        <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-3 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 bg-stone-50">
            <div className="text-xs text-stone-700">
              <span className="font-semibold">Documento oficial PDF</span>
              <span className="mx-2 text-stone-400">·</span>
              <span>Guía de liturgia y oración en común (2.ª edición, 2024) · Pág. {pdfPage} / 87</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(pdfPageInput);
                  if (!Number.isNaN(parsed)) openPdfAtPage(parsed);
                }}
                className="flex items-center gap-1.5"
              >
                <label htmlFor="pdf-page-jump" className="text-xs text-stone-600">
                  Ir a pág.:
                </label>
                <input
                  id="pdf-page-jump"
                  type="number"
                  min={1}
                  max={87}
                  value={pdfPageInput}
                  onChange={(e) => setPdfPageInput(e.target.value)}
                  className="w-16 px-2 py-1 rounded border border-stone-300 bg-white text-xs text-stone-900"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded border border-stone-300 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700"
                >
                  Ir
                </button>
              </form>
              <a
                href={LC_LITURGY_GUIDE_PDF_PATH}
                download="2024-Guia-de-liturgia-y-oracion-en-comun-LC.pdf"
                className="px-3 py-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0"
              >
                Descargar PDF
              </a>
            </div>
          </div>
          <div className="w-full h-[78vh] bg-stone-100">
            <iframe
              key={`pdf-page-${pdfPage}`}
              title={`Guía de Liturgia y Oración en Común LC 2024 — Página ${pdfPage}`}
              src={`${LC_LITURGY_GUIDE_PDF_PATH}#page=${pdfPage}`}
              className="w-full h-full border-0"
            />
          </div>
        </section>
      )}
    </div>
  );
};
