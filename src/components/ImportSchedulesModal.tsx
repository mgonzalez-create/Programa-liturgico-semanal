import {
  Check,
  CheckCircle2,
  Cloud,
  FileSpreadsheet,
  FolderOpen,
  HardDrive,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
} from '../firebase';
import {
  Brother,
  ChapelSlot,
  Priest,
  WeekType,
  WeeklySchedule,
} from '../types/liturgy';
import { useI18n } from '../i18n/I18nContext';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import {
  ParsedImportedWeek,
  parseScheduleMatrix,
  parseWorkbookArrayBuffer,
  rebuildImportedScheduleMetadata,
} from '../utils/spreadsheetImport';

type ImportSourceTab = 'drive' | 'excel' | 'device';
type DriveMimeFilter = 'all' | 'sheets' | 'excel';

interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

interface LocalTrackedFile {
  localId: string;
  name: string;
  sizeBytes: number;
  selected: boolean;
  status: 'reading' | 'loaded' | 'empty' | 'error';
  weeksCount: number;
  errorText?: string;
}

interface ImportSchedulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  brothers: Brother[];
  chapels: ChapelSlot[];
  priests: Priest[];
  existingScheduleIds: Set<string>;
  onImportWeeks: (schedules: WeeklySchedule[], sourceKeys?: string[]) => Promise<void> | void;
}

const SHEET_MIME = 'application/vnd.google-apps.spreadsheet';
const LS_IMPORTED_SOURCES_KEY = 'ordo_imported_sources_v1';

function loadImportedSourcesSet(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_IMPORTED_SOURCES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveImportedSourcesSet(set: Set<string>): void {
  try {
    localStorage.setItem(LS_IMPORTED_SOURCES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors
  }
}

function extractSpreadsheetIdFromUrl(input: string): string | null {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImportSchedulesModal({
  isOpen,
  onClose,
  brothers,
  chapels,
  priests,
  existingScheduleIds,
  onImportWeeks,
}: ImportSchedulesModalProps) {
  const { language, t } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const [sourceTab, setSourceTab] = useState<ImportSourceTab>('drive');
  const [parsedWeeks, setParsedWeeks] = useState<ParsedImportedWeek[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Track which files have been loaded in this session or previously imported into history
  const [previouslyImportedKeys, setPreviouslyImportedKeys] = useState<Set<string>>(() =>
    loadImportedSourcesSet(),
  );
  const [loadedInSessionByKey, setLoadedInSessionByKey] = useState<Map<string, number>>(
    new Map(),
  );
  const [localFilesLog, setLocalFilesLog] = useState<LocalTrackedFile[]>([]);

  // Google Drive state (token kept in memory only via firebase.ts)
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    getWorkspaceAccessToken(),
  );
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveBatchProgress, setDriveBatchProgress] = useState<{
    current: number;
    total: number;
    currentName: string;
  } | null>(null);
  const [driveSearch, setDriveSearch] = useState('');
  const [driveMimeFilter, setDriveMimeFilter] = useState<DriveMimeFilter>('all');
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [selectedDriveFiles, setSelectedDriveFiles] = useState<Map<string, DriveFileItem>>(
    new Map(),
  );
  const [sheetUrlInput, setSheetUrlInput] = useState('');

  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const deviceInputRef = useRef<HTMLInputElement | null>(null);
  const searchDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setAccessToken(getWorkspaceAccessToken());
    setPreviouslyImportedKeys(loadImportedSourcesSet());
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && sourceTab === 'drive' && accessToken && driveFiles.length === 0) {
      void fetchDriveFiles(accessToken, '', driveMimeFilter);
    }
  }, [isOpen, sourceTab, accessToken]);

  // Debounced search inside Google Drive when typing or changing filter
  useEffect(() => {
    if (!isOpen || sourceTab !== 'drive' || !accessToken) return;
    if (searchDebounceRef.current) window.clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = window.setTimeout(() => {
      void fetchDriveFiles(accessToken, driveSearch, driveMimeFilter);
    }, 350);
    return () => {
      if (searchDebounceRef.current) window.clearTimeout(searchDebounceRef.current);
    };
  }, [driveSearch, driveMimeFilter]);

  const selectedDriveList = useMemo(
    () => Array.from(selectedDriveFiles.values()),
    [selectedDriveFiles],
  );

  if (!isOpen) return null;

  const appendParsedWeeks = (
    incoming: ParsedImportedWeek[],
    sourceLabel: string,
    sourceKey?: string,
  ) => {
    if (incoming.length === 0) {
      return;
    }
    if (sourceKey) {
      setLoadedInSessionByKey((prev) => {
        const next = new Map(prev);
        next.set(sourceKey, (next.get(sourceKey) ?? 0) + incoming.length);
        return next;
      });
    }
    setParsedWeeks((prev) => {
      // Avoid duplicating identical (sourceName + sheetName + startDate) entries if re-loaded
      const existingKeys = new Set(
        prev.map((w) => `${w.sourceName}::${w.sheetName}::${w.schedule.startDate}`),
      );
      const uniqueIncoming = incoming.filter(
        (w) => !existingKeys.has(`${w.sourceName}::${w.sheetName}::${w.schedule.startDate}`),
      );
      if (uniqueIncoming.length > 0) {
        setSelectedIds((selPrev) => {
          const nextSel = new Set(selPrev);
          uniqueIncoming.forEach((w) => nextSel.add(w.importId));
          return nextSel;
        });
      }
      return [...prev, ...uniqueIncoming];
    });
    setInfoMsg(
      `Loaded ${incoming.length} ${incoming.length === 1 ? 'week' : 'weeks'} from ${sourceLabel}. Review below and click Import when ready.`,
    );
  };

  const handleLocalFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const filesArray = Array.from(fileList);
    const pendingRecords: LocalTrackedFile[] = filesArray.map((f) => ({
      localId: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`,
      name: f.name,
      sizeBytes: f.size,
      selected: true,
      status: 'reading',
      weeksCount: 0,
    }));

    setLocalFilesLog((prev) => [...pendingRecords, ...prev]);

    let totalFound = 0;
    const failedNames: string[] = [];

    for (let i = 0; i < filesArray.length; i++) {
      const file = filesArray[i];
      const rec = pendingRecords[i];
      try {
        const buffer = await file.arrayBuffer();
        const found = parseWorkbookArrayBuffer(buffer, file.name, brothers, chapels, priests);
        if (found.length === 0) {
          failedNames.push(file.name);
          setLocalFilesLog((prev) =>
            prev.map((item) =>
              item.localId === rec.localId
                ? { ...item, status: 'empty', selected: false, weeksCount: 0 }
                : item,
            ),
          );
        } else {
          totalFound += found.length;
          appendParsedWeeks(found, file.name, `file:${file.name}`);
          setLocalFilesLog((prev) =>
            prev.map((item) =>
              item.localId === rec.localId
                ? { ...item, status: 'loaded', weeksCount: found.length }
                : item,
            ),
          );
        }
      } catch (err) {
        failedNames.push(file.name);
        setLocalFilesLog((prev) =>
          prev.map((item) =>
            item.localId === rec.localId
              ? {
                  ...item,
                  status: 'error',
                  selected: false,
                  errorText: err instanceof Error ? err.message : 'Read error',
                }
              : item,
          ),
        );
      }
    }

    if (totalFound > 0) {
      setInfoMsg(
        `Loaded ${totalFound} ${totalFound === 1 ? 'week' : 'weeks'} from ${filesArray.length} ${filesArray.length === 1 ? 'file' : 'files'}.`,
      );
    }
    if (failedNames.length > 0 && totalFound === 0) {
      setErrorMsg(
        `Could not detect weekly schedule tables in: ${failedNames.join(', ')}. Supported formats: .xlsx, .xls, .csv.`,
      );
    } else if (failedNames.length > 0) {
      setErrorMsg(`Skipped files with no recognized schedule format: ${failedNames.join(', ')}`);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleLocalFiles(e.dataTransfer.files);
  };

  const fetchDriveFiles = async (
    token: string,
    queryText: string,
    mimeMode: DriveMimeFilter,
  ) => {
    setDriveLoading(true);
    setErrorMsg(null);
    try {
      const mimeFilter =
        mimeMode === 'sheets'
          ? `mimeType='${SHEET_MIME}'`
          : mimeMode === 'excel'
            ? "(mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType='application/vnd.ms-excel' or mimeType='text/csv')"
            : `(mimeType='${SHEET_MIME}' or mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType='application/vnd.ms-excel' or mimeType='text/csv')`;

      const cleanQ = queryText.trim().replace(/'/g, "\\'");
      const q = cleanQ
        ? `trashed=false and ${mimeFilter} and name contains '${cleanQ}'`
        : `trashed=false and ${mimeFilter}`;

      const params = new URLSearchParams({
        q,
        pageSize: '40',
        orderBy: 'modifiedTime desc',
        fields: 'files(id,name,mimeType,modifiedTime)',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
      });

      const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        setAccessToken(null);
        throw new Error('Your Google session expired. Please sign in with Google again.');
      }
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Google Drive error (${res.status}): ${errBody.slice(0, 140)}`);
      }
      const data = (await res.json()) as { files?: DriveFileItem[] };
      setDriveFiles(data.files ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to list Google Drive files.');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleConnectGoogleDrive = async () => {
    setDriveLoading(true);
    setErrorMsg(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setAccessToken(res.accessToken);
      await fetchDriveFiles(res.accessToken, driveSearch, driveMimeFilter);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign in with Google.');
    } finally {
      setDriveLoading(false);
    }
  };

  const readGoogleSpreadsheetWeeks = async (
    spreadsheetId: string,
    fileName: string,
    token: string,
  ): Promise<ParsedImportedWeek[]> => {
    const metaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties(title)`,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    if (metaRes.status === 401) {
      setAccessToken(null);
      throw new Error('Your Google session expired. Please sign in with Google again.');
    }
    if (!metaRes.ok) {
      const txt = await metaRes.text();
      throw new Error(`Could not read "${fileName}" (${metaRes.status}): ${txt.slice(0, 120)}`);
    }

    const meta = (await metaRes.json()) as {
      properties?: { title?: string };
      sheets?: Array<{ properties?: { title?: string } }>;
    };

    const resolvedTitle = meta.properties?.title || fileName;
    const tabTitles = (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t));

    if (tabTitles.length === 0) {
      return [];
    }

    const foundWeeks: ParsedImportedWeek[] = [];
    for (let i = 0; i < tabTitles.length; i += 20) {
      const chunk = tabTitles.slice(i, i + 20);
      const rangesQuery = chunk
        .map((t) => `ranges=${encodeURIComponent(`'${t.replace(/'/g, "''")}'!A1:K70`)}`)
        .join('&');
      const batchRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${rangesQuery}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!batchRes.ok) {
        const txt = await batchRes.text();
        throw new Error(`Error reading sheet values (${batchRes.status}): ${txt.slice(0, 120)}`);
      }
      const batchData = (await batchRes.json()) as {
        valueRanges?: Array<{ range?: string; values?: unknown[][] }>;
      };
      (batchData.valueRanges ?? []).forEach((vr, idx) => {
        const tabName = chunk[idx] || vr.range || `Tab ${i + idx + 1}`;
        const parsed = parseScheduleMatrix(
          vr.values ?? [],
          resolvedTitle,
          tabName,
          brothers,
          chapels,
          priests,
        );
        if (parsed) foundWeeks.push(parsed);
      });
    }

    return foundWeeks;
  };

  const readDriveBinaryExcelWeeks = async (
    file: DriveFileItem,
    token: string,
  ): Promise<ParsedImportedWeek[]> => {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (res.status === 401) {
      setAccessToken(null);
      throw new Error('Your Google session expired. Please sign in with Google again.');
    }
    if (!res.ok) {
      throw new Error(`Could not download "${file.name}" (${res.status}).`);
    }
    const buffer = await res.arrayBuffer();
    return parseWorkbookArrayBuffer(buffer, file.name, brothers, chapels, priests);
  };

  const toggleDriveFileSelection = (file: DriveFileItem) => {
    setSelectedDriveFiles((prev) => {
      const next = new Map(prev);
      if (next.has(file.id)) next.delete(file.id);
      else next.set(file.id, file);
      return next;
    });
  };

  const selectAllVisibleDriveFiles = () => {
    setSelectedDriveFiles((prev) => {
      const next = new Map(prev);
      driveFiles.forEach((f) => next.set(f.id, f));
      return next;
    });
  };

  const clearDriveSelection = () => {
    setSelectedDriveFiles(new Map());
  };

  const handleLoadSelectedDriveFiles = async () => {
    if (!accessToken) {
      setErrorMsg('Please sign in with Google first.');
      return;
    }
    if (selectedDriveList.length === 0) return;

    setErrorMsg(null);
    setInfoMsg(null);

    let totalWeeks = 0;
    const emptyFiles: string[] = [];
    const failedFiles: string[] = [];

    for (let i = 0; i < selectedDriveList.length; i++) {
      const file = selectedDriveList[i];
      setDriveBatchProgress({
        current: i + 1,
        total: selectedDriveList.length,
        currentName: file.name,
      });
      try {
        const found =
          file.mimeType === SHEET_MIME
            ? await readGoogleSpreadsheetWeeks(file.id, file.name, accessToken)
            : await readDriveBinaryExcelWeeks(file, accessToken);

        if (found.length === 0) {
          emptyFiles.push(file.name);
        } else {
          totalWeeks += found.length;
          appendParsedWeeks(found, file.name, `drive:${file.id}`);
          // Uncheck loaded file automatically so user clearly sees what remains unselected
          setSelectedDriveFiles((prev) => {
            const next = new Map(prev);
            next.delete(file.id);
            return next;
          });
        }
      } catch (err) {
        failedFiles.push(
          `${file.name}: ${err instanceof Error ? err.message : 'Read failed'}`,
        );
      }
    }

    setDriveBatchProgress(null);

    if (totalWeeks > 0) {
      setInfoMsg(
        `Loaded ${totalWeeks} ${totalWeeks === 1 ? 'week' : 'weeks'} from ${selectedDriveList.length} selected Drive ${selectedDriveList.length === 1 ? 'file' : 'files'}. Review below and click Import.`,
      );
    }
    if (failedFiles.length > 0) {
      setErrorMsg(failedFiles.join(' | '));
    } else if (emptyFiles.length > 0) {
      setErrorMsg(
        `No weekly schedule template found in: ${emptyFiles.join(', ')}.`,
      );
    }
  };

  const handleLoadByUrl = async () => {
    if (!accessToken) {
      setErrorMsg('Sign in with Google first to read a Google Sheets link.');
      return;
    }
    const id = extractSpreadsheetIdFromUrl(sheetUrlInput);
    if (!id) {
      setErrorMsg('Paste a valid Google Sheets URL (docs.google.com/spreadsheets/d/...).');
      return;
    }
    setDriveBatchProgress({ current: 1, total: 1, currentName: 'Google Sheet Link' });
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const found = await readGoogleSpreadsheetWeeks(id, 'Google Sheet', accessToken);
      if (found.length === 0) {
        setErrorMsg('No weekly schedule template was found in that spreadsheet.');
      } else {
        appendParsedWeeks(found, found[0].sourceName, `drive:${id}`);
        setSheetUrlInput('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error reading Google Sheet link.');
    } finally {
      setDriveBatchProgress(null);
    }
  };

  const toggleSelectWeek = (importId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(importId)) next.delete(importId);
      else next.add(importId);
      return next;
    });
  };

  const updateWeekStartDate = (importId: string, rawDate: string) => {
    if (!rawDate) return;
    setParsedWeeks((prev) =>
      prev.map((item) => {
        if (item.importId !== importId) return item;
        return {
          ...item,
          dateConfidence: 'exact',
          schedule: rebuildImportedScheduleMetadata(
            item.schedule,
            rawDate,
            item.schedule.weekType,
          ),
        };
      }),
    );
  };

  const updateWeekType = (importId: string, nextType: WeekType) => {
    setParsedWeeks((prev) =>
      prev.map((item) => {
        if (item.importId !== importId) return item;
        return {
          ...item,
          schedule: rebuildImportedScheduleMetadata(
            item.schedule,
            item.schedule.startDate,
            nextType,
          ),
        };
      }),
    );
  };

  const removeParsedWeek = (importId: string) => {
    setParsedWeeks((prev) => prev.filter((p) => p.importId !== importId));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(importId);
      return next;
    });
  };

  const toggleLocalFileSelected = (localId: string) => {
    const target = localFilesLog.find((f) => f.localId === localId);
    if (!target) return;
    const nextSel = !target.selected;
    setLocalFilesLog((prev) =>
      prev.map((f) => (f.localId === localId ? { ...f, selected: nextSel } : f)),
    );
    // Sync selection with parsed weeks from this file name
    setSelectedIds((prev) => {
      const next = new Set(prev);
      parsedWeeks.forEach((w) => {
        if (w.sourceName === target.name) {
          if (nextSel) next.add(w.importId);
          else next.delete(w.importId);
        }
      });
      return next;
    });
  };

  const selectedWeeks = parsedWeeks.filter((w) => selectedIds.has(w.importId));

  const handleConfirmImport = async () => {
    if (selectedWeeks.length === 0) return;
    setIsImporting(true);
    setErrorMsg(null);
    try {
      // Record imported file names & Drive IDs so user knows what was uploaded
      const nextSources = new Set(previouslyImportedKeys);
      selectedWeeks.forEach((w) => {
        nextSources.add(`file:${w.sourceName}`);
      });
      driveFiles.forEach((df) => {
        if (
          selectedWeeks.some((w) => w.sourceName === df.name) ||
          loadedInSessionByKey.has(`drive:${df.id}`)
        ) {
          nextSources.add(`drive:${df.id}`);
        }
      });
      loadedInSessionByKey.forEach((_cnt, key) => nextSources.add(key));

      await onImportWeeks(
        selectedWeeks.map((w) => w.schedule),
        Array.from(nextSources),
      );

      saveImportedSourcesSet(nextSources);
      setPreviouslyImportedKeys(nextSources);

      setParsedWeeks([]);
      setSelectedIds(new Set());
      setLocalFilesLog([]);
      setLoadedInSessionByKey(new Map());
      setInfoMsg(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error importing schedules.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="import-modal-title" className="font-serif text-xl font-bold text-slate-900">
              {vTxt.importTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select one or multiple files at once from Google Drive, Excel, or your device. Uploaded files are marked so you always know which ones you already imported.
            </p>
          </div>
          <button
            type="button"
            aria-label={t.common.close}
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Source Option Tabs */}
        <div className="px-6 pt-4 border-b border-slate-200 bg-slate-50/70">
          <div className="grid grid-cols-3 gap-2 pb-4">
            <button
              type="button"
              onClick={() => setSourceTab('drive')}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                sourceTab === 'drive'
                  ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span>Google Drive</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('excel')}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                sourceTab === 'excel'
                  ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Excel (.xlsx / .csv)</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('device')}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                sourceTab === 'device'
                  ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <HardDrive className="w-4 h-4 shrink-0" />
              <span>Browse Device</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {infoMsg}
            </div>
          )}

          {/* Active Batch Progress Banner */}
          {driveBatchProgress && (
            <div className="px-4 py-3 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-indigo-900">
                    Loading file {driveBatchProgress.current} of {driveBatchProgress.total}...
                  </div>
                  <div className="text-[11px] text-indigo-700 truncate">
                    {driveBatchProgress.currentName}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold text-indigo-800 shrink-0">
                {Math.round((driveBatchProgress.current / driveBatchProgress.total) * 100)}%
              </span>
            </div>
          )}

          {/* Option 1: Google Drive & Google Sheets */}
          {sourceTab === 'drive' && (
            <div className="space-y-3.5">
              {!accessToken ? (
                <div className="border border-slate-200 rounded-lg p-6 text-center space-y-4 bg-slate-50/50">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Connect Google Drive & Google Sheets
                    </h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Sign in with Google to search inside your Drive, select multiple Google Sheets or Excel files at once, and track which files have already been uploaded.
                    </p>
                  </div>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={driveLoading}
                      onClick={handleConnectGoogleDrive}
                      className="inline-flex items-center gap-3 px-4 py-2.5 rounded-md border border-slate-300 bg-white text-slate-800 text-sm font-medium shadow-sm hover:bg-slate-50 transition-colors disabled:opacity-60"
                    >
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-4 h-4 shrink-0"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                      <span>{driveLoading ? 'Connecting...' : 'Sign in with Google'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Search inside Google Drive + Type Filter */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void fetchDriveFiles(accessToken, driveSearch, driveMimeFilter);
                          }
                        }}
                        placeholder="Search by file name inside Google Drive (e.g. Ordo, Nov, Schedule)..."
                        className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                      />
                      {driveSearch && (
                        <button
                          type="button"
                          aria-label="Clear Drive search"
                          onClick={() => setDriveSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="inline-flex rounded-md border border-slate-200 bg-white overflow-hidden shrink-0">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'sheets', label: 'Sheets' },
                          { id: 'excel', label: 'Excel' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDriveMimeFilter(opt.id)}
                          className={`px-3 py-2 text-xs font-medium transition-colors ${
                            driveMimeFilter === opt.id
                              ? 'bg-indigo-700 text-white'
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={driveLoading}
                      onClick={() => void fetchDriveFiles(accessToken, driveSearch, driveMimeFilter)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>

                  {/* Paste Google Sheets URL directly */}
                  <div className="flex gap-2 items-center">
                    <div className="relative flex-1">
                      <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={sheetUrlInput}
                        onChange={(e) => setSheetUrlInput(e.target.value)}
                        placeholder="Or paste a Google Sheets link directly..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600 focus:bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!sheetUrlInput.trim() || driveBatchProgress !== null}
                      onClick={() => void handleLoadByUrl()}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50 shrink-0"
                    >
                      Load Link
                    </button>
                  </div>

                  {/* Selection Summary & Batch Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-semibold text-slate-800">
                        {selectedDriveList.length} {selectedDriveList.length === 1 ? 'file' : 'files'} selected
                      </span>
                      {driveFiles.length > 0 && (
                        <button
                          type="button"
                          onClick={selectAllVisibleDriveFiles}
                          className="text-indigo-700 hover:text-indigo-900 font-medium"
                        >
                          Select all ({driveFiles.length})
                        </button>
                      )}
                      {selectedDriveList.length > 0 && (
                        <button
                          type="button"
                          onClick={clearDriveSelection}
                          className="text-slate-500 hover:text-rose-700 font-medium"
                        >
                          Deselect all
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={selectedDriveList.length === 0 || driveBatchProgress !== null}
                      onClick={() => void handleLoadSelectedDriveFiles()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-40 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Load Selected Files ({selectedDriveList.length})
                    </button>
                  </div>

                  {/* Selected Files Pill Strip (persists across searches!) */}
                  {selectedDriveList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDriveList.map((sf) => (
                        <span
                          key={sf.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-[11px] font-medium text-indigo-900"
                        >
                          <span className="truncate max-w-[200px]">{sf.name}</span>
                          <button
                            type="button"
                            aria-label={`Deselect ${sf.name}`}
                            onClick={() => toggleDriveFileSelection(sf)}
                            className="text-indigo-500 hover:text-rose-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Drive File List with Multi-Select Checkboxes & Upload Status Badges */}
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {driveLoading && driveFiles.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-700" />
                        Searching Google Drive...
                      </div>
                    ) : driveFiles.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No matching Google Sheets or Excel files found. Try another search or paste the link above.
                      </div>
                    ) : (
                      driveFiles.map((file) => {
                        const isSheet = file.mimeType === SHEET_MIME;
                        const isChecked = selectedDriveFiles.has(file.id);
                        const loadedCount = loadedInSessionByKey.get(`drive:${file.id}`);
                        const importedBefore =
                          previouslyImportedKeys.has(`drive:${file.id}`) ||
                          previouslyImportedKeys.has(`file:${file.name}`);

                        return (
                          <label
                            key={file.id}
                            className={`px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                              isChecked ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleDriveFileSelection(file)}
                                className="w-4 h-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer shrink-0"
                              />
                              <FileSpreadsheet
                                className={`w-4 h-4 shrink-0 ${
                                  isSheet ? 'text-emerald-600' : 'text-indigo-600'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-slate-900 truncate">
                                  {file.name}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {isSheet ? 'Google Sheets' : 'Excel / CSV'}
                                  {file.modifiedTime
                                    ? ` · Updated ${file.modifiedTime.slice(0, 10)}`
                                    : ''}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {loadedCount !== undefined && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                                  <Check className="w-3 h-3" />
                                  Loaded ({loadedCount}w)
                                </span>
                              )}
                              {importedBefore && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Uploaded
                                </span>
                              )}
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Option 2: Excel (.xlsx / .csv) Dropzone */}
          {sourceTab === 'excel' && (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-7 text-center space-y-3 transition-colors ${
                  isDragging
                    ? 'border-indigo-600 bg-indigo-50/70'
                    : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Drag & drop one or multiple Excel / CSV files
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Supports multi-tab workbooks (.xlsx, .xls, .csv). You can add files in batches and see exactly which ones are loaded or already uploaded.
                  </p>
                </div>
                <input
                  ref={excelInputRef}
                  type="file"
                  multiple
                  accept=".xlsx,.xls,.xlsm,.ods,.csv,.tsv"
                  onChange={(e) => {
                    void handleLocalFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => excelInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-indigo-700 text-white hover:bg-indigo-800 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Select Multiple Excel / CSV Files
                </button>
              </div>
            </div>
          )}

          {/* Option 3: Browse Device */}
          {sourceTab === 'device' && (
            <div className="border border-slate-200 rounded-xl p-7 text-center space-y-4 bg-slate-50/50">
              <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center mx-auto">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  Browse Files on Your Device
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Select multiple files at once (hold Ctrl / Cmd or Shift) from Downloads, Documents, or Desktop. Selected files appear below so you can verify or uncheck any file.
                </p>
              </div>
              <input
                ref={deviceInputRef}
                type="file"
                multiple
                accept=".xlsx,.xls,.xlsm,.ods,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                onChange={(e) => {
                  void handleLocalFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => deviceInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                <FolderOpen className="w-4 h-4" />
                Browse Device Files (Multi-Select)...
              </button>
            </div>
          )}

          {/* Local Files Tracker (shown whenever local files were picked in Excel or Browse Device) */}
          {localFilesLog.length > 0 && (sourceTab === 'excel' || sourceTab === 'device') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Files Selected From Device ({localFilesLog.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLocalFilesLog([])}
                  className="text-slate-400 hover:text-slate-700"
                >
                  Clear file log
                </button>
              </div>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
                {localFilesLog.map((lf) => {
                  const importedBefore = previouslyImportedKeys.has(`file:${lf.name}`);
                  return (
                    <div
                      key={lf.localId}
                      className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={lf.selected}
                          disabled={lf.status !== 'loaded'}
                          onChange={() => toggleLocalFileSelected(lf.localId)}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                        />
                        <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{lf.name}</span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatBytes(lf.sizeBytes)}
                        </span>
                      </label>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {lf.status === 'reading' && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-indigo-700">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Reading...
                          </span>
                        )}
                        {lf.status === 'loaded' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 text-indigo-800 border border-indigo-200">
                            {lf.weeksCount} {lf.weeksCount === 1 ? 'week' : 'weeks'}
                          </span>
                        )}
                        {lf.status === 'empty' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                            No schedule found
                          </span>
                        )}
                        {lf.status === 'error' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200">
                            Error
                          </span>
                        )}
                        {importedBefore && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                            Uploaded before
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Parsed Weeks Preview Table */}
          {parsedWeeks.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Weeks Queued to Import ({selectedWeeks.length}/{parsedWeeks.length})
                </h3>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(parsedWeeks.map((w) => w.importId)))}
                    className="text-indigo-700 hover:text-indigo-900 font-medium"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-slate-500 hover:text-slate-700 font-medium"
                  >
                    Deselect all
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParsedWeeks([]);
                      setSelectedIds(new Set());
                      setInfoMsg(null);
                    }}
                    className="text-slate-400 hover:text-rose-700"
                  >
                    Clear list
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {parsedWeeks.map((item) => {
                  const s = item.schedule;
                  const checked = selectedIds.has(item.importId);
                  const alreadySaved = existingScheduleIds.has(s.id);
                  const acolytesCount = s.massSchedule.filter((m) => m.acolyte.trim()).length;
                  const readersCount = (s.readers ?? []).filter((r) => r.trim()).length;

                  return (
                    <div
                      key={item.importId}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                        checked ? 'bg-white' : 'bg-slate-50 opacity-70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelectWeek(item.importId)}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-indigo-700 border-indigo-700 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                          aria-label={`Select ${item.sheetName}`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </button>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900 truncate">
                              {item.sheetName}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">
                              ({item.sourceName})
                            </span>
                            {alreadySaved && (
                              <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-amber-50 text-amber-800 border border-amber-200">
                                Already in history (updates)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {s.liturgicalWeekEn} · {acolytesCount} acolytes · {readersCount} readers
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                        <input
                          type="date"
                          value={s.startDate}
                          onChange={(e) => updateWeekStartDate(item.importId, e.target.value)}
                          title={
                            item.dateConfidence === 'inferred'
                              ? 'Date was inferred — verify Monday start date'
                              : 'Monday start date'
                          }
                          className={`px-2 py-1 text-xs font-mono tabular-nums rounded border ${
                            item.dateConfidence === 'inferred'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        />
                        <div className="inline-flex rounded border border-slate-200 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateWeekType(item.importId, 'novices')}
                            className={`px-2 py-1 text-[11px] font-medium ${
                              s.weekType === 'novices'
                                ? 'bg-indigo-700 text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            Novices
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWeekType(item.importId, 'humanists')}
                            className={`px-2 py-1 text-[11px] font-medium ${
                              s.weekType === 'humanists'
                                ? 'bg-indigo-700 text-white'
                                : 'bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            Humanists
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.sheetName}`}
                          onClick={() => removeParsedWeek(item.importId)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Imported weeks are saved to History and immediately used for rotation balance.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedWeeks.length === 0 || isImporting}
              onClick={() => void handleConfirmImport()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {isImporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Import {selectedWeeks.length}{' '}
              {selectedWeeks.length === 1 ? 'Week' : 'Weeks'} to History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
