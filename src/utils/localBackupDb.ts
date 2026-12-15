import {
  Brother,
  ChapelSlot,
  ExemptionGroup,
  LiturgicalRule,
  Priest,
  ServiceAdjustment,
  SpecialMassDesignPreset,
  SpecialMassFolder,
  SpecialMassSchedule,
  WeeklySchedule,
} from '../types/liturgy';

export interface DeletedIdsRegistry {
  schedules: string[];
  specialFolders: string[];
  specialMasses: string[];
  specialDesignPresets: string[];
  exemptionGroups: string[];
  serviceAdjustments: string[];
}

export interface PersistedWorkspaceSnapshot {
  version: 1;
  updatedAtIso: string;
  hasUserData?: boolean;
  brothers: Brother[];
  rules: LiturgicalRule[];
  chapels: ChapelSlot[];
  priests: Priest[];
  savedSchedules: WeeklySchedule[];
  specialFolders: SpecialMassFolder[];
  specialMasses: SpecialMassSchedule[];
  specialDesignPresets: SpecialMassDesignPreset[];
  exemptionGroups: ExemptionGroup[];
  serviceAdjustments: ServiceAdjustment[];
  importedSources: string[];
  deletedIds: DeletedIdsRegistry;
}

export const EMPTY_DELETED_IDS: DeletedIdsRegistry = {
  schedules: [],
  specialFolders: [],
  specialMasses: [],
  specialDesignPresets: [],
  exemptionGroups: [],
  serviceAdjustments: [],
};

export function safeSetLocal(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeGetLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const IDB_NAME = 'ordo_liturgico_workspace_v1';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'current_workspace';

function openBackupDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSnapshotFromIndexedDb(): Promise<PersistedWorkspaceSnapshot | null> {
  const db = await openBackupDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result as PersistedWorkspaceSnapshot | undefined;
        resolve(val && typeof val === 'object' ? val : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveSnapshotToIndexedDb(
  snapshot: PersistedWorkspaceSnapshot,
): Promise<boolean> {
  const db = await openBackupDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(snapshot, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export interface ServerWorkspaceFetchResult {
  available: boolean;
  exists: boolean;
  workspace: PersistedWorkspaceSnapshot | null;
}

export async function fetchServerWorkspace(): Promise<ServerWorkspaceFetchResult> {
  try {
    const res = await fetch('./api/workspace', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { available: false, exists: false, workspace: null };
    }
    const data = (await res.json()) as {
      exists?: boolean;
      workspace?: PersistedWorkspaceSnapshot | null;
    };
    return {
      available: true,
      exists: Boolean(data.exists && data.workspace),
      workspace: data.workspace ?? null,
    };
  } catch {
    return { available: false, exists: false, workspace: null };
  }
}

export async function saveServerWorkspace(
  snapshot: PersistedWorkspaceSnapshot,
): Promise<{ available: boolean; saved: boolean }> {
  try {
    const res = await fetch('./api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return { available: res.status !== 404 && res.status !== 405, saved: false };
    }
    const data = (await res.json()) as { ok?: boolean };
    return { available: true, saved: Boolean(data.ok) };
  } catch {
    return { available: false, saved: false };
  }
}

function unionDeletedList(a: string[] = [], b: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of [...a, ...b]) {
    if (typeof id === 'string' && id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out.slice(-250);
}

export function mergeDeletedIds(
  a?: Partial<DeletedIdsRegistry>,
  b?: Partial<DeletedIdsRegistry>,
): DeletedIdsRegistry {
  return {
    schedules: unionDeletedList(a?.schedules, b?.schedules),
    specialFolders: unionDeletedList(a?.specialFolders, b?.specialFolders),
    specialMasses: unionDeletedList(a?.specialMasses, b?.specialMasses),
    specialDesignPresets: unionDeletedList(
      a?.specialDesignPresets,
      b?.specialDesignPresets,
    ),
    exemptionGroups: unionDeletedList(a?.exemptionGroups, b?.exemptionGroups),
    serviceAdjustments: unionDeletedList(
      a?.serviceAdjustments,
      b?.serviceAdjustments,
    ),
  };
}

function getItemTimestamp(item: { updatedAtIso?: string; createdAtIso?: string }): string {
  return item.updatedAtIso || item.createdAtIso || '';
}

function mergeByIdWithDeletions<T extends { id: string; updatedAtIso?: string; createdAtIso?: string }>(
  localList: T[],
  remoteList: T[],
  deletedIds: string[],
  preferRemoteOnTie: boolean,
): T[] {
  const deletedSet = new Set(deletedIds);
  const byId = new Map<string, T>();

  const first = preferRemoteOnTie ? localList : remoteList;
  const second = preferRemoteOnTie ? remoteList : localList;

  for (const item of first) {
    if (!item?.id || deletedSet.has(item.id)) continue;
    byId.set(item.id, item);
  }
  for (const item of second) {
    if (!item?.id || deletedSet.has(item.id)) continue;
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      continue;
    }
    const prevTs = getItemTimestamp(prev);
    const nextTs = getItemTimestamp(item);
    if (!prevTs || nextTs >= prevTs) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}

export function mergeWorkspaceSnapshots(
  localSnap: PersistedWorkspaceSnapshot,
  remoteSnap: PersistedWorkspaceSnapshot,
): { merged: PersistedWorkspaceSnapshot; needsServerPush: boolean } {
  const remoteIsNewer =
    (remoteSnap.updatedAtIso || '') >= (localSnap.updatedAtIso || '');
  const deletedIds = mergeDeletedIds(localSnap.deletedIds, remoteSnap.deletedIds);

  const savedSchedules = mergeByIdWithDeletions(
    localSnap.savedSchedules ?? [],
    remoteSnap.savedSchedules ?? [],
    deletedIds.schedules,
    remoteIsNewer,
  ).sort((a, b) => b.startDate.localeCompare(a.startDate));

  const specialFolders = mergeByIdWithDeletions(
    localSnap.specialFolders ?? [],
    remoteSnap.specialFolders ?? [],
    deletedIds.specialFolders,
    remoteIsNewer,
  );

  const specialMasses = mergeByIdWithDeletions(
    localSnap.specialMasses ?? [],
    remoteSnap.specialMasses ?? [],
    deletedIds.specialMasses,
    remoteIsNewer,
  );

  const specialDesignPresets = mergeByIdWithDeletions(
    (localSnap.specialDesignPresets ?? []).filter((p) => !p.builtIn),
    (remoteSnap.specialDesignPresets ?? []).filter((p) => !p.builtIn),
    deletedIds.specialDesignPresets,
    remoteIsNewer,
  );

  const exemptionGroups = mergeByIdWithDeletions(
    localSnap.exemptionGroups ?? [],
    remoteSnap.exemptionGroups ?? [],
    deletedIds.exemptionGroups,
    remoteIsNewer,
  );

  const serviceAdjustments = mergeByIdWithDeletions(
    localSnap.serviceAdjustments ?? [],
    remoteSnap.serviceAdjustments ?? [],
    deletedIds.serviceAdjustments,
    remoteIsNewer,
  ).sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));

  const importedSources = Array.from(
    new Set([
      ...(localSnap.importedSources ?? []),
      ...(remoteSnap.importedSources ?? []),
    ]),
  );

  const pickConfig = <T,>(localVal: T[], remoteVal: T[]): T[] => {
    if (remoteIsNewer && Array.isArray(remoteVal) && remoteVal.length > 0) {
      return remoteVal;
    }
    return Array.isArray(localVal) && localVal.length > 0 ? localVal : remoteVal;
  };

  const merged: PersistedWorkspaceSnapshot = {
    version: 1,
    updatedAtIso:
      (localSnap.updatedAtIso || '') > (remoteSnap.updatedAtIso || '')
        ? localSnap.updatedAtIso
        : remoteSnap.updatedAtIso,
    hasUserData: Boolean(localSnap.hasUserData || remoteSnap.hasUserData),
    brothers: pickConfig(localSnap.brothers, remoteSnap.brothers),
    rules: pickConfig(localSnap.rules, remoteSnap.rules),
    chapels: pickConfig(localSnap.chapels, remoteSnap.chapels),
    priests: pickConfig(localSnap.priests, remoteSnap.priests),
    savedSchedules,
    specialFolders,
    specialMasses,
    specialDesignPresets,
    exemptionGroups,
    serviceAdjustments,
    importedSources,
    deletedIds,
  };

  const remoteScheduleIds = new Set((remoteSnap.savedSchedules ?? []).map((s) => s.id));
  const remoteSpecialIds = new Set((remoteSnap.specialMasses ?? []).map((s) => s.id));
  const remoteFolderIds = new Set((remoteSnap.specialFolders ?? []).map((f) => f.id));
  const remotePresetIds = new Set(
    (remoteSnap.specialDesignPresets ?? []).map((p) => p.id),
  );
  const needsServerPush = Boolean(
    savedSchedules.some((s) => !remoteScheduleIds.has(s.id)) ||
      specialMasses.some((s) => !remoteSpecialIds.has(s.id)) ||
      specialFolders.some((f) => !remoteFolderIds.has(f.id)) ||
      specialDesignPresets.some((p) => !remotePresetIds.has(p.id)) ||
      (localSnap.hasUserData &&
        (localSnap.updatedAtIso || '') > (remoteSnap.updatedAtIso || '')),
  );

  return { merged, needsServerPush };
}
