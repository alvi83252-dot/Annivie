import { useEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  HardDrive,
  Loader2,
  Maximize2,
  Minimize2,
  Subtitles,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { EpisodeArt } from '../../components/tv';
import { cn } from '../../lib/cn';
import { useOnline } from '../../lib/online';
import { fmtBytes, fmtLong, fmtTime } from '../../lib/format';
import { getEpisode, getSeries } from '../../tv/catalog';
import { episodeKey, nextEpisode, previousEpisode, resumePositionMs } from '../../tv/progress';
import { isAvailableOffline, setVideoFullscreen } from '../../tv/offline';
import {
  loadSubtitle,
  prepareSubtitle,
  removeSubtitle,
  saveSubtitle,
  type TvSubtitle,
} from '../../tv/subtitles';
import type { TvEpisode } from '../../tv/types';
import { useTv } from '../../store/tv';

const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-4 py-2 text-sm font-semibold text-ink shadow-lg shadow-emerald-950/30 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60';
const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-chalk transition hover:border-emerald-300/40 hover:bg-raised disabled:cursor-wait disabled:opacity-60';
const dangerBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-200 transition hover:border-red-300/50 hover:bg-red-500/20 disabled:cursor-wait disabled:opacity-60';

interface LastPosition {
  positionMs: number;
  durationMs: number;
}

export function TvWatchPage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const seriesId = params.seriesId ?? '';
  const episodeId = params.episodeId ?? '';
  const epKey = episodeKey(seriesId, episodeId);

  const series = getSeries(seriesId);
  const episode = series ? getEpisode(series, episodeId) : null;

  const storeReady = useTv((state) => state.ready);
  const downloads = useTv((state) => state.downloads);
  const savedProgress = useTv((state) => state.progress[epKey]);
  const importingKey = useTv((state) => state.importing);
  const importing = importingKey === epKey;
  const init = useTv((state) => state.init);
  const importEpisode = useTv((state) => state.importEpisode);
  const removeDownload = useTv((state) => state.removeDownload);

  const online = useOnline();
  const download = downloads[epKey];
  const builtin = Boolean(download?.builtin);
  const available = isAvailableOffline(download);
  // Included episodes come from the site, so they need internet to play.
  const includedNeedsInternet = Boolean(available && builtin && !online);
  const videoSrc = available && download?.local && !includedNeedsInternet ? download.local : null;

  const videoRef = useRef<HTMLVideoElement>(null);
  const resumeApplied = useRef(false);
  const endedRef = useRef(false);
  const lastSavedAt = useRef(0);
  const lastPosition = useRef<LastPosition | null>(null);

  const [immersive, setImmersive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [nextUp, setNextUp] = useState<TvEpisode | null>(null);
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [subtitle, setSubtitle] = useState<TvSubtitle | null>(null);
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);

  const next = series && episode ? nextEpisode(series, episode.id) : null;
  const previous = series && episode ? previousEpisode(series, episode.id) : null;
  const importingNext = Boolean(series && nextUp && importingKey === episodeKey(series.id, nextUp.id));

  useEffect(() => {
    void init();
  }, [init]);

  // Fresh state for every episode. The component stays mounted when moving from
  // one episode URL to the next, so nothing may carry over.
  useEffect(() => {
    setError(null);
    setEnded(false);
    setNextUp(null);
    setAutoPlayNext(false);
    setCountdown(0);
    setImmersive(false);
    resumeApplied.current = false;
    endedRef.current = false;
    lastSavedAt.current = 0;
    lastPosition.current = null;
  }, [epKey]);

  // Save the last known position when leaving the page or switching episodes.
  useEffect(() => {
    return () => {
      const last = lastPosition.current;
      if (!last || endedRef.current || last.positionMs <= 0) return;
      useTv.getState().recordProgress(seriesId, episodeId, last.positionMs, last.durationMs);
    };
  }, [seriesId, episodeId]);

  // Subtitles load per episode; the VTT text is turned into a Blob URL for <track>.
  useEffect(() => {
    setSubtitle(loadSubtitle(epKey));
    setSubtitleError(null);
  }, [epKey]);

  useEffect(() => {
    if (!subtitle) {
      setSubtitleUrl(null);
      return;
    }
    const url = URL.createObjectURL(new Blob([subtitle.vtt], { type: 'text/vtt' }));
    setSubtitleUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [subtitle]);

  // Full-screen mode: a fixed overlay in the app, plus landscape rotation on Android.
  useEffect(() => {
    if (!immersive) return;
    void setVideoFullscreen(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setImmersive(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      void setVideoFullscreen(false);
    };
  }, [immersive]);

  // If the viewer imports the next episode after the current one ended, start it.
  useEffect(() => {
    if (!ended || !nextUp || !series || autoPlayNext) return;
    const nextDownload = downloads[episodeKey(series.id, nextUp.id)];
    if (isAvailableOffline(nextDownload)) {
      setAutoPlayNext(true);
      setCountdown(3);
    }
  }, [downloads, ended, autoPlayNext, nextUp, series]);

  // Count down, then open the next episode with autoplay.
  useEffect(() => {
    if (!autoPlayNext || !nextUp || !series) return;
    if (countdown <= 0) {
      navigate(`/tv/watch/${series.id}/${nextUp.id}?autoplay=1`);
      return;
    }
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [autoPlayNext, countdown, nextUp, series, navigate]);

  const onLoadedMetadata = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    const durationMs = Number.isFinite(video.duration) ? video.duration * 1000 : 0;
    lastPosition.current = { positionMs: 0, durationMs };
    if (resumeApplied.current) return;
    resumeApplied.current = true;

    const startMs = resumePositionMs(savedProgress?.positionMs ?? 0, durationMs || savedProgress?.durationMs || 0);
    if (startMs > 1500) {
      try {
        video.currentTime = startMs / 1000;
      } catch {
        // Seeking before the file is seekable is best-effort; playback still starts.
      }
      lastPosition.current = { positionMs: startMs, durationMs };
    }

    if (searchParams.get('autoplay') === '1') {
      void video.play().catch(() => undefined);
    }
  };

  const onTimeUpdate = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    const positionMs = video.currentTime * 1000;
    const durationMs = Number.isFinite(video.duration) ? video.duration * 1000 : 0;
    lastPosition.current = { positionMs, durationMs };
    if (endedRef.current || !series || !episode) return;
    const now = Date.now();
    if (now - lastSavedAt.current >= 4000) {
      lastSavedAt.current = now;
      useTv.getState().recordProgress(series.id, episode.id, positionMs, durationMs);
    }
  };

  const onPause = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    const positionMs = video.currentTime * 1000;
    const durationMs = Number.isFinite(video.duration) ? video.duration * 1000 : 0;
    lastPosition.current = { positionMs, durationMs };
    if (endedRef.current || !series || !episode || positionMs <= 0) return;
    useTv.getState().recordProgress(series.id, episode.id, positionMs, durationMs);
  };

  const onEnded = () => {
    if (!series || !episode) return;
    endedRef.current = true;
    const video = videoRef.current;
    const durationMs = video && Number.isFinite(video.duration) ? video.duration * 1000 : 0;
    useTv.getState().recordProgress(series.id, episode.id, durationMs, durationMs, { completed: true });
    setEnded(true);

    const following = nextEpisode(series, episode.id);
    if (!following) return;
    setNextUp(following);
    const followingDownload = useTv.getState().downloads[episodeKey(series.id, following.id)];
    if (isAvailableOffline(followingDownload)) {
      setAutoPlayNext(true);
      setCountdown(4);
    }
  };

  const onError = () => {
    setError(
      builtin
        ? 'This included episode could not be loaded from the site. Check your internet connection and try again, or import an MP4 file you own to watch it offline.'
        : 'This video file could not be played. It may be damaged, incomplete, or not a standard MP4 file. Delete it and import it again.',
    );
  };

  const cancelAutoPlay = () => {
    setAutoPlayNext(false);
    setCountdown(0);
  };

  const onSubtitleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const prepared = prepareSubtitle(file.name, text);
      saveSubtitle(epKey, prepared);
      setSubtitle(prepared);
      setSubtitleError(null);
    } catch (caught) {
      setSubtitleError(caught instanceof Error ? caught.message : 'The subtitle file could not be read.');
    }
  };

  const removeSubtitles = () => {
    removeSubtitle(epKey);
    setSubtitle(null);
    setSubtitleError(null);
  };

  const retryPlayback = () => {
    resumeApplied.current = false;
    setError(null);
  };

  const deleteLocalFile = () => {
    resumeApplied.current = false;
    endedRef.current = false;
    lastPosition.current = null;
    setEnded(false);
    setNextUp(null);
    setAutoPlayNext(false);
    setCountdown(0);
    void removeDownload(epKey);
  };

  if (!series || !episode) {
    return (
      <div className="rounded-3xl border border-line bg-surface/70 px-6 py-14 text-center">
        <h1 className="font-display text-2xl font-bold">Episode not found</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-fog">
          That episode is not in the Greendale TV library. It may belong to a series that is not added yet.
        </p>
        <Link to="/tv" className={`mt-5 ${primaryBtn}`}>
          <ArrowLeft className="h-4 w-4" /> Back to Greendale TV
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/tv" className="inline-flex items-center gap-2 text-sm text-fog transition hover:text-chalk">
          <ArrowLeft className="h-4 w-4" /> Greendale TV
        </Link>
        <span className="text-xs text-fog">
          {series.title} · S{episode.season} E{episode.episode}
        </span>
      </div>

      {/* Video or local-file notice */}
      {!storeReady ? (
        <div className="grid aspect-video w-full place-items-center rounded-3xl border border-line bg-surface/60">
          <span className="inline-flex items-center gap-2 text-sm text-fog">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-300" /> Checking this device…
          </span>
        </div>
      ) : videoSrc && !error ? (
        <div
          className={cn(
            'overflow-hidden border border-line bg-black shadow-2xl shadow-black/50',
            immersive
              ? 'fixed inset-0 z-[120] flex h-dvh w-screen items-center justify-center border-0'
              : 'relative aspect-video w-full rounded-3xl',
          )}
        >
          <video
            key={`${epKey}:${videoSrc}`}
            ref={videoRef}
            src={videoSrc}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full bg-black object-contain"
            onLoadedMetadata={onLoadedMetadata}
            onTimeUpdate={onTimeUpdate}
            onPause={onPause}
            onEnded={onEnded}
            onError={onError}
          >
            {subtitleUrl ? (
              <track
                key={subtitleUrl}
                kind="subtitles"
                src={subtitleUrl}
                srcLang="en"
                label={subtitle?.name ?? 'Subtitles'}
                default
              />
            ) : null}
          </video>
          {immersive ? (
            <button
              type="button"
              onClick={() => setImmersive(false)}
              className="absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-3.5 py-2 text-xs font-medium text-chalk backdrop-blur transition hover:bg-black/90"
              aria-label="Exit full screen"
            >
              <Minimize2 className="h-4 w-4" /> Exit full screen
            </button>
          ) : null}
        </div>
      ) : (
        <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-line">
          <EpisodeArt episode={episode} />
        </div>
      )}

      {/* Missing / not imported / damaged notices */}
      {error ? (
        <div className="rounded-3xl border border-red-400/30 bg-red-500/10 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-200" />
            <div className="min-w-0">
              <p className="font-display text-base font-semibold text-red-50">This video could not be played</p>
              <p className="mt-1 text-sm leading-relaxed text-red-100/80">{error}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={retryPlayback} className={secondaryBtn}>
                  Try again
                </button>
                {builtin ? null : (
                  <button type="button" onClick={deleteLocalFile} className={secondaryBtn}>
                    <Trash2 className="h-3.5 w-3.5" /> Remove file
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void importEpisode(seriesId, episode)}
                  disabled={importing}
                  className={primaryBtn}
                >
                  {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {importing ? 'Importing…' : 'Import MP4 again'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {storeReady && !videoSrc && !error && includedNeedsInternet ? (
        <div className="rounded-3xl border border-amber-300/25 bg-surface/70 p-5 sm:p-6">
          <p className="inline-flex items-center gap-2 font-display text-base font-semibold text-chalk">
            <WifiOff className="h-4 w-4 text-amber-200" /> This included episode needs the internet
          </p>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-fog">
            Season {episode.season}, Episode {episode.episode} is included with Annivie and plays from the site. It is
            not stored on this device, so it cannot play in airplane mode. Import an MP4 file you own to watch it
            offline, or connect to the internet and play it.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void importEpisode(seriesId, episode)}
              disabled={importing}
              className={primaryBtn}
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {importing ? 'Importing…' : 'Import MP4 to watch offline'}
            </button>
          </div>
        </div>
      ) : null}

      {storeReady && !videoSrc && !error && !includedNeedsInternet ? (
        <div className="rounded-3xl border border-line bg-surface/70 p-5 sm:p-6">
          <p className="inline-flex items-center gap-2 font-display text-base font-semibold text-chalk">
            {download?.status === 'missing' ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-200" /> The saved file is missing
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 text-emerald-300" /> Not on this device yet
              </>
            )}
          </p>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-fog">
            {download?.status === 'missing'
              ? 'The file for this episode is no longer in app storage. Import the MP4 again from your device, or delete the entry.'
              : 'Greendale TV does not stream episodes from other services. Import a legally obtained MP4 file from device storage to watch this episode offline. No other source is used.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void importEpisode(seriesId, episode)}
              disabled={importing}
              className={primaryBtn}
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {importing ? 'Importing…' : download?.status === 'missing' ? 'Re-import MP4 file' : 'Import MP4 file'}
            </button>
            {download?.status === 'missing' ? (
              <button type="button" onClick={deleteLocalFile} className={secondaryBtn}>
                <Trash2 className="h-3.5 w-3.5" /> Delete entry
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Episode information */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">
          <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2.5 py-1 text-emerald-200">
            S{episode.season} · E{episode.episode}
          </span>
          {available && !includedNeedsInternet ? (
            <span className="rounded-full border border-emerald-300/25 bg-black/30 px-2.5 py-1 text-emerald-200/90">
              {builtin ? 'Included · plays online' : 'Offline ready'}
            </span>
          ) : available && builtin ? (
            <span className="rounded-full border border-amber-300/30 bg-black/30 px-2.5 py-1 text-amber-200">
              Needs internet
            </span>
          ) : (
            <span className="rounded-full border border-line bg-black/30 px-2.5 py-1 text-fog">Needs local file</span>
          )}
        </div>
        <h1 className="break-words font-display text-2xl font-bold tracking-tight text-chalk sm:text-3xl">
          {episode.title}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-fog">{episode.description}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fog">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {episode.durationMs ? fmtLong(episode.durationMs) : 'Duration not verified'}
          </span>
          {download ? (
            <span className="inline-flex items-center gap-1">
              <HardDrive className="h-3.5 w-3.5" />
              {fmtBytes(download.bytes)} · {download.sourceName ?? 'Local MP4 file'}
            </span>
          ) : null}
          {savedProgress ? <span>Last position: {fmtTime(savedProgress.positionMs)}</span> : null}
        </div>
      </header>

      {/* Playback controls, subtitles and episode navigation */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {previous ? (
            <Link to={`/tv/watch/${series.id}/${previous.id}`} className={secondaryBtn}>
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Link>
          ) : (
            <span className={cn(secondaryBtn, 'pointer-events-none opacity-40')}>
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </span>
          )}
          {next ? (
            <Link to={`/tv/watch/${series.id}/${next.id}`} className={secondaryBtn}>
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className={cn(secondaryBtn, 'pointer-events-none opacity-40')}>
              Next <ChevronRight className="h-3.5 w-3.5" />
            </span>
          )}

          <span className="hidden flex-1 sm:block" />

          {videoSrc ? (
            <button type="button" onClick={() => setImmersive((value) => !value)} className={secondaryBtn}>
              {immersive ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {immersive ? 'Exit full screen' : 'Full screen'}
            </button>
          ) : null}

          <label className={cn(secondaryBtn, 'cursor-pointer')}>
            <Subtitles className="h-3.5 w-3.5" />
            {subtitle ? 'Replace subtitles' : 'Add subtitles (.vtt/.srt)'}
            <input
              type="file"
              accept=".vtt,.srt,text/vtt,application/x-subrip"
              className="sr-only"
              onChange={onSubtitleFile}
            />
          </label>
          {subtitle ? (
            <button type="button" onClick={removeSubtitles} className={secondaryBtn}>
              <X className="h-3.5 w-3.5" /> Remove subtitles
            </button>
          ) : null}

          {available && !builtin ? (
            <button type="button" onClick={deleteLocalFile} className={dangerBtn}>
              <Trash2 className="h-3.5 w-3.5" /> Remove download
            </button>
          ) : null}
        </div>
        {subtitle ? (
          <p className="text-xs text-fog">
            Subtitles: <span className="text-chalk">{subtitle.name}</span> (loaded from this device)
          </p>
        ) : (
          <p className="text-xs text-fog/80">
            Subtitles are optional. Add a .vtt or .srt file from this device; nothing is fetched online.
          </p>
        )}
        {subtitleError ? <p className="text-xs text-amber-200">{subtitleError}</p> : null}
      </div>

      {/* Up next / end of series */}
      {nextUp ? (
        <section className="rounded-3xl border border-emerald-300/25 bg-emerald-400/5 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative mx-auto aspect-video w-full max-w-[200px] shrink-0 overflow-hidden rounded-xl sm:mx-0">
              <EpisodeArt episode={nextUp} compact />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-200/80">
                {autoPlayNext ? `Playing next in ${countdown}s` : 'Up next'}
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-chalk">
                S{nextUp.season} E{nextUp.episode} · {nextUp.title}
              </h2>
              {autoPlayNext ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={cancelAutoPlay} className={secondaryBtn}>
                    Cancel
                  </button>
                  <Link to={`/tv/watch/${series.id}/${nextUp.id}?autoplay=1`} className={secondaryBtn}>
                    Play now
                  </Link>
                </div>
              ) : (
                <>
                  <p className="mt-1 text-sm leading-relaxed text-fog">
                    The next episode is not on this device yet. Import its MP4 file to keep watching offline.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void importEpisode(series.id, nextUp)}
                      disabled={Boolean(importingKey)}
                      className={primaryBtn}
                    >
                      {importingNext ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      {importingNext ? 'Importing…' : 'Import next episode'}
                    </button>
                    <Link to={`/tv/watch/${series.id}/${nextUp.id}`} className={secondaryBtn}>
                      Open episode
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {ended && !nextUp ? (
        <section className="rounded-3xl border border-line bg-surface/70 p-6 text-center">
          <p className="font-display text-lg font-semibold text-chalk">You reached the end of {series.title}.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-fog">
            That was the last episode in this library. Your progress is saved, so you can watch any episode again
            whenever you like.
          </p>
          <Link to="/tv" className={`mt-4 ${secondaryBtn}`}>
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Greendale TV
          </Link>
        </section>
      ) : null}
    </div>
  );
}
