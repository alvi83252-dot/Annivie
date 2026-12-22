import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { builtinVideoUrl, episodeCount, getEpisode, getSeries } from '../src/tv/catalog';
import { builtinDownloads, mergeLibrary } from '../src/tv/library';
import { isAvailableOffline, type TvDownload } from '../src/tv/offline';

describe('bundled episode files', () => {
  it('ships exactly the first four episodes of Community season 1', () => {
    const list = builtinDownloads();
    expect(list.map((entry) => entry.episodeKey)).toEqual([
      'community:s1e1',
      'community:s1e2',
      'community:s1e3',
      'community:s1e4',
    ]);

    for (const entry of list) {
      expect(entry.builtin).toBe(true);
      expect(entry.status).toBe('ready');
      expect(isAvailableOffline(entry)).toBe(true);
      expect(entry.bytes).toBeGreaterThan(0);
    }
  });

  it('points every bundled episode at the matching MP4 in public/', () => {
    const series = getSeries('community')!;
    const expected: Record<string, string> = {
      s1e1: '/videos/community-s01e01.mp4',
      s1e2: '/videos/community-s01e02.mp4',
      s1e3: '/videos/community-s01e03.mp4',
      s1e4: '/videos/community-s01e04.mp4',
    };
    for (const entry of builtinDownloads()) {
      const episode = getEpisode(series, entry.episodeId)!;
      const url = builtinVideoUrl(episode);
      expect(url).toBe(expected[entry.episodeId]);

      // The MP4 files are not stored in Git (GitHub blocks files over 100 MB),
      // so check the file and its size only when the video is present.
      const file = resolve(process.cwd(), 'public', url!.slice(1));
      if (existsSync(file)) {
        expect(statSync(file).size).toBe(entry.bytes);
      }
    }
  });

  it('keeps every other episode unplayable until it is imported', () => {
    const series = getSeries('community')!;
    expect(episodeCount(series)).toBe(110);
    expect(builtinVideoUrl(getEpisode(series, 's1e5')!)).toBeNull();
    expect(builtinDownloads().some((entry) => entry.episodeId === 's1e5')).toBe(false);
  });

  it('merges bundled episodes with imports and lets a ready import replace a bundled entry', () => {
    const imported: TvDownload = {
      episodeKey: 'community:s1e1',
      seriesId: 'community',
      episodeId: 's1e1',
      title: 'Pilot',
      season: 1,
      episode: 1,
      bytes: 999,
      mime: 'video/mp4',
      sourceName: 'my-pilot.mp4',
      importedAt: 5,
      status: 'ready',
      local: 'blob:mine',
    };

    const merged = mergeLibrary([imported]);
    expect(merged['community:s1e1']).toBe(imported);
    expect(merged['community:s1e1'].builtin).toBeUndefined();
    expect(merged['community:s1e2'].builtin).toBe(true);
    expect(Object.keys(mergeLibrary([]))).toHaveLength(4);
  });

  it('keeps the bundled episode playable when a damaged import exists for it', () => {
    const broken: TvDownload = {
      episodeKey: 'community:s1e2',
      seriesId: 'community',
      episodeId: 's1e2',
      title: 'Spanish 101',
      season: 1,
      episode: 2,
      bytes: 100,
      mime: 'video/mp4',
      sourceName: 'broken.mp4',
      importedAt: 6,
      status: 'missing',
      local: null,
    };

    const merged = mergeLibrary([broken]);
    expect(merged['community:s1e2'].builtin).toBe(true);
    expect(isAvailableOffline(merged['community:s1e2'])).toBe(true);
  });
});
