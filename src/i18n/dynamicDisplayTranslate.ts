import { LiturgicalRule } from '../types/liturgy';
import { AppLanguage } from './types';

const LOCALE_MAP: Record<AppLanguage, string> = {
  es: 'es-ES',
  en: 'en-US',
  pl: 'pl-PL',
  pt: 'pt-BR',
  fr: 'fr-FR',
};

const CHAPEL_NAMES: Record<string, Record<AppLanguage, string>> = {
  'Main Chapel': {
    es: 'Capilla Principal',
    en: 'Main Chapel',
    pl: 'Kaplica Główna',
    pt: 'Capela Principal',
    fr: 'Chapelle Principale',
  },
  'Humanist Chapel': {
    es: 'Capilla de Humanistas',
    en: 'Humanist Chapel',
    pl: 'Kaplica Humanistów',
    pt: 'Capela dos Humanistas',
    fr: 'Chapelle des Humanistes',
  },
  'Novices Chapel': {
    es: 'Capilla de Novicios',
    en: 'Novices Chapel',
    pl: 'Kaplica Nowicjuszy',
    pt: 'Capela dos Noviços',
    fr: 'Chapelle des Novices',
  },
  'RCMC Chapel': {
    es: 'Capilla RCMC',
    en: 'RCMC Chapel',
    pl: 'Kaplica RCMC',
    pt: 'Capela RCMC',
    fr: 'Chapelle RCMC',
  },
  Oratory: {
    es: 'Oratorio',
    en: 'Oratory',
    pl: 'Oratorium',
    pt: 'Oratório',
    fr: 'Oratoire',
  },
};

export function translateChapelPlace(place: string, lang: AppLanguage): string {
  if (!place.trim() || lang === 'en') return place;
  const trimmed = place.trim();
  for (const [key, labels] of Object.entries(CHAPEL_NAMES)) {
    if (key === 'Oratory') {
      if (/^Oratory\b/i.test(trimmed)) {
        return trimmed.replace(/^Oratory/i, labels[lang]);
      }
      continue;
    }
    if (trimmed.toLowerCase() === key.toLowerCase()) {
      return labels[lang];
    }
  }
  return place;
}

const NOTE_LINE_TRANSLATIONS: Array<{
  patterns: RegExp[];
  text: Record<AppLanguage, string>;
}> = [
  {
    patterns: [
      /^Readings:\s*Latin\*\s*\/\s*\*Spanish$/i,
      /^Lecturas:\s*Lat[ií]n\*\s*\/\s*\*Espa[ñn]ol$/i,
      /^Czytania:\s*[ŁL]acina\*\s*\/\s*\*Hiszpa[ńn]ski$/i,
      /^Leituras:\s*Latim\*\s*\/\s*\*Espanhol$/i,
      /^Lectures\s*:\s*Latin\*\s*\/\s*\*Espagnol$/i,
    ],
    text: {
      es: 'Lecturas: Latín* / *Español',
      en: 'Readings: Latin* / *Spanish',
      pl: 'Czytania: Łacina* / *Hiszpański',
      pt: 'Leituras: Latim* / *Espanhol',
      fr: 'Lectures : Latin* / *Espagnol',
    },
  },
  {
    patterns: [
      /^All readings and the sung Alleluia verse should be practiced beforehand\.?$/i,
      /^Todas las lecturas y el vers[ií]culo cantado del Aleluya deben practicarse con anticipaci[óo]n\.?$/i,
      /^Wszystkie czytania i śpiewany werset Alleluja powinny być wcześniej przećwiczone\.?$/i,
      /^Todas as leituras e o vers[ií]culo cantado do Aleluia devem ser ensaiados com anteced[êe]ncia\.?$/i,
      /^Toutes les lectures et le verset chanté de l’Alléluia doivent être préparés à l’avance\.?$/i,
    ],
    text: {
      es: 'Todas las lecturas y el versículo cantado del Aleluya deben practicarse con anticipación.',
      en: 'All readings and the sung Alleluia verse should be practiced beforehand.',
      pl: 'Wszystkie czytania i śpiewany werset Alleluja powinny być wcześniej przećwiczone.',
      pt: 'Todas as leituras e o versículo cantado do Aleluia devem ser ensaiados com antecedência.',
      fr: 'Toutes les lectures et le verset chanté de l’Alléluia doivent être préparés à l’avance.',
    },
  },
  {
    patterns: [
      /^Readings in red are in Spanish\.?$/i,
      /^Las lecturas en rojo son en espa[ñn]ol\.?$/i,
    ],
    text: {
      es: 'Las lecturas en rojo son en español.',
      en: 'Readings in red are in Spanish.',
      pl: 'Czytania na czerwono są po hiszpańsku.',
      pt: 'As leituras em vermelho são em espanhol.',
      fr: 'Les lectures en rouge sont en espagnol.',
    },
  },
];

export function translateScheduleNotes(notes: string, lang: AppLanguage): string {
  if (!notes) return '';
  return notes
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      for (const entry of NOTE_LINE_TRANSLATIONS) {
        if (entry.patterns.some((re) => re.test(trimmed))) {
          return entry.text[lang];
        }
      }
      const askMatch =
        trimmed.match(/^Please be sure (?:to )?ask (.+?) if you have any (?:doubts|questions)\.?$/i) ||
        trimmed.match(/^Por favor,? (?:pregunta|consulta) a (.+?) si tienes (?:alguna duda|dudas)\.?$/i) ||
        trimmed.match(/^Proszę zapytać (.+?) w razie wątpliwości\.?$/i) ||
        trimmed.match(/^Por favor,? pergunte a (.+?) se tiver (?:dúvidas|alguma dúvida)\.?$/i) ||
        trimmed.match(/^Merci de demander à (.+?) en cas de doute\.?$/i);
      if (askMatch) {
        const who = askMatch[1].trim();
        const templates: Record<AppLanguage, string> = {
          es: `Por favor, pregunta a ${who} si tienes dudas.`,
          en: `Please be sure to ask ${who} if you have any doubts.`,
          pl: `Proszę zapytać ${who} w razie wątpliwości.`,
          pt: `Por favor, pergunte a ${who} se tiver dúvidas.`,
          fr: `Merci de demander à ${who} en cas de doute.`,
        };
        return templates[lang];
      }
      return line;
    })
    .join('\n');
}

const BUILT_IN_RULE_TEXT: Record<
  string,
  Record<AppLanguage, { title: string; description: string }>
> = {
  'rule-rcmc-blank': {
    es: {
      title: 'Dejar Capilla RCMC en blanco',
      description: 'Opción para dejar la Capilla RCMC sin acólito en lugar de rotar los acólitos ordinarios del P. Andreas Kramarz.',
    },
    en: {
      title: 'Leave RCMC Chapel blank',
      description: 'Optional override to leave RCMC Chapel blank instead of rotating Fr. Andreas Kramarz ordinary acolytes.',
    },
    pl: {
      title: 'Zostaw Kaplicę RCMC pustą',
      description: 'Opcjonalne pozostawienie Kaplicy RCMC bez akolity zamiast rotacji zwykłych akolitów ks. Andreasa Kramarza.',
    },
    pt: {
      title: 'Deixar Capela RCMC em branco',
      description: 'Opção para deixar a Capela RCMC sem acólito em vez de rotacionar os acólitos ordinários do Pe. Andreas Kramarz.',
    },
    fr: {
      title: 'Laisser la Chapelle RCMC vide',
      description: 'Option permettant de laisser la Chapelle RCMC sans acolyte au lieu de faire tourner les acolytes ordinaires du P. Andreas Kramarz.',
    },
  },
  'rule-vandorpe-novices': {
    es: {
      title: 'P. John VanDorpe en Oratorio → Novicios',
      description: 'Cuando el P. John VanDorpe celebra en Oratorio, asignar solo novicios rotando sin acólito fijo.',
    },
    en: {
      title: 'Fr. John VanDorpe in Oratory → Novices',
      description: 'When Fr. John VanDorpe appears in Oratory, assign only novices as acolytes, rotating across different novices with no fixed acolyte.',
    },
    pl: {
      title: 'Ks. John VanDorpe w Oratorium → Nowicjusze',
      description: 'Gdy ks. John VanDorpe odprawia w Oratorium, przydzielaj wyłącznie nowicjuszy w rotacji.',
    },
    pt: {
      title: 'Pe. John VanDorpe no Oratório → Noviços',
      description: 'Quando o Pe. John VanDorpe estiver no Oratório, designar apenas noviços em rodízio sem acólito fixo.',
    },
    fr: {
      title: 'P. John VanDorpe à l’Oratoire → Novices',
      description: 'Lorsque le P. John VanDorpe célèbre à l’Oratoire, assigner uniquement des novices en rotation.',
    },
  },
  'rule-oconnor-novices': {
    es: {
      title: "P. Christopher O'Connor en Oratorio → Novicios",
      description: "Cuando el P. Christopher O'Connor celebra en Oratorio, asignar solo novicios rotando sin acólito fijo.",
    },
    en: {
      title: "Fr. Christopher O'Connor in Oratory → Novices",
      description: "When Fr. Christopher O'Connor appears in Oratory, assign only novices as acolytes, rotating across different novices with no fixed acolyte.",
    },
    pl: {
      title: "Ks. Christopher O'Connor w Oratorium → Nowicjusze",
      description: "Gdy ks. Christopher O'Connor odprawia w Oratorium, przydzielaj wyłącznie nowicjuszy w rotacji.",
    },
    pt: {
      title: "Pe. Christopher O'Connor no Oratório → Noviços",
      description: "Quando o Pe. Christopher O'Connor estiver no Oratório, designar apenas noviços em rodízio sem acólito fixo.",
    },
    fr: {
      title: "P. Christopher O'Connor à l’Oratoire → Novices",
      description: "Lorsque le P. Christopher O'Connor célèbre à l’Oratoire, assigner uniquement des novices en rotation.",
    },
  },
  'rule-novices-chapel': {
    es: {
      title: 'Capilla de Novicios (P. Icaro de Faria) → Novicios',
      description: 'En la Capilla de Novicios asignar únicamente novicios rotando cada semana sin acólito fijo.',
    },
    en: {
      title: 'Novices Chapel (Fr. Icaro de Faria) → Novices',
      description: 'In Novices Chapel (Fr. Icaro de Faria), assign only novices as acolytes, rotating across different novices with no fixed acolyte.',
    },
    pl: {
      title: 'Kaplica Nowicjuszy (ks. Icaro de Faria) → Nowicjusze',
      description: 'W Kaplicy Nowicjuszy przydzielaj wyłącznie nowicjuszy w rotacji tygodniowej.',
    },
    pt: {
      title: 'Capela dos Noviços (Pe. Icaro de Faria) → Noviços',
      description: 'Na Capela dos Noviços, designar apenas noviços em rodízio sem acólito fixo.',
    },
    fr: {
      title: 'Chapelle des Novices (P. Icaro de Faria) → Novices',
      description: 'À la Chapelle des Novices, assigner uniquement des novices en rotation sans acolyte fixe.',
    },
  },
  'rule-other-chapels-humanists': {
    es: {
      title: 'Demás capillas y oratorios → Humanistas',
      description: 'Ningún sacerdote tiene acólito fijo: el resto de capillas y oratorios rotan humanistas cada semana.',
    },
    en: {
      title: 'Remaining Chapels & Oratories → Humanists',
      description: 'No priest has a fixed acolyte: all other priests (including Humanist Chapel and oratories) are assigned rotating humanists each week.',
    },
    pl: {
      title: 'Pozostałe kaplice i oratoria → Humaniści',
      description: 'Żaden kapłan nie ma stałego akolity: pozostałe kaplice i oratoria rotują humanistów co tydzień.',
    },
    pt: {
      title: 'Demais capelas e oratórios → Humanistas',
      description: 'Nenhum sacerdote tem acólito fixo: as demais capelas e oratórios recebem humanistas em rodízio.',
    },
    fr: {
      title: 'Autres chapelles et oratoires → Humanistes',
      description: 'Aucun prêtre n’a d’acolyte fixe : les autres chapelles et oratoires reçoivent des humanistes en rotation.',
    },
  },
  'rule-acolyte-exclusions': {
    es: {
      title: 'Exclusiones litúrgicas',
      description: 'Los hermanos excluidos (sacristanes, organistas o exclusión manual) no sirven actos litúrgicos salvo si tienen habilitada la lectura.',
    },
    en: {
      title: 'Liturgical role exclusions',
      description: 'Excluded brothers (Sacristans, Organists, or manually excluded brothers) do not serve in any liturgical role unless their "Read" toggle is enabled.',
    },
    pl: {
      title: 'Wyłączenia z funkcji liturgicznych',
      description: 'Wyłączeni bracia (zakrystianie, organiści lub ręcznie wyłączeni) nie pełnią funkcji, chyba że włączono im czytanie.',
    },
    pt: {
      title: 'Exclusões litúrgicas',
      description: 'Irmãos excluídos (sacristães, organistas ou exclusão manual) não servem funções litúrgicas, salvo se a leitura estiver ativada.',
    },
    fr: {
      title: 'Exclusions des rôles liturgiques',
      description: 'Les frères exclus (sacristains, organistes ou exclus manuellement) ne servent pas, sauf si la lecture est activée.',
    },
  },
  'rule-altar-size-humanists': {
    es: {
      title: 'Acólitos de altar (Humanistas) → Mismo talle',
      description: 'En semana de humanistas, los tres acólitos (2 acólitos + 1 turiferario) deben tener exactamente el mismo size.',
    },
    en: {
      title: 'Altar Servers (Humanists) → Same Size',
      description: 'During a Humanists week, all three Altar Servers (2 Altar Servers + 1 Thurifer) must have the exact same cassock/surplice size.',
    },
    pl: {
      title: 'Ministranci ołtarza (Humaniści) → Ten sam rozmiar',
      description: 'W tygodniu humanistów cała trójka ministrantów (2 + turyferariusz) musi mieć ten sam rozmiar.',
    },
    pt: {
      title: 'Coroinhas / Acólitos (Humanistas) → Mesmo tamanho',
      description: 'Na semana de humanistas, os três acólitos (2 + turiferário) devem ter exatamente o mesmo tamanho.',
    },
    fr: {
      title: 'Servants d’autel (Humanistes) → Même taille',
      description: 'En semaine des humanistes, les trois servants (2 + thuriféraire) doivent avoir la même taille.',
    },
  },
  'rule-altar-year-novices': {
    es: {
      title: 'Acólitos de altar (Novicios) → Mezclar H1 y H2',
      description: 'En semana de novicios no importa el talle, pero se mezclan novicios de primer año (H1) y segundo año (H2).',
    },
    en: {
      title: 'Altar Servers (Novices) → Mix H1 & H2',
      description: 'During a Novices week size does not matter, but Altar Servers should mix first-year (H1) and second-year (H2) novices.',
    },
    pl: {
      title: 'Ministranci ołtarza (Nowicjusze) → Mieszaj H1 i H2',
      description: 'W tygodniu nowicjuszy rozmiar nie ma znaczenia, ale łączymy nowicjuszy H1 i H2.',
    },
    pt: {
      title: 'Acólitos (Noviços) → Misturar H1 e H2',
      description: 'Na semana de noviços o tamanho não importa, mas devem-se misturar noviços de H1 e H2.',
    },
    fr: {
      title: 'Servants d’autel (Novices) → Mélanger H1 et H2',
      description: 'En semaine des novices la taille n’importe pas, mais on mélange novices H1 et H2.',
    },
  },
  'rule-homily-priests-only': {
    es: {
      title: 'Homilía solo para sacerdotes',
      description: 'Únicamente los sacerdotes predican la homilía.',
    },
    en: {
      title: 'Homily for Priests Only',
      description: 'Only priests preach the homily.',
    },
    pl: {
      title: 'Homilia tylko dla kapłanów',
      description: 'Homilię głoszą wyłącznie kapłani.',
    },
    pt: {
      title: 'Homilia apenas para sacerdotes',
      description: 'Apenas sacerdotes pregam a homilia.',
    },
    fr: {
      title: 'Homélie réservée aux prêtres',
      description: 'Seuls les prêtres prêchent l’homélie.',
    },
  },
  'rule-eucharistic-hour-humanists': {
    es: {
      title: 'Hora Eucarística → Solo Humanistas',
      description: 'Solo los humanistas predican la Hora Eucarística, ordenados de H2 a H1 alfabéticamente priorizando a quienes no han predicado.',
    },
    en: {
      title: 'Eucharistic Hour → Humanists Only',
      description: 'Only humanists preach the Eucharistic Hour, ordered from H2 to H1 alphabetically and prioritizing those who have not preached yet.',
    },
    pl: {
      title: 'Godzina Eucharystyczna → Tylko Humaniści',
      description: 'Godzinę Eucharystyczną głoszą wyłącznie humaniści (H2 przed H1 alfabetycznie).',
    },
    pt: {
      title: 'Hora Eucarística → Apenas Humanistas',
      description: 'Apenas humanistas pregam a Hora Eucarística, de H2 a H1 em ordem alfabética priorizando quem ainda não pregou.',
    },
    fr: {
      title: 'Heure Eucharistique → Humanistes uniquement',
      description: 'Seuls les humanistes prêchent l’Heure Eucharistique, de H2 à H1 par ordre alphabétique.',
    },
  },
  'rule-no-contradictory-roles': {
    es: {
      title: 'Sin roles contradictorios (Lector ↔ Acólito)',
      description: 'Evita asignar como lector a quien ya sirve de acólito (capilla, altar u ofrendas) y viceversa, salvo cruz procesional y oración de fieles.',
    },
    en: {
      title: 'No contradictory roles (Reader ↔ Acolyte)',
      description: 'Prevents assigning a brother as Reader if he is already serving as Acolyte (Mass Schedule, Altar Servers, or Gifts) and vice versa, except Cross-Bearer and Prayers of the Faithful.',
    },
    pl: {
      title: 'Brak sprzecznych ról (Lektor ↔ Akolita)',
      description: 'Zapobiega przydzielaniu tego samego brata jako lektora i akolity jednocześnie (z wyjątkiem krzyża i modlitwy wiernych).',
    },
    pt: {
      title: 'Sem papéis contraditórios (Leitor ↔ Acólito)',
      description: 'Evita designar como leitor quem já serve como acólito e vice-versa, exceto porta-cruz e preces dos fiéis.',
    },
    fr: {
      title: 'Aucun rôle contradictoire (Lecteur ↔ Acolyte)',
      description: 'Empêche d’assigner un frère comme lecteur et acolyte la même semaine (sauf porte-croix et prière universelle).',
    },
  },
  'rule-diverse-rotation': {
    es: {
      title: 'Rotación variada (sin grupos fijos)',
      description: 'Evita repetir los mismos grupos o parejas en acólitos, ofrendas y capillas mezclando años (H1/H2) y tallas.',
    },
    en: {
      title: 'Varied rotation (no fixed groups)',
      description: 'Avoids repeating the same groups or pairs in Altar Servers, Gifts, and Chapels by mixing years (H1/H2), sizes, and slots across weeks.',
    },
    pl: {
      title: 'Zróżnicowana rotacja (bez stałych grup)',
      description: 'Unika powtarzania tych samych par i grup ministrantów, darów oraz kaplic.',
    },
    pt: {
      title: 'Rodízio variado (sem grupos fixos)',
      description: 'Evita repetir os mesmos grupos ou duplas entre semanas, misturando anos (H1/H2) e tamanhos.',
    },
    fr: {
      title: 'Rotation variée (sans groupes fixes)',
      description: 'Évite de répéter les mêmes paires et groupes entre les semaines.',
    },
  },
  'rule-novices-tuesday-only': {
    es: {
      title: 'Novicios en Lectores → Solo H2 los martes',
      description: 'Entre novicios, solo H2 lee en español los martes; lunes y viernes en latín sin exclusión; el 2º lector del domingo (*) debe cantar el Aleluya.',
    },
    en: {
      title: 'Novices in Readers → H2 Only on Tuesdays',
      description: 'In Humanists weeks, humanists read (2nd section with novices); in Novices weeks, novices read (2nd section with humanists). Among novices, only H2 reads on Tuesdays (Spanish); Monday & Friday are Latin with no exclusion; Sunday 2nd reader (*) reads Prayers of the Faithful and must be marked in Aleluya on Sundays.',
    },
    pl: {
      title: 'Nowicjusze w Lektorach → Tylko H2 we wtorki',
      description: 'Wśród nowicjuszy tylko H2 czyta we wtorki (po hiszpańsku); poniedziałek i piątek po łacinie; 2. lektor niedzielny (*) śpiewa Alleluja.',
    },
    pt: {
      title: 'Noviços em Leitores → Apenas H2 às terças',
      description: 'Entre noviços, apenas H2 lê às terças (espanhol); segunda e sexta em latim; o 2º leitor de domingo (*) deve cantar o Aleluia.',
    },
    fr: {
      title: 'Novices Lecteurs → H2 uniquement le mardi',
      description: 'Parmi les novices, seuls les H2 lisent le mardi (espagnol) ; lundi et vendredi en latin ; le 2e lecteur du dimanche (*) chante l’Alléluia.',
    },
  },
  'rule-blank-sections': {
    es: {
      title: 'Otras secciones en blanco por defecto',
      description: 'Diácono y sacerdotes extra quedan en blanco por defecto; el porta-cruz dominical se asigna automáticamente.',
    },
    en: {
      title: 'Other sections blank by default',
      description: 'Deacon and extra priests remain blank by default; Sunday Cross-Bearer defaults automatically to a taller brother of the week cohort (Novice or Humanist).',
    },
    pl: {
      title: 'Pozostałe sekcje domyślnie puste',
      description: 'Diakon i dodatkowi kapłani pozostają domyślnie puści; krzyż w niedzielę przydzielany jest automatycznie.',
    },
    pt: {
      title: 'Outras seções em branco por padrão',
      description: 'Diácono e sacerdotes extras ficam em branco; o porta-cruz dominical é escolhido automaticamente.',
    },
    fr: {
      title: 'Autres sections vides par défaut',
      description: 'Diacre et prêtres supplémentaires restent vides par défaut ; le porte-croix du dimanche est choisi automatiquement.',
    },
  },
};

export function translateBuiltInRule(
  rule: LiturgicalRule,
  lang: AppLanguage,
): { title: string; description: string } {
  const entry = BUILT_IN_RULE_TEXT[rule.id]?.[lang];
  if (entry) return entry;
  return { title: rule.title, description: rule.description };
}

const SECTION_LABELS: Record<string, Record<AppLanguage, string>> = {
  'Mass Schedule': { es: 'Horario de Misas', en: 'Mass Schedule', pl: 'Plan Mszy', pt: 'Horário de Missas', fr: 'Horaires des Messes' },
  Priests: { es: 'Sacerdotes', en: 'Priests', pl: 'Kapłani', pt: 'Sacerdotes', fr: 'Prêtres' },
  'Altar Servers': { es: 'Acólitos de Altar', en: 'Altar Servers', pl: 'Ministranci ołtarza', pt: 'Acólitos de Altar', fr: 'Servants d’autel' },
  Gifts: { es: 'Ofrendas', en: 'Gifts', pl: 'Dary', pt: 'Ofertas', fr: 'Offrandes' },
  Homilies: { es: 'Homilías', en: 'Homilies', pl: 'Homilie', pt: 'Homilias', fr: 'Homélies' },
  'Eucharistic Hour': { es: 'Hora Eucarística', en: 'Eucharistic Hour', pl: 'Godzina Eucharystyczna', pt: 'Hora Eucarística', fr: 'Heure Eucharistique' },
  'Cross-Bearer': { es: 'Cruz Procesional', en: 'Cross-Bearer', pl: 'Krzyż procesyjny', pt: 'Porta-Cruz', fr: 'Porte-Croix' },
  Readers: { es: 'Lectores', en: 'Readers', pl: 'Lektorzy', pt: 'Leitores', fr: 'Lecteurs' },
  'Readers (2nd Section)': { es: 'Lectores (2ª sección)', en: 'Readers (2nd Section)', pl: 'Lektorzy (2. sekcja)', pt: 'Leitores (2ª seção)', fr: 'Lecteurs (2e section)' },
  'Contradiction: Reader / Acolyte': { es: 'Contradicción: Lector / Acólito', en: 'Contradiction: Reader / Acolyte', pl: 'Sprzeczność: Lektor / Akolita', pt: 'Contradição: Leitor / Acólito', fr: 'Contradiction : Lecteur / Acolyte' },
  'Weekly Rotation': { es: 'Rotación semanal', en: 'Weekly Rotation', pl: 'Rotacja tygodniowa', pt: 'Rodízio semanal', fr: 'Rotation hebdomadaire' },
};

export function translateViolationSection(section: string, lang: AppLanguage): string {
  return SECTION_LABELS[section]?.[lang] ?? section;
}

export function translateViolationMessage(msg: string, lang: AppLanguage): string {
  if (lang === 'es') return msg;
  const rules: Array<[RegExp, (...m: string[]) => string]> = [
    [
      /^Main Chapel siempre debe tener un padre celebrante asignado\.$/,
      () => ({
        en: 'Main Chapel must always have an assigned celebrant priest.',
        pl: 'Kaplica Główna musi mieć zawsze przypisanego celebransa.',
        pt: 'A Capela Principal deve sempre ter um sacerdote celebrante.',
        fr: 'La Chapelle Principale doit toujours avoir un prêtre célébrant.',
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) está en Capilla Principal esta semana y no puede celebrar en (.+?); debe quedar en "Open"\.$/,
      (_all, priest, place) => ({
        en: `${priest} is in Main Chapel this week and cannot celebrate at ${translateChapelPlace(place, 'en')}; it must be set to "Open".`,
        pl: `${priest} jest w tym tygodniu w Kaplicy Głównej i nie może celebrować w ${translateChapelPlace(place, 'pl')}; ustaw „Open”.`,
        pt: `${priest} está na Capela Principal esta semana e não pode celebrar em ${translateChapelPlace(place, 'pt')}; deve ficar em "Open".`,
        fr: `${priest} est à la Chapelle Principale cette semaine et ne peut pas célébrer à ${translateChapelPlace(place, 'fr')} ; mettre sur « Open ».`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) está marcado como Ausente en Padres \((.+?)\)\.$/,
      (_all, priest, info) => ({
        en: `${priest} is marked Absent in Priests (${info}).`,
        pl: `${priest} jest oznaczony jako nieobecny w zakładce Kapłani (${info}).`,
        pt: `${priest} está marcado como Ausente em Padres (${info}).`,
        fr: `${priest} est marqué Absent dans Prêtres (${info}).`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) está activo sin necesidad de acólito \((.+?)\): debe quedar en blanco\.$/,
      (_all, priest, info) => ({
        en: `${priest} is set to no acolyte (${info}): leave blank.`,
        pl: `${priest} nie wymaga akolity (${info}): zostaw puste.`,
        pt: `${priest} está sem necessidade de acólito (${info}): deixe em branco.`,
        fr: `${priest} n’a pas besoin d’acolyte (${info}) : laisser vide.`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) debe permanecer en blanco según las reglas activas \(actual: (.+?)\)\.$/,
      (_all, label, current) => ({
        en: `${label} must remain blank by active rules (current: ${current}).`,
        pl: `${label} musi pozostać puste według reguł (obecnie: ${current}).`,
        pt: `${label} deve permanecer em branco pelas regras ativas (atual: ${current}).`,
        fr: `${label} doit rester vide selon les règles actives (actuel : ${current}).`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^Falta asignar acólito para (.+?)\.$/,
      (_all, label) => ({
        en: `Missing acolyte assignment for ${label}.`,
        pl: `Brak akolity dla ${label}.`,
        pt: `Falta designar acólito para ${label}.`,
        fr: `Acolyte manquant pour ${label}.`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^Falta asignar (.+?)\.$/,
      (_all, role) => ({
        en: `Missing assignment for ${role}.`,
        pl: `Brak przypisania dla ${role}.`,
        pt: `Falta designar ${role}.`,
        fr: `Affectation manquante pour ${role}.`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) está asignado en más de un rol esta semana \((.+?)\)\.$/,
      (_all, who, roles) => ({
        en: `${who} is assigned to more than one role this week (${roles}).`,
        pl: `${who} jest przypisany do więcej niż jednej roli w tym tygodniu (${roles}).`,
        pt: `${who} está designado em mais de uma função esta semana (${roles}).`,
        fr: `${who} est assigné à plusieurs rôles cette semaine (${roles}).`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
    [
      /^(.+?) tiene un rol contradictorio: (.+?) y (.+?)\.$/,
      (_all, who, r1, r2) => ({
        en: `${who} has contradictory roles: ${r1} and ${r2}.`,
        pl: `${who} ma sprzeczne role: ${r1} i ${r2}.`,
        pt: `${who} tem funções contraditórias: ${r1} e ${r2}.`,
        fr: `${who} a des rôles contradictoires : ${r1} et ${r2}.`,
      })[lang as Exclude<AppLanguage, 'es'>],
    ],
  ];

  for (const [regex, formatter] of rules) {
    const match = msg.match(regex);
    if (match) return formatter(...match);
  }
  return msg;
}

export const RULES_VIEW_UI: Record<
  AppLanguage,
  {
    configuredRules: string;
    activeOf: string;
    priorityOrder: string;
    coreRule: string;
    customRule: string;
    active: string;
    paused: string;
    addTitle: string;
    addSubtitle: string;
    ruleType: string;
    typeGroup: string;
    typePin: string;
    typeBlank: string;
    typeExclude: string;
    typeCustom: string;
    chapelLabel: string;
    groupLabel: string;
    yearLabel: string;
    sizeLabel: string;
    anyLabel: string;
    humanists: string;
    novices: string;
    brotherLabel: string;
    shortTitle: string;
    shortTitlePlaceholder: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    saveEnable: string;
    freeEntryTitle: string;
    freeEntryOnDesc: string;
    freeEntryOffDesc: string;
    freeEntryOnBtn: string;
    freeEntryOffBtn: string;
  }
> = {
  es: {
    configuredRules: 'Reglas configuradas',
    activeOf: 'activas de',
    priorityOrder: 'Aplicadas por prioridad',
    coreRule: 'Regla base',
    customRule: 'Personalizada',
    active: 'Activa',
    paused: 'Pausada',
    addTitle: 'Agregar regla o excepción',
    addSubtitle: 'Ejemplo: fijar un acólito, dejar una capilla en blanco o agregar una exclusión temporal.',
    ruleType: 'Tipo de regla',
    typeGroup: 'Asignar grupo / año / talle a capilla',
    typePin: 'Fijar hermano en capilla',
    typeBlank: 'Dejar capilla u oratorio en blanco',
    typeExclude: 'Excluir hermano de acólitos',
    typeCustom: 'Nota o instrucción general',
    chapelLabel: 'Capilla u oratorio',
    groupLabel: 'Grupo',
    yearLabel: 'Año',
    sizeLabel: 'Talle',
    anyLabel: 'Cualquiera',
    humanists: 'Humanistas',
    novices: 'Novicios',
    brotherLabel: 'Hermano',
    shortTitle: 'Título corto (opcional)',
    shortTitlePlaceholder: 'Ej. Capilla RCMC con novicios H2',
    detailsLabel: 'Detalles (opcional)',
    detailsPlaceholder: 'Describe la condición o excepción...',
    saveEnable: 'Guardar y activar regla',
    freeEntryTitle: 'Acceso libre en este navegador',
    freeEntryOnDesc: 'Activo: no pide contraseña al iniciar y oculta el botón Cerrar sesión.',
    freeEntryOffDesc: 'Se requiere contraseña de sacristía al abrir y se muestra el botón Cerrar sesión.',
    freeEntryOnBtn: 'Acceso libre activo',
    freeEntryOffBtn: 'Activar acceso libre',
  },
  en: {
    configuredRules: 'Configured Rules',
    activeOf: 'active of',
    priorityOrder: 'Applied in priority order',
    coreRule: 'Core rule',
    customRule: 'Custom',
    active: 'Active',
    paused: 'Paused',
    addTitle: 'Add New Rule or Exception',
    addSubtitle: 'Example: pin an acolyte, leave a chapel blank, or add a temporary exclusion.',
    ruleType: 'Rule Type',
    typeGroup: 'Assign group / year / size to chapel',
    typePin: 'Pin specific brother to chapel',
    typeBlank: 'Leave chapel or oratory blank',
    typeExclude: 'Exclude brother from Acolyte column',
    typeCustom: 'General note or instruction',
    chapelLabel: 'Chapel or Oratory',
    groupLabel: 'Group',
    yearLabel: 'Year',
    sizeLabel: 'Size',
    anyLabel: 'Any',
    humanists: 'Humanists',
    novices: 'Novices',
    brotherLabel: 'Brother',
    shortTitle: 'Short Title (optional)',
    shortTitlePlaceholder: 'e.g. RCMC Chapel with H2 novices',
    detailsLabel: 'Rule Details (optional)',
    detailsPlaceholder: 'Describe the condition or exception...',
    saveEnable: 'Save & Enable Rule',
    freeEntryTitle: 'App Access (Free Entry)',
    freeEntryOnDesc: 'Free entry is active in this browser: no password is requested on launch and Sign Out is hidden.',
    freeEntryOffDesc: 'Sacristy password is required on launch and Sign Out is shown in the top-right corner.',
    freeEntryOnBtn: 'Free Entry Active',
    freeEntryOffBtn: 'Enable Free Entry',
  },
  pl: {
    configuredRules: 'Skonfigurowane reguły',
    activeOf: 'aktywnych z',
    priorityOrder: 'Stosowane według priorytetu',
    coreRule: 'Podstawowa',
    customRule: 'Własna',
    active: 'Aktywna',
    paused: 'Wstrzymana',
    addTitle: 'Dodaj nową regułę lub wyjątek',
    addSubtitle: 'Np. przypisz akolitę, zostaw kaplicę pustą lub dodaj czasowe wyłączenie.',
    ruleType: 'Typ reguły',
    typeGroup: 'Przypisz grupę / rok / rozmiar',
    typePin: 'Przypisz konkretnego brata',
    typeBlank: 'Zostaw kaplicę lub oratorium puste',
    typeExclude: 'Wyłącz brata z kolumny akolitów',
    typeCustom: 'Uwaga lub instrukcja ogólna',
    chapelLabel: 'Kaplica lub oratorium',
    groupLabel: 'Grupa',
    yearLabel: 'Rok',
    sizeLabel: 'Rozmiar',
    anyLabel: 'Dowolny',
    humanists: 'Humaniści',
    novices: 'Nowicjusze',
    brotherLabel: 'Brat',
    shortTitle: 'Krótki tytuł (opcjonalnie)',
    shortTitlePlaceholder: 'np. Kaplica RCMC z nowicjuszami H2',
    detailsLabel: 'Szczegóły (opcjonalnie)',
    detailsPlaceholder: 'Opisz warunek lub wyjątek...',
    saveEnable: 'Zapisz i włącz regułę',
    freeEntryTitle: 'Wolny dostęp w przeglądarce',
    freeEntryOnDesc: 'Aktywny: brak pytania o hasło i ukryty przycisk Wyloguj.',
    freeEntryOffDesc: 'Wymagane hasło zakrystii przy starcie.',
    freeEntryOnBtn: 'Wolny dostęp aktywny',
    freeEntryOffBtn: 'Włącz wolny dostęp',
  },
  pt: {
    configuredRules: 'Regras configuradas',
    activeOf: 'ativas de',
    priorityOrder: 'Aplicadas por prioridade',
    coreRule: 'Regra base',
    customRule: 'Personalizada',
    active: 'Ativa',
    paused: 'Pausada',
    addTitle: 'Adicionar regra ou exceção',
    addSubtitle: 'Ex.: fixar acólito, deixar capela em branco ou adicionar exclusão temporária.',
    ruleType: 'Tipo de regra',
    typeGroup: 'Atribuir grupo / ano / tamanho à capela',
    typePin: 'Fixar irmão na capela',
    typeBlank: 'Deixar capela ou oratório em branco',
    typeExclude: 'Excluir irmão da coluna de acólitos',
    typeCustom: 'Nota ou instrução geral',
    chapelLabel: 'Capela ou oratório',
    groupLabel: 'Grupo',
    yearLabel: 'Ano',
    sizeLabel: 'Tamanho',
    anyLabel: 'Qualquer',
    humanists: 'Humanistas',
    novices: 'Noviços',
    brotherLabel: 'Irmão',
    shortTitle: 'Título curto (opcional)',
    shortTitlePlaceholder: 'Ex.: Capela RCMC com noviços H2',
    detailsLabel: 'Detalhes (opcional)',
    detailsPlaceholder: 'Descreva a condição ou exceção...',
    saveEnable: 'Salvar e ativar regra',
    freeEntryTitle: 'Acesso livre neste navegador',
    freeEntryOnDesc: 'Ativo: não pede senha ao iniciar e oculta o botão Sair.',
    freeEntryOffDesc: 'Senha da sacristia exigida ao abrir.',
    freeEntryOnBtn: 'Acesso livre ativo',
    freeEntryOffBtn: 'Ativar acesso livre',
  },
  fr: {
    configuredRules: 'Règles configurées',
    activeOf: 'actives sur',
    priorityOrder: 'Appliquées par priorité',
    coreRule: 'Règle de base',
    customRule: 'Personnalisée',
    active: 'Active',
    paused: 'En pause',
    addTitle: 'Ajouter une règle ou exception',
    addSubtitle: 'Ex. : fixer un acolyte, laisser une chapelle vide ou exclure temporairement un frère.',
    ruleType: 'Type de règle',
    typeGroup: 'Assigner groupe / année / taille',
    typePin: 'Fixer un frère à une chapelle',
    typeBlank: 'Laisser chapelle ou oratoire vide',
    typeExclude: 'Exclure un frère des acolytes',
    typeCustom: 'Note ou instruction générale',
    chapelLabel: 'Chapelle ou oratoire',
    groupLabel: 'Groupe',
    yearLabel: 'Année',
    sizeLabel: 'Taille',
    anyLabel: 'Tous',
    humanists: 'Humanistes',
    novices: 'Novices',
    brotherLabel: 'Frère',
    shortTitle: 'Titre court (optionnel)',
    shortTitlePlaceholder: 'Ex. : Chapelle RCMC avec novices H2',
    detailsLabel: 'Détails (optionnel)',
    detailsPlaceholder: 'Décrivez la condition ou l’exception...',
    saveEnable: 'Enregistrer et activer',
    freeEntryTitle: 'Accès libre sur ce navigateur',
    freeEntryOnDesc: 'Actif : aucun mot de passe demandé au lancement.',
    freeEntryOffDesc: 'Mot de passe de la sacristie requis au lancement.',
    freeEntryOnBtn: 'Accès libre actif',
    freeEntryOffBtn: 'Activer l’accès libre',
  },
};

export const CALENDAR_UI_EXTRA: Record<
  AppLanguage,
  {
    showDirectives: string;
    hideDirectives: string;
    loadingBasic: string;
    middayHymn: string;
    lcAnniversary: string;
    feastday: string;
    solemnity: string;
    lcSolemnity: string;
    cmLatin: string;
    cmLatinOpt: string;
    cmSolemn: string;
    threeReadings: string;
    vowRenewal: string;
    consecration: string;
    litanies: string;
    firstFriday: string;
    fastAbstinence: string;
    noAbstinence: string;
    plenaryIndulgence: string;
    pdfHint: string;
  }
> = {
  es: {
    showDirectives: 'Ver indicaciones del mes',
    hideDirectives: 'Ocultar indicaciones',
    loadingBasic: 'Cargando basic.txt...',
    middayHymn: 'Himno de mediodía',
    lcAnniversary: 'Aniversario LC',
    feastday: 'FIESTA',
    solemnity: 'Solemnidad',
    lcSolemnity: 'Solemnidad LC',
    cmLatin: 'MC: en latín',
    cmLatinOpt: 'MC: latín opcional',
    cmSolemn: 'MC: Misa solemne',
    threeReadings: '3 lecturas / Secuencia',
    vowRenewal: 'Renovación de votos',
    consecration: 'Consagración y antífona',
    litanies: 'Letanías Sagrado Corazón',
    firstFriday: '1er viernes',
    fastAbstinence: 'Ayuno y abstinencia',
    noAbstinence: 'Sin abstinencia obligatoria',
    plenaryIndulgence: 'Indulgencia plenaria',
    pdfHint: 'PDF en tu idioma',
  },
  en: {
    showDirectives: 'Show month directives',
    hideDirectives: 'Hide directives',
    loadingBasic: 'Loading basic.txt...',
    middayHymn: 'Midday hymn',
    lcAnniversary: 'LC Anniversary',
    feastday: 'FEASTDAY',
    solemnity: 'Solemnity',
    lcSolemnity: 'LC Solemnity',
    cmLatin: 'CM: In Latin',
    cmLatinOpt: 'CM: Optional Latin',
    cmSolemn: 'CM: Solemn Mass',
    threeReadings: '3 Readings / Sequence',
    vowRenewal: 'Vow Renewal',
    consecration: 'Consecration & Anthem',
    litanies: 'Sacred Heart Litanies',
    firstFriday: '1st Friday',
    fastAbstinence: 'Fast & Abstinence',
    noAbstinence: 'No Mandatory Abstinence',
    plenaryIndulgence: 'Plenary Indulgence',
    pdfHint: 'PDF in your language',
  },
  pl: {
    showDirectives: 'Pokaż wskazania miesiąca',
    hideDirectives: 'Ukryj wskazania',
    loadingBasic: 'Ładowanie basic.txt...',
    middayHymn: 'Hymn w południe',
    lcAnniversary: 'Rocznica LC',
    feastday: 'ŚWIĘTO',
    solemnity: 'Uroczystość',
    lcSolemnity: 'Uroczystość LC',
    cmLatin: 'MW: po łacinie',
    cmLatinOpt: 'MW: łacina opcjonalna',
    cmSolemn: 'MW: Msza uroczysta',
    threeReadings: '3 czytania / Sekwencja',
    vowRenewal: 'Odnowienie ślubów',
    consecration: 'Konsekracja i antyfona',
    litanies: 'Litania do Serca Pana Jezusa',
    firstFriday: 'I piątek',
    fastAbstinence: 'Post i abstynencja',
    noAbstinence: 'Bez obowiązku wstrzemięźliwości',
    plenaryIndulgence: 'Odpust zupełny',
    pdfHint: 'PDF w Twoim języku',
  },
  pt: {
    showDirectives: 'Ver diretrizes do mês',
    hideDirectives: 'Ocultar diretrizes',
    loadingBasic: 'Carregando basic.txt...',
    middayHymn: 'Hino do meio-dia',
    lcAnniversary: 'Aniversário LC',
    feastday: 'FESTA',
    solemnity: 'Solenidade',
    lcSolemnity: 'Solenidade LC',
    cmLatin: 'MC: em latim',
    cmLatinOpt: 'MC: latim opcional',
    cmSolemn: 'MC: Missa solene',
    threeReadings: '3 leituras / Sequência',
    vowRenewal: 'Renovação dos votos',
    consecration: 'Consagração e antífona',
    litanies: 'Ladainha do Sagrado Coração',
    firstFriday: '1ª sexta-feira',
    fastAbstinence: 'Jejum e abstinência',
    noAbstinence: 'Sem abstinência obrigatória',
    plenaryIndulgence: 'Indulgência plenária',
    pdfHint: 'PDF no seu idioma',
  },
  fr: {
    showDirectives: 'Voir les directives du mois',
    hideDirectives: 'Masquer les directives',
    loadingBasic: 'Chargement de basic.txt...',
    middayHymn: 'Hymne de midi',
    lcAnniversary: 'Anniversaire LC',
    feastday: 'FÊTE',
    solemnity: 'Solennité',
    lcSolemnity: 'Solennité LC',
    cmLatin: 'MC : en latin',
    cmLatinOpt: 'MC : latin optionnel',
    cmSolemn: 'MC : Messe solennelle',
    threeReadings: '3 lectures / Séquence',
    vowRenewal: 'Renouvellement des vœux',
    consecration: 'Consécration et antienne',
    litanies: 'Litanies du Sacré-Cœur',
    firstFriday: '1er vendredi',
    fastAbstinence: 'Jeûne et abstinence',
    noAbstinence: 'Sans abstinence obligatoire',
    plenaryIndulgence: 'Indulgence plénière',
    pdfHint: 'PDF dans votre langue',
  },
};

export function formatCalendarMonthLabel(
  yearMonth: string,
  lang: AppLanguage,
  short = false,
): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const date = new Date(Date.UTC(y, m - 1, 15, 12, 0, 0));
  const raw = new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    month: short ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatCalendarWeekday(dateIso: string, lang: AppLanguage): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return '';
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const raw = new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(date);
  return raw.replace(/\.$/, '').slice(0, 3);
}
