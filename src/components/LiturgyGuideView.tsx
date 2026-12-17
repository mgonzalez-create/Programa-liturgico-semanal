import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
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

const QUICK_PROMPTS = [
  '¿Cuántas velas encender?',
  'Colores y vestiduras',
  'Cantos e instrumentos',
  'Incienso',
  'Flores en Cuaresma',
  'Sagrario e imágenes',
  'Exposición y Completas',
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

export const LiturgyGuideView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SacristyQuickCategoryId | 'all'>('all');
  const [viewMode, setViewMode] = useState<'lookup' | 'solemn' | 'chapters' | 'pdf'>('lookup');
  const [showInlinePdf, setShowInlinePdf] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredRules = useMemo(() => {
    return SACRISTY_QUICK_RULES.filter((rule) => {
      if (activeCategory !== 'all' && rule.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        rule.occasion,
        rule.quickAnswer,
        rule.details,
        rule.reference,
        ...rule.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return normalizedQuery
        .split(/\s+/)
        .filter(Boolean)
        .every((word) => haystack.includes(word));
    });
  }, [activeCategory, normalizedQuery]);

  const filteredChapters = useMemo(() => {
    if (!normalizedQuery) return GUIDE_CHAPTERS_2024;
    return GUIDE_CHAPTERS_2024.filter((ch) => {
      const hay = [
        ch.chapterLabel,
        ch.title,
        ch.numbersRange,
        ...ch.highlights.map((h) => `${h.ref} ${h.summary}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  return (
    <div className="space-y-6">
      {/* Header & Quick Search Hero */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500">
              Congregación de los Legionarios de Cristo · Segunda Edición 2024 · Vigente 24 nov 2024
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 mt-1">
              Guía de Liturgia y Oración en Común
            </h2>
            <p className="text-sm text-stone-600 mt-1 max-w-2xl">
              Consulta rápida de sacristía para verificar al instante cuántas velas encender, qué color o vestidura corresponde, cantos, incienso, adorno de capilla y documento completo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setViewMode('pdf');
                setShowInlinePdf(true);
              }}
              className="px-4 py-2 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              Leer documento completo (PDF)
            </button>
            <a
              href={LC_LITURGY_GUIDE_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Abrir en nueva pestaña
            </a>
          </div>
        </div>

        {/* Instant Sacristy Search Bar */}
        <div className="mt-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (viewMode === 'pdf') setViewMode('lookup');
              }}
              placeholder="Busca rápido: ej. velas jueves, estola viernes santo, dalmática, flores cuaresma, Rorate, incienso, sagrario..."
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

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-stone-500 mr-1">Consultas frecuentes:</span>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setViewMode('lookup');
                  setActiveCategory('all');
                  setSearchQuery(
                    prompt === '¿Cuántas velas encender?'
                      ? 'velas'
                      : prompt === 'Colores y vestiduras'
                      ? ''
                      : prompt === 'Cantos e instrumentos'
                      ? ''
                      : prompt === 'Flores en Cuaresma'
                      ? 'cuaresma flores'
                      : prompt === 'Sagrario e imágenes'
                      ? 'sagrario'
                      : prompt === 'Exposición y Completas'
                      ? 'completas'
                      : 'incienso',
                  );
                  if (prompt === 'Colores y vestiduras') setActiveCategory('colores');
                  if (prompt === 'Cantos e instrumentos') setActiveCategory('cantos');
                }}
                className="px-2.5 py-1 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs text-stone-700 transition-colors whitespace-nowrap shrink-0"
              >
                {prompt}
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
              Consulta rápida de sacristía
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
              Índice por capítulos (nn. 1–248)
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('pdf');
                setShowInlinePdf(true);
              }}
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
            {viewMode === 'lookup' && `${filteredRules.length} indicaciones encontradas`}
            {viewMode === 'solemn' && '25 Misas solemnes (n. 151) · 6 Primeras Vísperas (n. 203)'}
            {viewMode === 'chapters' && `${filteredChapters.length} secciones de la Guía`}
            {viewMode === 'pdf' && 'Decreto DG-LC 3429-2024'}
          </span>
        </div>
      </section>

      {/* Mode 1: Quick Sacristy Lookup */}
      {viewMode === 'lookup' && (
        <div className="space-y-4">
          {/* Category Filters */}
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
              <div className={`text-[11px] mt-0.5 ${activeCategory === 'all' ? 'text-stone-300' : 'text-stone-500'}`}>
                {SACRISTY_QUICK_RULES.length} reglas clave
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
                  <div className={`text-[11px] mt-0.5 line-clamp-1 ${selected ? 'text-stone-300' : 'text-stone-500'}`}>
                    {cat.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Reference Cards */}
          {filteredRules.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-stone-800">
                No se encontraron coincidencias directas para «{searchQuery}».
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Prueba otra palabra clave o abre el Visor PDF completo para consultar el texto íntegro.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredRules.map((rule) => {
                const catLabel =
                  SACRISTY_QUICK_CATEGORIES.find((c) => c.id === rule.category)?.label ?? rule.category;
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
                        <span className="font-mono text-[11px] text-stone-500">{rule.reference}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-stone-900">{rule.occasion}</h3>
                      <p className="text-base font-serif font-semibold text-red-900">
                        {rule.quickAnswer}
                      </p>
                      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                        {rule.details}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mode 2: 25 Solemn Masses & 6 First Vespers */}
      {viewMode === 'solemn' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white border border-stone-200 rounded-xl p-5">
            <div className="pb-3 mb-4 border-b border-stone-200">
              <p className="text-xs uppercase tracking-widest text-stone-500">n. 151 · nn. 152–156</p>
              <h3 className="text-lg font-serif font-semibold text-stone-900 mt-0.5">
                Las 25 Misas Solemnes en la Legión
              </h3>
              <p className="text-xs text-stone-600 mt-1">
                Toda la comunidad viste sobrepelliz · Incienso en entrada, Evangelio, ofrendas y Plegaria Eucarística · 4 o 6 ceroferarios en la Plegaria.
              </p>
            </div>
            <div className="divide-y divide-stone-100">
              {TWENTY_FIVE_SOLEMN_MASSES_N151.map((item) => (
                <div
                  key={item.num}
                  className="py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs sm:text-sm"
                >
                  <div className="text-stone-900">
                    <span className="font-mono text-stone-500 mr-2 tabular-nums">
                      {String(item.num).padStart(2, '0')}.
                    </span>
                    <span className="font-medium">{item.title}</span>
                  </div>
                  <span className="text-xs text-stone-500 shrink-0">{item.language}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs uppercase tracking-widest text-stone-500">nn. 203–204</p>
              <h3 className="text-lg font-serif font-semibold text-stone-900 mt-0.5">
                6 Primeras Vísperas Solemnes
              </h3>
              <p className="text-xs text-stone-600 mt-1 mb-3">
                En casas de formación se cantan en latín. Presidente con alba, estola y capa pluvial; diácono con dalmática; toda la comunidad con sobrepelliz; incienso en el Magnificat.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-stone-800">
                {SIX_FIRST_VESPERS_N203.map((line) => (
                  <li key={line} className="pb-2 border-b border-stone-100 last:border-b-0 last:pb-0">
                    {line}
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

      {/* Mode 3: Structured Chapters */}
      {viewMode === 'chapters' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredChapters.map((ch) => (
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
                    {ch.title}
                  </h3>
                </div>
              </div>
              <div className="space-y-2.5">
                {ch.highlights.map((hl) => (
                  <div key={hl.ref} className="text-xs sm:text-sm leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-red-900 mr-2">
                      {hl.ref}
                    </span>
                    <span className="text-stone-700">{hl.summary}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Mode 4: Official Embedded PDF Viewer */}
      {(viewMode === 'pdf' || showInlinePdf) && (
        <section className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-3 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 bg-stone-50">
            <div className="text-xs text-stone-700">
              <span className="font-semibold">Documento oficial PDF</span>
              <span className="mx-2 text-stone-400">·</span>
              <span>Guía de liturgia y oración en común (2.ª edición, 2024)</span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={LC_LITURGY_GUIDE_PDF_PATH}
                download="2024-Guia-de-liturgia-y-oracion-en-comun-LC.pdf"
                className="px-3 py-1.5 rounded-md border border-stone-300 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0"
              >
                Descargar PDF
              </a>
              {viewMode !== 'pdf' && (
                <button
                  type="button"
                  onClick={() => setShowInlinePdf(false)}
                  className="px-2.5 py-1.5 rounded-md text-xs text-stone-500 hover:text-stone-900"
                >
                  Ocultar visor
                </button>
              )}
            </div>
          </div>
          <div className="w-full h-[76vh] bg-stone-100">
            <iframe
              title="Guía de Liturgia y Oración en Común LC 2024"
              src={LC_LITURGY_GUIDE_PDF_PATH}
              className="w-full h-full border-0"
            />
          </div>
        </section>
      )}
    </div>
  );
};
