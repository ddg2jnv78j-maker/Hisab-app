import { HisabState, MonthlyShopExpenseItem } from './types';

const LS_KEY = 'hisab_app_state_v1';
const LS_BACKUP_KEY = 'hisab_app_state_backup_v1';
const IDB_NAME = 'hisab_app_db';
const IDB_STORE = 'app_state';
const IDB_KEY = 'main';
const IDB_BACKUP_KEY = 'main_backup';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_KAJ_TYPES: string[] = [
  'Grill',
  'Gate',
  'Janala',
  'Dorja',
  'Shutter',
  'Railing',
  'Tin Shed',
  'Almari',
  'Furniture',
  'Glass Kaj',
  'Tiles Kaj',
  'Painting',
  'Welding',
  'Repair',
];

export const DEFAULT_MONTHLY_SHOP_EXPENSES: MonthlyShopExpenseItem[] = [
  {
    id: 'mse_dokan_vara',
    name: 'Dokan Vara',
    kind: 'vara',
    defaultAmount: 0,
    bkashMode: 'send-money',
    active: true,
  },
  {
    id: 'mse_karent_bill',
    name: 'Karent Bill',
    kind: 'karent',
    defaultAmount: 0,
    bkashMode: 'pay-bill',
    active: true,
  },
];

export function createSeededState(): HisabState {
  return {
    version: 1,
    initialized: true,
    customers: [
      { id: 'cust_sojon', name: 'Sojon' },
      { id: 'cust_jobayer', name: 'Jobayer' },
      { id: 'cust_emran', name: 'Emran Vay' },
      { id: 'cust_forad', name: 'Forad Vay' },
      { id: 'cust_anoyar', name: 'Anoyar Vay' },
      { id: 'cust_mehedi', name: 'Mehedi' },
      { id: 'cust_ripon', name: 'Ripon' },
    ],
    mistiris: [
      { id: 'mist_mistiri', name: 'Mistiri', doinikBeton: 600 },
      { id: 'mist_helper', name: 'Helper', doinikBeton: 400 },
    ],
    mohajons: [
      { id: 'moha_default', dokanName: 'Mohajon', mohajonerName: 'Mohajon', purberBaki: 0 },
    ],
    banks: [
      { id: 'bank_default', name: 'Bank', motLoan: 0, kistiKoita: 0, protiKisti: 0, frequency: 'Mase' },
    ],
    baris: [
      { id: 'bari_default', name: 'Barite' },
    ],
    doinikKhorojNames: [
      { id: 'dk_cha', name: 'Cha / Nasta' },
      { id: 'dk_bara', name: 'Rickshaw / Bara' },
    ],
    jobs: [],
    entries: [],
    malikerKaj: [],
    kajTypes: [...DEFAULT_KAJ_TYPES],
    monthlyShopExpenses: DEFAULT_MONTHLY_SHOP_EXPENSES.map((x) => ({ ...x })),
    monthlyShopPayments: [],
  };
}

export function normalizeState(raw: Partial<HisabState> | null | undefined): HisabState | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!raw.initialized && !Array.isArray(raw.entries)) return null;
  return {
    version: raw.version ?? 1,
    initialized: true,
    customers: Array.isArray(raw.customers) ? raw.customers : [],
    mistiris: Array.isArray(raw.mistiris) ? raw.mistiris : [],
    mohajons: Array.isArray(raw.mohajons) ? raw.mohajons : [],
    banks: Array.isArray(raw.banks) ? raw.banks : [],
    baris: Array.isArray(raw.baris) ? raw.baris : [],
    doinikKhorojNames: Array.isArray(raw.doinikKhorojNames) ? raw.doinikKhorojNames : [],
    jobs: Array.isArray(raw.jobs) ? raw.jobs : [],
    entries: Array.isArray(raw.entries) ? raw.entries : [],
    malikerKaj: Array.isArray(raw.malikerKaj) ? raw.malikerKaj : [],
    kajTypes:
      Array.isArray(raw.kajTypes) && raw.kajTypes.length > 0
        ? raw.kajTypes
        : [...DEFAULT_KAJ_TYPES],
    mistiriPresentActiveKeys: Array.isArray(raw.mistiriPresentActiveKeys)
      ? raw.mistiriPresentActiveKeys.filter((k): k is string => typeof k === 'string')
      : [],
    monthlyShopExpenses: Array.isArray(raw.monthlyShopExpenses)
      ? raw.monthlyShopExpenses
      : DEFAULT_MONTHLY_SHOP_EXPENSES.map((x) => ({ ...x })),
    monthlyShopPayments: Array.isArray(raw.monthlyShopPayments)
      ? raw.monthlyShopPayments
      : [],
  };
}

export function hasHistoryData(s: HisabState | null | undefined): boolean {
  if (!s) return false;
  return s.entries.length > 0 || s.jobs.length > 0 || s.malikerKaj.length > 0;
}

export function stateDataScore(s: HisabState | null | undefined): number {
  if (!s) return 0;
  return (
    s.entries.length * 100 +
    s.jobs.length * 50 +
    s.malikerKaj.length * 20 +
    s.customers.length +
    s.mistiris.length +
    s.mohajons.length +
    s.banks.length +
    s.baris.length +
    (s.doinikKhorojNames?.length ?? 0) +
    (s.monthlyShopPayments?.length ?? 0) * 10 +
    (s.monthlyShopExpenses?.length ?? 0)
  );
}

export function loadInitialStateSync(): { state: HisabState; fromLocalStorage: boolean } {
  try {
    const rawMain = localStorage.getItem(LS_KEY);
    const parsedMain = rawMain ? normalizeState(JSON.parse(rawMain)) : null;

    const rawBackup = localStorage.getItem(LS_BACKUP_KEY);
    const parsedBackup = rawBackup ? normalizeState(JSON.parse(rawBackup)) : null;

    if (parsedMain && parsedBackup) {
      // If main lost entries unexpectedly, recover from backup
      if (!hasHistoryData(parsedMain) && hasHistoryData(parsedBackup)) {
        return { state: parsedBackup, fromLocalStorage: true };
      }
      return { state: parsedMain, fromLocalStorage: true };
    }

    if (parsedMain) {
      return { state: parsedMain, fromLocalStorage: true };
    }
    if (parsedBackup) {
      return { state: parsedBackup, fromLocalStorage: true };
    }
  } catch {
    // Ignore storage read errors and fall back
  }
  return { state: createSeededState(), fromLocalStorage: false };
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadStateFromIDB(): Promise<HisabState | null> {
  try {
    const db = await openIDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const reqMain = store.get(IDB_KEY);
      const reqBackup = store.get(IDB_BACKUP_KEY);

      let mainRes: HisabState | null = null;
      let backupRes: HisabState | null = null;
      let done = 0;

      const finish = () => {
        done += 1;
        if (done < 2) return;
        if (mainRes && backupRes) {
          resolve(stateDataScore(backupRes) > stateDataScore(mainRes) && !hasHistoryData(mainRes) ? backupRes : mainRes);
        } else {
          resolve(mainRes ?? backupRes);
        }
      };

      reqMain.onsuccess = () => {
        mainRes = normalizeState(reqMain.result as Partial<HisabState> | undefined);
        finish();
      };
      reqMain.onerror = () => finish();

      reqBackup.onsuccess = () => {
        backupRes = normalizeState(reqBackup.result as Partial<HisabState> | undefined);
        finish();
      };
      reqBackup.onerror = () => finish();
    });
  } catch {
    return null;
  }
}

export function persistState(state: HisabState): void {
  const json = JSON.stringify(state);
  try {
    localStorage.setItem(LS_KEY, json);
    if (hasHistoryData(state)) {
      localStorage.setItem(LS_BACKUP_KEY, json);
    }
  } catch {
    // Ignore quota errors
  }

  // Mirror asynchronously to IndexedDB for durable offline persistence
  openIDB()
    .then((db) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_KEY);
      if (hasHistoryData(state)) {
        store.put(state, IDB_BACKUP_KEY);
      }
    })
    .catch(() => {
      // IndexedDB fallback silent
    });
}

export function requestDurableStorage(): void {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore
  }
}
