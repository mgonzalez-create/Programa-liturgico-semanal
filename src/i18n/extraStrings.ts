import { AppLanguage } from './types';

export interface SheetExportStrings {
  mottoTop: string;
  mottoBottom: string;
  massSchedule: string;
  place: string;
  time: string;
  priest: string;
  acolyte: string;
  homily: string;
  altarServers: string;
  community: string;
  altarServer: string;
  thurifer: string;
  gifts: string;
  crossBearer: string;
  eucharisticHour: string;
  readers: string;
  prayersOfFaithful: string;
  notes: string;
  xlsxTabName: string;
  filePrefix: string;
  specialFilePrefix: string;
  dailyAssignmentsTitle: string;
  day: string;
  group: string;
  cohort: string;
  acolyte1: string;
  acolyte2: string;
  reader1: string;
  reader2: string;
  gifts1: string;
  gifts2: string;
  novices: string;
  humanists: string;
  noOratoriesNote: string;
  date: string;
  feast: string;
}

export const SHEET_EXPORT_STRINGS: Record<AppLanguage, SheetExportStrings> = {
  es: {
    mottoTop: '¡Venga tu Reino!',
    mottoBottom: '¡Por el Reino de Cristo a la Gloria de Dios!',
    massSchedule: 'Horario de Misas',
    place: 'Lugar',
    time: 'Hora',
    priest: 'Sacerdote',
    acolyte: 'Acólito',
    homily: 'Homilía',
    altarServers: 'Acólitos del Altar',
    community: 'Comunidad',
    altarServer: 'Acólito',
    thurifer: 'Turiferario',
    gifts: 'Ofrendas',
    crossBearer: 'Crucífero',
    eucharisticHour: 'Hora Eucarística',
    readers: 'Lectores',
    prayersOfFaithful: 'Oración de los Fieles',
    notes: 'Notas',
    xlsxTabName: 'Calendario semanal',
    filePrefix: 'calendario-liturgico',
    specialFilePrefix: 'misas-especiales',
    dailyAssignmentsTitle: 'Asignaciones diarias por grupo',
    day: 'Día',
    group: 'Grupo',
    cohort: 'Grupo',
    acolyte1: 'Acólito 1',
    acolyte2: 'Acólito 2',
    reader1: 'Lector 1',
    reader2: 'Lector 2',
    gifts1: 'Ofrendas 1',
    gifts2: 'Ofrendas 2',
    novices: 'Novicios',
    humanists: 'Humanistas',
    noOratoriesNote: 'Grupos de acólitos (Sin oratorios — Solo Misa de Comunidad)',
    date: 'Fecha',
    feast: 'Fiesta',
  },
  en: {
    mottoTop: 'Thy Kingdom Come!',
    mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
    massSchedule: 'Mass Schedule',
    place: 'Place',
    time: 'Time',
    priest: 'Priest',
    acolyte: 'Acolyte',
    homily: 'Homily',
    altarServers: 'Altar Servers',
    community: 'Community',
    altarServer: 'Altar Server',
    thurifer: 'Thurifer',
    gifts: 'Gifts',
    crossBearer: 'Cross-Bearer',
    eucharisticHour: 'Eucharistic Hour',
    readers: 'Readers',
    prayersOfFaithful: 'Prayers of the Faithful',
    notes: 'Notes',
    xlsxTabName: 'Weekly Schedule',
    filePrefix: 'liturgical-schedule',
    specialFilePrefix: 'special-masses',
    dailyAssignmentsTitle: 'Daily Assignments by Group',
    day: 'Day',
    group: 'Group',
    cohort: 'Cohort',
    acolyte1: 'Acolyte 1',
    acolyte2: 'Acolyte 2',
    reader1: 'Reader 1',
    reader2: 'Reader 2',
    gifts1: 'Gifts 1',
    gifts2: 'Gifts 2',
    novices: 'Novices',
    humanists: 'Humanists',
    noOratoriesNote: 'Acolyte Groups (No Oratories — Community Mass Only)',
    date: 'Date',
    feast: 'Feast',
  },
  pl: {
    mottoTop: 'Przyjdź Królestwo Twoje!',
    mottoBottom: 'Przez Królestwo Chrystusa na Chwałę Bożą!',
    massSchedule: 'Plan Mszy Świętych',
    place: 'Miejsce',
    time: 'Godzina',
    priest: 'Kapłan',
    acolyte: 'Akolita',
    homily: 'Homilia',
    altarServers: 'Ministranci',
    community: 'Wspólnota',
    altarServer: 'Ministrant',
    thurifer: 'Turyferariusz',
    gifts: 'Dary',
    crossBearer: 'Kruciferariusz',
    eucharisticHour: 'Godzina Eucharystyczna',
    readers: 'Lektorzy',
    prayersOfFaithful: 'Modlitwa Wiernych',
    notes: 'Uwagi',
    xlsxTabName: 'Plan tygodniowy',
    filePrefix: 'plan-liturgiczny',
    specialFilePrefix: 'msze-specjalne',
    dailyAssignmentsTitle: 'Dzienne przydziały według grup',
    day: 'Dzień',
    group: 'Grupa',
    cohort: 'Kohorta',
    acolyte1: 'Akolita 1',
    acolyte2: 'Akolita 2',
    reader1: 'Lektor 1',
    reader2: 'Lektor 2',
    gifts1: 'Dary 1',
    gifts2: 'Dary 2',
    novices: 'Nowicjusze',
    humanists: 'Humaniści',
    noOratoriesNote: 'Grupy akolitów (Bez oratoriów — Tylko Msza wspólnotowa)',
    date: 'Data',
    feast: 'Święto',
  },
  pt: {
    mottoTop: 'Venha o vosso Reino!',
    mottoBottom: 'Pelo Reino de Cristo para a Glória de Deus!',
    massSchedule: 'Horário das Missas',
    place: 'Local',
    time: 'Hora',
    priest: 'Sacerdote',
    acolyte: 'Acólito',
    homily: 'Homilia',
    altarServers: 'Coroinhas / Acólitos',
    community: 'Comunidade',
    altarServer: 'Acólito',
    thurifer: 'Turiferário',
    gifts: 'Ofertório',
    crossBearer: 'Cruciferário',
    eucharisticHour: 'Hora Eucarística',
    readers: 'Leitores',
    prayersOfFaithful: 'Oração dos Fiéis',
    notes: 'Notas',
    xlsxTabName: 'Horário semanal',
    filePrefix: 'horario-liturgico',
    specialFilePrefix: 'missas-especiais',
    dailyAssignmentsTitle: 'Escalas diárias por grupo',
    day: 'Dia',
    group: 'Grupo',
    cohort: 'Grupo',
    acolyte1: 'Acólito 1',
    acolyte2: 'Acólito 2',
    reader1: 'Leitor 1',
    reader2: 'Leitor 2',
    gifts1: 'Ofertório 1',
    gifts2: 'Ofertório 2',
    novices: 'Noviços',
    humanists: 'Humanistas',
    noOratoriesNote: 'Grupos de acólitos (Sem oratórios — Apenas Missa Comunitária)',
    date: 'Data',
    feast: 'Festa',
  },
  fr: {
    mottoTop: 'Que ton Règne vienne !',
    mottoBottom: 'Par le Règne du Christ pour la Gloire de Dieu !',
    massSchedule: 'Horaire des Messes',
    place: 'Lieu',
    time: 'Heure',
    priest: 'Prêtre',
    acolyte: 'Acolyte',
    homily: 'Homélie',
    altarServers: 'Servants d’autel',
    community: 'Communauté',
    altarServer: 'Servant',
    thurifer: 'Thuriféraire',
    gifts: 'Offrandes',
    crossBearer: 'Porte-croix',
    eucharisticHour: 'Heure Eucharistique',
    readers: 'Lecteurs',
    prayersOfFaithful: 'Prière Universelle',
    notes: 'Notes',
    xlsxTabName: 'Horaire hebdomadaire',
    filePrefix: 'horaire-liturgique',
    specialFilePrefix: 'messes-speciales',
    dailyAssignmentsTitle: 'Affectations quotidiennes par groupe',
    day: 'Jour',
    group: 'Groupe',
    cohort: 'Cohorte',
    acolyte1: 'Acolyte 1',
    acolyte2: 'Acolyte 2',
    reader1: 'Lecteur 1',
    reader2: 'Lecteur 2',
    gifts1: 'Offrandes 1',
    gifts2: 'Offrandes 2',
    novices: 'Novices',
    humanists: 'Humanistes',
    noOratoriesNote: 'Groupes d’acolytes (Sans oratoires — Messe communautaire uniquement)',
    date: 'Date',
    feast: 'Fête',
  },
};

export interface ExtraUiStrings {
  sheetToolbar: {
    weeklySchedule: string;
    guestReadOnly: string;
    readOnly: string;
    editingHistory: string;
    fixedFormat: string;
    edit: string;
    cancelAndLock: string;
    overrideRules: string;
    overrideActive: string;
    originalSheet: string;
    copyForSheets: string;
    copiedForSheets: string;
    downloadExcel: string;
    csv: string;
    print: string;
    guestBanner: string;
    readOnlyBanner: string;
    overrideBanner: string;
    returnStrict: string;
    viewingInLangNote: string;
    add: string;
    addDate: string;
    sunday2nd: string;
    inAnotherRole: string;
  };
  panel: {
    historyReadOnlyNote: string;
    saveToHistoryNote: string;
    unsavedChangesNote: string;
    inHistoryPrefix: string;
    weeksSingular: string;
    weeksPlural: string;
    rotationFromHistory: string;
    notCoveredCalendar: string;
    activeCalendar: string;
    ordinaryFerialWeek: string;
    openNoteAdded: string;
    insistBanner: string;
    allRulesOkDesc: string;
    combinedCalendarTitle: string;
    candles: string;
    incense: string;
    ep: string;
    meal: string;
    preface: string;
    leaveBlank: string;
    unassigned: string;
    secondYear: string;
    firstYear: string;
    noPendingHumanists: string;
    homilyDate: string;
    noEligiblePriests: string;
    assignedThisWeek: string;
    googleConnected: string;
    savedOnlineLocal: string;
    savedInBrowser: string;
    readOnlyEditHint: string;
  };
  views: {
    rulesTitle: string;
    rulesSubtitle: string;
    restoreRules: string;
    rosterTitle: string;
    rosterSubtitle: string;
    priestsTitle: string;
    priestsSubtitle: string;
    chapelsTitle: string;
    chapelsSubtitle: string;
    readersTitle: string;
    readersSubtitle: string;
    statsTitle: string;
    statsSubtitle: string;
    guideTitle: string;
    guideSubtitle: string;
    specialTitle: string;
    specialSubtitle: string;
    importTitle: string;
    scopedRulesTitle: string;
    scopedRulesDesc: string;
    exemptTitle: string;
    groupsTab: string;
    novice: string;
    humanist: string;
    bothGroups: string;
    currents: string;
  };
  navGroups: {
    schedules: string;
    reference: string;
    setup: string;
  };
  tentativePriest: string;
  conflictModal: {
    title: string;
    subtitle: string;
    desiredRole: string;
    conflictingRoles: string;
    keepChoiceLabel: string;
    keepNewRole: string;
    keepExistingRole: string;
    autoFixTitle: string;
    autoFixDesc: string;
    manualFixTitle: string;
    manualFixDesc: string;
    leaveBlank: string;
    applyManual: string;
    insistKeepBoth: string;
    cancel: string;
    sharedGroupNote: string;
    resolveButton: string;
    noReplacementNotice: string;
    autoResolvedPrefix: string;
    manualResolvedPrefix: string;
    keptBothNotice: string;
    replacementFor: string;
  };
  acolytePolicy: {
    always: string;
    assign: string;
    none: string;
    mainChapelNote: string;
  };
  calendarSimple: {
    shortDesc: string;
    showHowItWorks: string;
    hideHowItWorks: string;
    step1: string;
    step2: string;
    step3: string;
    modeMergeHint: string;
    modePrefer2Hint: string;
    modeOnly1Hint: string;
    modeOnly2Hint: string;
  };
  rulesAlert: {
    errorsBadge: string;
    warningsBadge: string;
    bannerErrors: string;
    bannerWarnings: string;
  };
  manualRepair: {
    btnManual: string;
    btnAuto: string;
    btnInsist: string;
    btnInsisting: string;
    title: string;
    subtitle: string;
    remainingErrors: string;
    remainingWarnings: string;
    allResolved: string;
    apply: string;
    cancel: string;
    leaveBlank: string;
    setOpen: string;
    removeEntry: string;
    chooseOption: string;
    noOptions: string;
    errorBadge: string;
    warningBadge: string;
    keepRole: string;
    dateLabel: string;
    autoFixRemaining: string;
    appliedToast: string;
    insistToast: string;
    applyAction: string;
  };
}

export const EXTRA_UI_STRINGS: Record<AppLanguage, ExtraUiStrings> = {
  es: {
    sheetToolbar: {
      weeklySchedule: 'Horario Semanal',
      guestReadOnly: 'Invitado · Solo lectura',
      readOnly: 'Solo lectura',
      editingHistory: 'Editando historial',
      fixedFormat: 'Formato original fijo (Sorts Mill Goudy)',
      edit: 'Editar',
      cancelAndLock: 'Cancelar y bloquear',
      overrideRules: 'Ignorar reglas',
      overrideActive: 'Excepción activa',
      originalSheet: 'Hoja original',
      copyForSheets: 'Copiar para Sheets',
      copiedForSheets: 'Copiado para Sheets',
      downloadExcel: 'Descargar Excel (.xlsx)',
      csv: 'CSV',
      print: 'PDF / Imprimir',
      guestBanner: 'Modo Invitado: el horario mantiene su diseño clásico fijo y solo los editores pueden modificarlo.',
      readOnlyBanner: 'Documento en solo lectura para proteger el historial de análisis.',
      overrideBanner: 'Modo excepción activo: las listas incluyen hermanos ya asignados a otro rol o tamaño.',
      returnStrict: 'Volver al modo estricto',
      viewingInLangNote: 'Vista, impresión y descargas (Excel/CSV/Sheets) en',
      add: '+ Agregar',
      addDate: '+ Agregar fecha',
      sunday2nd: 'Domingo 2º',
      inAnotherRole: '(en otro rol)',
    },
    panel: {
      historyReadOnlyNote: 'Esta semana está protegida en solo lectura para conservar el historial. Pulsa "Editar" para cambiarla.',
      saveToHistoryNote: 'Guarda esta semana para incluirla en la rotación histórica.',
      unsavedChangesNote: 'Tienes cambios sin guardar respecto a la copia del historial.',
      inHistoryPrefix: 'En historial',
      weeksSingular: 'semana',
      weeksPlural: 'semanas',
      rotationFromHistory: 'La rotación se genera desde estas semanas.',
      notCoveredCalendar: 'Esta semana está fuera del rango del PDF Dic 2026 – Nov 2027.',
      activeCalendar: 'Calendario de congregación activo',
      ordinaryFerialWeek: 'Semana ferial ordinaria sin solemnidades ni rúbricas especiales.',
      openNoteAdded: 'Recordatorio del Calendario LC agregado a Notas',
      insistBanner: 'Modo insistir activo: se mantienen manualmente las asignaciones con avisos o excepciones.',
      allRulesOkDesc: 'Todas las asignaciones cumplen las reglas activas: grupos por padre, capillas de novicios y humanistas, tamaño del crucífero dominical y sin conflictos.',
      combinedCalendarTitle: 'Calendario combinado (basic.txt)',
      candles: 'Velas',
      incense: 'Incienso',
      ep: 'PE',
      meal: 'Comida',
      preface: 'Prefacio',
      leaveBlank: '— Dejar en blanco —',
      unassigned: 'Sin asignar',
      secondYear: 'Segundo año (H2)',
      firstYear: 'Primer año (H1)',
      noPendingHumanists: 'No quedan humanistas pendientes en la lista.',
      homilyDate: 'Fecha de homilía',
      noEligiblePriests: 'No hay sacerdotes elegibles en Sacerdotes → Homilía.',
      assignedThisWeek: 'Asignadas esta semana',
      googleConnected: 'Google',
      savedOnlineLocal: 'Guardado en línea y local',
      savedInBrowser: 'Guardado en el navegador',
      readOnlyEditHint: 'Solo lectura · Pulsa "Editar" para cambiar.',
    },
    views: {
      rulesTitle: 'Reglas Litúrgicas',
      rulesSubtitle: 'Activa, desactiva o agrega reglas de asignación para el horario y las misas especiales.',
      restoreRules: 'Restaurar reglas oficiales',
      rosterTitle: 'Hermanos',
      rosterSubtitle: 'Administra novicios, humanistas, tamaños, disponibilidad y exclusiones.',
      priestsTitle: 'Sacerdotes',
      priestsSubtitle: 'Configura el grupo de acólitos por padre (Novicio, Humanista, Ambos o Currents) y homilías.',
      chapelsTitle: 'Capillas y Oratorios',
      chapelsSubtitle: 'Horarios de misas, capillas principales y asignaciones de celebrantes.',
      readersTitle: 'Lectores',
      readersSubtitle: 'Permisos de lectura en español, inglés, latín y canto del Aleluya dominical.',
      statsTitle: 'Estadísticas',
      statsSubtitle: 'Conteo equitativo de servicios, rotaciones e intercambios registrados.',
      guideTitle: 'Guía de Liturgia y Oración en Común (LC 2024)',
      guideSubtitle: 'Consulta rápida por palabras clave, citas, velas, colores litúrgicos y cantos.',
      specialTitle: 'Misas Especiales',
      specialSubtitle: 'Programa celebraciones especiales con diseño personalizable y comprobador de reglas.',
      importTitle: 'Importar semanas pasadas',
      scopedRulesTitle: 'Reglas solo para esta semana',
      scopedRulesDesc: 'Desliga o crea reglas aquí sin cambiar la pestaña Reglas',
      exemptTitle: 'Organistas, Sacristanes y Exentos',
      groupsTab: 'Grupos',
      novice: 'Novicios',
      humanist: 'Humanistas',
      bothGroups: 'Novicios / Humanistas',
      currents: 'Currents',
    },
    navGroups: {
      schedules: 'Horarios',
      reference: 'Consulta',
      setup: 'Ajustes',
    },
    tentativePriest: 'tentativa',
    conflictModal: {
      title: 'Conflicto de servicio',
      subtitle: 'no puede estar en dos servicios al mismo tiempo. Elige cómo resolverlo:',
      desiredRole: 'Rol que deseas asignar',
      conflictingRoles: 'Rol actual en conflicto',
      keepChoiceLabel: '¿En qué servicio quieres dejarlo?',
      keepNewRole: 'Dejarlo en el nuevo rol',
      keepExistingRole: 'Dejarlo en su rol actual',
      autoFixTitle: 'Corrección automática',
      autoFixDesc: 'El sistema busca un reemplazo válido para el otro servicio.',
      manualFixTitle: 'Elegir manualmente dónde cambiar',
      manualFixDesc: 'Selecciona tú el reemplazo del otro rol o déjalo vacío.',
      leaveBlank: '— Dejar vacío —',
      applyManual: 'Aplicar cambio manual',
      insistKeepBoth: 'Insistir y mantener ambos (con aviso)',
      cancel: 'Cancelar',
      sharedGroupNote: 'Este acólito pertenece a un grupo compartido; cambiarlo afectará a los días de ese grupo.',
      resolveButton: 'Resolver',
      noReplacementNotice: 'Sin sustituto libre (quedó vacío)',
      autoResolvedPrefix: 'Resuelto automáticamente:',
      manualResolvedPrefix: 'Cambio manual aplicado:',
      keptBothNotice: 'Se mantuvieron ambos servicios con aviso.',
      replacementFor: 'Reemplazo para',
    },
    acolytePolicy: {
      always: 'Siempre',
      assign: 'Asignar',
      none: 'Sin acólito',
      mainChapelNote: 'En Capilla Principal no lleva acólito propio (sirven los de la capilla principal).',
    },
    calendarSimple: {
      shortDesc: 'Actualiza el calendario base o agrega otro para combinarlos.',
      showHowItWorks: 'Ver cómo funciona',
      hideHowItWorks: 'Ocultar ayuda',
      step1: 'Cal. 1 es el calendario principal (PDF oficial 2026–2027).',
      step2: 'Cal. 2 suma fiestas o rúbricas extra (como basic.txt o un archivo .ics/.json).',
      step3: 'Elige abajo cómo mostrarlos juntos o descargarlos.',
      modeMergeHint: 'Une la información de ambos calendarios.',
      modePrefer2Hint: 'Si ambos tienen el mismo día, manda Cal. 2.',
      modeOnly1Hint: 'Muestra solo el calendario base.',
      modeOnly2Hint: 'Muestra solo el segundo calendario.',
    },
    rulesAlert: {
      errorsBadge: 'errores en el horario',
      warningsBadge: 'avisos en el horario',
      bannerErrors: 'Hay contradicciones o errores activos en el horario. Puedes insistir, reparar manualmente o reparar automáticamente.',
      bannerWarnings: 'Hay avisos pendientes en el horario activo. Puedes insistir, reparar manualmente o reparar automáticamente.',
    },
    manualRepair: {
      btnManual: 'Reparar manualmente',
      btnAuto: 'Reparar automáticamente',
      btnInsist: 'Insistir',
      btnInsisting: 'Insistiendo',
      title: 'Reparación manual de errores',
      subtitle: 'Revisa cada error o aviso y elige una opción válida para corregirlo.',
      remainingErrors: 'error(es)',
      remainingWarnings: 'aviso(s)',
      allResolved: 'Todos los errores y avisos han sido resueltos. Pulsa "Aplicar cambios" para guardar.',
      apply: 'Aplicar cambios',
      cancel: 'Cancelar',
      leaveBlank: 'Dejar en blanco',
      setOpen: 'Poner en Open',
      removeEntry: 'Quitar entrada',
      chooseOption: 'Elegir opción...',
      noOptions: 'No hay opciones libres sin conflicto; puedes dejarlo en blanco o insistir.',
      errorBadge: 'Error',
      warningBadge: 'Aviso',
      keepRole: 'Mantener actual',
      dateLabel: 'Fecha',
      autoFixRemaining: 'Reparar automáticamente el resto',
      appliedToast: 'Cambios de reparación manual aplicados.',
      insistToast: 'Modo insistir activo: se mantienen tus excepciones manuales.',
      applyAction: 'Aplicar',
    },
  },
  en: {
    sheetToolbar: {
      weeklySchedule: 'Weekly Schedule',
      guestReadOnly: 'Guest · Read only',
      readOnly: 'Read only',
      editingHistory: 'Editing history',
      fixedFormat: 'Fixed original format (Sorts Mill Goudy)',
      edit: 'Edit',
      cancelAndLock: 'Cancel & lock',
      overrideRules: 'Override Rules',
      overrideActive: 'Override Active',
      originalSheet: 'Original Sheet',
      copyForSheets: 'Copy for Sheets',
      copiedForSheets: 'Copied for Sheets',
      downloadExcel: 'Download Excel (.xlsx)',
      csv: 'CSV',
      print: 'PDF / Print',
      guestBanner: 'Guest Mode: Schedule keeps its fixed classic design and only editors can modify assignments.',
      readOnlyBanner: 'Read-only document to protect historical rotation analysis.',
      overrideBanner: 'Override mode active: dropdowns include brothers already serving in another role or size.',
      returnStrict: 'Return to strict mode',
      viewingInLangNote: 'View, print, and downloads (Excel/CSV/Sheets) in',
      add: '+ Add',
      addDate: '+ Add date',
      sunday2nd: 'Sunday 2nd',
      inAnotherRole: '(in another role)',
    },
    panel: {
      historyReadOnlyNote: 'This week is locked in read-only mode to preserve historical data. Click "Edit" to modify.',
      saveToHistoryNote: 'Save this week to include it in the varied rotation history.',
      unsavedChangesNote: 'You have unsaved changes compared to the history copy.',
      inHistoryPrefix: 'In history',
      weeksSingular: 'week',
      weeksPlural: 'weeks',
      rotationFromHistory: 'Rotation builds from these saved weeks.',
      notCoveredCalendar: 'This week falls outside the Dec 2026 – Nov 2027 PDF range.',
      activeCalendar: 'Active congregation calendar',
      ordinaryFerialWeek: 'Ordinary ferial week with no solemnities or special LC rubrics recorded.',
      openNoteAdded: 'LC Calendar reminder added to Notes',
      insistBanner: 'Insist mode active: assignments with warnings or exceptions are kept manually.',
      allRulesOkDesc: 'All assignments comply with active rules: priest groups, novice/humanist chapels, Sunday cross-bearer height, and zero conflicts.',
      combinedCalendarTitle: 'Merged Calendar (basic.txt)',
      candles: 'Candles',
      incense: 'Incense',
      ep: 'EP',
      meal: 'Meal',
      preface: 'Preface',
      leaveBlank: '— Leave blank —',
      unassigned: 'Unassigned',
      secondYear: 'Second Year (H2)',
      firstYear: 'First Year (H1)',
      noPendingHumanists: 'No pending humanists left on the list.',
      homilyDate: 'Homily Date',
      noEligiblePriests: 'No eligible priests in Priests → Homily.',
      assignedThisWeek: 'Assigned This Week',
      googleConnected: 'Google',
      savedOnlineLocal: 'Saved online & locally',
      savedInBrowser: 'Saved in browser',
      readOnlyEditHint: 'Read only · Click "Edit" to change.',
    },
    views: {
      rulesTitle: 'Liturgical Rules',
      rulesSubtitle: 'Enable, disable, or add assignment rules for Weekly Schedule and Special Masses.',
      restoreRules: 'Restore official rules',
      rosterTitle: 'Brothers',
      rosterSubtitle: 'Manage novices, humanists, sizes, availability, and exclusions.',
      priestsTitle: 'Priests',
      priestsSubtitle: 'Set each priest’s acolyte group (Novice, Humanist, Both, or Currents) and homilies.',
      chapelsTitle: 'Chapels & Oratories',
      chapelsSubtitle: 'Mass times, main chapels, and celebrant assignments.',
      readersTitle: 'Readers',
      readersSubtitle: 'Reading eligibility in Spanish, English, Latin, and Sunday Alleluia singing.',
      statsTitle: 'Statistics',
      statsSubtitle: 'Balanced counts of services, rotations, and recorded swaps.',
      guideTitle: 'Liturgical & Common Prayer Guide (LC 2024)',
      guideSubtitle: 'Fast lookup by keywords, citations, candles, liturgical colors, and chants.',
      specialTitle: 'Special Masses',
      specialSubtitle: 'Plan special celebrations with customizable layout and live rule checking.',
      importTitle: 'Import Past Weeks',
      scopedRulesTitle: 'Rules for this week only',
      scopedRulesDesc: 'Pause or add rules here without changing the Rules tab',
      exemptTitle: 'Organists, Sacristans & Exempt',
      groupsTab: 'Groups',
      novice: 'Novices',
      humanist: 'Humanists',
      bothGroups: 'Novices / Humanists',
      currents: 'Currents',
    },
    navGroups: {
      schedules: 'Schedules',
      reference: 'Reference',
      setup: 'Setup',
    },
    tentativePriest: 'tentative',
    conflictModal: {
      title: 'Service conflict',
      subtitle: 'cannot serve in two roles at the same time. Choose how to resolve it:',
      desiredRole: 'Role you want to assign',
      conflictingRoles: 'Current conflicting role',
      keepChoiceLabel: 'Where should this brother stay?',
      keepNewRole: 'Keep in the new role',
      keepExistingRole: 'Keep in the current role',
      autoFixTitle: 'Automatic fix',
      autoFixDesc: 'The system picks a valid replacement for the other role.',
      manualFixTitle: 'Choose manually where to change',
      manualFixDesc: 'Pick the replacement yourself or leave the slot blank.',
      leaveBlank: '— Leave blank —',
      applyManual: 'Apply manual change',
      insistKeepBoth: 'Insist & keep both (with warning)',
      cancel: 'Cancel',
      sharedGroupNote: 'This acolyte belongs to a shared group; changing it updates all days in that group.',
      resolveButton: 'Resolve',
      noReplacementNotice: 'No eligible replacement found (left blank)',
      autoResolvedPrefix: 'Resolved automatically:',
      manualResolvedPrefix: 'Manual change applied:',
      keptBothNotice: 'Kept both assignments with a rule warning.',
      replacementFor: 'Replacement for',
    },
    acolytePolicy: {
      always: 'Always',
      assign: 'Assign',
      none: 'No acolyte',
      mainChapelNote: 'Main Chapel celebrant has no separate acolyte (served by the Main Chapel altar servers).',
    },
    calendarSimple: {
      shortDesc: 'Update the base calendar or add a second one to merge them.',
      showHowItWorks: 'How it works',
      hideHowItWorks: 'Hide help',
      step1: 'Cal. 1 is the main calendar (official 2026–2027 PDF).',
      step2: 'Cal. 2 adds extra feasts or rubrics (like basic.txt or an .ics/.json file).',
      step3: 'Pick below how to display them together or export them.',
      modeMergeHint: 'Combines details from both calendars.',
      modePrefer2Hint: 'If both share a day, Cal. 2 takes priority.',
      modeOnly1Hint: 'Shows only the base calendar.',
      modeOnly2Hint: 'Shows only the second calendar.',
    },
    rulesAlert: {
      errorsBadge: 'schedule errors',
      warningsBadge: 'schedule warnings',
      bannerErrors: 'There are active contradictions or errors in the schedule. You can insist, repair manually, or auto-repair.',
      bannerWarnings: 'There are pending warnings in the active schedule. You can insist, repair manually, or auto-repair.',
    },
    manualRepair: {
      btnManual: 'Repair manually',
      btnAuto: 'Auto-repair',
      btnInsist: 'Insist',
      btnInsisting: 'Insisting',
      title: 'Manual Error Repair',
      subtitle: 'Review each error or warning and pick a valid option to fix it.',
      remainingErrors: 'error(s)',
      remainingWarnings: 'warning(s)',
      allResolved: 'All errors and warnings have been resolved. Click "Apply changes" to save.',
      apply: 'Apply changes',
      cancel: 'Cancel',
      leaveBlank: 'Leave blank',
      setOpen: 'Set to Open',
      removeEntry: 'Remove entry',
      chooseOption: 'Choose option...',
      noOptions: 'No conflict-free options available; leave blank or insist.',
      errorBadge: 'Error',
      warningBadge: 'Warning',
      keepRole: 'Keep current',
      dateLabel: 'Date',
      autoFixRemaining: 'Auto-repair remaining',
      appliedToast: 'Manual repair changes applied.',
      insistToast: 'Insist mode active: keeping your manual exceptions.',
      applyAction: 'Apply',
    },
  },
  pl: {
    sheetToolbar: {
      weeklySchedule: 'Plan Tygodniowy',
      guestReadOnly: 'Gość · Tylko do odczytu',
      readOnly: 'Tylko do odczytu',
      editingHistory: 'Edycja historii',
      fixedFormat: 'Stały oryginalny format (Sorts Mill Goudy)',
      edit: 'Edytuj',
      cancelAndLock: 'Anuluj i zablokuj',
      overrideRules: 'Omiń reguły',
      overrideActive: 'Wyjątek aktywny',
      originalSheet: 'Oryginalny arkusz',
      copyForSheets: 'Kopiuj do Arkuszy',
      copiedForSheets: 'Skopiowano do Arkuszy',
      downloadExcel: 'Pobierz Excel (.xlsx)',
      csv: 'CSV',
      print: 'PDF / Drukuj',
      guestBanner: 'Tryb Gościa: plan zachowuje stały klasyczny układ; tylko edytorzy mogą zmieniać przydziały.',
      readOnlyBanner: 'Dokument tylko do odczytu, aby chronić historię rotacji.',
      overrideBanner: 'Tryb wyjątku aktywny: listy zawierają braci już przypisanych do innej roli lub rozmiaru.',
      returnStrict: 'Wróć do trybu ścisłego',
      viewingInLangNote: 'Widok, druk i pobieranie (Excel/CSV/Sheets) w języku',
      add: '+ Dodaj',
      addDate: '+ Dodaj datę',
      sunday2nd: 'Niedziela 2.',
      inAnotherRole: '(w innej roli)',
    },
    panel: {
      historyReadOnlyNote: 'Ten tydzień jest chroniony tylko do odczytu. Kliknij „Edytuj”, aby wprowadzić zmiany.',
      saveToHistoryNote: 'Zapisz ten tydzień, aby uwzględnić go w historii rotacji.',
      unsavedChangesNote: 'Masz niezapisane zmiany względem kopii z historii.',
      inHistoryPrefix: 'W historii',
      weeksSingular: 'tydzień',
      weeksPlural: 'tygodni',
      rotationFromHistory: 'Rotacja opiera się na zapisanych tygodniach.',
      notCoveredCalendar: 'Ten tydzień wykracza poza zakres PDF grudzień 2026 – listopad 2027.',
      activeCalendar: 'Aktywny kalendarz zgromadzenia',
      ordinaryFerialWeek: 'Zwykły tydzień ferialny bez uroczystości i specjalnych rubryk.',
      openNoteAdded: 'Przypomnienie z Kalendarza LC dodano do Uwag',
      insistBanner: 'Tryb wyjątku aktywny: ręczne przypisania z ostrzeżeniami są zachowywane.',
      allRulesOkDesc: 'Wszystkie przydziały spełniają aktywne reguły: grupy kapłanów, kaplice, wzrost kruciferariusza i brak konfliktów.',
      combinedCalendarTitle: 'Połączony kalendarz (basic.txt)',
      candles: 'Świece',
      incense: 'Kadzidło',
      ep: 'ME',
      meal: 'Posiłek',
      preface: 'Prefacja',
      leaveBlank: '— Zostaw puste —',
      unassigned: 'Nieprzypisane',
      secondYear: 'Drugi rok (H2)',
      firstYear: 'Pierwszy rok (H1)',
      noPendingHumanists: 'Brak pozostałych humanistów na liście.',
      homilyDate: 'Data homilii',
      noEligiblePriests: 'Brak uprawnionych kapłanów w zakładce Kapłani → Homilia.',
      assignedThisWeek: 'Przypisane w tym tygodniu',
      googleConnected: 'Google',
      savedOnlineLocal: 'Zapisano online i lokalnie',
      savedInBrowser: 'Zapisano w przeglądarce',
      readOnlyEditHint: 'Tylko do odczytu · Kliknij „Edytuj”, aby zmienić.',
    },
    views: {
      rulesTitle: 'Reguły Liturgiczne',
      rulesSubtitle: 'Włączaj, wyłączaj lub dodawaj reguły przydziałów dla planu i Mszy specjalnych.',
      restoreRules: 'Przywróć oficjalne reguły',
      rosterTitle: 'Bracia',
      rosterSubtitle: 'Zarządzaj nowicjuszami, humanistami, rozmiarami, obecnością i wykluczeniami.',
      priestsTitle: 'Kapłani',
      priestsSubtitle: 'Ustaw grupę akolitów dla każdego kapłana (Nowicjusze, Humaniści, Obie, Currents) i homilie.',
      chapelsTitle: 'Kaplice i Oratoria',
      chapelsSubtitle: 'Godziny Mszy, główne kaplice i przydziały celebransów.',
      readersTitle: 'Lektorzy',
      readersSubtitle: 'Uprawnienia do czytania po hiszpańsku, angielsku, łacinie i śpiewu Alleluja.',
      statsTitle: 'Statystyki',
      statsSubtitle: 'Zestawienie służb, rotacji i zapisanych zamian.',
      guideTitle: 'Przewodnik Liturgii i Wspólnej Modlitwy (LC 2024)',
      guideSubtitle: 'Szybkie wyszukiwanie według słów kluczowych, cytatów, świec, kolorów i śpiewów.',
      specialTitle: 'Msze Specjalne',
      specialSubtitle: 'Planuj uroczystości specjalne z personalizowanym układem i sprawdzaniem reguł.',
      importTitle: 'Importuj poprzednie tygodnie',
      scopedRulesTitle: 'Reguły tylko na ten tydzień',
      scopedRulesDesc: 'Wstrzymaj lub dodaj reguły bez zmiany zakładki Reguły',
      exemptTitle: 'Organiści, Zakrystianie i Wyłączeni',
      groupsTab: 'Grupy',
      novice: 'Nowicjusze',
      humanist: 'Humaniści',
      bothGroups: 'Nowicjusze / Humaniści',
      currents: 'Currents',
    },
    navGroups: {
      schedules: 'Plany',
      reference: 'Pomoc',
      setup: 'Ustawienia',
    },
    tentativePriest: 'tymczasowy',
    conflictModal: {
      title: 'Konflikt służb',
      subtitle: 'nie może pełnić dwóch ról jednocześnie. Wybierz sposób rozwiązania:',
      desiredRole: 'Nowa rola',
      conflictingRoles: 'Obecna kolidująca rola',
      keepChoiceLabel: 'Gdzie zostawić tego brata?',
      keepNewRole: 'Zostaw w nowej roli',
      keepExistingRole: 'Zostaw w obecnej roli',
      autoFixTitle: 'Automatyczna poprawa',
      autoFixDesc: 'System dobierze właściwe zastępstwo dla drugiej roli.',
      manualFixTitle: 'Wybierz ręcznie zmianę',
      manualFixDesc: 'Wskaż zastępstwo samodzielnie lub zostaw puste pole.',
      leaveBlank: '— Zostaw puste —',
      applyManual: 'Zastosuj ręczną zmianę',
      insistKeepBoth: 'Zachowaj obie role (z ostrzeżeniem)',
      cancel: 'Anuluj',
      sharedGroupNote: 'Ten akolita należy do wspólnej grupy; zmiana dotyczy wszystkich jej dni.',
      resolveButton: 'Rozwiąż',
      noReplacementNotice: 'Brak wolnego zastępstwa (zostawiono puste)',
      autoResolvedPrefix: 'Rozwiązano automatycznie:',
      manualResolvedPrefix: 'Zastosowano zmianę ręczną:',
      keptBothNotice: 'Zachowano obie role z ostrzeżeniem.',
      replacementFor: 'Zastępstwo dla',
    },
    acolytePolicy: {
      always: 'Zawsze',
      assign: 'Przydziel',
      none: 'Bez akolity',
      mainChapelNote: 'Celebrans w Kaplicy Głównej nie ma osobnego akolity (służą ministranci Kaplicy Głównej).',
    },
    calendarSimple: {
      shortDesc: 'Zaktualizuj kalendarz główny lub dodaj drugi, aby je połączyć.',
      showHowItWorks: 'Jak to działa',
      hideHowItWorks: 'Ukryj pomoc',
      step1: 'Kal. 1 to główny kalendarz (oficjalny PDF 2026–2027).',
      step2: 'Kal. 2 dodaje święta lub rubryki (np. basic.txt lub plik .ics/.json).',
      step3: 'Wybierz poniżej sposób wyświetlania lub eksportu.',
      modeMergeHint: 'Łączy informacje z obu kalendarzy.',
      modePrefer2Hint: 'Gdy oba mają ten sam dzień, pierwszeństwo ma Kal. 2.',
      modeOnly1Hint: 'Pokazuje tylko kalendarz główny.',
      modeOnly2Hint: 'Pokazuje tylko drugi kalendarz.',
    },
    rulesAlert: {
      errorsBadge: 'błędy w grafiku',
      warningsBadge: 'ostrzeżenia w grafiku',
      bannerErrors: 'W grafiku występują błędy lub sprzeczności. Możesz zachować wyjątki, naprawić ręcznie lub automatycznie.',
      bannerWarnings: 'W aktywnym grafiku są ostrzeżenia. Możesz zachować wyjątki, naprawić ręcznie lub automatycznie.',
    },
    manualRepair: {
      btnManual: 'Napraw ręcznie',
      btnAuto: 'Napraw automatycznie',
      btnInsist: 'Zachowaj',
      btnInsisting: 'Zachowywanie',
      title: 'Ręczna naprawa błędów',
      subtitle: 'Sprawdź każdy błąd lub ostrzeżenie i wybierz poprawną opcję.',
      remainingErrors: 'błąd(y)',
      remainingWarnings: 'ostrzeżenie(a)',
      allResolved: 'Wszystkie błędy i ostrzeżenia zostały rozwiązane. Kliknij „Zastosuj zmiany”.',
      apply: 'Zastosuj zmiany',
      cancel: 'Anuluj',
      leaveBlank: 'Zostaw puste',
      setOpen: 'Ustaw jako Open',
      removeEntry: 'Usuń wpis',
      chooseOption: 'Wybierz opcję...',
      noOptions: 'Brak wolnych opcji bez konfliktu; możesz zostawić puste lub zachować.',
      errorBadge: 'Błąd',
      warningBadge: 'Ostrzeżenie',
      keepRole: 'Zostaw obecne',
      dateLabel: 'Data',
      autoFixRemaining: 'Napraw automatycznie resztę',
      appliedToast: 'Zastosowano ręczne poprawki.',
      insistToast: 'Tryb zachowania aktywny: wyjątki ręczne pozostają.',
      applyAction: 'Zastosuj',
    },
  },
  pt: {
    sheetToolbar: {
      weeklySchedule: 'Horário Semanal',
      guestReadOnly: 'Convidado · Somente leitura',
      readOnly: 'Somente leitura',
      editingHistory: 'Editando histórico',
      fixedFormat: 'Formato original fixo (Sorts Mill Goudy)',
      edit: 'Editar',
      cancelAndLock: 'Cancelar e bloquear',
      overrideRules: 'Ignorar regras',
      overrideActive: 'Exceção ativa',
      originalSheet: 'Planilha original',
      copyForSheets: 'Copiar para Planilhas',
      copiedForSheets: 'Copiado para Planilhas',
      downloadExcel: 'Baixar Excel (.xlsx)',
      csv: 'CSV',
      print: 'PDF / Imprimir',
      guestBanner: 'Modo Convidado: o horário mantém o desenho clássico fixo e apenas editores podem alterá-lo.',
      readOnlyBanner: 'Documento em modo somente leitura para proteger o histórico de análises.',
      overrideBanner: 'Modo exceção ativo: as listas incluem irmãos já escalados em outra função ou tamanho.',
      returnStrict: 'Voltar ao modo estrito',
      viewingInLangNote: 'Visualização, impressão e downloads (Excel/CSV/Sheets) em',
      add: '+ Adicionar',
      addDate: '+ Adicionar data',
      sunday2nd: 'Domingo 2º',
      inAnotherRole: '(em outra função)',
    },
    panel: {
      historyReadOnlyNote: 'Esta semana está protegida em modo somente leitura. Clique em "Editar" para alterar.',
      saveToHistoryNote: 'Salve esta semana para incluí-la no histórico de rotação.',
      unsavedChangesNote: 'Há alterações não salvas em relação à cópia do histórico.',
      inHistoryPrefix: 'No histórico',
      weeksSingular: 'semana',
      weeksPlural: 'semanas',
      rotationFromHistory: 'A rotação é baseada nestas semanas salvas.',
      notCoveredCalendar: 'Esta semana está fora do intervalo do PDF dez 2026 – nov 2027.',
      activeCalendar: 'Calendário da congregação ativo',
      ordinaryFerialWeek: 'Semana ferial comum sem solenidades nem rubricas especiais.',
      openNoteAdded: 'Lembrete do Calendário LC adicionado às Notas',
      insistBanner: 'Modo insistir ativo: escalas manuais com avisos ou exceções são mantidas.',
      allRulesOkDesc: 'Todas as escalas cumprem as regras ativas: grupos por padre, capelas, altura do cruciferário e sem conflitos.',
      combinedCalendarTitle: 'Calendário combinado (basic.txt)',
      candles: 'Velas',
      incense: 'Incenso',
      ep: 'PE',
      meal: 'Refeição',
      preface: 'Prefácio',
      leaveBlank: '— Deixar em branco —',
      unassigned: 'Não atribuído',
      secondYear: 'Segundo ano (H2)',
      firstYear: 'Primeiro ano (H1)',
      noPendingHumanists: 'Não há humanistas pendentes na lista.',
      homilyDate: 'Data da homilia',
      noEligiblePriests: 'Sem sacerdotes elegíveis em Sacerdotes → Homilia.',
      assignedThisWeek: 'Atribuídas esta semana',
      googleConnected: 'Google',
      savedOnlineLocal: 'Salvo online e localmente',
      savedInBrowser: 'Salvo no navegador',
      readOnlyEditHint: 'Somente leitura · Clique em "Editar" para alterar.',
    },
    views: {
      rulesTitle: 'Regras Litúrgicas',
      rulesSubtitle: 'Ative, desative ou adicione regras de escala para o horário e missas especiais.',
      restoreRules: 'Restaurar regras oficiais',
      rosterTitle: 'Irmãos',
      rosterSubtitle: 'Gerencie noviços, humanistas, tamanhos, disponibilidade e exclusões.',
      priestsTitle: 'Sacerdotes',
      priestsSubtitle: 'Defina o grupo de acólitos por padre (Noviço, Humanista, Ambos ou Currents) e homilias.',
      chapelsTitle: 'Capelas e Oratórios',
      chapelsSubtitle: 'Horários de missas, capelas principais e celebrantes.',
      readersTitle: 'Leitores',
      readersSubtitle: 'Permissões de leitura em espanhol, inglês, latim e canto do Aleluia.',
      statsTitle: 'Estatísticas',
      statsSubtitle: 'Contagem equilibrada de serviços, rotações e trocas registradas.',
      guideTitle: 'Guia de Liturgia e Oração em Comum (LC 2024)',
      guideSubtitle: 'Consulta rápida por palavras-chave, citações, velas, cores litúrgicas e cantos.',
      specialTitle: 'Missas Especiais',
      specialSubtitle: 'Planeje celebrações especiais com layout personalizável e verificador de regras.',
      importTitle: 'Importar semanas anteriores',
      scopedRulesTitle: 'Regras apenas para esta semana',
      scopedRulesDesc: 'Pause ou adicione regras sem mudar a aba Regras',
      exemptTitle: 'Organistas, Sacristãos e Isentos',
      groupsTab: 'Grupos',
      novice: 'Noviços',
      humanist: 'Humanistas',
      bothGroups: 'Noviços / Humanistas',
      currents: 'Currents',
    },
    navGroups: {
      schedules: 'Horários',
      reference: 'Consulta',
      setup: 'Ajustes',
    },
    tentativePriest: 'tentativa',
    conflictModal: {
      title: 'Conflito de serviço',
      subtitle: 'não pode exercer dois serviços ao mesmo tempo. Escolha como resolver:',
      desiredRole: 'Função desejada',
      conflictingRoles: 'Função atual em conflito',
      keepChoiceLabel: 'Onde deseja manter este irmão?',
      keepNewRole: 'Manter na nova função',
      keepExistingRole: 'Manter na função atual',
      autoFixTitle: 'Correção automática',
      autoFixDesc: 'O sistema escolhe um substituto válido para a outra função.',
      manualFixTitle: 'Escolher manualmente onde mudar',
      manualFixDesc: 'Selecione o substituto ou deixe o campo em branco.',
      leaveBlank: '— Deixar em branco —',
      applyManual: 'Aplicar mudança manual',
      insistKeepBoth: 'Insistir e manter ambos (com aviso)',
      cancel: 'Cancelar',
      sharedGroupNote: 'Este acólito pertence a um grupo compartilhado; alterá-lo afeta os dias desse grupo.',
      resolveButton: 'Resolver',
      noReplacementNotice: 'Sem substituto livre (ficou em branco)',
      autoResolvedPrefix: 'Resolvido automaticamente:',
      manualResolvedPrefix: 'Alteração manual aplicada:',
      keptBothNotice: 'Ambas as funções mantidas com aviso.',
      replacementFor: 'Substituto para',
    },
    acolytePolicy: {
      always: 'Sempre',
      assign: 'Atribuir',
      none: 'Sem acólito',
      mainChapelNote: 'Na Capela Principal não leva acólito próprio (servem os da capela principal).',
    },
    calendarSimple: {
      shortDesc: 'Atualize o calendário base ou adicione outro para mesclar.',
      showHowItWorks: 'Como funciona',
      hideHowItWorks: 'Ocultar ajuda',
      step1: 'Cal. 1 é o calendário principal (PDF oficial 2026–2027).',
      step2: 'Cal. 2 adiciona festas ou rubricas extras (basic.txt ou .ics/.json).',
      step3: 'Escolha abaixo como exibir juntos ou exportar.',
      modeMergeHint: 'Une as informações de ambos os calendários.',
      modePrefer2Hint: 'Se ambos tiverem o mesmo dia, vale o Cal. 2.',
      modeOnly1Hint: 'Mostra apenas o calendário base.',
      modeOnly2Hint: 'Mostra apenas o segundo calendário.',
    },
    rulesAlert: {
      errorsBadge: 'erros na escala',
      warningsBadge: 'avisos na escala',
      bannerErrors: 'Há contradições ou erros ativos na escala. Você pode insistir, reparar manualmente ou automaticamente.',
      bannerWarnings: 'Há avisos pendentes na escala ativa. Você pode insistir, reparar manualmente ou automaticamente.',
    },
    manualRepair: {
      btnManual: 'Reparar manualmente',
      btnAuto: 'Reparar automaticamente',
      btnInsist: 'Insistir',
      btnInsisting: 'Insistindo',
      title: 'Reparo manual de erros',
      subtitle: 'Revise cada erro ou aviso e escolha uma opção válida para corrigi-lo.',
      remainingErrors: 'erro(s)',
      remainingWarnings: 'aviso(s)',
      allResolved: 'Todos os erros e avisos foram resolvidos. Clique em "Aplicar alterações".',
      apply: 'Aplicar alterações',
      cancel: 'Cancelar',
      leaveBlank: 'Deixar em branco',
      setOpen: 'Definir como Open',
      removeEntry: 'Remover entrada',
      chooseOption: 'Escolher opção...',
      noOptions: 'Não há opções livres sem conflito; deixe em branco ou insista.',
      errorBadge: 'Erro',
      warningBadge: 'Aviso',
      keepRole: 'Manter atual',
      dateLabel: 'Data',
      autoFixRemaining: 'Reparar automaticamente o restante',
      appliedToast: 'Alterações de reparo manual aplicadas.',
      insistToast: 'Modo insistir ativo: mantendo suas exceções manuais.',
      applyAction: 'Aplicar',
    },
  },
  fr: {
    sheetToolbar: {
      weeklySchedule: 'Horaire Hebdomadaire',
      guestReadOnly: 'Invité · Lecture seule',
      readOnly: 'Lecture seule',
      editingHistory: 'Modification de l’historique',
      fixedFormat: 'Format original fixe (Sorts Mill Goudy)',
      edit: 'Modifier',
      cancelAndLock: 'Annuler et verrouiller',
      overrideRules: 'Déroger aux règles',
      overrideActive: 'Dérogation active',
      originalSheet: 'Feuille originale',
      copyForSheets: 'Copier pour Sheets',
      copiedForSheets: 'Copié pour Sheets',
      downloadExcel: 'Télécharger Excel (.xlsx)',
      csv: 'CSV',
      print: 'PDF / Imprimer',
      guestBanner: 'Mode Invité : l’horaire conserve son format classique fixe et seuls les éditeurs peuvent le modifier.',
      readOnlyBanner: 'Document en lecture seule pour préserver l’historique des rotations.',
      overrideBanner: 'Mode dérogation actif : les listes incluent les frères déjà affectés à un autre rôle ou une autre taille.',
      returnStrict: 'Revenir au mode strict',
      viewingInLangNote: 'Affichage, impression et téléchargements (Excel/CSV/Sheets) en',
      add: '+ Ajouter',
      addDate: '+ Ajouter date',
      sunday2nd: 'Dimanche 2e',
      inAnotherRole: '(autre rôle)',
    },
    panel: {
      historyReadOnlyNote: 'Cette semaine est verrouillée en lecture seule. Cliquez sur « Modifier » pour la changer.',
      saveToHistoryNote: 'Enregistrez cette semaine pour l’inclure dans l’historique de rotation.',
      unsavedChangesNote: 'Modifications non enregistrées par rapport à l’historique.',
      inHistoryPrefix: 'Dans l’historique',
      weeksSingular: 'semaine',
      weeksPlural: 'semaines',
      rotationFromHistory: 'La rotation s’appuie sur ces semaines enregistrées.',
      notCoveredCalendar: 'Cette semaine est hors de la plage du PDF déc 2026 – nov 2027.',
      activeCalendar: 'Calendrier de la congrégation actif',
      ordinaryFerialWeek: 'Semaine fériale ordinaire sans solennités ni rubriques spéciales.',
      openNoteAdded: 'Rappel du Calendrier LC ajouté aux Notes',
      insistBanner: 'Mode insistance actif : les affectations avec avertissements sont conservées.',
      allRulesOkDesc: 'Toutes les affectations respectent les règles actives : groupes par prêtre, chapelles, taille du porte-croix et aucun conflit.',
      combinedCalendarTitle: 'Calendrier fusionné (basic.txt)',
      candles: 'Cierges',
      incense: 'Encens',
      ep: 'PE',
      meal: 'Repas',
      preface: 'Préface',
      leaveBlank: '— Laisser vide —',
      unassigned: 'Non assigné',
      secondYear: 'Deuxième année (H2)',
      firstYear: 'Première année (H1)',
      noPendingHumanists: 'Aucun humaniste restant dans la liste.',
      homilyDate: 'Date de l’homélie',
      noEligiblePriests: 'Aucun prêtre éligible dans Prêtres → Homélie.',
      assignedThisWeek: 'Assignées cette semaine',
      googleConnected: 'Google',
      savedOnlineLocal: 'Enregistré en ligne et en local',
      savedInBrowser: 'Enregistré dans le navigateur',
      readOnlyEditHint: 'Lecture seule · Cliquez sur « Modifier » pour changer.',
    },
    views: {
      rulesTitle: 'Règles Liturgiques',
      rulesSubtitle: 'Activez, désactivez ou ajoutez des règles pour l’horaire et les messes spéciales.',
      restoreRules: 'Restaurer les règles officielles',
      rosterTitle: 'Frères',
      rosterSubtitle: 'Gérez novices, humanistes, tailles, disponibilité et exclusions.',
      priestsTitle: 'Prêtres',
      priestsSubtitle: 'Configurez le groupe d’acolytes par prêtre (Novice, Humaniste, Les deux ou Currents) et les homélies.',
      chapelsTitle: 'Chapelles et Oratoires',
      chapelsSubtitle: 'Horaires des messes, chapelles principales et célébrants.',
      readersTitle: 'Lecteurs',
      readersSubtitle: 'Éligibilité de lecture en espagnol, anglais, latin et chant de l’Alléluia.',
      statsTitle: 'Statistiques',
      statsSubtitle: 'Suivi équilibré des services, rotations et échanges.',
      guideTitle: 'Guide de Liturgie et de Prière Commune (LC 2024)',
      guideSubtitle: 'Recherche rapide par mots-clés, citations, cierges, couleurs et chants.',
      specialTitle: 'Messes Spéciales',
      specialSubtitle: 'Planifiez les célébrations spéciales avec mise en page personnalisable et vérificateur de règles.',
      importTitle: 'Importer des semaines passées',
      scopedRulesTitle: 'Règles pour cette semaine uniquement',
      scopedRulesDesc: 'Désactivez ou ajoutez des règles ici sans modifier l’onglet Règles',
      exemptTitle: 'Organistes, Sacristains et Exemptés',
      groupsTab: 'Groupes',
      novice: 'Novices',
      humanist: 'Humanistes',
      bothGroups: 'Novices / Humanistes',
      currents: 'Currents',
    },
    navGroups: {
      schedules: 'Horaires',
      reference: 'Référence',
      setup: 'Réglages',
    },
    tentativePriest: 'provisoire',
    conflictModal: {
      title: 'Conflit de service',
      subtitle: 'ne peut pas assurer deux rôles en même temps. Choisissez comment résoudre :',
      desiredRole: 'Nouveau rôle souhaité',
      conflictingRoles: 'Rôle actuel en conflit',
      keepChoiceLabel: 'Où garder ce frère ?',
      keepNewRole: 'Garder dans le nouveau rôle',
      keepExistingRole: 'Garder dans le rôle actuel',
      autoFixTitle: 'Correction automatique',
      autoFixDesc: 'Le système choisit un remplaçant valide pour l’autre rôle.',
      manualFixTitle: 'Choisir manuellement où modifier',
      manualFixDesc: 'Sélectionnez le remplaçant ou laissez la case vide.',
      leaveBlank: '— Laisser vide —',
      applyManual: 'Appliquer le changement manuel',
      insistKeepBoth: 'Maintenir les deux (avec avis)',
      cancel: 'Annuler',
      sharedGroupNote: 'Cet acolyte fait partie d’un groupe partagé ; la modification touche tous les jours du groupe.',
      resolveButton: 'Résoudre',
      noReplacementNotice: 'Aucun remplaçant libre (laissé vide)',
      autoResolvedPrefix: 'Résolu automatiquement :',
      manualResolvedPrefix: 'Modification manuelle appliquée :',
      keptBothNotice: 'Les deux rôles ont été maintenus avec un avis.',
      replacementFor: 'Remplaçant pour',
    },
    acolytePolicy: {
      always: 'Toujours',
      assign: 'Assigner',
      none: 'Sans acolyte',
      mainChapelNote: 'À la Chapelle Principale, le célébrant n’a pas d’acolyte séparé (servi par la chapelle principale).',
    },
    calendarSimple: {
      shortDesc: 'Mettez à jour le calendrier principal ou ajoutez-en un second.',
      showHowItWorks: 'Comment ça marche',
      hideHowItWorks: 'Masquer l’aide',
      step1: 'Cal. 1 est le calendrier principal (PDF officiel 2026–2027).',
      step2: 'Cal. 2 ajoute des fêtes ou rubriques (basic.txt ou .ics/.json).',
      step3: 'Choisissez ci-dessous comment les afficher ou les exporter.',
      modeMergeHint: 'Réunit les informations des deux calendriers.',
      modePrefer2Hint: 'Si les deux ont le même jour, Cal. 2 est prioritaire.',
      modeOnly1Hint: 'Affiche uniquement le calendrier principal.',
      modeOnly2Hint: 'Affiche uniquement le second calendrier.',
    },
    rulesAlert: {
      errorsBadge: 'erreurs dans le planning',
      warningsBadge: 'avertissements dans le planning',
      bannerErrors: 'Il y a des contradictions ou des erreurs actives. Vous pouvez insister, réparer manuellement ou automatiquement.',
      bannerWarnings: 'Il y a des avertissements en attente. Vous pouvez insister, réparer manuellement ou automatiquement.',
    },
    manualRepair: {
      btnManual: 'Réparer manuellement',
      btnAuto: 'Réparer automatiquement',
      btnInsist: 'Insister',
      btnInsisting: 'Maintenu',
      title: 'Réparation manuelle des erreurs',
      subtitle: 'Examinez chaque erreur ou avertissement et choisissez une option valide.',
      remainingErrors: 'erreur(s)',
      remainingWarnings: 'avertissement(s)',
      allResolved: 'Toutes les erreurs et avertissements sont résolus. Cliquez sur « Appliquer ».',
      apply: 'Appliquer',
      cancel: 'Annuler',
      leaveBlank: 'Laisser vide',
      setOpen: 'Mettre en Open',
      removeEntry: 'Supprimer',
      chooseOption: 'Choisir une option...',
      noOptions: 'Aucune option sans conflit ; laissez vide ou insistez.',
      errorBadge: 'Erreur',
      warningBadge: 'Avertissement',
      keepRole: 'Garder actuel',
      dateLabel: 'Date',
      autoFixRemaining: 'Réparer automatiquement le reste',
      appliedToast: 'Corrections manuelles appliquées.',
      insistToast: 'Mode maintien actif : vos exceptions manuelles sont conservées.',
      applyAction: 'Appliquer',
    },
  },
};
