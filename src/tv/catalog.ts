import { COMMUNITY } from './community';
import { episodeKey } from './progress';
import type { TvEpisode, TvSeries } from './types';

/**
 * The TV library registry. To add another series later, add its data file and
 * push it here: the Greendale TV screens, downloads and playback all read from
 * this list.
 */
export const TV_SERIES: TvSeries[] = [COMMUNITY];

export interface TvLookup {
  series: TvSeries;
  episode: TvEpisode;
}

export function getSeries(seriesId: string): TvSeries | null {
  return TV_SERIES.find((series) => series.id === seriesId) ?? null;
}

export function getEpisode(series: TvSeries, episodeId: string): TvEpisode | null {
  for (const season of series.seasons) {
    const found = season.episodes.find((episode) => episode.id === episodeId);
    if (found) return found;
  }
  return null;
}

/** Resolves `seriesId:episodeId` (the key used by progress and downloads). */
export function lookupEpisode(key: string): TvLookup | null {
  for (const series of TV_SERIES) {
    for (const season of series.seasons) {
      for (const episode of season.episodes) {
        if (episodeKey(series.id, episode.id) === key) return { series, episode };
      }
    }
  }
  return null;
}

export function episodeCount(series: TvSeries): number {
  return series.seasons.reduce((total, season) => total + season.episodes.length, 0);
}

/** Public URL of an episode's bundled MP4, or null when the episode has none. */
export function builtinVideoUrl(episode: Pick<TvEpisode, 'videoFile'>): string | null {
  if (!episode.videoFile) return null;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${episode.videoFile.replace(/^\/+/, '')}`;
}
