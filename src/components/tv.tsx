import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, WifiOff } from 'lucide-react';
import { cn } from '../lib/cn';
import { useOnline } from '../lib/online';
import type { TvDownload } from '../tv/offline';
import type { TvEpisode } from '../tv/types';

/**
 * Generated artwork for an episode. Real thumbnail URLs are shown only when the
 * catalogue has a verified one; otherwise this draws a Greendale TV card so the
 * UI never loads a made-up or unlicensed image.
 */
export function EpisodeArt({
  episode,
  compact = false,
  className,
}: {
  episode: Pick<TvEpisode, 'season' | 'episode' | 'title' | 'thumbnail'>;
  compact?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [episode.thumbnail]);
  const code = `S${episode.season} · E${episode.episode}`;

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden bg-gradient-to-br from-emerald-900 via-ink-2 to-amber-900/60',
        className,
      )}
      role="img"
      aria-label={`${code}: ${episode.title}`}
    >
      {episode.thumbnail && !failed ? (
        <img
          src={episode.thumbnail}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <div className="absolute -left-8 -top-10 h-36 w-36 rounded-full bg-emerald-400/25 blur-3xl" />
          <div className="absolute -bottom-12 -right-6 h-40 w-40 rounded-full bg-amber-300/20 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 14px)',
            }}
          />
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-1 px-3 text-center">
            <span
              className={cn(
                'font-display font-extrabold tracking-tight text-chalk',
                compact ? 'text-base' : 'text-xl sm:text-3xl',
              )}
            >
              {code}
            </span>
            {compact ? null : (
              <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-emerald-200/70">
                Greendale TV
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Small status pill that always tells the truth about the local file. */
export function DownloadStatusBadge({
  download,
  importing = false,
}: {
  download?: TvDownload | null;
  importing?: boolean;
}) {
  const online = useOnline();
  if (importing) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur">
        <Loader2 className="h-3 w-3 animate-spin" /> Importing
      </span>
    );
  }
  if (download?.builtin) {
    // Included episodes are served by the site, so they are not offline files.
    return online ? (
      <span
        title="Included with Annivie. Plays from the site while you are online."
        className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur"
      >
        <CheckCircle2 className="h-3 w-3" /> Online
      </span>
    ) : (
      <span
        title="Included with Annivie. It plays from the site, so it needs internet. Import your own MP4 to watch offline."
        className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur"
      >
        <WifiOff className="h-3 w-3" /> Needs internet
      </span>
    );
  }
  if (download?.status === 'ready') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 backdrop-blur">
        <CheckCircle2 className="h-3 w-3" /> Offline
      </span>
    );
  }
  if (download?.status === 'missing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200 backdrop-blur">
        <AlertTriangle className="h-3 w-3" /> File missing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-fog backdrop-blur">
      <Download className="h-3 w-3" /> Not imported
    </span>
  );
}
