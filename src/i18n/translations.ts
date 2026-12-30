import { AppLanguage } from './types';

export interface TranslationDict {
  chooseLanguage: string;
  deviceDesktop: string;
  deviceTablet: string;
  devicePhone: string;
  tabletModeBanner: string;
  phoneModeBanner: string;
  exitPreview: string;
  nav: {
    calendar: string;
    special_masses: string;
    lc_calendar: string;
    liturgy_guide: string;
    readers: string;
    rules: string;
    roster: string;
    priests: string;
    chapels: string;
    statistics: string;
  };
  auth: {
    guestBadge: string;
    enterAsEditor: string;
    signOut: string;
    loginTitle: string;
    loginSubtitle: string;
    loginBadge: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    wrongPassword: string;
    rememberDevice: string;
    guestButton: string;
    guestHelp: string;
    showPassword: string;
    hidePassword: string;
  };
  common: {
    close: string;
    cancel: string;
    edit: string;
    save: string;
    delete: string;
    add: string;
    download: string;
    print: string;
    copy: string;
    reset: string;
    search: string;
    all: string;
    active: string;
    readOnly: string;
    panel: string;
    openPanel: string;
    hidePanel: string;
    viewInMyLang: string;
    viewOriginalLang: string;
    originalLangNote: string;
    downloadKeepsOriginal: string;
  };
  schedule: {
    title: string;
    subtitle: string;
    weekLabel: string;
    prevWeek: string;
    nextWeek: string;
    weekModeLabel: string;
    novicesWeek: string;
    humanistsWeek: string;
    liturgicalSeason: string;
    sheetHeading: string;
    generateRotation: string;
    saveWeek: string;
    saveChanges: string;
    savedInHistory: string;
    saving: string;
    importPastWeeks: string;
    guestReadOnlyNote: string;
    historyReadOnly: string;
    ruleChecker: string;
    allGood: string;
    repairRules: string;
    insistKeepErrors: string;
    insistingActive: string;
    lcCalendarGuide: string;
    viewMonth: string;
    seasonDirectives: string;
    openPdf: string;
    addNoteToNotes: string;
    eucharisticHour: string;
    eucharisticDesc: string;
    homilies: string;
    homiliesDesc: string;
    exemptionGroups: string;
    savedWeeksHistory: string;
    importShort: string;
    noSavedWeeks: string;
    connectGoogle: string;
    disconnectGoogle: string;
    exportBackup: string;
    restoreBackup: string;
    selectBtn: string;
    tabs: {
      week: string;
      groups: string;
      rules: string;
      extra: string;
      calendar: string;
      history: string;
    };
  };
  calendar: {
    headerEyebrow: string;
    headerTitle: string;
    viewOriginalPdf: string;
    downloadPdf: string;
    manageMergeTitle: string;
    manageMergeDesc: string;
    cal1Label: string;
    cal2Label: string;
    cal1Builtin: string;
    cal2Builtin: string;
    updateCal1: string;
    updateCal2: string;
    resetCal1: string;
    loadFullBasic: string;
    clearCal2: string;
    toggleCal2On: string;
    toggleCal2Off: string;
    mergeModeLabel: string;
    modeMerge: string;
    modePrefer2: string;
    modeOnly1: string;
    modeOnly2: string;
    exportJson: string;
    exportIcs: string;
    filterAll: string;
    filterFeasts: string;
    filterLatin: string;
    filterDevotions: string;
    filterBasicDetails: string;
    searchPlaceholder: string;
    showingDays: string;
    goToWeek: string;
    noMatches: string;
    showDetails: string;
    hideDetails: string;
    candlesLabel: string;
    antiphonLabel: string;
    complineLabel: string;
    incenseLabel: string;
    holyDayLabel: string;
    sourceBoth: string;
    sourceCal1: string;
    sourceCal2: string;
    uploadTwoTitle: string;
    uploadTwoHint: string;
  };
  sheetLabels: {
    massSchedule: string;
    place: string;
    time: string;
    priest: string;
    acolyte: string;
    homily: string;
    altarServers: string;
    community: string;
    gifts: string;
    crossBearer: string;
    eucharisticHour: string;
    readers: string;
    prayersOfFaithful: string;
    notes: string;
    server1: string;
    server2: string;
    thurifer: string;
    days: [string, string, string, string, string, string, string];
    colors: { violet: string; rose: string; white: string; green: string; red: string };
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  es: {
    chooseLanguage: 'Elegir idioma',
    deviceDesktop: 'Computadora',
    deviceTablet: 'Tableta',
    devicePhone: 'Teléfono',
    tabletModeBanner: 'Modo Tableta',
    phoneModeBanner: 'Modo Teléfono',
    exitPreview: 'Volver a Computadora',
    nav: {
      calendar: 'Horario',
      special_masses: 'Misas Especiales',
      lc_calendar: 'Calendario LC',
      liturgy_guide: 'Guía Litúrgica',
      readers: 'Lectores',
      rules: 'Reglas',
      roster: 'Hermanos',
      priests: 'Sacerdotes',
      chapels: 'Capillas',
      statistics: 'Estadísticas',
    },
    auth: {
      guestBadge: 'Modo Invitado · Tus diseños',
      enterAsEditor: 'Entrar como Editor',
      signOut: 'Cerrar sesión',
      loginTitle: 'Iniciar sesión como Editor',
      loginSubtitle:
        'Ingresa la contraseña de sacristía para editar horarios, grupos, reglas y datos compartidos del Ordo.',
      loginBadge: 'Acceso de Sacristía · Modo Editor',
      passwordLabel: 'Contraseña de Editor',
      passwordPlaceholder: 'Ingresa la contraseña',
      wrongPassword: 'Contraseña incorrecta. Verifica e intenta de nuevo.',
      rememberDevice:
        'Recordar acceso de Editor en este navegador (entrar libremente hasta cerrar sesión).',
      guestButton: 'Ingresar como invitado',
      guestHelp:
        'Sin contraseña: podrás consultar todo el Ordo en modo lectura y crear o modificar únicamente tus propios diseños.',
      showPassword: 'Mostrar contraseña',
      hidePassword: 'Ocultar contraseña',
    },
    common: {
      close: 'Cerrar',
      cancel: 'Cancelar',
      edit: 'Editar',
      save: 'Guardar',
      delete: 'Eliminar',
      add: 'Agregar',
      download: 'Descargar',
      print: 'Imprimir',
      copy: 'Copiar',
      reset: 'Restaurar',
      search: 'Buscar',
      all: 'Todos',
      active: 'Activo',
      readOnly: 'Solo lectura',
      panel: 'Panel',
      openPanel: 'Abrir panel',
      hidePanel: 'Ocultar panel',
      viewInMyLang: 'Ver en mi idioma',
      viewOriginalLang: 'Ver idioma original',
      originalLangNote: 'Guardado originalmente en',
      downloadKeepsOriginal: 'La descarga mantiene el idioma original',
    },
    schedule: {
      title: 'Horario Semanal',
      subtitle: 'Connecticut (USCCB) · Lunes a domingo por la noche',
      weekLabel: 'Semana (inicia lunes)',
      prevWeek: 'Semana anterior',
      nextWeek: 'Semana siguiente',
      weekModeLabel: 'Modalidad semanal (Acólitos, Ofrendas y Lectores)',
      novicesWeek: 'Semana Novicios',
      humanistsWeek: 'Semana Humanistas',
      liturgicalSeason: 'Tiempo litúrgico',
      sheetHeading: 'Título litúrgico de la hoja',
      generateRotation: 'Generar nueva rotación',
      saveWeek: 'Guardar semana',
      saveChanges: 'Guardar cambios',
      savedInHistory: 'Guardada en historial',
      saving: 'Guardando...',
      importPastWeeks: 'Importar semanas pasadas (Drive / Excel / Archivo)',
      guestReadOnlyNote: 'Modo Invitado · Horario de solo lectura (puedes editar tus diseños)',
      historyReadOnly: 'Solo lectura (historial)',
      ruleChecker: 'Comprobador de reglas',
      allGood: 'Todo en regla',
      repairRules: 'Reparar según las reglas',
      insistKeepErrors: 'Insistir y mantener errores',
      insistingActive: 'Manteniendo errores (insistir activo)',
      lcCalendarGuide: 'Guía del Calendario LC',
      viewMonth: 'Ver mes',
      seasonDirectives: 'Indicaciones del tiempo litúrgico',
      openPdf: 'Abrir PDF',
      addNoteToNotes: 'Agregar a Notas',
      eucharisticHour: 'Hora Eucarística',
      eucharisticDesc: 'Solo humanistas (H2 → H1 en orden alfabético).',
      homilies: 'Homilías',
      homiliesDesc: 'Solo sacerdotes (repetible según necesidad, con fecha).',
      exemptionGroups: 'Organistas, Sacristanes y Exentos',
      savedWeeksHistory: 'Historial de semanas',
      importShort: 'Importar',
      noSavedWeeks: 'Aún no hay semanas guardadas. Usa "Guardar semana" para iniciar el historial.',
      connectGoogle: 'Conectar Google Drive',
      disconnectGoogle: 'Desconectar Google',
      exportBackup: 'Exportar respaldo (.json)',
      restoreBackup: 'Restaurar respaldo',
      selectBtn: 'Elegir',
      tabs: {
        week: 'Semana',
        groups: 'Exentos',
        rules: 'Reglas',
        extra: 'Hora/Homilías',
        calendar: 'Calendario',
        history: 'Historial',
      },
    },
    calendar: {
      headerEyebrow: 'Casas de Apostolado NA · Guía Litúrgica de la Congregación',
      headerTitle: 'Calendario Litúrgico Combinado',
      viewOriginalPdf: 'Ver PDF original',
      downloadPdf: 'Descargar PDF',
      manageMergeTitle: 'Gestión y mezcla de calendarios',
      manageMergeDesc:
        'Actualiza el calendario base o el calendario complementario (basic.txt / Google Calendar .ics / .json) y decide cómo mezclarlos.',
      cal1Label: 'Calendario 1 (Base)',
      cal2Label: 'Calendario 2 (Complemento / ICS)',
      cal1Builtin: 'PDF Oficial LC 2026–2027 (Integrado)',
      cal2Builtin: 'basic.txt · Territorio NA (Integrado)',
      updateCal1: 'Actualizar Cal. 1 (.ics/.json)',
      updateCal2: 'Actualizar Cal. 2 (.ics/.json)',
      resetCal1: 'Restaurar PDF 2027',
      loadFullBasic: 'Cargar basic.txt completo (2021–2027)',
      clearCal2: 'Quitar Cal. 2',
      toggleCal2On: 'Activo',
      toggleCal2Off: 'Oculto',
      mergeModeLabel: 'Modo de mezcla',
      modeMerge: 'Mezclar ambos',
      modePrefer2: 'Priorizar Cal. 2',
      modeOnly1: 'Solo Cal. 1',
      modeOnly2: 'Solo Cal. 2',
      exportJson: 'Exportar mezcla (.json)',
      exportIcs: 'Exportar mezcla (.ics)',
      filterAll: 'Todos',
      filterFeasts: 'Fiestas / Solemnidades',
      filterLatin: 'CM Latín / 3 Lecturas',
      filterDevotions: 'Devociones / Votos / Flores',
      filterBasicDetails: 'Con rúbricas de misa',
      searchPlaceholder: 'Buscar santo, himno, antífona, velas...',
      showingDays: 'Mostrando',
      goToWeek: 'Ir a esta semana',
      noMatches: 'Ningún día coincide con el filtro seleccionado.',
      showDetails: 'Ver rúbricas completas',
      hideDetails: 'Ocultar rúbricas',
      candlesLabel: 'Velas',
      antiphonLabel: 'Antífona comidas',
      complineLabel: 'Antífona Completas',
      incenseLabel: 'Incienso',
      holyDayLabel: 'Día de precepto',
      sourceBoth: 'Combinado (1+2)',
      sourceCal1: 'Cal. 1',
      sourceCal2: 'Cal. 2',
      uploadTwoTitle: 'Cargar dos calendarios nuevos y mezclar',
      uploadTwoHint: 'Acepta archivos .ics, .txt (Google Calendar / iCal) o .json.',
    },
    sheetLabels: {
      massSchedule: 'Horario de Misas',
      place: 'Lugar',
      time: 'Hora',
      priest: 'Sacerdote',
      acolyte: 'Acólito',
      homily: 'Homilía',
      altarServers: 'Acólitos de Misa',
      community: 'Comunidad',
      gifts: 'Ofrendas',
      crossBearer: 'Crucífero',
      eucharisticHour: 'Hora Eucarística',
      readers: 'Lectores',
      prayersOfFaithful: 'Oración de los fieles',
      notes: 'Notas',
      server1: 'Acólito 1',
      server2: 'Acólito 2',
      thurifer: 'Turiferario',
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
      colors: {
        violet: 'Morado',
        rose: 'Rosa',
        white: 'Blanco',
        green: 'Verde',
        red: 'Rojo',
      },
    },
  },
  en: {
    chooseLanguage: 'Choose language',
    deviceDesktop: 'Desktop',
    deviceTablet: 'Tablet',
    devicePhone: 'Phone',
    tabletModeBanner: 'Tablet Mode',
    phoneModeBanner: 'Phone Mode',
    exitPreview: 'Back to Desktop',
    nav: {
      calendar: 'Schedule',
      special_masses: 'Special Masses',
      lc_calendar: 'LC Calendar',
      liturgy_guide: 'Liturgy Guide',
      readers: 'Readers',
      rules: 'Rules',
      roster: 'Brothers',
      priests: 'Priests',
      chapels: 'Chapels',
      statistics: 'Statistics',
    },
    auth: {
      guestBadge: 'Guest Mode · Your Designs',
      enterAsEditor: 'Sign in as Editor',
      signOut: 'Sign Out',
      loginTitle: 'Sign in as Editor',
      loginSubtitle:
        'Enter the sacristy password to edit schedules, groups, rules, and shared Ordo data.',
      loginBadge: 'Sacristy Access · Editor Mode',
      passwordLabel: 'Editor Password',
      passwordPlaceholder: 'Enter password',
      wrongPassword: 'Incorrect password. Please try again.',
      rememberDevice:
        'Remember Editor access on this browser (enter freely until sign out).',
      guestButton: 'Enter as guest',
      guestHelp:
        'No password: view the entire Ordo in read-only mode and create or modify only your own designs.',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
    },
    common: {
      close: 'Close',
      cancel: 'Cancel',
      edit: 'Edit',
      save: 'Save',
      delete: 'Delete',
      add: 'Add',
      download: 'Download',
      print: 'Print',
      copy: 'Copy',
      reset: 'Reset',
      search: 'Search',
      all: 'All',
      active: 'Active',
      readOnly: 'Read-only',
      panel: 'Panel',
      openPanel: 'Open panel',
      hidePanel: 'Hide panel',
      viewInMyLang: 'View in my language',
      viewOriginalLang: 'View original language',
      originalLangNote: 'Originally created in',
      downloadKeepsOriginal: 'Download keeps the original language',
    },
    schedule: {
      title: 'Weekly Schedule',
      subtitle: 'Connecticut (USCCB) · Monday through Sunday night',
      weekLabel: 'Week (starting Monday)',
      prevWeek: 'Previous week',
      nextWeek: 'Next week',
      weekModeLabel: 'Week Mode (Altar Servers, Gifts & Readers)',
      novicesWeek: 'Novices Week',
      humanistsWeek: 'Humanists Week',
      liturgicalSeason: 'Liturgical Season',
      sheetHeading: 'Sheet Liturgical Heading',
      generateRotation: 'Generate New Rotation',
      saveWeek: 'Save Week',
      saveChanges: 'Save Changes',
      savedInHistory: 'Saved in History',
      saving: 'Saving...',
      importPastWeeks: 'Import Past Weeks (Drive / Excel / File)',
      guestReadOnlyNote: 'Guest Mode · Read-only schedule (you can edit your designs)',
      historyReadOnly: 'Read-only (history)',
      ruleChecker: 'Rule Checker',
      allGood: 'All rules met',
      repairRules: 'Repair by rules',
      insistKeepErrors: 'Insist & keep errors',
      insistingActive: 'Keeping errors (override active)',
      lcCalendarGuide: 'LC Calendar Guide',
      viewMonth: 'View month',
      seasonDirectives: 'Liturgical Season Directives',
      openPdf: 'Open PDF',
      addNoteToNotes: 'Add to Notes',
      eucharisticHour: 'Eucharistic Hour',
      eucharisticDesc: 'Humanists only (H2 → H1 alphabetically).',
      homilies: 'Homilies',
      homiliesDesc: 'Priests only (repeatable as needed, with date).',
      exemptionGroups: 'Organists, Sacristans & Exemptions',
      savedWeeksHistory: 'Saved Weeks History',
      importShort: 'Import',
      noSavedWeeks: 'No saved weeks yet. Use "Save Week" to start the rotation history.',
      connectGoogle: 'Connect Google Drive',
      disconnectGoogle: 'Disconnect Google',
      exportBackup: 'Export Backup (.json)',
      restoreBackup: 'Restore Backup',
      selectBtn: 'Select',
      tabs: {
        week: 'Week',
        groups: 'Groups',
        rules: 'Rules',
        extra: 'Extra',
        calendar: 'Calendar',
        history: 'History',
      },
    },
    calendar: {
      headerEyebrow: 'NA Apostolate Houses · Congregational Liturgy Guide',
      headerTitle: 'Merged Liturgical Calendar',
      viewOriginalPdf: 'View Original PDF',
      downloadPdf: 'Download PDF',
      manageMergeTitle: 'Calendar Sources & Merge',
      manageMergeDesc:
        'Update either the base calendar or the complementary calendar (basic.txt / Google Calendar .ics / .json) and choose how to merge them.',
      cal1Label: 'Calendar 1 (Base)',
      cal2Label: 'Calendar 2 (Complement / ICS)',
      cal1Builtin: 'Official LC 2026–2027 PDF (Built-in)',
      cal2Builtin: 'basic.txt · NA Territory (Built-in)',
      updateCal1: 'Update Cal. 1 (.ics/.json)',
      updateCal2: 'Update Cal. 2 (.ics/.json)',
      resetCal1: 'Restore 2027 PDF',
      loadFullBasic: 'Load full basic.txt (2021–2027)',
      clearCal2: 'Remove Cal. 2',
      toggleCal2On: 'Enabled',
      toggleCal2Off: 'Hidden',
      mergeModeLabel: 'Merge mode',
      modeMerge: 'Merge both',
      modePrefer2: 'Prefer Cal. 2',
      modeOnly1: 'Cal. 1 only',
      modeOnly2: 'Cal. 2 only',
      exportJson: 'Export merged (.json)',
      exportIcs: 'Export merged (.ics)',
      filterAll: 'All',
      filterFeasts: 'Feastdays / Solemnities',
      filterLatin: 'CM Latin / 3 Readings',
      filterDevotions: 'Devotions / Vows / Flowers',
      filterBasicDetails: 'With Mass rubrics',
      searchPlaceholder: 'Search saint, hymn, antiphon, candles...',
      showingDays: 'Showing',
      goToWeek: 'Go to this week',
      noMatches: 'No days match the selected filter.',
      showDetails: 'Show full rubrics',
      hideDetails: 'Hide rubrics',
      candlesLabel: 'Candles',
      antiphonLabel: 'Meal antiphon',
      complineLabel: 'Compline antiphon',
      incenseLabel: 'Incense',
      holyDayLabel: 'Holy Day of Obligation',
      sourceBoth: 'Merged (1+2)',
      sourceCal1: 'Cal. 1',
      sourceCal2: 'Cal. 2',
      uploadTwoTitle: 'Load two calendars to merge',
      uploadTwoHint: 'Accepts .ics, .txt (Google Calendar / iCal) or .json files.',
    },
    sheetLabels: {
      massSchedule: 'Mass Schedule',
      place: 'Place',
      time: 'Time',
      priest: 'Priest',
      acolyte: 'Acolyte',
      homily: 'Homily',
      altarServers: 'Altar Servers',
      community: 'Community',
      gifts: 'Gifts',
      crossBearer: 'Cross-Bearer',
      eucharisticHour: 'Eucharistic Hour',
      readers: 'Readers',
      prayersOfFaithful: 'Prayers of the Faithful',
      notes: 'Notes',
      server1: 'Server 1',
      server2: 'Server 2',
      thurifer: 'Thurifer',
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      colors: {
        violet: 'Violet',
        rose: 'Rose',
        white: 'White',
        green: 'Green',
        red: 'Red',
      },
    },
  },
  pl: {
    chooseLanguage: 'Wybierz język',
    deviceDesktop: 'Komputer',
    deviceTablet: 'Tablet',
    devicePhone: 'Telefon',
    tabletModeBanner: 'Tryb tabletu',
    phoneModeBanner: 'Tryb telefonu',
    exitPreview: 'Powrót do komputera',
    nav: {
      calendar: 'Harmonogram',
      special_masses: 'Msze specjalne',
      lc_calendar: 'Kalendarz LC',
      liturgy_guide: 'Przewodnik',
      readers: 'Lektorzy',
      rules: 'Zasady',
      roster: 'Bracia',
      priests: 'Kapłani',
      chapels: 'Kaplice',
      statistics: 'Statystyki',
    },
    auth: {
      guestBadge: 'Tryb gościa · Twoje projekty',
      enterAsEditor: 'Zaloguj jako Edytor',
      signOut: 'Wyloguj',
      loginTitle: 'Zaloguj się jako Edytor',
      loginSubtitle:
        'Wprowadź hasło zakrystii, aby edytować harmonogramy, grupy, zasady i wspólne dane Ordo.',
      loginBadge: 'Dostęp zakrystii · Tryb edytora',
      passwordLabel: 'Hasło edytora',
      passwordPlaceholder: 'Wprowadź hasło',
      wrongPassword: 'Nieprawidłowe hasło. Spróbuj ponownie.',
      rememberDevice:
        'Zapamiętaj dostęp edytora w tej przeglądarce (swobodne wejście do wylogowania).',
      guestButton: 'Wejdź jako gość',
      guestHelp:
        'Bez hasła: możesz przeglądać całe Ordo w trybie tylko do odczytu oraz tworzyć i zmieniać wyłącznie własne projekty.',
      showPassword: 'Pokaż hasło',
      hidePassword: 'Ukryj hasło',
    },
    common: {
      close: 'Zamknij',
      cancel: 'Anuluj',
      edit: 'Edytuj',
      save: 'Zapisz',
      delete: 'Usuń',
      add: 'Dodaj',
      download: 'Pobierz',
      print: 'Drukuj',
      copy: 'Kopiuj',
      reset: 'Przywróć',
      search: 'Szukaj',
      all: 'Wszystkie',
      active: 'Aktywny',
      readOnly: 'Tylko do odczytu',
      panel: 'Panel',
      openPanel: 'Otwórz panel',
      hidePanel: 'Ukryj panel',
      viewInMyLang: 'Zobacz w moim języku',
      viewOriginalLang: 'Zobacz język oryginalny',
      originalLangNote: 'Zapisano pierwotnie w języku',
      downloadKeepsOriginal: 'Pobieranie zachowuje język oryginalny',
    },
    schedule: {
      title: 'Harmonogram tygodniowy',
      subtitle: 'Connecticut (USCCB) · Od poniedziałku do niedzieli wieczorem',
      weekLabel: 'Tydzień (od poniedziałku)',
      prevWeek: 'Poprzedni tydzień',
      nextWeek: 'Następny tydzień',
      weekModeLabel: 'Tryb tygodnia (Ministranci, Dary i Lektorzy)',
      novicesWeek: 'Tydzień nowicjuszy',
      humanistsWeek: 'Tydzień humanistów',
      liturgicalSeason: 'Okres liturgiczny',
      sheetHeading: 'Nagłówek liturgiczny arkusza',
      generateRotation: 'Wygeneruj nową rotację',
      saveWeek: 'Zapisz tydzień',
      saveChanges: 'Zapisz zmiany',
      savedInHistory: 'Zapisano w historii',
      saving: 'Zapisywanie...',
      importPastWeeks: 'Importuj poprzednie tygodnie (Drive / Excel / Plik)',
      guestReadOnlyNote: 'Tryb gościa · Tylko do odczytu (możesz edytować własne projekty)',
      historyReadOnly: 'Tylko do odczytu (historia)',
      ruleChecker: 'Kontrola zasad',
      allGood: 'Wszystko zgodne',
      repairRules: 'Napraw według zasad',
      insistKeepErrors: 'Zachowaj mimo uwag',
      insistingActive: 'Zachowywanie wyjątków (aktywne)',
      lcCalendarGuide: 'Przewodnik kalendarza LC',
      viewMonth: 'Zobacz miesiąc',
      seasonDirectives: 'Wskazania okresu liturgicznego',
      openPdf: 'Otwórz PDF',
      addNoteToNotes: 'Dodaj do notatek',
      eucharisticHour: 'Godzina Eucharystyczna',
      eucharisticDesc: 'Tylko humaniści (H2 → H1 alfabetycznie).',
      homilies: 'Homilie',
      homiliesDesc: 'Tylko kapłani (można powtarzać, z datą).',
      exemptionGroups: 'Organiści, Zakrystianie i Wyłączeni',
      savedWeeksHistory: 'Historia tygodni',
      importShort: 'Importuj',
      noSavedWeeks: 'Brak zapisanych tygodni. Użyj „Zapisz tydzień”, aby rozpocząć historię.',
      connectGoogle: 'Połącz z Google Drive',
      disconnectGoogle: 'Odłącz Google',
      exportBackup: 'Eksportuj kopię (.json)',
      restoreBackup: 'Przywróć kopię',
      selectBtn: 'Wybierz',
      tabs: {
        week: 'Tydzień',
        groups: 'Grupy',
        rules: 'Zasady',
        extra: 'Dodatkowe',
        calendar: 'Kalendarz',
        history: 'Historia',
      },
    },
    calendar: {
      headerEyebrow: 'Domy apostolskie NA · Przewodnik liturgiczny Zgromadzenia',
      headerTitle: 'Połączony Kalendarz Liturgiczny',
      viewOriginalPdf: 'Zobacz oryginalny PDF',
      downloadPdf: 'Pobierz PDF',
      manageMergeTitle: 'Źródła kalendarza i łączenie',
      manageMergeDesc:
        'Zaktualizuj kalendarz podstawowy lub uzupełniający (basic.txt / Google Calendar .ics / .json) i wybierz sposób ich połączenia.',
      cal1Label: 'Kalendarz 1 (Podstawowy)',
      cal2Label: 'Kalendarz 2 (Uzupełniający / ICS)',
      cal1Builtin: 'Oficjalny PDF LC 2026–2027 (Wbudowany)',
      cal2Builtin: 'basic.txt · Terytorium NA (Wbudowany)',
      updateCal1: 'Aktualizuj Kal. 1 (.ics/.json)',
      updateCal2: 'Aktualizuj Kal. 2 (.ics/.json)',
      resetCal1: 'Przywróć PDF 2027',
      loadFullBasic: 'Wczytaj pełny basic.txt (2021–2027)',
      clearCal2: 'Usuń Kal. 2',
      toggleCal2On: 'Aktywny',
      toggleCal2Off: 'Ukryty',
      mergeModeLabel: 'Tryb łączenia',
      modeMerge: 'Połącz oba',
      modePrefer2: 'Priorytet Kal. 2',
      modeOnly1: 'Tylko Kal. 1',
      modeOnly2: 'Tylko Kal. 2',
      exportJson: 'Eksportuj połączony (.json)',
      exportIcs: 'Eksportuj połączony (.ics)',
      filterAll: 'Wszystkie',
      filterFeasts: 'Święta / Uroczystości',
      filterLatin: 'Msza po łacinie / 3 czytania',
      filterDevotions: 'Nabożeństwa / Śluby / Kwiaty',
      filterBasicDetails: 'Z rubrykami mszy',
      searchPlaceholder: 'Szukaj świętego, hymnu, antyfony, świec...',
      showingDays: 'Wyświetlono',
      goToWeek: 'Przejdź do tygodnia',
      noMatches: 'Żaden dzień nie pasuje do wybranego filtra.',
      showDetails: 'Pokaż pełne rubryki',
      hideDetails: 'Ukryj rubryki',
      candlesLabel: 'Świece',
      antiphonLabel: 'Antyfona przed posiłkiem',
      complineLabel: 'Antyfona na kompletę',
      incenseLabel: 'Kadzidło',
      holyDayLabel: 'Święto nakazane',
      sourceBoth: 'Połączone (1+2)',
      sourceCal1: 'Kal. 1',
      sourceCal2: 'Kal. 2',
      uploadTwoTitle: 'Wczytaj dwa kalendarze do połączenia',
      uploadTwoHint: 'Obsługuje pliki .ics, .txt (Google Calendar / iCal) lub .json.',
    },
    sheetLabels: {
      massSchedule: 'Porządek Mszy świętych',
      place: 'Miejsce',
      time: 'Godzina',
      priest: 'Kapłan',
      acolyte: 'Akolita',
      homily: 'Homilia',
      altarServers: 'Służba ołtarza',
      community: 'Wspólnota',
      gifts: 'Dary',
      crossBearer: 'Krzyżonośca',
      eucharisticHour: 'Godzina Eucharystyczna',
      readers: 'Lektorzy',
      prayersOfFaithful: 'Modlitwa wiernych',
      notes: 'Uwagi',
      server1: 'Ministrant 1',
      server2: 'Ministrant 2',
      thurifer: 'Turyferariusz',
      days: ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'],
      colors: {
        violet: 'Fioletowy',
        rose: 'Różowy',
        white: 'Biały',
        green: 'Zielony',
        red: 'Czerwony',
      },
    },
  },
  pt: {
    chooseLanguage: 'Escolher idioma',
    deviceDesktop: 'Computador',
    deviceTablet: 'Tablet',
    devicePhone: 'Telefone',
    tabletModeBanner: 'Modo Tablet',
    phoneModeBanner: 'Modo Telefone',
    exitPreview: 'Voltar ao Computador',
    nav: {
      calendar: 'Horário',
      special_masses: 'Missas Especiais',
      lc_calendar: 'Calendário LC',
      liturgy_guide: 'Guia Litúrgico',
      readers: 'Leitores',
      rules: 'Regras',
      roster: 'Irmãos',
      priests: 'Sacerdotes',
      chapels: 'Capelas',
      statistics: 'Estatísticas',
    },
    auth: {
      guestBadge: 'Modo Convidado · Seus designs',
      enterAsEditor: 'Entrar como Editor',
      signOut: 'Sair',
      loginTitle: 'Entrar como Editor',
      loginSubtitle:
        'Digite a senha da sacristia para editar horários, grupos, regras e dados compartilhados do Ordo.',
      loginBadge: 'Acesso da Sacristia · Modo Editor',
      passwordLabel: 'Senha do Editor',
      passwordPlaceholder: 'Digite a senha',
      wrongPassword: 'Senha incorreta. Verifique e tente novamente.',
      rememberDevice:
        'Lembrar acesso de Editor neste navegador (entrar livremente até sair).',
      guestButton: 'Entrar como convidado',
      guestHelp:
        'Sem senha: você pode consultar todo o Ordo em modo leitura e criar ou modificar apenas seus próprios designs.',
      showPassword: 'Mostrar senha',
      hidePassword: 'Ocultar senha',
    },
    common: {
      close: 'Fechar',
      cancel: 'Cancelar',
      edit: 'Editar',
      save: 'Salvar',
      delete: 'Excluir',
      add: 'Adicionar',
      download: 'Baixar',
      print: 'Imprimir',
      copy: 'Copiar',
      reset: 'Restaurar',
      search: 'Buscar',
      all: 'Todos',
      active: 'Ativo',
      readOnly: 'Somente leitura',
      panel: 'Painel',
      openPanel: 'Abrir painel',
      hidePanel: 'Ocultar painel',
      viewInMyLang: 'Ver no meu idioma',
      viewOriginalLang: 'Ver idioma original',
      originalLangNote: 'Criado originalmente em',
      downloadKeepsOriginal: 'O download mantém o idioma original',
    },
    schedule: {
      title: 'Horário Semanal',
      subtitle: 'Connecticut (USCCB) · De segunda a domingo à noite',
      weekLabel: 'Semana (início na segunda)',
      prevWeek: 'Semana anterior',
      nextWeek: 'Próxima semana',
      weekModeLabel: 'Modalidade semanal (Acólitos, Oferendas e Leitores)',
      novicesWeek: 'Semana dos Noviços',
      humanistsWeek: 'Semana dos Humanistas',
      liturgicalSeason: 'Tempo litúrgico',
      sheetHeading: 'Título litúrgico da folha',
      generateRotation: 'Gerar nova rotação',
      saveWeek: 'Salvar semana',
      saveChanges: 'Salvar alterações',
      savedInHistory: 'Salva no histórico',
      saving: 'Salvando...',
      importPastWeeks: 'Importar semanas anteriores (Drive / Excel / Arquivo)',
      guestReadOnlyNote: 'Modo Convidado · Horário somente leitura (edite seus designs)',
      historyReadOnly: 'Somente leitura (histórico)',
      ruleChecker: 'Verificador de regras',
      allGood: 'Tudo em conformidade',
      repairRules: 'Reparar pelas regras',
      insistKeepErrors: 'Insistir e manter erros',
      insistingActive: 'Mantendo erros (substituição ativa)',
      lcCalendarGuide: 'Guia do Calendário LC',
      viewMonth: 'Ver mês',
      seasonDirectives: 'Diretrizes do tempo litúrgico',
      openPdf: 'Abrir PDF',
      addNoteToNotes: 'Adicionar às Notas',
      eucharisticHour: 'Hora Eucarística',
      eucharisticDesc: 'Apenas humanistas (H2 → H1 em ordem alfabética).',
      homilies: 'Homilias',
      homiliesDesc: 'Apenas sacerdotes (repetível com data).',
      exemptionGroups: 'Organistas, Sacristãos e Isentos',
      savedWeeksHistory: 'Histórico de semanas',
      importShort: 'Importar',
      noSavedWeeks: 'Nenhuma semana salva ainda. Use "Salvar semana" para iniciar o histórico.',
      connectGoogle: 'Conectar Google Drive',
      disconnectGoogle: 'Desconectar Google',
      exportBackup: 'Exportar backup (.json)',
      restoreBackup: 'Restaurar backup',
      selectBtn: 'Escolher',
      tabs: {
        week: 'Semana',
        groups: 'Grupos',
        rules: 'Regras',
        extra: 'Extra',
        calendar: 'Calendário',
        history: 'Histórico',
      },
    },
    calendar: {
      headerEyebrow: 'Casas de Apostolado NA · Guia Litúrgico da Congregação',
      headerTitle: 'Calendário Litúrgico Combinado',
      viewOriginalPdf: 'Ver PDF original',
      downloadPdf: 'Baixar PDF',
      manageMergeTitle: 'Fontes e mesclagem de calendários',
      manageMergeDesc:
        'Atualize o calendário base ou o complementar (basic.txt / Google Calendar .ics / .json) e escolha como mesclá-los.',
      cal1Label: 'Calendário 1 (Base)',
      cal2Label: 'Calendário 2 (Complemento / ICS)',
      cal1Builtin: 'PDF Oficial LC 2026–2027 (Integrado)',
      cal2Builtin: 'basic.txt · Território NA (Integrado)',
      updateCal1: 'Atualizar Cal. 1 (.ics/.json)',
      updateCal2: 'Atualizar Cal. 2 (.ics/.json)',
      resetCal1: 'Restaurar PDF 2027',
      loadFullBasic: 'Carregar basic.txt completo (2021–2027)',
      clearCal2: 'Remover Cal. 2',
      toggleCal2On: 'Ativo',
      toggleCal2Off: 'Oculto',
      mergeModeLabel: 'Modo de mesclagem',
      modeMerge: 'Mesclar ambos',
      modePrefer2: 'Priorizar Cal. 2',
      modeOnly1: 'Apenas Cal. 1',
      modeOnly2: 'Apenas Cal. 2',
      exportJson: 'Exportar mescla (.json)',
      exportIcs: 'Exportar mescla (.ics)',
      filterAll: 'Todos',
      filterFeasts: 'Festas / Solenidades',
      filterLatin: 'MC Latim / 3 Leituras',
      filterDevotions: 'Devoções / Votos / Flores',
      filterBasicDetails: 'Com rubricas da missa',
      searchPlaceholder: 'Buscar santo, hino, antífona, velas...',
      showingDays: 'Mostrando',
      goToWeek: 'Ir para esta semana',
      noMatches: 'Nenhum dia corresponde ao filtro selecionado.',
      showDetails: 'Ver rubricas completas',
      hideDetails: 'Ocultar rubricas',
      candlesLabel: 'Velas',
      antiphonLabel: 'Antífona das refeições',
      complineLabel: 'Antífona das Completas',
      incenseLabel: 'Incenso',
      holyDayLabel: 'Dia de preceito',
      sourceBoth: 'Mesclado (1+2)',
      sourceCal1: 'Cal. 1',
      sourceCal2: 'Cal. 2',
      uploadTwoTitle: 'Carregar dois calendários para mesclar',
      uploadTwoHint: 'Aceita arquivos .ics, .txt (Google Calendar / iCal) ou .json.',
    },
    sheetLabels: {
      massSchedule: 'Horário das Missas',
      place: 'Local',
      time: 'Hora',
      priest: 'Sacerdote',
      acolyte: 'Acólito',
      homily: 'Homilia',
      altarServers: 'Acólitos da Missa',
      community: 'Comunidade',
      gifts: 'Oferendas',
      crossBearer: 'Crucífero',
      eucharisticHour: 'Hora Eucarística',
      readers: 'Leitores',
      prayersOfFaithful: 'Oração dos fiéis',
      notes: 'Notas',
      server1: 'Acólito 1',
      server2: 'Acólito 2',
      thurifer: 'Turiferário',
      days: ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'],
      colors: {
        violet: 'Roxo',
        rose: 'Rosa',
        white: 'Branco',
        green: 'Verde',
        red: 'Vermelho',
      },
    },
  },
  fr: {
    chooseLanguage: 'Choisir la langue',
    deviceDesktop: 'Ordinateur',
    deviceTablet: 'Tablette',
    devicePhone: 'Téléphone',
    tabletModeBanner: 'Mode Tablette',
    phoneModeBanner: 'Mode Téléphone',
    exitPreview: 'Retour à l’ordinateur',
    nav: {
      calendar: 'Horaire',
      special_masses: 'Messes spéciales',
      lc_calendar: 'Calendrier LC',
      liturgy_guide: 'Guide liturgique',
      readers: 'Lecteurs',
      rules: 'Règles',
      roster: 'Frères',
      priests: 'Prêtres',
      chapels: 'Chapelles',
      statistics: 'Statistiques',
    },
    auth: {
      guestBadge: 'Mode Invité · Vos modèles',
      enterAsEditor: 'Connexion Éditeur',
      signOut: 'Déconnexion',
      loginTitle: 'Connexion en tant qu’Éditeur',
      loginSubtitle:
        'Saisissez le mot de passe de la sacristie pour modifier les horaires, groupes, règles et données partagées de l’Ordo.',
      loginBadge: 'Accès Sacristie · Mode Éditeur',
      passwordLabel: 'Mot de passe Éditeur',
      passwordPlaceholder: 'Saisir le mot de passe',
      wrongPassword: 'Mot de passe incorrect. Veuillez réessayer.',
      rememberDevice:
        'Mémoriser l’accès Éditeur sur ce navigateur (entrée libre jusqu’à la déconnexion).',
      guestButton: 'Entrer en invité',
      guestHelp:
        'Sans mot de passe : consultez tout l’Ordo en lecture seule et créez ou modifiez uniquement vos propres designs.',
      showPassword: 'Afficher le mot de passe',
      hidePassword: 'Masquer le mot de passe',
    },
    common: {
      close: 'Fermer',
      cancel: 'Annuler',
      edit: 'Modifier',
      save: 'Enregistrer',
      delete: 'Supprimer',
      add: 'Ajouter',
      download: 'Télécharger',
      print: 'Imprimer',
      copy: 'Copier',
      reset: 'Réinitialiser',
      search: 'Rechercher',
      all: 'Tous',
      active: 'Actif',
      readOnly: 'Lecture seule',
      panel: 'Panneau',
      openPanel: 'Ouvrir le panneau',
      hidePanel: 'Masquer le panneau',
      viewInMyLang: 'Voir dans ma langue',
      viewOriginalLang: 'Voir la langue d’origine',
      originalLangNote: 'Créé à l’origine en',
      downloadKeepsOriginal: 'Le téléchargement conserve la langue d’origine',
    },
    schedule: {
      title: 'Horaire hebdomadaire',
      subtitle: 'Connecticut (USCCB) · Du lundi au dimanche soir',
      weekLabel: 'Semaine (à partir du lundi)',
      prevWeek: 'Semaine précédente',
      nextWeek: 'Semaine suivante',
      weekModeLabel: 'Mode hebdomadaire (Servants, Offrandes et Lecteurs)',
      novicesWeek: 'Semaine des Novices',
      humanistsWeek: 'Semaine des Humanistes',
      liturgicalSeason: 'Temps liturgique',
      sheetHeading: 'Titre liturgique de la feuille',
      generateRotation: 'Générer une nouvelle rotation',
      saveWeek: 'Enregistrer la semaine',
      saveChanges: 'Enregistrer les modifications',
      savedInHistory: 'Enregistré dans l’historique',
      saving: 'Enregistrement...',
      importPastWeeks: 'Importer les semaines passées (Drive / Excel / Fichier)',
      guestReadOnlyNote: 'Mode Invité · Horaire en lecture seule (modifiez vos designs)',
      historyReadOnly: 'Lecture seule (historique)',
      ruleChecker: 'Vérificateur de règles',
      allGood: 'Toutes les règles sont respectées',
      repairRules: 'Réparer selon les règles',
      insistKeepErrors: 'Maintenir malgré les avis',
      insistingActive: 'Maintien manuel actif',
      lcCalendarGuide: 'Guide du Calendrier LC',
      viewMonth: 'Voir le mois',
      seasonDirectives: 'Directives du temps liturgique',
      openPdf: 'Ouvrir le PDF',
      addNoteToNotes: 'Ajouter aux notes',
      eucharisticHour: 'Heure Eucharistique',
      eucharisticDesc: 'Humanistes uniquement (H2 → H1 par ordre alphabétique).',
      homilies: 'Homélies',
      homiliesDesc: 'Prêtres uniquement (répétable avec date).',
      exemptionGroups: 'Organistes, Sacristains et Exemptés',
      savedWeeksHistory: 'Historique des semaines',
      importShort: 'Importer',
      noSavedWeeks: 'Aucune semaine enregistrée. Utilisez « Enregistrer la semaine » pour démarrer.',
      connectGoogle: 'Connecter Google Drive',
      disconnectGoogle: 'Déconnecter Google',
      exportBackup: 'Exporter la sauvegarde (.json)',
      restoreBackup: 'Restaurer la sauvegarde',
      selectBtn: 'Choisir',
      tabs: {
        week: 'Semaine',
        groups: 'Groupes',
        rules: 'Règles',
        extra: 'Extra',
        calendar: 'Calendrier',
        history: 'Historique',
      },
    },
    calendar: {
      headerEyebrow: 'Maisons d’apostolat NA · Guide liturgique de la Congrégation',
      headerTitle: 'Calendrier Liturgique Fusionné',
      viewOriginalPdf: 'Voir le PDF original',
      downloadPdf: 'Télécharger le PDF',
      manageMergeTitle: 'Sources et fusion des calendriers',
      manageMergeDesc:
        'Mettez à jour le calendrier principal ou complémentaire (basic.txt / Google Calendar .ics / .json) et choisissez le mode de fusion.',
      cal1Label: 'Calendrier 1 (Base)',
      cal2Label: 'Calendrier 2 (Complément / ICS)',
      cal1Builtin: 'PDF Officiel LC 2026–2027 (Intégré)',
      cal2Builtin: 'basic.txt · Territoire NA (Intégré)',
      updateCal1: 'Mettre à jour Cal. 1 (.ics/.json)',
      updateCal2: 'Mettre à jour Cal. 2 (.ics/.json)',
      resetCal1: 'Restaurer PDF 2027',
      loadFullBasic: 'Charger basic.txt complet (2021–2027)',
      clearCal2: 'Retirer Cal. 2',
      toggleCal2On: 'Activé',
      toggleCal2Off: 'Masqué',
      mergeModeLabel: 'Mode de fusion',
      modeMerge: 'Fusionner les deux',
      modePrefer2: 'Priorité Cal. 2',
      modeOnly1: 'Cal. 1 seul',
      modeOnly2: 'Cal. 2 seul',
      exportJson: 'Exporter la fusion (.json)',
      exportIcs: 'Exporter la fusion (.ics)',
      filterAll: 'Tous',
      filterFeasts: 'Fêtes / Solennités',
      filterLatin: 'MC Latin / 3 Lectures',
      filterDevotions: 'Dévotions / Vœux / Fleurs',
      filterBasicDetails: 'Avec rubriques de messe',
      searchPlaceholder: 'Chercher saint, hymne, antienne, cierges...',
      showingDays: 'Affichage de',
      goToWeek: 'Aller à cette semaine',
      noMatches: 'Aucun jour ne correspond au filtre sélectionné.',
      showDetails: 'Voir les rubriques complètes',
      hideDetails: 'Masquer les rubriques',
      candlesLabel: 'Cierges',
      antiphonLabel: 'Antienne des repas',
      complineLabel: 'Antienne des Complies',
      incenseLabel: 'Encens',
      holyDayLabel: 'Fête d’obligation',
      sourceBoth: 'Fusionné (1+2)',
      sourceCal1: 'Cal. 1',
      sourceCal2: 'Cal. 2',
      uploadTwoTitle: 'Charger deux calendriers à fusionner',
      uploadTwoHint: 'Accepte les fichiers .ics, .txt (Google Calendar / iCal) ou .json.',
    },
    sheetLabels: {
      massSchedule: 'Horaire des Messes',
      place: 'Lieu',
      time: 'Heure',
      priest: 'Prêtre',
      acolyte: 'Acolyte',
      homily: 'Homélie',
      altarServers: 'Servants d’autel',
      community: 'Communauté',
      gifts: 'Offrandes',
      crossBearer: 'Porte-croix',
      eucharisticHour: 'Heure Eucharistique',
      readers: 'Lecteurs',
      prayersOfFaithful: 'Prière universelle',
      notes: 'Notes',
      server1: 'Servant 1',
      server2: 'Servant 2',
      thurifer: 'Thuriféraire',
      days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
      colors: {
        violet: 'Violet',
        rose: 'Rose',
        white: 'Blanc',
        green: 'Vert',
        red: 'Rouge',
      },
    },
  },
};

export const LANGUAGE_DISPLAY_NAMES: Record<AppLanguage, string> = {
  es: 'Español',
  en: 'English',
  pl: 'Polski',
  pt: 'Português',
  fr: 'Français',
};
