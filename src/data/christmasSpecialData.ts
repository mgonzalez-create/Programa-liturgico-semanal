import {
  Brother,
  LiturgicalRule,
  SpecialMassDay,
  SpecialMassFolder,
  SpecialMassSchedule,
} from '../types/liturgy';
import {
  createDefaultSpecialMassGroups,
  generateSpecialMassSchedule,
} from '../utils/specialMassEngine';
import { OFFICIAL_BROTHERS, OFFICIAL_RULES } from './officialData';

export const CHRISTMAS_FOLDER_ID = 'folder-christmas';
export const CHRISTMAS_SCHEDULE_ID = 'special-christmas-2026-2027';

export const DEFAULT_SPECIAL_FOLDERS: SpecialMassFolder[] = [
  {
    id: CHRISTMAS_FOLDER_ID,
    name: 'Christmas',
    description: 'Octava y tiempo de Navidad (21 Dic – 5 Ene · sin oratorios)',
    isBuiltIn: true,
    createdAtIso: '2026-12-14T00:00:00.000Z',
  },
];

const CHRISTMAS_DAYS_TEMPLATE: SpecialMassDay[] = [
  {
    isoDate: '2026-12-21',
    dayNumber: 21,
    weekdayLabel: 'Monday',
    groupId: 'g1-humanistas',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-22',
    dayNumber: 22,
    weekdayLabel: 'Tuesday',
    groupId: 'g1-humanistas',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-23',
    dayNumber: 23,
    weekdayLabel: 'Wednesday',
    groupId: 'g1-humanistas',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-24',
    dayNumber: 24,
    weekdayLabel: 'Thursday',
    groupId: 'g1-humanistas',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-25',
    dayNumber: 25,
    weekdayLabel: 'Friday',
    feastLabel: 'The Nativity of the Lord (Christmas)',
    groupId: 'g1-novicios',
    reader1: '',
    reader2: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-26',
    dayNumber: 26,
    weekdayLabel: 'Saturday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-27',
    dayNumber: 27,
    weekdayLabel: 'Sunday',
    feastLabel: 'Holy Family',
    feastSubLabel: 'St. John Evangelist',
    groupId: 'g2-humanistas',
    reader1: '',
    reader2: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-28',
    dayNumber: 28,
    weekdayLabel: 'Monday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-29',
    dayNumber: 29,
    weekdayLabel: 'Tuesday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-30',
    dayNumber: 30,
    weekdayLabel: 'Wednesday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2026-12-31',
    dayNumber: 31,
    weekdayLabel: 'Thursday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2027-01-01',
    dayNumber: 1,
    weekdayLabel: 'Friday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2027-01-02',
    dayNumber: 2,
    weekdayLabel: 'Saturday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2027-01-03',
    dayNumber: 3,
    weekdayLabel: 'Sunday',
    feastLabel: 'Anniversary of the founding of the legion',
    groupId: 'g3-humanistas',
    reader1: '',
    reader2: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2027-01-04',
    dayNumber: 4,
    weekdayLabel: 'Monday',
    groupId: 'g2-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
  {
    isoDate: '2027-01-05',
    dayNumber: 5,
    weekdayLabel: 'Tuesday',
    feastLabel: 'The Epiphany of the Lord',
    groupId: 'g3-novicios',
    reader1: '',
    gifts: ['', ''],
    crossBearer: '',
    thurifer: '',
  },
];

export function createInitialChristmasSchedule(
  brothers: Brother[] = OFFICIAL_BROTHERS,
  rules: LiturgicalRule[] = OFFICIAL_RULES,
): SpecialMassSchedule {
  const groups = createDefaultSpecialMassGroups().map((g) =>
    g.id === 'g1-humanistas'
      ? {
          ...g,
          acolytes: ['Br. Santiago Donaire', 'Br. Alfredo Arias González'] as [
            string,
            string,
          ],
        }
      : g,
  );

  const base: SpecialMassSchedule = {
    id: CHRISTMAS_SCHEDULE_ID,
    folderId: CHRISTMAS_FOLDER_ID,
    title: 'CHRISTMAS LITURGY SCHEDULES',
    subtitle: 'December 21st, 2026 – January 5th, 2027',
    startDate: '2026-12-21',
    endDate: '2027-01-05',
    hideOratories: true,
    accentColor: 'crimson',
    groups,
    days: CHRISTMAS_DAYS_TEMPLATE.map((d) => ({
      ...d,
      gifts: [...d.gifts] as [string, string],
    })),
    homilies: [
      { id: 'xmas-hom-1', date: '2026-12-25', priest: 'T.B.D.' },
      { id: 'xmas-hom-2', date: '2026-12-27', priest: 'T.B.D.' },
      { id: 'xmas-hom-3', date: '2027-01-03', priest: 'T.B.D.' },
    ],
    notes:
      'Readings: Latin* / *Spanish\n' +
      'All readings and the sung Alleluia verse should be practiced beforehand.\n' +
      'Please be sure ask Br. Luca Giacometti if you have any doubts.',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    updatedAtIso: '2026-12-14T00:00:00.000Z',
  };

  return generateSpecialMassSchedule(base, brothers, rules, 0, true);
}
