/**
 * Optional sidecar subtitles for an imported episode.
 *
 * The viewer picks a `.vtt` or `.srt` file from their device. Text is small, so
 * it lives in localStorage keyed by episode and is turned into a Blob URL for
 * the `<track>` element while the player is open. This never fetches subtitles
 * from the internet.
 */
const KEY = 'anniefy.tv.subtitles.v1';
const MAX_BYTES = 2_000_000;

export interface TvSubtitle {
  name: string;
  vtt: string;
  updatedAt: number;
}

/** Converts SRT cue timings to WebVTT; a VTT file passes through unchanged. */
export function srtToVtt(text: string): string {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/^\s*WEBVTT/.test(normalized)) return normalized;
  const cues = normalized
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')
    .replace(/^\s*\d+\s*\n(?=\d{2}:\d{2}:\d{2}[.,]\d{3}\s+-->)/gm, '');
  return `WEBVTT\n\n${cues.trim()}\n`;
}

/** Validates and normalises a picked subtitle file. */
export function prepareSubtitle(name: string, text: string): TvSubtitle {
  if (!text.trim()) throw new Error('The subtitle file is empty.');
  if (text.length > MAX_BYTES) throw new Error('The subtitle file is too large.');
  const lower = name.toLowerCase();
  if (!lower.endsWith('.vtt') && !lower.endsWith('.srt')) {
    throw new Error('Subtitles must be a .vtt or .srt file.');
  }
  return { name, vtt: srtToVtt(text), updatedAt: Date.now() };
}

function readAll(): Record<string, TvSubtitle> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, TvSubtitle> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const rawEntry = value as Record<string, unknown>;
      if (typeof rawEntry.name !== 'string' || typeof rawEntry.vtt !== 'string') continue;
      out[key] = {
        name: rawEntry.name,
        vtt: rawEntry.vtt,
        updatedAt: typeof rawEntry.updatedAt === 'number' ? rawEntry.updatedAt : 0,
      };
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, TvSubtitle>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Subtitle storage is optional; playback continues without it.
  }
}

export function loadSubtitle(episodeKeyValue: string): TvSubtitle | null {
  return readAll()[episodeKeyValue] ?? null;
}

export function saveSubtitle(episodeKeyValue: string, subtitle: TvSubtitle): void {
  const all = readAll();
  all[episodeKeyValue] = subtitle;
  writeAll(all);
}

export function removeSubtitle(episodeKeyValue: string): void {
  const all = readAll();
  delete all[episodeKeyValue];
  writeAll(all);
}
