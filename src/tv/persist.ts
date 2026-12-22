/**
 * Persistent storage for Greendale TV.
 *
 * Imported videos and viewing progress live in IndexedDB. On its own the
 * browser may clear that data when the device runs low on space. Asking for
 * persistent storage tells the browser to keep it. Not every browser supports
 * the request, so every function degrades to a plain "unsupported" answer.
 */

export type PersistState = 'persisted' | 'not-persisted' | 'unsupported';

export interface StorageInfo {
  /** Bytes used by this site (app shell cache, IndexedDB, metadata), or null. */
  usage: number | null;
  /** Bytes this site may use at most, or null. */
  quota: number | null;
  persisted: PersistState;
}

function storageManager(): StorageManager | null {
  if (typeof navigator === 'undefined') return null;
  const manager = (navigator as Navigator & { storage?: StorageManager }).storage;
  return manager ?? null;
}

/** Current persistent-storage state, without asking the browser for a change. */
export async function persistentState(): Promise<PersistState> {
  const manager = storageManager();
  if (!manager || typeof manager.persisted !== 'function') return 'unsupported';
  try {
    return (await manager.persisted()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'unsupported';
  }
}

/**
 * Asks the browser to keep this site's data. Returns `persisted` when the
 * browser agrees (or already agreed), `not-persisted` when it declines, and
 * `unsupported` when the browser has no such API.
 */
export async function requestPersistentStorage(): Promise<PersistState> {
  const manager = storageManager();
  if (!manager || typeof manager.persist !== 'function') return 'unsupported';
  try {
    if (typeof manager.persisted === 'function' && (await manager.persisted())) return 'persisted';
    return (await manager.persist()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'unsupported';
  }
}

/** How much space this site uses and may use, plus its persistent-storage state. */
export async function storageInfo(): Promise<StorageInfo> {
  const manager = storageManager();
  let usage: number | null = null;
  let quota: number | null = null;
  if (manager && typeof manager.estimate === 'function') {
    try {
      const estimate = await manager.estimate();
      if (typeof estimate.usage === 'number' && Number.isFinite(estimate.usage)) usage = estimate.usage;
      if (typeof estimate.quota === 'number' && Number.isFinite(estimate.quota)) quota = estimate.quota;
    } catch {
      // The browser refused the estimate; the page shows "not reported".
    }
  }
  return { usage, quota, persisted: await persistentState() };
}
