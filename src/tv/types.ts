/**
 * Greendale TV domain types.
 *
 * An episode has no streaming URL. Video comes from a bundled MP4 shipped in
 * `public/` (Season 1, Episodes 1–2) or from a local MP4 the viewer imports
 * from their own device.
 */
export interface TvEpisode {
  /** Unique inside the series, e.g. `s1e1`. */
  id: string;
  season: number;
  episode: number;
  title: string;
  description: string;
  /** Verified running time in milliseconds, or null when it is not verified. */
  durationMs: number | null;
  /** Verified artwork URL, or null when no verified image is available. */
  thumbnail: string | null;
  /** Bundled MP4 inside `public/`, e.g. `videos/community-s01e01.mp4`. */
  videoFile?: string;
  /** Size of the bundled MP4 in bytes. */
  videoBytes?: number;
}

export interface TvSeason {
  number: number;
  episodes: TvEpisode[];
}

export interface TvSeries {
  id: string;
  title: string;
  /** Broadcast years as text, e.g. `2009–2015`. */
  years: string;
  tagline: string;
  description: string;
  seasons: TvSeason[];
}

/** Saved viewing progress for one episode. Stored under `episodeKey`. */
export interface TvProgress {
  seriesId: string;
  episodeId: string;
  positionMs: number;
  durationMs: number;
  completed: boolean;
  updatedAt: number;
}
