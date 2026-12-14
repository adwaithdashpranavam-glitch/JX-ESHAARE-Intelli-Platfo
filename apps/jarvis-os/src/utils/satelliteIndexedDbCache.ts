import type { SatelliteTelemetry } from '../components/SatelliteUplinkHub';

export interface SignalHistoryPointRecord {
  minuteOffset: number;
  timeLabel: string;
  timestamp: string;
  snrDb: number;
  latencyMs: number;
  elevationDeg: number;
  shellNode: string;
  handoverEvent: boolean;
}

export interface StoredTelemetrySnapshot {
  id: string;
  telemetry: SatelliteTelemetry;
  savedAt: number;
  source: 'network' | 'failover-cache' | 'mode-switch';
}

export interface OutageQueuedAction {
  id: string;
  mode: SatelliteTelemetry['satelliteMode'];
  queuedAt: number;
}

export interface SatelliteCacheStats {
  isSupported: boolean;
  snapshotCount: number;
  historyPointsCount: number;
  queuedOutageActions: number;
  lastPersistedAt: number | null;
  oldestSnapshotAt: number | null;
  estimatedSizeBytes: number;
  recentSnapshots: StoredTelemetrySnapshot[];
}

const DB_NAME = 'jarvis_satellite_telemetry_db';
const DB_VERSION = 1;
const STORE_SNAPSHOTS = 'telemetry_snapshots';
const STORE_SIGNAL_HISTORY = 'signal_history_series';
const STORE_OUTAGE_QUEUE = 'outage_replay_queue';
const MAX_SNAPSHOT_HISTORY = 180;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openSatelliteDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not available in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        const snapStore = db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'id' });
        snapStore.createIndex('savedAt', 'savedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_SIGNAL_HISTORY)) {
        db.createObjectStore(STORE_SIGNAL_HISTORY, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_OUTAGE_QUEUE)) {
        const queueStore = db.createObjectStore(STORE_OUTAGE_QUEUE, { keyPath: 'id' });
        queueStore.createIndex('queuedAt', 'queuedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveSatelliteTelemetryToIDB(
  telemetry: SatelliteTelemetry,
  source: StoredTelemetrySnapshot['source'] = 'network'
): Promise<void> {
  if (!isIndexedDbAvailable()) return;

  const db = await openSatelliteDatabase();
  const now = Date.now();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_SNAPSHOTS], 'readwrite');
    const store = tx.objectStore(STORE_SNAPSHOTS);

    const latestRecord: StoredTelemetrySnapshot = {
      id: 'latest',
      telemetry,
      savedAt: now,
      source
    };
    store.put(latestRecord);

    const historicalRecord: StoredTelemetrySnapshot = {
      id: `snap-${now}`,
      telemetry,
      savedAt: now,
      source
    };
    store.put(historicalRecord);

    // Prune older snapshots beyond MAX_SNAPSHOT_HISTORY
    const index = store.index('savedAt');
    const getAllKeysReq = index.getAllKeys();
    getAllKeysReq.onsuccess = () => {
      const keys = (getAllKeysReq.result as string[]).filter((k) => k !== 'latest');
      if (keys.length > MAX_SNAPSHOT_HISTORY) {
        const keysToDelete = keys.slice(0, keys.length - MAX_SNAPSHOT_HISTORY);
        for (const key of keysToDelete) {
          store.delete(key);
        }
      }
    };

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadLatestSatelliteTelemetryFromIDB(): Promise<StoredTelemetrySnapshot | null> {
  if (!isIndexedDbAvailable()) return null;

  try {
    const db = await openSatelliteDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_SNAPSHOTS], 'readonly');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      const req = store.get('latest');

      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredTelemetrySnapshot) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function loadRealSnapshotsLastHourFromIDB(): Promise<StoredTelemetrySnapshot[]> {
  if (!isIndexedDbAvailable()) return [];

  try {
    const db = await openSatelliteDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_SNAPSHOTS], 'readonly');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      const req = store.getAll();

      req.onsuccess = () => {
        db.close();
        const cutoff = Date.now() - 60 * 60 * 1000;
        const all = ((req.result as StoredTelemetrySnapshot[]) || [])
          .filter((s) => s.id !== 'latest' && s.savedAt >= cutoff)
          .sort((a, b) => a.savedAt - b.savedAt);
        resolve(all);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}

export async function saveSignalHistoryToIDB(points: SignalHistoryPointRecord[]): Promise<void> {
  if (!isIndexedDbAvailable() || !Array.isArray(points) || points.length === 0) return;

  try {
    const db = await openSatelliteDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_SIGNAL_HISTORY], 'readwrite');
      const store = tx.objectStore(STORE_SIGNAL_HISTORY);
      store.put({
        id: 'rolling_60m',
        points,
        updatedAt: Date.now()
      });

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export async function loadSignalHistoryFromIDB(): Promise<{
  points: SignalHistoryPointRecord[];
  updatedAt: number;
} | null> {
  if (!isIndexedDbAvailable()) return null;

  try {
    const db = await openSatelliteDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_SIGNAL_HISTORY], 'readonly');
      const store = tx.objectStore(STORE_SIGNAL_HISTORY);
      const req = store.get('rolling_60m');

      req.onsuccess = () => {
        db.close();
        const res = req.result as { id: string; points: SignalHistoryPointRecord[]; updatedAt: number } | undefined;
        if (res && Array.isArray(res.points) && res.points.length > 0) {
          resolve({ points: res.points, updatedAt: res.updatedAt });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function enqueueOutageSatelliteAction(
  mode: SatelliteTelemetry['satelliteMode']
): Promise<number> {
  if (!isIndexedDbAvailable()) return 0;

  try {
    const db = await openSatelliteDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_OUTAGE_QUEUE], 'readwrite');
      const store = tx.objectStore(STORE_OUTAGE_QUEUE);
      const now = Date.now();
      const item: OutageQueuedAction = {
        id: `outage-act-${now}`,
        mode,
        queuedAt: now
      };
      store.put(item);

      const countReq = store.count();
      let totalQueued = 1;
      countReq.onsuccess = () => {
        totalQueued = countReq.result;
      };

      tx.oncomplete = () => {
        db.close();
        resolve(totalQueued);
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return 0;
  }
}

export async function flushOutageQueueToServer(): Promise<{
  flushedCount: number;
  latestTelemetry?: SatelliteTelemetry;
}> {
  if (!isIndexedDbAvailable()) return { flushedCount: 0 };

  try {
    const db = await openSatelliteDatabase();
    const queuedItems: OutageQueuedAction[] = await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_OUTAGE_QUEUE], 'readonly');
      const store = tx.objectStore(STORE_OUTAGE_QUEUE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as OutageQueuedAction[]) || []);
      req.onerror = () => reject(req.error);
    });

    if (queuedItems.length === 0) {
      db.close();
      return { flushedCount: 0 };
    }

    // Sort chronologically and apply the most recent mode switch to the server
    queuedItems.sort((a, b) => a.queuedAt - b.queuedAt);
    const lastAction = queuedItems[queuedItems.length - 1];

    const res = await fetch('/api/satellite/switch-mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: lastAction.mode })
    });

    if (!res.ok) {
      db.close();
      return { flushedCount: 0 };
    }

    const data = await res.json();

    await new Promise<void>((resolve, reject) => {
      const clearTx = db.transaction([STORE_OUTAGE_QUEUE], 'readwrite');
      clearTx.objectStore(STORE_OUTAGE_QUEUE).clear();
      clearTx.oncomplete = () => resolve();
      clearTx.onerror = () => reject(clearTx.error);
    });

    db.close();
    if (data?.telemetry) {
      await saveSatelliteTelemetryToIDB(data.telemetry, 'network');
    }

    return {
      flushedCount: queuedItems.length,
      latestTelemetry: data?.telemetry
    };
  } catch {
    return { flushedCount: 0 };
  }
}

export async function getSatelliteCacheStatsFromIDB(): Promise<SatelliteCacheStats> {
  if (!isIndexedDbAvailable()) {
    return {
      isSupported: false,
      snapshotCount: 0,
      historyPointsCount: 0,
      queuedOutageActions: 0,
      lastPersistedAt: null,
      oldestSnapshotAt: null,
      estimatedSizeBytes: 0,
      recentSnapshots: []
    };
  }

  try {
    const db = await openSatelliteDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(
        [STORE_SNAPSHOTS, STORE_SIGNAL_HISTORY, STORE_OUTAGE_QUEUE],
        'readonly'
      );

      const snapStore = tx.objectStore(STORE_SNAPSHOTS);
      const histStore = tx.objectStore(STORE_SIGNAL_HISTORY);
      const queueStore = tx.objectStore(STORE_OUTAGE_QUEUE);

      const allSnapsReq = snapStore.getAll();
      const histReq = histStore.get('rolling_60m');
      const queueCountReq = queueStore.count();

      let allSnaps: StoredTelemetrySnapshot[] = [];
      let historyPointsCount = 0;
      let queuedOutageActions = 0;

      allSnapsReq.onsuccess = () => {
        allSnaps = (allSnapsReq.result as StoredTelemetrySnapshot[]) || [];
      };
      histReq.onsuccess = () => {
        const res = histReq.result as { points?: SignalHistoryPointRecord[] } | undefined;
        historyPointsCount = Array.isArray(res?.points) ? res.points.length : 0;
      };
      queueCountReq.onsuccess = () => {
        queuedOutageActions = queueCountReq.result || 0;
      };

      tx.oncomplete = () => {
        db.close();
        const historicalOnly = allSnaps
          .filter((s) => s.id !== 'latest')
          .sort((a, b) => b.savedAt - a.savedAt);
        const latestEntry = allSnaps.find((s) => s.id === 'latest') || historicalOnly[0] || null;
        const oldestEntry =
          historicalOnly.length > 0 ? historicalOnly[historicalOnly.length - 1] : latestEntry;

        const serialized = JSON.stringify(allSnaps);
        const estimatedSizeBytes = serialized.length + historyPointsCount * 140;

        resolve({
          isSupported: true,
          snapshotCount: historicalOnly.length,
          historyPointsCount,
          queuedOutageActions,
          lastPersistedAt: latestEntry ? latestEntry.savedAt : null,
          oldestSnapshotAt: oldestEntry ? oldestEntry.savedAt : null,
          estimatedSizeBytes,
          recentSnapshots: historicalOnly.slice(0, 8)
        });
      };

      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return {
      isSupported: true,
      snapshotCount: 0,
      historyPointsCount: 0,
      queuedOutageActions: 0,
      lastPersistedAt: null,
      oldestSnapshotAt: null,
      estimatedSizeBytes: 0,
      recentSnapshots: []
    };
  }
}

export async function clearSatelliteTelemetryCache(): Promise<void> {
  if (!isIndexedDbAvailable()) return;

  try {
    const db = await openSatelliteDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(
        [STORE_SNAPSHOTS, STORE_SIGNAL_HISTORY, STORE_OUTAGE_QUEUE],
        'readwrite'
      );
      tx.objectStore(STORE_SNAPSHOTS).clear();
      tx.objectStore(STORE_SIGNAL_HISTORY).clear();
      tx.objectStore(STORE_OUTAGE_QUEUE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore errors
  }
}
