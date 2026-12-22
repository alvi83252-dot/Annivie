import { describe, expect, it } from 'vitest';
import {
  IMPORT_CANCELLED,
  isAvailableOffline,
  isMp4Header,
  looksLikeMp4,
  offlineStatus,
  type TvDownload,
} from '../src/tv/offline';
import { prepareSubtitle, srtToVtt } from '../src/tv/subtitles';

function mp4Header(): Uint8Array {
  return new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
}

function download(overrides: Partial<TvDownload> = {}): TvDownload {
  return {
    episodeKey: 'community:s1e1',
    seriesId: 'community',
    episodeId: 's1e1',
    title: 'Pilot',
    season: 1,
    episode: 1,
    bytes: 2048,
    mime: 'video/mp4',
    sourceName: 'pilot.mp4',
    importedAt: 1,
    status: 'ready',
    local: 'blob:local',
    ...overrides,
  };
}

describe('Greendale TV offline detection', () => {
  it('reports an episode that was never imported as not imported', () => {
    expect(offlineStatus(null)).toBe('not-imported');
    expect(offlineStatus(undefined)).toBe('not-imported');
    expect(isAvailableOffline(null)).toBe(false);
    expect(isAvailableOffline(undefined)).toBe(false);
  });

  it('treats a readable, non-empty file as ready', () => {
    expect(offlineStatus({ bytes: 1024, readable: true })).toBe('ready');
  });

  it('treats a missing file or an empty file as missing, not ready', () => {
    expect(offlineStatus({ bytes: 1024, readable: false })).toBe('missing');
    expect(offlineStatus({ bytes: 0, readable: true })).toBe('missing');
    expect(offlineStatus({ bytes: Number.NaN, readable: true })).toBe('missing');
  });

  it('only treats a download with a local URL as playable offline', () => {
    expect(isAvailableOffline(download())).toBe(true);
    expect(isAvailableOffline(download({ local: null }))).toBe(false);
    expect(isAvailableOffline(download({ status: 'missing' }))).toBe(false);
    expect(isAvailableOffline(download({ bytes: 0 }))).toBe(false);
  });
});

describe('MP4 import validation', () => {
  it('accepts a file that carries an ftyp box', () => {
    expect(isMp4Header(mp4Header())).toBe(true);
  });

  it('rejects a renamed non-video and a truncated file', () => {
    const text = new TextEncoder().encode('this is not a video file at all');
    expect(isMp4Header(text)).toBe(false);
    expect(isMp4Header(new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74]))).toBe(false);
    expect(isMp4Header(new Uint8Array())).toBe(false);
  });

  it('recognises MP4 names and MIME types', () => {
    expect(looksLikeMp4('pilot.MP4', '')).toBe(true);
    expect(looksLikeMp4('clip', 'video/mp4')).toBe(true);
    expect(looksLikeMp4('clip.avi', 'video/x-msvideo')).toBe(false);
    expect(looksLikeMp4(null, null)).toBe(false);
  });

  it('has a non-empty cancel sentinel so a cancelled import is silent', () => {
    expect(IMPORT_CANCELLED.length).toBeGreaterThan(0);
  });
});

describe('sidecar subtitles', () => {
  it('converts SRT timings and cue numbers to WebVTT', () => {
    const srt = '1\r\n00:00:01,000 --> 00:00:04,500\r\nHello Greendale\r\n\r\n2\r\n00:00:05,000 --> 00:00:07,000\r\nSecond line\r\n';
    const vtt = srtToVtt(srt);
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(vtt).toContain('00:00:01.000 --> 00:00:04.500');
    expect(vtt).toContain('Hello Greendale');
    expect(vtt).not.toContain('\r');
  });

  it('passes an existing WebVTT file through unchanged', () => {
    const vtt = 'WEBVTT\n\n00:00.000 --> 00:02.000\nHi\n';
    expect(srtToVtt(vtt)).toBe(vtt);
  });

  it('rejects empty files and unsupported extensions', () => {
    expect(() => prepareSubtitle('a.srt', '   ')).toThrow();
    expect(() => prepareSubtitle('a.txt', '00:00:01,000 --> 00:00:02,000\nHi')).toThrow();
    expect(prepareSubtitle('a.srt', '1\n00:00:01,000 --> 00:00:02,000\nHi').vtt).toContain('WEBVTT');
  });
});
