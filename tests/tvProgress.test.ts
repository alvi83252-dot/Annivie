import { describe, expect, it } from 'vitest';
import {
  continueWatching,
  episodeKey,
  isFinished,
  MIN_RESUME_MS,
  normalizeProgress,
  progressPercent,
  resumePositionMs,
  type TvProgressMap,
} from '../src/tv/progress';
import type { TvProgress } from '../src/tv/types';

function entry(overrides: Partial<TvProgress> = {}): TvProgress {
  const positionMs = overrides.positionMs ?? 60_000;
  const durationMs = overrides.durationMs ?? 1_200_000;
  return {
    seriesId: 'community',
    episodeId: 's1e1',
    positionMs,
    durationMs,
    completed: false,
    updatedAt: 1,
    ...overrides,
  };
}

describe('Greendale TV playback progress', () => {
  it('resumes a partial episode where the viewer stopped', () => {
    expect(resumePositionMs(90_000, 1_200_000)).toBe(90_000);
    expect(resumePositionMs(0, 1_200_000)).toBe(0);
  });

  it('starts from the top when the episode was finished or nearly finished', () => {
    expect(resumePositionMs(1_190_000, 1_200_000)).toBe(0);
    expect(resumePositionMs(1_200_000, 1_200_000)).toBe(0);
    expect(isFinished(1_190_000, 1_200_000)).toBe(true);
    expect(isFinished(600_000, 1_200_000)).toBe(false);
  });

  it('still resumes when the running time is unknown', () => {
    expect(resumePositionMs(42_000, 0)).toBe(42_000);
    expect(isFinished(42_000, 0)).toBe(false);
  });

  it('ignores invalid or negative positions', () => {
    expect(resumePositionMs(Number.NaN, 1_200_000)).toBe(0);
    expect(resumePositionMs(-5_000, 1_200_000)).toBe(0);
  });

  it('never resumes past the end of a known duration', () => {
    expect(resumePositionMs(1_500_000, 1_200_000)).toBe(0);
    expect(resumePositionMs(1_100_000, 1_200_000)).toBe(1_100_000);
  });

  it('offers only partial episodes in Continue Watching, newest first', () => {
    const map: TvProgressMap = {
      [episodeKey('community', 's1e1')]: entry({ episodeId: 's1e1', positionMs: 90_000, updatedAt: 100 }),
      [episodeKey('community', 's1e2')]: entry({ episodeId: 's1e2', positionMs: 180_000, updatedAt: 300 }),
      [episodeKey('community', 's1e3')]: entry({ episodeId: 's1e3', positionMs: 1_190_000, completed: true, updatedAt: 500 }),
      [episodeKey('community', 's1e4')]: entry({ episodeId: 's1e4', positionMs: MIN_RESUME_MS - 1, updatedAt: 600 }),
    };
    const list = continueWatching(map);
    expect(list.map((item) => item.episodeId)).toEqual(['s1e2', 's1e1']);
  });

  it('reports a bounded percentage for a progress bar', () => {
    expect(progressPercent(entry({ positionMs: 600_000, durationMs: 1_200_000 }))).toBe(50);
    expect(progressPercent(entry({ positionMs: 2_000_000, durationMs: 1_200_000 }))).toBe(100);
    expect(progressPercent(entry({ durationMs: 0 }))).toBe(0);
    expect(progressPercent(null)).toBe(0);
  });

  it('repairs damaged saved progress instead of crashing', () => {
    const map = normalizeProgress({
      good: {
        seriesId: 'community',
        episodeId: 's1e1',
        positionMs: 30_000,
        durationMs: 1_200_000,
        completed: false,
        updatedAt: 10,
      },
      broken: { seriesId: 42, episodeId: null },
      wrongType: 'not an object',
      missingFields: { seriesId: 'community', episodeId: 's1e2', positionMs: 'x', durationMs: -4 },
    });
    expect(Object.keys(map)).toEqual(['community:s1e1', 'community:s1e2']);
    expect(map['community:s1e1'].positionMs).toBe(30_000);
    expect(map['community:s1e2'].positionMs).toBe(0);
    expect(map['community:s1e2'].durationMs).toBe(0);
    expect(map['community:s1e2'].completed).toBe(false);
  });
});
