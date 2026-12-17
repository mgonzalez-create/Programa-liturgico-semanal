import {
  GUIDE_ENTRIES_PART_1,
  GUIDE_SIGLAS_2024,
  type LiturgyGuideParagraph,
  type LiturgySiglaEntry,
} from './lcGuidePart1';
import { GUIDE_ENTRIES_PART_2 } from './lcGuidePart2';
import { GUIDE_ENTRIES_PART_3 } from './lcGuidePart3';

export type { LiturgyGuideParagraph, LiturgySiglaEntry };
export { GUIDE_SIGLAS_2024 };

export const ALL_GUIDE_ENTRIES_2024: LiturgyGuideParagraph[] = [
  ...GUIDE_ENTRIES_PART_1,
  ...GUIDE_ENTRIES_PART_2,
  ...GUIDE_ENTRIES_PART_3,
];
