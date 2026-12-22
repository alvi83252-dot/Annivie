import { describe, expect, it } from 'vitest';
import { persistentState, requestPersistentStorage, storageInfo } from '../src/tv/persist';
import { loadStoredProgress, persistProgress } from '../src/tv/progress';

describe('persistent storage helpers', () => {
  it('reports unsupported instead of throwing when the browser has no storage API', async () => {
    // Node has no navigator.storage, like an older browser.
    expect(await persistentState()).toBe('unsupported');
    expect(await requestPersistentStorage()).toBe('unsupported');
    const info = await storageInfo();
    expect(info.usage).toBeNull();
    expect(info.quota).toBeNull();
    expect(info.persisted).toBe('unsupported');
  });
});

describe('viewing progress storage', () => {
  it('falls back to an empty map when IndexedDB and localStorage are both missing', async () => {
    expect(await loadStoredProgress()).toEqual({});
  });

  it('does not throw when IndexedDB is missing', async () => {
    await expect(persistProgress({})).resolves.toBeUndefined();
  });
});
