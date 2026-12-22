import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HardDrive,
  Info,
  Loader2,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { EpisodeArt } from '../../components/tv';
import { useOnline } from '../../lib/online';
import { fmtBytes, relTime } from '../../lib/format';
import { episodeCount, getEpisode, getSeries, TV_SERIES } from '../../tv/catalog';
import { isAvailableOffline, type TvDownload } from '../../tv/offline';
import { storageInfo, type StorageInfo } from '../../tv/persist';
import type { TvEpisode } from '../../tv/types';
import { useTv } from '../../store/tv';

const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-4 py-2 text-sm font-semibold text-ink shadow-lg shadow-emerald-950/30 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60';
const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-chalk transition hover:border-emerald-300/40 hover:bg-raised disabled:cursor-wait disabled:opacity-60';
const dangerBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-200 transition hover:border-red-300/50 hover:bg-red-500/20 disabled:cursor-wait disabled:opacity-60';

function episodeFor(download: TvDownload): TvEpisode | null {
  const series = getSeries(download.seriesId);
  if (series) return getEpisode(series, download.episodeId);
  return {
    id: download.episodeId,
    season: download.season,
    episode: download.episode,
    title: download.title,
    description: '',
    durationMs: null,
    thumbnail: null,
  };
}

export function TvDownloadsPage() {
  const ready = useTv((state) => state.ready);
  const downloads = useTv((state) => state.downloads);
  const importing = useTv((state) => state.importing);
  const init = useTv((state) => state.init);
  const importEpisode = useTv((state) => state.importEpisode);
  const removeDownload = useTv((state) => state.removeDownload);
  const clearDownloads = useTv((state) => state.clearDownloads);

  useEffect(() => {
    void init();
  }, [init]);

  const online = useOnline();
  const list = useMemo(
    () => Object.values(downloads).sort((a, b) => b.importedAt - a.importedAt),
    [downloads],
  );
  const readyList = list.filter(isAvailableOffline);
  // Included episodes are served by the site and need internet to play.
  const playableList = readyList.filter((entry) => !entry.builtin || online);
  const missingList = list.filter((entry) => entry.status === 'missing');
  const importedList = list.filter((entry) => !entry.builtin);
  // Bundled episodes ship with the site, so only imported files use device storage.
  const totalBytes = readyList.filter((entry) => !entry.builtin).reduce((sum, entry) => sum + entry.bytes, 0);
  const totalEpisodes = TV_SERIES.reduce((sum, series) => sum + episodeCount(series), 0);

  const [storage, setStorage] = useState<StorageInfo | null>(null);

  useEffect(() => {
    let alive = true;
    void storageInfo().then((info) => {
      if (alive) setStorage(info);
    });
    return () => {
      alive = false;
    };
  }, [downloads, ready]);

  const persistLabel =
    storage?.persisted === 'persisted'
      ? 'On — this device keeps the videos and progress'
      : storage?.persisted === 'not-persisted'
        ? 'Off — the browser may clear data when space is low'
        : 'Not supported by this browser';

  const onClear = () => {
    if (typeof window !== 'undefined' && !window.confirm('Delete every offline episode from this device?')) return;
    void clearDownloads();
  };

  return (
    <div className="space-y-8">
      <Link to="/tv" className="inline-flex items-center gap-2 text-sm text-fog transition hover:text-chalk">
        <ArrowLeft className="h-4 w-4" /> Greendale TV
      </Link>

      <section className="relative overflow-hidden rounded-[2rem] border border-emerald-400/20 bg-ink-2 p-6 shadow-2xl shadow-emerald-950/30 sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgba(52,211,153,0.25),transparent_55%),radial-gradient(ellipse_at_10%_100%,rgba(251,191,36,0.16),transparent_55%)]" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-200">
            <HardDrive className="h-3.5 w-3.5" /> Offline library
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Downloads</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fog">
            Episodes ready to play: the episodes included with Annivie and MP4 files you imported from your own storage.
            Annivie never downloads from streaming services, bypasses subscriptions or copies protected video.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="font-display text-2xl font-bold tracking-tight text-chalk">{playableList.length}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-fog">Ready to play</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="font-display text-2xl font-bold tracking-tight text-chalk">{fmtBytes(totalBytes)}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-fog">Storage used by imported files</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
              <p className="font-display text-2xl font-bold tracking-tight text-chalk">
                {playableList.length} / {totalEpisodes}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-fog">Episodes ready to play</p>
            </div>
          </div>
        </div>
      </section>

      {!ready ? (
        <div className="flex items-center gap-3 rounded-3xl border border-line bg-surface/70 p-6 text-sm text-fog">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-300" /> Checking the episodes stored on this device…
        </div>
      ) : list.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-line bg-surface/50 px-6 py-14 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
            <HardDrive className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold">No episodes ready yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-fog">
            Open an episode in Greendale TV and choose <span className="font-medium text-chalk">Import MP4</span>. The file is
            copied into app storage and appears here. You can then play it with no internet connection.
          </p>
          <Link to="/tv" className={`mt-5 ${primaryBtn}`}>
            Browse episodes
          </Link>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Episodes ready to play</h2>
              <p className="mt-1 text-sm text-fog">
                {playableList.length} ready to play
                {missingList.length > 0 ? ` · ${missingList.length} missing a file` : ''} ·{' '}
                {totalEpisodes - playableList.length} episodes need an MP4 file
              </p>
            </div>
            {importedList.length > 0 ? (
              <button
                type="button"
                onClick={onClear}
                className={dangerBtn}
                aria-label="Delete imported MP4 episodes"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete imported files
              </button>
            ) : null}
          </div>

          <ul className="space-y-3">
            {list.map((download) => {
              const episode = episodeFor(download);
              const series = getSeries(download.seriesId);
              const available = isAvailableOffline(download);
              const playable = available && (!download.builtin || online);
              const missing = download.status === 'missing';
              const busy = importing === download.episodeKey;
              return (
                <li
                  key={download.episodeKey}
                  className="flex flex-col gap-4 rounded-3xl border border-line bg-surface/80 p-4 transition hover:border-emerald-300/25 sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/tv/watch/${download.seriesId}/${download.episodeId}`}
                    className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl sm:w-56"
                    aria-label={`Open S${download.season} E${download.episode}: ${download.title}`}
                  >
                    {episode ? <EpisodeArt episode={episode} compact /> : null}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                      {series?.title ?? download.seriesId} · S{download.season} E{download.episode}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-chalk">{download.title}</h3>
                    {available ? (
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fog">
                        {playable ? (
                          <span className="inline-flex items-center gap-1 text-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                            {download.builtin ? 'Included · plays online' : 'Available offline'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-200">
                            <AlertTriangle className="h-3.5 w-3.5" /> Needs internet
                          </span>
                        )}
                        <span>· {fmtBytes(download.bytes)}</span>
                        <span>· {download.sourceName ?? 'Local MP4 file'}</span>
                        {download.builtin ? (
                          <span>· Included with Annivie</span>
                        ) : (
                          <span>· Added {relTime(download.importedAt)}</span>
                        )}
                      </p>
                    ) : (
                      <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-amber-200/90">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        The file is no longer on this device. Import the episode again, or delete this entry. Stored size was{' '}
                        {fmtBytes(download.bytes)}.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {playable ? (
                      <Link to={`/tv/watch/${download.seriesId}/${download.episodeId}`} className={primaryBtn}>
                        <Play className="h-4 w-4 fill-ink" /> Play
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (episode) void importEpisode(download.seriesId, episode);
                        }}
                        disabled={Boolean(importing) || !episode}
                        className={primaryBtn}
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                        {busy ? 'Importing…' : missing ? 'Re-import MP4' : 'Import MP4'}
                      </button>
                    )}
                    {download.builtin ? null : (
                      <button
                        type="button"
                        onClick={() => void removeDownload(download.episodeKey)}
                        disabled={busy}
                        className={dangerBtn}
                        aria-label={`Delete ${download.title} from this device`}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="flex items-start gap-2 text-xs leading-relaxed text-fog/80">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/80" />
            Deleting a download removes only the local video file. Your viewing progress is kept, so a re-imported episode
            resumes where you stopped.
          </p>
        </section>
      )}

      <section className="rounded-3xl border border-line bg-surface/70 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <HardDrive className="h-4 w-4 text-emerald-300" /> Storage on this device
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-fog">
          Imported videos use {fmtBytes(totalBytes)}. Text, artwork and app code are cached in a few megabytes so the
          catalogue and navigation open with no internet. Delete imported files above to free space.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-fog">Browser storage</p>
            <p className="mt-1 text-sm text-chalk">
              {storage && storage.usage !== null && storage.quota !== null
                ? `${fmtBytes(storage.usage)} used of ${fmtBytes(storage.quota)} available`
                : 'Not reported by this browser'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-fog">Persistent storage</p>
            <p className="mt-1 text-sm text-chalk">{storage ? persistLabel : 'Checking…'}</p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {TV_SERIES.map((series) => (
          <Link
            key={series.id}
            to="/tv"
            className={secondaryBtn}
            aria-label={`Open ${series.title} in Greendale TV`}
          >
            {series.title} · {episodeCount(series)} episodes
          </Link>
        ))}
      </div>
    </div>
  );
}
