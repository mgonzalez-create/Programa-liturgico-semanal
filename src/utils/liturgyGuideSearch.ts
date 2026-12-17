import {
  ALL_GUIDE_ENTRIES_2024,
  LiturgyGuideParagraph,
} from '../data/lcLiturgyGuideEntries2024';
import {
  GUIDE_CHAPTERS_2024,
  GuideChapterSummary,
  SACRISTY_QUICK_RULES,
  SacristyQuickRule,
  SIX_FIRST_VESPERS_N203,
  TWENTY_FIVE_SOLEMN_MASSES_N151,
} from '../data/lcLiturgyGuide2024';

const SPANISH_STOPWORDS = new Set([
  'a',
  'al',
  'algo',
  'algunas',
  'algunos',
  'ante',
  'como',
  'con',
  'cual',
  'cuales',
  'cuando',
  'cuanta',
  'cuantas',
  'cuanto',
  'cuantos',
  'de',
  'del',
  'donde',
  'e',
  'el',
  'ella',
  'ellas',
  'ellos',
  'en',
  'entre',
  'es',
  'esa',
  'esas',
  'ese',
  'eso',
  'esos',
  'esta',
  'estas',
  'este',
  'esto',
  'estos',
  'fue',
  'ha',
  'han',
  'hasta',
  'hay',
  'la',
  'las',
  'le',
  'les',
  'lo',
  'los',
  'mas',
  'me',
  'mi',
  'muy',
  'ni',
  'o',
  'para',
  'pero',
  'por',
  'porque',
  'puedo',
  'puede',
  'pueden',
  'que',
  'quien',
  'quienes',
  'se',
  'segun',
  'ser',
  'si',
  'sin',
  'sobre',
  'son',
  'su',
  'sus',
  'tal',
  'tan',
  'te',
  'tener',
  'tiene',
  'tienen',
  'toda',
  'todas',
  'todo',
  'todos',
  'tu',
  'un',
  'una',
  'unas',
  'uno',
  'unos',
  'usar',
  'usa',
  'usan',
  'y',
  'ya',
]);

const LITURGICAL_SYNONYM_GROUPS: string[][] = [
  ['vela', 'velas', 'cirio', 'cirios', 'candelero', 'candeleros', 'ceroferario', 'ceroferarios', 'ciriales'],
  ['incienso', 'incensario', 'turiferario', 'naveta', 'incensar', 'inciensa', 'incensan', 'toque', 'toques'],
  ['flor', 'flores', 'florero', 'floreros', 'planta', 'plantas', 'arreglo', 'arreglos', 'adorno'],
  ['sacerdote', 'sacerdotes', 'presbitero', 'presbiteros', 'padre', 'cura', 'celebrante', 'concelebrante', 'concelebrantes'],
  ['acolito', 'acolitos', 'monaguillo', 'monaguillos', 'ministro', 'ministros'],
  ['sobrepelliz', 'sobrepeliz', 'alba', 'sotana', 'casulla', 'dalmatica', 'estola', 'capa', 'pluvial', 'vestidura', 'vestiduras', 'ornamento', 'ornamentos'],
  ['custodia', 'ostensorio', 'exposicion', 'expuesto', 'copon', 'adoracion'],
  ['sagrario', 'tabernaculo', 'lampara', 'llave', 'hostia', 'hostias', 'renovar', 'especies'],
  ['canto', 'cantos', 'cantar', 'canta', 'cantan', 'musica', 'cancion', 'canciones', 'himno', 'himnos', 'coro', 'gregoriano', 'polifonia', 'secuencia'],
  ['organo', 'instrumento', 'instrumentos', 'musical', 'musicales'],
  ['cuaresma', 'cuaresmal', 'laetare', 'penitencia', 'ceniza'],
  ['triduo', 'jueves', 'viernes', 'sabado', 'pascua', 'pascual', 'vigilia', 'resurreccion'],
  ['viacrucis', 'crucis', 'estaciones', 'stabat'],
  ['rosario', 'salve', 'letanias', 'misterios', 'decena'],
  ['completas', 'laudes', 'visperas', 'oficio', 'horas', 'salmodia', 'magnificat', 'benedictus'],
  ['estipendio', 'estipendios', 'intencion', 'intenciones', 'registro', 'computo', 'ad mentem'],
  ['enfermo', 'enfermos', 'viatico', 'habitacion', 'campanilla'],
  ['paz', 'abrazo', 'pax'],
  ['comunion', 'comulgar', 'rodillas', 'intincion', 'purificacion', 'credencia', 'vasos', 'caliz'],
  ['imagen', 'imagenes', 'virgen', 'estatua', 'crucifijo', 'nino', 'guadalupe', 'cubrir', 'cubren', 'retirar'],
  ['mantel', 'blanco', 'telas', 'ambon', 'sede', 'presbiterio', 'alfombra'],
  ['latin', 'vernacula', 'castellano', 'idioma', 'lengua'],
  ['homilia', 'predicacion', 'lectura', 'lecturas', 'evangelio', 'evangeliario', 'monicion', 'moniciones', 'comentarista'],
  ['dolores', 'dolorosa', 'sagrado corazon', 'rey', 'inmaculada', 'epifania', 'navidad', 'pentecostes', 'corpus'],
];

const TOKEN_SYNONYM_MAP: Map<string, string[]> = (() => {
  const map = new Map<string, string[]>();
  for (const group of LITURGICAL_SYNONYM_GROUPS) {
    for (const term of group) {
      map.set(term, group);
    }
  }
  return map;
})();

export function normalizeLiturgicalText(input: string): string {
  return input
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/via\s+crucis/g, 'viacrucis')
    .replace(/[«»"“”'’()[\]{}:;¡!¿?·•—–,/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ParsedLiturgicalQuery {
  raw: string;
  normalized: string;
  quotedPhrases: string[];
  numeralTargets: number[];
  pageTargets: number[];
  citationTargets: string[];
  appendixTargets: number[];
  tokens: string[];
  expandedTokenGroups: Array<{ original: string; variants: string[] }>;
}

export function parseLiturgicalQuery(raw: string): ParsedLiturgicalQuery {
  const trimmed = raw.trim();
  const quotedPhrases: string[] = [];
  const quoteRegex = /["«“]([^"»”]+)["»”]/g;
  let match: RegExpExecArray | null;
  while ((match = quoteRegex.exec(trimmed)) !== null) {
    const cleanPhrase = normalizeLiturgicalText(match[1]);
    if (cleanPhrase) quotedPhrases.push(cleanPhrase);
  }

  const normalized = normalizeLiturgicalText(trimmed);

  // Extract numeral citations like: "n. 234", "nn. 151-156", "num 84", "#155", or bare numbers "234"
  const numeralSet = new Set<number>();
  const appendixSet = new Set<number>();

  const appendixRegex = /\bap(?:endice|\.)?\s*(\d{1,2})\b/gi;
  while ((match = appendixRegex.exec(trimmed)) !== null) {
    const num = Number(match[1]);
    if (num >= 1 && num <= 18) appendixSet.add(num);
  }

  const rangeRegex = /\b(?:nn?\.?|num(?:ero)?s?\.?|#)?\s*(\d{1,3})\s*[-–—]\s*(\d{1,3})\b/gi;
  while ((match = rangeRegex.exec(trimmed)) !== null) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    // Avoid grabbing years like 2014-2024 or protocol numbers
    if (start >= 1 && end >= start && end <= 250 && end - start <= 30) {
      for (let i = start; i <= end; i += 1) numeralSet.add(i);
    }
  }

  const explicitNumeralRegex = /\b(?:nn?\.?|num(?:ero)?s?\.?|#)\s*(\d{1,3})\b/gi;
  while ((match = explicitNumeralRegex.exec(trimmed)) !== null) {
    const n = Number(match[1]);
    if (n >= 1 && n <= 248) numeralSet.add(n);
  }

  // Page citations: "p. 79", "pp. 55-57", "pag 61", "pagina 81"
  const pageSet = new Set<number>();
  const pageRegex = /\b(?:pp?\.?|pag(?:ina)?s?\.?)\s*(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?\b/gi;
  while ((match = pageRegex.exec(trimmed)) !== null) {
    const p1 = Number(match[1]);
    const p2 = match[2] ? Number(match[2]) : p1;
    if (p1 >= 1 && p1 <= 87) {
      const limit = Math.min(87, Math.max(p1, p2));
      for (let p = p1; p <= limit && p - p1 <= 10; p += 1) pageSet.add(p);
    }
  }

  // Bare 1–3 digit numbers in query (when not preceded by p./pag.)
  const bareNums = normalized.match(/\b\d{1,3}\b/g) ?? [];
  for (const rawNum of bareNums) {
    const n = Number(rawNum);
    if (n >= 1 && n <= 248 && !pageSet.has(n)) {
      numeralSet.add(n);
    }
  }

  // Ecclesiastical / legal document citations (e.g., OGMR 117, CE 85, SC 120, CIC 904, DG-LC 3429)
  const citationTargets: string[] = [];
  const docCitRegex =
    /\b(ccg2014|ccic|cic|cce|ce|clc|co|cp|cvv|dc|dd|dp|ee|eg|ei|em|fls|gc|mq|ms|nc|notitiae|notitiæ|ocm|oglh|ogmr|olm|pp|ps|rm|rs|sca|sc|vc|vfc|dg-lc|prot)\b(?:\s*,?\s*(?:c\.?|cc\.?|n\.?)?\s*(\d+[a-z0-9§-]*))?/gi;
  while ((match = docCitRegex.exec(trimmed)) !== null) {
    const code = normalizeLiturgicalText(match[1]);
    const sec = match[2] ? normalizeLiturgicalText(match[2]) : '';
    citationTargets.push(sec ? `${code} ${sec}` : code);
    if (code && !citationTargets.includes(code)) citationTargets.push(code);
  }

  const rawTokens = normalized.split(' ').filter(Boolean);
  const meaningfulTokens = rawTokens.filter(
    (t) =>
      t.length >= 2 &&
      !SPANISH_STOPWORDS.has(t) &&
      t !== 'n' &&
      t !== 'nn' &&
      t !== 'p' &&
      t !== 'pp' &&
      t !== 'pag' &&
      t !== 'pagina',
  );
  // If user only typed stopwords/short words, fall back to rawTokens
  const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

  const expandedTokenGroups = tokens.map((tok) => {
    const variants = new Set<string>([tok]);
    if (tok.endsWith('s') && tok.length > 4) variants.add(tok.slice(0, -1));
    if (tok.endsWith('es') && tok.length > 5) variants.add(tok.slice(0, -2));
    const directSyns = TOKEN_SYNONYM_MAP.get(tok);
    if (directSyns) {
      directSyns.forEach((s) => variants.add(s));
    }
    return { original: tok, variants: Array.from(variants) };
  });

  return {
    raw: trimmed,
    normalized,
    quotedPhrases,
    numeralTargets: Array.from(numeralSet),
    pageTargets: Array.from(pageSet),
    citationTargets,
    appendixTargets: Array.from(appendixSet),
    tokens,
    expandedTokenGroups,
  };
}

function editDistanceBounded(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    let rowMin = dp[0];
    for (let j = 1; j <= b.length; j += 1) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[b.length];
}

function hasFuzzyTokenMatch(token: string, haystackWords: string[]): boolean {
  if (token.length < 5) return false;
  const maxDist = token.length >= 8 ? 2 : 1;
  for (const w of haystackWords) {
    if (w.length < 4) continue;
    if (w[0] !== token[0] && maxDist === 1) continue;
    if (editDistanceBounded(token, w, maxDist) <= maxDist) return true;
  }
  return false;
}

export interface ScoredQuickRule {
  rule: SacristyQuickRule;
  score: number;
  matchReasons: string[];
}

export interface ScoredGuideParagraph {
  entry: LiturgyGuideParagraph;
  score: number;
  matchReasons: string[];
}

export interface ScoredSolemnMass {
  num: number;
  title: string;
  language: string;
  score: number;
}

export interface ScoredChapterSummary {
  chapter: GuideChapterSummary;
  score: number;
}

export interface UnifiedGuideSearchResult {
  query: ParsedLiturgicalQuery;
  quickRules: ScoredQuickRule[];
  paragraphs: ScoredGuideParagraph[];
  solemnMasses: ScoredSolemnMass[];
  firstVespers: string[];
  chapters: ScoredChapterSummary[];
  matchedTermsForHighlight: string[];
}

function scoreFieldMatch(
  parsed: ParsedLiturgicalQuery,
  fields: {
    title: string;
    body: string;
    citations?: string[];
    numeral?: number;
    appendixNumeral?: number;
    page?: number;
    keywords?: string[];
  },
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons = new Set<string>();

  const normTitle = normalizeLiturgicalText(fields.title);
  const normBody = normalizeLiturgicalText(fields.body);
  const normCits = normalizeLiturgicalText((fields.citations ?? []).join(' '));
  const normKeywords = normalizeLiturgicalText((fields.keywords ?? []).join(' '));
  const combined = `${normTitle} ${normBody} ${normCits} ${normKeywords}`.trim();
  const combinedWords = combined.split(' ').filter(Boolean);

  // 1. Exact numeral / appendix / page match
  if (fields.numeral && parsed.numeralTargets.includes(fields.numeral)) {
    score += 140;
    reasons.add(`Numeral n. ${fields.numeral}`);
  }
  if (fields.appendixNumeral && parsed.appendixTargets.includes(fields.appendixNumeral)) {
    score += 140;
    reasons.add(`Apéndice n. ${fields.appendixNumeral}`);
  }
  if (fields.page && parsed.pageTargets.includes(fields.page)) {
    score += 110;
    reasons.add(`Página ${fields.page}`);
  }

  // 2. Canonical ecclesiastical citation match (e.g., "OGMR 117", "CE 85")
  for (const citTarget of parsed.citationTargets) {
    if (!citTarget) continue;
    if (normCits.includes(citTarget) || normBody.includes(citTarget)) {
      score += citTarget.includes(' ') ? 125 : 75;
      reasons.add(`Cita ${citTarget.toUpperCase()}`);
    } else {
      const parts = citTarget.split(' ');
      if (parts.length === 2 && normCits.includes(parts[0]) && normCits.includes(parts[1])) {
        score += 105;
        reasons.add(`Cita ${citTarget.toUpperCase()}`);
      }
    }
  }

  // 3. Exact quoted phrase or full query substring match
  for (const phrase of parsed.quotedPhrases) {
    if (normTitle.includes(phrase)) {
      score += 95;
      reasons.add('Frase exacta en título');
    } else if (combined.includes(phrase)) {
      score += 75;
      reasons.add('Frase exacta');
    }
  }

  if (parsed.normalized.length >= 4 && !parsed.quotedPhrases.length) {
    if (normTitle.includes(parsed.normalized)) {
      score += 75;
      reasons.add('Coincidencia en título');
    } else if (normBody.includes(parsed.normalized)) {
      score += 45;
    }
  }

  // 4. Token-by-token evaluation (exact + synonym + fuzzy)
  let matchedGroups = 0;
  for (const group of parsed.expandedTokenGroups) {
    const orig = group.original;
    let groupMatched = false;

    if (normTitle.includes(orig)) {
      score += 38;
      groupMatched = true;
      reasons.add('Título');
    } else if (normCits.includes(orig)) {
      score += 34;
      groupMatched = true;
      reasons.add('Cita');
    } else if (normKeywords.includes(orig)) {
      score += 28;
      groupMatched = true;
    } else if (normBody.includes(orig)) {
      score += 24;
      groupMatched = true;
    } else {
      // Try synonyms
      const synHit = group.variants.find(
        (v) => v !== orig && (normTitle.includes(v) || normKeywords.includes(v) || normBody.includes(v)),
      );
      if (synHit) {
        score += 14;
        groupMatched = true;
        reasons.add(`Sinónimo: ${synHit}`);
      } else if (hasFuzzyTokenMatch(orig, combinedWords)) {
        score += 11;
        groupMatched = true;
        reasons.add('Aproximación ortográfica');
      }
    }

    if (groupMatched) matchedGroups += 1;
  }

  // Bonus if ALL meaningful tokens matched
  if (
    parsed.expandedTokenGroups.length > 1 &&
    matchedGroups === parsed.expandedTokenGroups.length
  ) {
    score += 42;
  } else if (
    parsed.expandedTokenGroups.length >= 3 &&
    matchedGroups < Math.ceil(parsed.expandedTokenGroups.length * 0.5) &&
    reasons.size === 0
  ) {
    // Penalize weak single-word hits on long natural language questions unless explicit citation matched
    score = Math.floor(score * 0.4);
  }

  return { score, reasons: Array.from(reasons) };
}

export function runLiturgicalGuideSearch(
  rawQuery: string,
  chapterFilter: string = 'all',
): UnifiedGuideSearchResult {
  const parsed = parseLiturgicalQuery(rawQuery);

  const highlightSet = new Set<string>();
  for (const p of parsed.quotedPhrases) highlightSet.add(p);
  for (const g of parsed.expandedTokenGroups) {
    highlightSet.add(g.original);
    g.variants.slice(0, 4).forEach((v) => highlightSet.add(v));
  }
  for (const c of parsed.citationTargets) highlightSet.add(c);
  const matchedTermsForHighlight = Array.from(highlightSet).filter((w) => w.length >= 2);

  if (!parsed.normalized) {
    const baseParagraphs = ALL_GUIDE_ENTRIES_2024.filter(
      (e) => chapterFilter === 'all' || e.chapterId === chapterFilter,
    ).map((entry) => ({ entry, score: 1, matchReasons: [] }));
    return {
      query: parsed,
      quickRules: SACRISTY_QUICK_RULES.map((rule) => ({ rule, score: 1, matchReasons: [] })),
      paragraphs: baseParagraphs,
      solemnMasses: TWENTY_FIVE_SOLEMN_MASSES_N151.map((m) => ({ ...m, score: 1 })),
      firstVespers: SIX_FIRST_VESPERS_N203,
      chapters: GUIDE_CHAPTERS_2024.map((chapter) => ({ chapter, score: 1 })),
      matchedTermsForHighlight: [],
    };
  }

  const quickRules: ScoredQuickRule[] = SACRISTY_QUICK_RULES.map((rule) => {
    const res = scoreFieldMatch(parsed, {
      title: `${rule.occasion} ${rule.quickAnswer}`,
      body: rule.details,
      citations: [rule.reference],
      keywords: rule.keywords,
    });
    return { rule, score: res.score, matchReasons: res.reasons };
  })
    .filter((item) => item.score >= 12)
    .sort((a, b) => b.score - a.score);

  const paragraphs: ScoredGuideParagraph[] = ALL_GUIDE_ENTRIES_2024.filter(
    (entry) => chapterFilter === 'all' || entry.chapterId === chapterFilter,
  )
    .map((entry) => {
      const res = scoreFieldMatch(parsed, {
        title: `${entry.chapterTitle} ${entry.sectionTitle}`,
        body: `${entry.text} ${entry.footnoteText ?? ''}`,
        citations: entry.citations,
        numeral: entry.numeral,
        appendixNumeral: entry.appendixNumeral,
        page: entry.page,
      });
      return { entry, score: res.score, matchReasons: res.reasons };
    })
    .filter((item) => item.score >= 12)
    .sort((a, b) => b.score - a.score || a.entry.page - b.entry.page);

  const solemnMasses: ScoredSolemnMass[] = TWENTY_FIVE_SOLEMN_MASSES_N151.map((m) => {
    const res = scoreFieldMatch(parsed, {
      title: `${m.num}. ${m.title}`,
      body: `${m.title} ${m.language} misa solemne n. 151`,
      numeral: 151,
      page: 55,
    });
    return { ...m, score: res.score };
  })
    .filter((m) => m.score >= 14)
    .sort((a, b) => b.score - a.score);

  const firstVespers = SIX_FIRST_VESPERS_N203.filter((line) => {
    const res = scoreFieldMatch(parsed, {
      title: `Primeras vísperas solemnes ${line}`,
      body: `${line} visperas solemnes n. 203 latin sobrepelliz`,
      numeral: 203,
      page: 68,
    });
    return res.score >= 14;
  });

  const chapters: ScoredChapterSummary[] = GUIDE_CHAPTERS_2024.filter(
    (ch) => chapterFilter === 'all' || ch.id === chapterFilter,
  )
    .map((chapter) => {
      const res = scoreFieldMatch(parsed, {
        title: `${chapter.chapterLabel} ${chapter.title} ${chapter.numbersRange}`,
        body: chapter.highlights.map((h) => `${h.ref} ${h.summary}`).join(' '),
      });
      return { chapter, score: res.score };
    })
    .filter((c) => c.score >= 12)
    .sort((a, b) => b.score - a.score);

  return {
    query: parsed,
    quickRules,
    paragraphs,
    solemnMasses,
    firstVespers,
    chapters,
    matchedTermsForHighlight,
  };
}
