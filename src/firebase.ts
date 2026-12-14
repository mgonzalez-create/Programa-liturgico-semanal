import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { Brother, ChapelSlot, LiturgicalRule, Priest, WeeklySchedule } from './types/liturgy';

const app = initializeApp(firebaseConfig);
const dbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const hasFirestoreConfigured = Boolean(dbId);
export const db = dbId ? getFirestore(app, dbId) : getFirestore(app);
export const auth = getAuth(app);

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
] as const;

const googleProvider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => googleProvider.addScope(scope));

// In-memory only cache for Google Workspace OAuth access token (never stored in localStorage/sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let isSigningInWorkspace = false;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (!hasFirestoreConfigured) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
    }
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user && !isSigningInWorkspace) {
      cachedWorkspaceAccessToken = null;
    }
    callback(user);
  });
}

export function getWorkspaceAccessToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export function clearWorkspaceAccessToken(): void {
  cachedWorkspaceAccessToken = null;
}

export async function googleSignIn(): Promise<User> {
  try {
    isSigningInWorkspace = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedWorkspaceAccessToken = credential.accessToken;
    }
    await ensureUserWorkspace(result.user);
    return result.user;
  } finally {
    isSigningInWorkspace = false;
  }
}

export async function signInWithGoogleWorkspace(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningInWorkspace = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive / Sheets access token.');
    }
    cachedWorkspaceAccessToken = credential.accessToken;
    await ensureUserWorkspace(result.user);
    return { user: result.user, accessToken: credential.accessToken };
  } finally {
    isSigningInWorkspace = false;
  }
}

export async function logoutUser(): Promise<void> {
  cachedWorkspaceAccessToken = null;
  await signOut(auth);
}

export async function ensureUserWorkspace(user: User): Promise<void> {
  if (!hasFirestoreConfigured) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        displayName: (user.displayName || 'Coordinador Litúrgico').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export type ConfigType = 'roster' | 'rules' | 'chapels' | 'priests';

export async function saveCloudConfig(
  uid: string,
  configType: ConfigType,
  items: Brother[] | LiturgicalRule[] | ChapelSlot[] | Priest[],
): Promise<void> {
  if (!hasFirestoreConfigured) return;
  const path = `users/${uid}/configs/${configType}`;
  const ref = doc(db, 'users', uid, 'configs', configType);
  try {
    if (auth.currentUser && auth.currentUser.uid === uid) {
      await ensureUserWorkspace(auth.currentUser);
    }
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        configType,
        version: 1,
        items,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevVersion = typeof existing.data()?.version === 'number' ? existing.data().version : 1;
      await updateDoc(ref, {
        version: prevVersion + 1,
        items,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudSchedule(uid: string, schedule: WeeklySchedule): Promise<void> {
  if (!hasFirestoreConfigured) return;
  const path = `users/${uid}/schedules/${schedule.id}`;
  const ref = doc(db, 'users', uid, 'schedules', schedule.id);
  try {
    if (auth.currentUser && auth.currentUser.uid === uid) {
      await ensureUserWorkspace(auth.currentUser);
    }
    const existing = await getDoc(ref);
    const payload = {
      startDate: schedule.startDate,
      endDate: schedule.endDate,
      weekType: schedule.weekType,
      liturgicalWeekEn: schedule.liturgicalWeekEn,
      liturgicalWeekEs: schedule.liturgicalWeekEs,
      dateRangeLabel: schedule.dateRangeLabel,
      massSchedule: schedule.massSchedule,
      altarServers: schedule.altarServers,
      gifts: schedule.gifts,
      homilies: schedule.homilies ?? [],
      readers: schedule.readers ?? ['', '', '', '', '', '', ''],
      crossBearer: schedule.crossBearer ?? ['', ''],
      prayersOfTheFaithful: schedule.prayersOfTheFaithful ?? ['', '', '', '', '', '', ''],
      eucharisticHour: schedule.eucharisticHour ?? ['', ''],
      notes: schedule.notes,
    };

    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSchedule(uid: string, scheduleId: string): Promise<void> {
  if (!hasFirestoreConfigured) return;
  const path = `users/${uid}/schedules/${scheduleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'schedules', scheduleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface LoadedWorkspace {
  brothers: Brother[] | null;
  rules: LiturgicalRule[] | null;
  chapels: ChapelSlot[] | null;
  priests: Priest[] | null;
  schedules: WeeklySchedule[];
}

export async function loadCloudWorkspace(uid: string): Promise<LoadedWorkspace> {
  if (!hasFirestoreConfigured) {
    return { brothers: null, rules: null, chapels: null, priests: null, schedules: [] };
  }
  const configsPath = `users/${uid}/configs`;
  const schedulesPath = `users/${uid}/schedules`;

  let brothers: Brother[] | null = null;
  let rules: LiturgicalRule[] | null = null;
  let chapels: ChapelSlot[] | null = null;
  let priests: Priest[] | null = null;
  const schedules: WeeklySchedule[] = [];

  try {
    const cfgQuery = query(
      collection(db, 'users', uid, 'configs'),
      where('ownerId', '==', uid),
      limit(10),
    );
    const cfgSnap = await getDocs(cfgQuery);
    cfgSnap.forEach((d) => {
      const data = d.data();
      if (data.configType === 'roster' && Array.isArray(data.items)) {
        brothers = data.items as Brother[];
      } else if (data.configType === 'rules' && Array.isArray(data.items)) {
        rules = data.items as LiturgicalRule[];
      } else if (data.configType === 'chapels' && Array.isArray(data.items)) {
        chapels = data.items as ChapelSlot[];
      } else if (data.configType === 'priests' && Array.isArray(data.items)) {
        priests = data.items as Priest[];
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, configsPath);
  }

  try {
    const schedQuery = query(
      collection(db, 'users', uid, 'schedules'),
      where('ownerId', '==', uid),
      limit(100),
    );
    const schedSnap = await getDocs(schedQuery);
    schedSnap.forEach((d) => {
      const data = d.data();
      schedules.push({
        id: d.id,
        startDate: data.startDate,
        endDate: data.endDate,
        weekType: data.weekType,
        liturgicalWeekEn: data.liturgicalWeekEn,
        liturgicalWeekEs: data.liturgicalWeekEs,
        liturgicalSeasonEs: '',
        liturgicalColor: 'green',
        dateRangeLabel: data.dateRangeLabel,
        massSchedule: data.massSchedule ?? [],
        altarServers: data.altarServers ?? { server1: '', server2: '', thurifer: '' },
        gifts: [data.gifts?.[0] ?? '', data.gifts?.[1] ?? ''],
        homilies: Array.isArray(data.homilies) ? data.homilies : [],
        readers: Array.isArray(data.readers)
          ? Array.from({ length: 8 }, (_, i) => data.readers[i] ?? '')
          : ['', '', '', '', '', '', '', ''],
        crossBearer: [data.crossBearer?.[0] ?? '', data.crossBearer?.[1] ?? ''],
        prayersOfTheFaithful: Array.isArray(data.prayersOfTheFaithful)
          ? Array.from({ length: 7 }, (_, i) => data.prayersOfTheFaithful[i] ?? '')
          : ['', '', '', '', '', '', ''],
        eucharisticHour: [data.eucharisticHour?.[0] ?? '', data.eucharisticHour?.[1] ?? ''],
        notes: data.notes ?? '',
        updatedAtIso: new Date().toISOString(),
      });
    });
    schedules.sort((a, b) => b.startDate.localeCompare(a.startDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, schedulesPath);
  }

  return { brothers, rules, chapels, priests, schedules };
}
