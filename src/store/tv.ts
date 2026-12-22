import { create } from 'zustand';
import type { TvEpisode } from '../tv/types';
import {
  IMPORT_CANCELLED,
  clearTvDownloads,
  importEpisodeVideo,
  loadTvDownloads,
  removeTvDownload,
  type TvDownload,
} from '../tv/offline';
import {
  episodeKey,
  isFinished,
  loadStoredProgress,
  persistProgress,
  saveProgress,
  type TvProgressMap,
} from '../tv/progress';
import { requestPersistentStorage } from '../tv/persist';
import { useToast } from './toast';
import { mergeLibrary } from '../tv/library';

/**
 * Greendale TV store. It holds the offline video library and viewing progress,
 * and nothing else: music playback stays in `store/player.ts` and `lib/audio.ts`.
 */
interface TvStore {
  ready: boolean;
  downloads: Record<string, TvDownload>;
  progress: TvProgressMap;
  /** Episode key that is currently being imported from device storage. */
  importing: string | null;

  init: () => Promise<void>;
  refreshDownloads: () => Promise<void>;
  importEpisode: (seriesId: string, episode: TvEpisode) => Promise<boolean>;
  removeDownload: (key: string) => Promise<void>;
  clearDownloads: () => Promise<void>;
  recordProgress: (
    seriesId: string,
    episodeId: string,
    positionMs: number,
    durationMs: number,
    options?: { completed?: boolean },
  ) => void;
}

let initializing: Promise<void> | null = null;

export const useTv = create<TvStore>((set, get) => ({
  ready: false,
  downloads: {},
  progress: {},
  importing: null,

  init: () => {
    if (get().ready) return Promise.resolve();
    if (!initializing) {
      initializing = (async () => {
        // Ask the browser to keep offline videos and progress when it supports this.
        void requestPersistentStorage();
        // Progress is read first so a deep link to the player can resume at once.
        const progress = await loadStoredProgress();
        const saved = await loadTvDownloads();
        set({
          ready: true,
          progress,
          downloads: mergeLibrary(saved),
        });
      })().finally(() => {
        initializing = null;
      });
    }
    return initializing;
  },

  refreshDownloads: async () => {
    const saved = await loadTvDownloads();
    set({ downloads: mergeLibrary(saved) });
  },

  importEpisode: async (seriesId, episode) => {
    if (get().importing) return false;
    const key = episodeKey(seriesId, episode.id);
    set({ importing: key });
    try {
      const download = await importEpisodeVideo(seriesId, episode);
      set((state) => ({ downloads: { ...state.downloads, [key]: download } }));
      useToast
        .getState()
        .notify(`S${episode.season} E${episode.episode} “${episode.title}” is on this device and plays offline.`);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The import did not finish.';
      if (message !== IMPORT_CANCELLED) useToast.getState().notify(message);
      return false;
    } finally {
      set((state) => (state.importing === key ? { importing: null } : state));
    }
  },

  removeDownload: async (key) => {
    if (get().downloads[key]?.builtin) {
      useToast.getState().notify('This episode is included with Annivie and stays ready to play.');
      return;
    }
    const title = get().downloads[key]?.title;
    await removeTvDownload(key);
    set((state) => {
      const downloads = { ...state.downloads };
      delete downloads[key];
      return { downloads };
    });
    if (title) useToast.getState().notify(`Removed “${title}” from this device.`);
  },

  clearDownloads: async () => {
    await clearTvDownloads();
    set({ downloads: mergeLibrary([]) });
    useToast.getState().notify('Imported MP4 episodes were removed. The included episodes are still ready.');
  },

  recordProgress: (seriesId, episodeId, positionMs, durationMs, options) => {
    const key = episodeKey(seriesId, episodeId);
    const existing = get().progress[key];
    const safeDuration =
      Number.isFinite(durationMs) && durationMs > 0 ? durationMs : existing?.durationMs ?? 0;
    const safePosition = Number.isFinite(positionMs) ? Math.max(0, positionMs) : 0;
    const completed =
      options?.completed === true || (safeDuration > 0 && isFinished(safePosition, safeDuration));
    const next = {
      seriesId,
      episodeId,
      positionMs: completed && options?.completed ? Math.max(safePosition, safeDuration) : safePosition,
      durationMs: safeDuration,
      completed,
      updatedAt: Date.now(),
    };
    const progress = { ...get().progress, [key]: next };
    saveProgress(progress);
    void persistProgress(progress);
    set({ progress });
  },
}));
