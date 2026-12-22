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
