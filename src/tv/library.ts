import { builtinVideoUrl, TV_SERIES } from './catalog';
import type { TvDownload } from './offline';
import { episodeKey } from './progress';

/**
 * The ready-to-play library for Greendale TV: episodes that ship with the site
 * as MP4 files in `public/videos`, combined with MP4s the viewer imported.
 */

/** Bundled episodes, described the same way as an imported download. */
export function builtinDownloads(): TvDownload[] {
  const out: TvDownload[] = [];
  for (const series of TV_SERIES) {
    for (const season of series.seasons) {
      for (const episode of season.episodes) {
        const local = builtinVideoUrl(episode);
        if (!local) continue;
        out.push({
          episodeKey: episodeKey(series.id, episode.id),
          seriesId: series.id,
          episodeId: episode.id,
          title: episode.title,
          season: episode.season,
          episode: episode.episode,
          bytes: episode.videoBytes ?? 0,
          mime: 'video/mp4',
          sourceName: episode.videoFile?.split('/').pop() ?? null,
          importedAt: 0,
          status: 'ready',
          local,
          builtin: true,
        });
      }
    }
  }
  return out;
}

/**
 * Bundled episodes plus imported ones. A ready import replaces the bundled
 * entry for the same episode; a damaged import never hides a bundled file.
 */
export function mergeLibrary(imported: TvDownload[]): Record<string, TvDownload> {
  const out: Record<string, TvDownload> = {};
  for (const entry of builtinDownloads()) out[entry.episodeKey] = entry;
  for (const entry of imported) {
    if (out[entry.episodeKey]?.builtin && entry.status !== 'ready') continue;
    out[entry.episodeKey] = entry;
  }
  return out;
}
