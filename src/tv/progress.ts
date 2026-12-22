import type { TvEpisode, TvProgress, TvSeries } from './types';

/**
 * Viewing progress for Greendale TV. Kept separate from the music database and
 * from the music player: TV has its own storage key and its own helpers.
 */
export const TV_PROGRESS_KEY = 'anniefy.tv.progress.v1';
/** A position this far through an episode counts as finished. */
export const FINISHED_RATIO = 0.92;
/** Do not offer to resume a title the viewer barely started. */
export const MIN_RESUME_MS = 5_000;

export type TvProgressMap = Record<string, TvProgress>;

/** Stable key for one episode across the TV library. */
export function episodeKey(seriesId: string, episodeId: string): string {
  return `${seriesId}:${episodeId}`;
}

export function isFinished(positionMs: number, durationMs: number): boolean {
  return (
    Number.isFinite(positionMs) &&
    Number.isFinite(durationMs) &&
    durationMs > 0 &&
    positionMs >= durationMs * FINISHED_RATIO
  );
}

/**
 * Where playback should start. A finished episode starts again from the top; a
 * partial one resumes where the viewer stopped.
 */
export function resumePositionMs(positionMs: number, durationMs: number): number {
  if (!Number.isFinite(positionMs) || positionMs <= 0) return 0;
  if (Number.isFinite(durationMs) && durationMs > 0) {
    if (positionMs >= durationMs * FINISHED_RATIO) return 0;
    return Math.min(positionMs, durationMs);
  }
  return positionMs;
}

export function isInProgress(entry: TvProgress | null | undefined): entry is TvProgress {
  return Boolean(entry && !entry.completed && entry.positionMs >= MIN_RESUME_MS);
}

/** Continue Watching: partial episodes, most recently watched first. */
export function continueWatching(map: TvProgressMap): TvProgress[] {
  return Object.values(map)
    .filter(isInProgress)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function progressPercent(entry: TvProgress | null | undefined): number {
  if (!entry || !Number.isFinite(entry.durationMs) || entry.durationMs <= 0) return 0;
  return Math.max(0, Math.min(100, (entry.positionMs / entry.durationMs) * 100));
}

/** Every episode of a series in broadcast order: season first, then episode. */
export function orderedEpisodes(series: TvSeries): TvEpisode[] {
  return [...series.seasons]
    .sort((a, b) => a.number - b.number)
    .flatMap((season) => [...season.episodes].sort((a, b) => a.episode - b.episode));
}

/** The episode that follows in broadcast order, or null after the finale. */
export function nextEpisode(series: TvSeries, episodeId: string): TvEpisode | null {
  const list = orderedEpisodes(series);
  const index = list.findIndex((episode) => episode.id === episodeId);
  if (index < 0 || index + 1 >= list.length) return null;
  return list[index + 1];
}

/** The episode before in broadcast order, or null before the pilot. */
export function previousEpisode(series: TvSeries, episodeId: string): TvEpisode | null {
  const list = orderedEpisodes(series);
  const index = list.findIndex((episode) => episode.id === episodeId);
  if (index <= 0) return null;
  return list[index - 1];
}

function finiteNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Defensive hydration: a damaged or older payload must never break playback. */
export function normalizeProgress(input: unknown): TvProgressMap {
  const out: TvProgressMap = {};
  if (!input || typeof input !== 'object') return out;
  for (const value of Object.values(input as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const raw = value as Record<string, unknown>;
    if (typeof raw.seriesId !== 'string' || typeof raw.episodeId !== 'string') continue;
    const entry: TvProgress = {
      seriesId: raw.seriesId,
      episodeId: raw.episodeId,
      positionMs: Math.max(0, finiteNumber(raw.positionMs)),
      durationMs: Math.max(0, finiteNumber(raw.durationMs)),
      completed: raw.completed === true,
      updatedAt: finiteNumber(raw.updatedAt),
    };
    out[episodeKey(entry.seriesId, entry.episodeId)] = entry;
  }
  return out;
}

export function loadProgress(): TvProgressMap {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(TV_PROGRESS_KEY);
    if (!raw) return {};
    return normalizeProgress(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

export function saveProgress(map: TvProgressMap): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(TV_PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // A full or blocked store must not stop playback.
  }
}

/**
 * IndexedDB copy of the viewing progress. The localStorage copy above stays
 * as a fast, synchronous fallback and is kept in step with this one.
 */
const PROGRESS_DB = 'annivie-tv-meta';
const PROGRESS_STORE = 'progress';
const PROGRESS_RECORD = 'viewing';

let progressDb: Promise<IDBDatabase> | null = null;

function openProgressDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available.'));
  }
  if (!progressDb) {
    progressDb = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(PROGRESS_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PROGRESS_STORE)) db.createObjectStore(PROGRESS_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        progressDb = null;
        reject(request.error ?? new Error('Could not open viewing progress storage.'));
      };
    });
  }
  return progressDb;
}

function readStored(): Promise<TvProgressMap | null> {
  return openProgressDb().then(
    (db) =>
      new Promise<TvProgressMap | null>((resolve, reject) => {
        const request = db.transaction(PROGRESS_STORE, 'readonly').objectStore(PROGRESS_STORE).get(PROGRESS_RECORD);
        request.onsuccess = () =>
          resolve(request.result === undefined ? null : normalizeProgress(request.result));
        request.onerror = () => reject(request.error ?? new Error('Could not read viewing progress.'));
      }),
  );
}

/** Writes the progress map to IndexedDB. Resolves even when storage is blocked. */
export async function persistProgress(map: TvProgressMap): Promise<void> {
  try {
    const db = await openProgressDb();
    await new Promise<void>((resolve, reject) => {
      const request = db
        .transaction(PROGRESS_STORE, 'readwrite')
        .objectStore(PROGRESS_STORE)
        .put(map, PROGRESS_RECORD);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error('Could not save viewing progress.'));
    });
  } catch {
    // IndexedDB is blocked or full; the localStorage copy still holds the data.
  }
}

/**
 * Reads viewing progress from IndexedDB, falling back to the localStorage copy
 * when IndexedDB is empty or unavailable. Data saved only in localStorage is
 * copied into IndexedDB so older devices move over on the first load.
 */
export async function loadStoredProgress(): Promise<TvProgressMap> {
  try {
    const stored = await readStored();
    if (stored && Object.keys(stored).length > 0) {
      saveProgress(stored);
      return stored;
    }
  } catch {
    // Fall through to the synchronous copy.
  }
  const fallback = loadProgress();
  if (Object.keys(fallback).length > 0) void persistProgress(fallback);
  return fallback;
}
