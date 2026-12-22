import { Capacitor, registerPlugin } from '@capacitor/core';
import type { TvEpisode } from './types';
import { episodeKey } from './progress';
import { isAndroidApp } from '../lib/pwa';

/**
 * Offline video for Greendale TV.
 *
 * A viewer imports an MP4 they already own from device storage. The file is
 * copied into app-managed storage and never fetched from a streaming service:
 *
 * - In a browser the file is kept as a Blob in IndexedDB (`anniefy-tv`) and
 *   played through an object URL.
 * - On Android the `OfflineVideo` plugin copies the chosen document into
 *   `filesDir/tv/`, which is private to the app, and the WebView plays it
 *   through Capacitor's local file URL.
 *
 * This is separate from the music downloads (`lib/offline.ts` and the
 * `anniefy-offline` database) on purpose, so the two libraries cannot collide.
 */

export type OfflineStatus = 'ready' | 'missing' | 'not-imported';

/** Thrown when the viewer closes the file picker without choosing a file. */
export const IMPORT_CANCELLED = 'IMPORT_CANCELLED';

export interface TvDownload {
  episodeKey: string;
  seriesId: string;
  episodeId: string;
  title: string;
  season: number;
  episode: number;
  bytes: number;
  mime: string | null;
  sourceName: string | null;
  importedAt: number;
  /** `ready` when a readable local copy exists; `missing` when the file is gone. */
  status: 'ready' | 'missing';
  /** Playable URL for this session, or null when the file is missing. */
  local: string | null;
  /** True when the episode ships with the site (`public/videos`) and was not imported. */
  builtin?: boolean;
}

/** What is written to IndexedDB: metadata plus either the Blob or the Android path. */
interface StoredVideo {
  episodeKey: string;
  seriesId: string;
  episodeId: string;
  title: string;
  season: number;
  episode: number;
  bytes: number;
  mime: string | null;
  sourceName: string | null;
  importedAt: number;
  blob?: Blob;
  path?: string;
}

interface NativeImportResult {
  path: string;
  bytes: number;
  mime: string | null;
  name: string | null;
}

interface NativeExistsResult {
  exists: boolean;
  bytes: number;
  path: string;
}

interface OfflineVideoPlugin {
  importVideo(options: { id: string }): Promise<NativeImportResult>;
  exists(options: { id: string }): Promise<NativeExistsResult>;
  remove(options: { id: string }): Promise<void>;
  clear(): Promise<void>;
  setOrientation(options: { landscape: boolean }): Promise<void>;
}

const Plugin = registerPlugin<OfflineVideoPlugin>('OfflineVideo');
const DB_NAME = 'anniefy-tv';
const DB_VERSION = 1;
const STORE = 'videos';

/** Playable URLs for the current session, keyed by episode key. */
const localUrls = new Map<string, string>();
let opened: Promise<IDBDatabase> | null = null;

/** Classifies a download from what the device can actually see. */
export function offlineStatus(
  entry: { bytes?: number; readable: boolean } | null | undefined,
): OfflineStatus {
  if (!entry) return 'not-imported';
  if (!entry.readable) return 'missing';
  if (!Number.isFinite(entry.bytes) || (entry.bytes ?? 0) <= 0) return 'missing';
  return 'ready';
}

/** True when an episode has a playable local copy. */
export function isAvailableOffline(download: TvDownload | null | undefined): boolean {
  return Boolean(
    download && offlineStatus({ bytes: download.bytes, readable: download.status === 'ready' && Boolean(download.local) }) === 'ready',
  );
}

/**
 * An MP4 file starts with a box whose type is `ftyp` at byte 4. Checking the
 * header catches a renamed file before it is stored and fails at playback.
 */
export function isMp4Header(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

export function looksLikeMp4(name: string | null | undefined, type: string | null | undefined): boolean {
  const lower = (name ?? '').toLowerCase();
  const mime = (type ?? '').toLowerCase();
  return lower.endsWith('.mp4') || mime === 'video/mp4' || mime === 'application/mp4';
}

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Offline video is not available in this browser.'));
  }
  if (!opened) {
    opened = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'episodeKey' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Could not open the TV library.'));
    });
  }
  return opened;
}

function readAll(): Promise<StoredVideo[]> {
  return open().then(
    (db) =>
      new Promise<StoredVideo[]>((resolve, reject) => {
        const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
        request.onsuccess = () => resolve((request.result ?? []) as StoredVideo[]);
        request.onerror = () => reject(request.error ?? new Error('Could not read the TV library.'));
      }),
  );
}

function write(record: StoredVideo): Promise<void> {
  return open().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const request = db.transaction(STORE, 'readwrite').objectStore(STORE).put(record);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('Could not save the video.'));
      }),
  );
}

function drop(key: string): Promise<void> {
  return open().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('Could not remove the video.'));
      }),
  );
}

function dropAll(): Promise<void> {
  return open().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const request = db.transaction(STORE, 'readwrite').objectStore(STORE).clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('Could not clear the videos.'));
      }),
  );
}

function toDownload(
  record: StoredVideo,
  local: string | null,
  status: 'ready' | 'missing',
  bytes: number = record.bytes,
): TvDownload {
  return {
    episodeKey: record.episodeKey,
    seriesId: record.seriesId,
    episodeId: record.episodeId,
    title: record.title,
    season: record.season,
    episode: record.episode,
    bytes,
    mime: record.mime,
    sourceName: record.sourceName,
    importedAt: record.importedAt,
    status,
    local,
  };
}

/** `/tv/watch/…` playback URL for a downloaded episode, or null if none is loaded. */
export function tvVideoUrl(key: string): string | null {
  return localUrls.get(key) ?? null;
}

/**
 * Reads the TV library at boot and checks every entry against real storage.
 * A record whose file has vanished comes back with `status: 'missing'` so the
 * Downloads screen can say so and offer a re-import.
 */
export async function loadTvDownloads(): Promise<TvDownload[]> {
  let records: StoredVideo[];
  try {
    records = await readAll();
  } catch {
    return [];
  }

  const out: TvDownload[] = [];
  for (const record of records) {
    if (isAndroidApp() && record.path) {
      let verified: NativeExistsResult | null = null;
      try {
        verified = await Plugin.exists({ id: record.episodeKey });
      } catch {
        verified = null;
      }
      const status = offlineStatus(
        verified ? { bytes: verified.bytes, readable: verified.exists } : { bytes: 0, readable: false },
      );
      if (status === 'ready' && verified) {
        const local = Capacitor.convertFileSrc(verified.path || record.path);
        localUrls.set(record.episodeKey, local);
        out.push(toDownload(record, local, 'ready', verified.bytes));
      } else {
        localUrls.delete(record.episodeKey);
        out.push(toDownload(record, null, 'missing', record.bytes));
      }
      continue;
    }

    const status = offlineStatus(
      record.blob ? { bytes: record.blob.size, readable: true } : { bytes: 0, readable: false },
    );
    if (status === 'ready' && record.blob) {
      let local = localUrls.get(record.episodeKey) ?? null;
      if (!local || !local.startsWith('blob:')) {
        local = URL.createObjectURL(record.blob);
        localUrls.set(record.episodeKey, local);
      }
      out.push(toDownload(record, local, 'ready', record.blob.size));
    } else {
      localUrls.delete(record.episodeKey);
      out.push(toDownload(record, null, 'missing', record.bytes));
    }
  }
  return out.sort((a, b) => b.importedAt - a.importedAt);
}

/** Opens the device file picker in a browser. Resolves null when cancelled. */
function pickVideoFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/mp4,.mp4';
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    let settled = false;

    const finish = (file: File | null) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('focus', onFocus);
      input.remove();
      resolve(file);
    };
    // Browsers without the `cancel` event on file inputs still fire focus when
    // the picker closes; with no chosen file, treat that as a cancel.
    const onFocus = () => {
      window.setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) finish(null);
      }, 500);
    };

    input.addEventListener('change', () => finish(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => finish(null), { once: true });
    window.addEventListener('focus', onFocus);
    document.body.appendChild(input);
    input.click();
  });
}

async function importWeb(
  seriesId: string,
  episode: TvEpisode,
): Promise<TvDownload> {
  const file = await pickVideoFile();
  if (!file) throw new Error(IMPORT_CANCELLED);
  if (!looksLikeMp4(file.name, file.type)) {
    throw new Error('Only MP4 video files are supported.');
  }
  if (file.size <= 0) throw new Error('The selected file is empty.');
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!isMp4Header(head)) {
    throw new Error('This file is not a valid MP4 video.');
  }

  const key = episodeKey(seriesId, episode.id);
  const record: StoredVideo = {
    episodeKey: key,
    seriesId,
    episodeId: episode.id,
    title: episode.title,
    season: episode.season,
    episode: episode.episode,
    bytes: file.size,
    mime: file.type || 'video/mp4',
    sourceName: file.name || null,
    importedAt: Date.now(),
    blob: file,
  };
  await write(record);
  const previous = localUrls.get(key);
  if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);
  const local = URL.createObjectURL(file);
  localUrls.set(key, local);
  return toDownload(record, local, 'ready');
}

async function importNative(
  seriesId: string,
  episode: TvEpisode,
): Promise<TvDownload> {
  const key = episodeKey(seriesId, episode.id);
  let saved: NativeImportResult;
  try {
    saved = await Plugin.importVideo({ id: key });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/cancel/i.test(message)) throw new Error(IMPORT_CANCELLED);
    throw error instanceof Error ? error : new Error('The import did not finish.');
  }
  if (!saved.bytes || saved.bytes <= 0) throw new Error('The selected file is empty.');

  const record: StoredVideo = {
    episodeKey: key,
    seriesId,
    episodeId: episode.id,
    title: episode.title,
    season: episode.season,
    episode: episode.episode,
    bytes: saved.bytes,
    mime: saved.mime ?? 'video/mp4',
    sourceName: saved.name ?? null,
    importedAt: Date.now(),
    path: saved.path,
  };
  await write(record);
  const local = Capacitor.convertFileSrc(saved.path);
  localUrls.set(key, local);
  return toDownload(record, local, 'ready');
}

/**
 * Import one episode from device storage. Resolves only when the whole file is
 * in app-managed storage, so a cancelled or failed import never looks playable.
 */
export async function importEpisodeVideo(seriesId: string, episode: TvEpisode): Promise<TvDownload> {
  return isAndroidApp() ? importNative(seriesId, episode) : importWeb(seriesId, episode);
}

export async function removeTvDownload(key: string): Promise<void> {
  const local = localUrls.get(key);
  if (local?.startsWith('blob:')) URL.revokeObjectURL(local);
  localUrls.delete(key);
  if (isAndroidApp()) await Plugin.remove({ id: key }).catch(() => undefined);
  await drop(key).catch(() => undefined);
}

export async function clearTvDownloads(): Promise<void> {
  for (const local of localUrls.values()) {
    if (local.startsWith('blob:')) URL.revokeObjectURL(local);
  }
  localUrls.clear();
  if (isAndroidApp()) await Plugin.clear().catch(() => undefined);
  await dropAll().catch(() => undefined);
}

/** Android only: rotate the activity for full-screen video, then restore it. */
export function setVideoFullscreen(landscape: boolean): Promise<void> {
  if (!isAndroidApp()) return Promise.resolve();
  return Plugin.setOrientation({ landscape }).catch(() => undefined);
}
