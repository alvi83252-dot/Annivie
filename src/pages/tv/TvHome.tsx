import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Download,
  HardDrive,
  Info,
  Loader2,
  Play,
  Tv,
  Upload,
} from 'lucide-react';
import { SectionHeader } from '../../components/ui';
import { DownloadStatusBadge, EpisodeArt } from '../../components/tv';
import { useOnline } from '../../lib/online';
import { fmtBytes, fmtLong, fmtTime } from '../../lib/format';
import { episodeCount, getEpisode, lookupEpisode, TV_SERIES } from '../../tv/catalog';
import { continueWatching, episodeKey, orderedEpisodes, progressPercent } from '../../tv/progress';
import { isAvailableOffline, type TvDownload } from '../../tv/offline';
import type { TvEpisode, TvProgress, TvSeries } from '../../tv/types';
import { useTv } from '../../store/tv';

const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-5 py-2.5 text-sm font-semibold text-ink shadow-lg shadow-emerald-950/40 transition hover:brightness-110 active:scale-[0.98]';
const ghostBtn =
  'inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-chalk backdrop-blur transition hover:border-emerald-300/40 hover:bg-white/10';
const cardBtn =
  'inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-400/20 disabled:cursor-wait disabled:opacity-60';

export function TvHomePage() {
  const ready = useTv((state) => state.ready);
  const downloads = useTv((state) => state.downloads);
  const progress = useTv((state) => state.progress);
  const importing = useTv((state) => state.importing);
  const init = useTv((state) => state.init);
  const importEpisode = useTv((state) => state.importEpisode);

  const [seriesId, setSeriesId] = useState(TV_SERIES[0].id);
  const [seasonNumber, setSeasonNumber] = useState(1);
  const [pickedEpisodeId, setPickedEpisodeId] = useState<string | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  const series = TV_SERIES.find((entry) => entry.id === seriesId) ?? TV_SERIES[0];
  const season = series.seasons.find((entry) => entry.number === seasonNumber) ?? series.seasons[0];
  const allEpisodes = useMemo(() => orderedEpisodes(series), [series]);
  const totalEpisodes = episodeCount(series);

  const downloadList = useMemo(
    () => Object.values(downloads).sort((a, b) => b.importedAt - a.importedAt),
    [downloads],
  );
  const online = useOnline();
  const readyDownloads = downloadList.filter(isAvailableOffline);
  // Included episodes come from the site, so they are only playable while online.
  const isPlayableNow = (entry: TvDownload | undefined) =>
    Boolean(entry && isAvailableOffline(entry) && (!entry.builtin || online));
  const playableCount = readyDownloads.filter((entry) => isPlayableNow(entry)).length;
  const localReadyCount = readyDownloads.filter((entry) => !entry.builtin).length;
  const missingCount = downloadList.filter((entry) => entry.status === 'missing').length;
  const offlineBytes = readyDownloads.filter((entry) => !entry.builtin).reduce((sum, entry) => sum + entry.bytes, 0);

  const continueItems = useMemo(
    () =>
      continueWatching(progress)
        .map((entry) => ({ entry, lookup: lookupEpisode(episodeKey(entry.seriesId, entry.episodeId)) }))
        .filter((item): item is { entry: TvProgress; lookup: NonNullable<typeof item.lookup> } => Boolean(item.lookup)),
    [progress],
  );

  const seriesInProgress = continueWatching(progress).find((entry) => entry.seriesId === series.id);
  const resumeEpisode = seriesInProgress ? getEpisode(series, seriesInProgress.episodeId) : null;
  const targetEpisode = resumeEpisode ?? allEpisodes[0];
  const pickedEpisode =
    (pickedEpisodeId ? getEpisode(series, pickedEpisodeId) : null) ?? targetEpisode;

  const selectSeries = (id: string) => {
    setSeriesId(id);
    setSeasonNumber(1);
    setPickedEpisodeId(null);
  };

  const pickSeason = (number: number) => {
    setSeasonNumber(number);
    const nextSeason = series.seasons.find((entry) => entry.number === number);
    setPickedEpisodeId(nextSeason?.episodes[0]?.id ?? null);
  };

  const pickEpisode = (id: string) => {
    setPickedEpisodeId(id);
    const chosen = getEpisode(series, id);
    if (chosen) setSeasonNumber(chosen.season);
  };

  return (
    <div className="space-y-10">
      {/* Featured series banner */}
      <section className="relative overflow-hidden rounded-[2rem] border border-emerald-400/20 bg-ink-2 shadow-2xl shadow-emerald-950/40">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_18%,rgba(52,211,153,0.3),transparent_55%),radial-gradient(ellipse_at_15%_95%,rgba(251,191,36,0.2),transparent_55%)]" />
        <div className="pointer-events-none absolute -right-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full border border-emerald-300/15" />
        <div className="pointer-events-none absolute -right-8 top-1/2 h-[26rem] w-[26rem] -translate-y-1/2 rounded-full border border-emerald-300/10" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 18px)' }} />

        <div className="relative grid gap-6 p-5 sm:gap-8 sm:p-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end lg:p-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-200">
              <Tv className="h-3.5 w-3.5" /> Greendale TV
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-chalk sm:text-6xl lg:text-7xl">
              {series.title}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-fog sm:text-base">
              <span className="font-medium text-chalk">{series.tagline}</span> {series.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-fog">
              <span className="rounded-full border border-line bg-black/30 px-3 py-1">{series.seasons.length} seasons</span>
              <span className="rounded-full border border-line bg-black/30 px-3 py-1">{totalEpisodes} episodes</span>
              <span className="rounded-full border border-line bg-black/30 px-3 py-1">{series.years}</span>
            </div>

            {pickedEpisode ? (
              <div className="mt-7 rounded-2xl border border-white/10 bg-black/35 p-3 backdrop-blur sm:p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200/80">
                  Choose what to watch
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-end lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]">
                  <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-fog">
                    Season
                    <select
                      aria-label="Season"
                      value={season.number}
                      onChange={(event) => pickSeason(Number(event.target.value))}
                      className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-chalk outline-none transition focus:border-emerald-300/60 sm:py-2"
                    >
                      {series.seasons.map((entry) => (
                        <option key={entry.number} value={entry.number}>
                          Season {entry.number} ({entry.episodes.length} episodes)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium uppercase tracking-wider text-fog">
                    Episode
                    <select
                      aria-label="Episode"
                      value={pickedEpisode.id}
                      onChange={(event) => pickEpisode(event.target.value)}
                      className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-chalk outline-none transition focus:border-emerald-300/60 sm:py-2"
                    >
                      {season.episodes.map((entry) => {
                        const readyToPlay = isPlayableNow(downloads[episodeKey(series.id, entry.id)]);
                        return (
                          <option key={entry.id} value={entry.id}>
                            E{entry.episode} · {entry.title}
                            {readyToPlay ? ' · Ready' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <Link
                    to={`/tv/watch/${series.id}/${pickedEpisode.id}`}
                    className={`${primaryBtn} w-full min-[480px]:col-span-2 lg:col-span-1 lg:w-auto`}
                  >
                    <Play className="h-4 w-4 fill-ink" />
                    Watch S{pickedEpisode.season} E{pickedEpisode.episode}
                  </Link>
                </div>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
              {resumeEpisode ? (
                <Link to={`/tv/watch/${series.id}/${resumeEpisode.id}`} className={ghostBtn}>
                  <Play className="h-3.5 w-3.5" />
                  Resume S{resumeEpisode.season} E{resumeEpisode.episode}
                </Link>
              ) : null}
              <a href="#episodes" className={ghostBtn}>
                Browse episodes <ArrowRight className="h-4 w-4" />
              </a>
              <Link to="/tv/downloads" className={ghostBtn}>
                <HardDrive className="h-4 w-4" /> Downloads
              </Link>
            </div>

            <p className="mt-5 flex max-w-xl items-start gap-2 text-[11px] leading-relaxed text-fog/80">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/80" />
              Four episodes are included: Season 1, Episodes 1 to 4. They play from the site while you are online, and
              need internet to start. Every other episode, and any included episode you want offline, plays from an MP4
              you import from your own device. Nothing is fetched from streaming services, and episodes without a local
              file stay unplayable offline and are labelled that way.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Seasons', value: String(series.seasons.length) },
              { label: 'Episodes', value: String(totalEpisodes) },
              { label: 'Ready to play', value: String(playableCount) },
              { label: 'In progress', value: String(continueItems.length) },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur">
                <p className="font-display text-2xl font-bold tracking-tight text-chalk sm:text-3xl">{stat.value}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-fog">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Continue Watching */}
      <section>
        <SectionHeader
          title="Continue Watching"
          subtitle="Your place is saved on this device. Pick up any episode you started."
        />
        {continueItems.length > 0 ? (
          <div className="scrollbar-none -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
            {continueItems.map(({ entry, lookup }) => {
              const { series: itemSeries, episode } = lookup;
              const percent = progressPercent(entry);
              return (
                <Link
                  key={episodeKey(itemSeries.id, episode.id)}
                  to={`/tv/watch/${itemSeries.id}/${episode.id}`}
                  className="group w-64 shrink-0 snap-start sm:w-72"
                >
                  <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-raised transition group-hover:border-emerald-300/45">
                    <EpisodeArt episode={episode} />
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-400 to-amber-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-chalk text-ink shadow-xl">
                        <Play className="h-5 w-5 fill-ink" />
                      </span>
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    {itemSeries.title} · S{episode.season} E{episode.episode}
                  </p>
                  <p className="truncate text-sm font-semibold text-chalk">{episode.title}</p>
                  <p className="mt-0.5 text-xs text-fog">
                    {entry.durationMs > 0 ? `${Math.round(percent)}% watched · ` : ''}
                    Resume at {fmtTime(entry.positionMs)}
                  </p>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-dashed border-line bg-surface/50 p-4 text-sm text-fog">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300/80" />
            Nothing in progress yet. Import an episode below and start watching. Your position is saved automatically and
            the next episode plays when you finish.
          </div>
        )}
      </section>

      {/* Ready to watch: included episodes and imported files */}
      <section>
        <SectionHeader
          title="Ready to Watch"
          subtitle={
            ready
              ? `${playableCount} ready to play · ${localReadyCount} stored on this device for offline use (${fmtBytes(offlineBytes)})`
              : 'Checking the episodes stored on this device…'
          }
          action={
            <Link
              to="/tv/downloads"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-chalk transition hover:border-emerald-300/40 hover:text-emerald-100"
            >
              Manage downloads <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {readyDownloads.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {readyDownloads.slice(0, 6).map((download) => {
              const itemSeries = TV_SERIES.find((entry) => entry.id === download.seriesId);
              const episode = itemSeries ? getEpisode(itemSeries, download.episodeId) : null;
              if (!episode) return null;
              return (
                <Link
                  key={download.episodeKey}
                  to={`/tv/watch/${download.seriesId}/${download.episodeId}`}
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface/80 p-3 transition hover:border-emerald-300/40 hover:bg-surface"
                >
                  <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-xl sm:w-32">
                    <EpisodeArt episode={episode} compact />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                      S{download.season} E{download.episode}
                    </p>
                    <p className="truncate text-sm font-semibold text-chalk">{download.title}</p>
                    <p className="mt-0.5 text-[11px] text-fog">
                      {fmtBytes(download.bytes)} ·{' '}
                      {download.builtin
                        ? online
                          ? 'Included · plays online'
                          : 'Included · needs internet'
                        : 'Plays offline'}
                    </p>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-chalk text-ink transition group-hover:scale-105">
                    <Play className="h-4 w-4 fill-ink" />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-line bg-surface/50 p-5 sm:flex-row sm:items-center">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
              <HardDrive className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-chalk">No extra episodes on this device yet</p>
              <p className="mt-1 text-sm text-fog">
                Import an MP4 file you own for any episode that is not included. It is copied into app storage and plays
                with no internet connection.
              </p>
            </div>
            <a href="#episodes" className={ghostBtn}>
              <Download className="h-4 w-4" /> Choose an episode
            </a>
          </div>
        )}

        {missingCount > 0 ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-amber-200/90">
            <Info className="h-3.5 w-3.5" />
            {missingCount} saved {missingCount === 1 ? 'entry is' : 'entries are'} missing a file on this device.{' '}
            <Link to="/tv/downloads" className="underline decoration-amber-200/40 underline-offset-2 hover:text-amber-100">
              Review downloads
            </Link>
          </p>
        ) : null}
      </section>

      {/* Episode catalogue */}
      <section id="episodes" className="scroll-mt-24 space-y-5">
        <SectionHeader
          title={TV_SERIES.length > 1 ? 'TV library' : `${series.title} episodes`}
          subtitle={`${totalEpisodes} episodes in broadcast order across ${series.seasons.length} seasons. Descriptions, episode numbers and titles are shown for every episode.`}
        />

        {TV_SERIES.length > 1 ? (
          <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
            {TV_SERIES.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectSeries(entry.id)}
                className={
                  entry.id === series.id
                    ? 'shrink-0 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-4 py-1.5 text-xs font-semibold text-ink'
                    : 'shrink-0 rounded-full border border-line px-4 py-1.5 text-xs text-fog transition hover:text-chalk'
                }
              >
                {entry.title}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div
            className="scrollbar-none flex max-w-full min-w-0 flex-1 gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Season selector"
          >
            {series.seasons.map((entry) => {
              const active = entry.number === season.number;
              return (
                <button
                  key={entry.number}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => pickSeason(entry.number)}
                  className={
                    active
                      ? 'shrink-0 rounded-full bg-chalk px-4 py-2.5 text-xs font-semibold text-ink shadow-lg shadow-black/30 transition sm:py-2'
                      : 'shrink-0 rounded-full border border-line bg-surface/60 px-4 py-2.5 text-xs text-fog transition hover:border-emerald-300/35 hover:text-chalk sm:py-2'
                  }
                >
                  Season {entry.number}
                  <span className="ml-1.5 opacity-60">{entry.episodes.length}</span>
                </button>
              );
            })}
          </div>
          <p className="shrink-0 text-xs text-fog">
            Season {season.number} · {season.episodes.length} episodes
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {season.episodes.map((episode) => (
            <EpisodeCard
              key={episode.id}
              series={series}
              episode={episode}
              download={downloads[episodeKey(series.id, episode.id)]}
              progress={progress[episodeKey(series.id, episode.id)]}
              importing={importing === episodeKey(series.id, episode.id)}
              online={online}
              onImport={() => void importEpisode(series.id, episode)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function EpisodeCard({
  series,
  episode,
  download,
  progress,
  importing,
  online,
  onImport,
}: {
  series: TvSeries;
  episode: TvEpisode;
  download?: TvDownload;
  progress?: TvProgress;
  importing: boolean;
  online: boolean;
  onImport: () => void;
}) {
  const available = Boolean(download && isAvailableOffline(download));
  const builtin = Boolean(download?.builtin);
  // An included episode streams from the site, so offline it is not playable.
  const ready = available && (!builtin || online);
  const missing = download?.status === 'missing';
  const percent = progressPercent(progress);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface/80 transition hover:border-emerald-300/35 hover:bg-surface">
      <Link
        to={`/tv/watch/${series.id}/${episode.id}`}
        aria-label={`Open S${episode.season} E${episode.episode}: ${episode.title}`}
        className="relative block aspect-video overflow-hidden bg-raised"
      >
        <EpisodeArt episode={episode} />
        <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-chalk backdrop-blur">
          S{episode.season} · E{episode.episode}
        </span>
        <span className="absolute right-3 top-3">
          <DownloadStatusBadge download={download} importing={importing} />
        </span>
        {percent > 0 ? (
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
            <div className="h-full bg-gradient-to-r from-emerald-400 to-amber-300" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
        <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition group-hover:opacity-100">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-chalk text-ink shadow-xl">
            <Play className="h-5 w-5 fill-ink" />
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-semibold leading-snug text-chalk">{episode.title}</h3>
        <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-fog">{episode.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fog/80">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {episode.durationMs ? fmtLong(episode.durationMs) : 'Duration not verified'}
          </span>
          {ready ? (
            <span>
              {fmtBytes(download?.bytes ?? 0)} {builtin ? 'included' : 'on device'}
            </span>
          ) : null}
          {missing ? <span className="text-amber-200/90">File missing · re-import needed</span> : null}
          {available && !ready ? <span className="text-amber-200/90">Included · needs internet</span> : null}
          {progress ? <span>Saved at {fmtTime(progress.positionMs)}</span> : null}
        </div>

        <div className="mt-4 flex items-center gap-2">
          {ready ? (
            <Link
              to={`/tv/watch/${series.id}/${episode.id}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-4 py-2 text-sm font-semibold text-ink shadow-lg shadow-emerald-950/30 transition hover:brightness-110"
            >
              <Play className="h-4 w-4 fill-ink" /> {builtin ? 'Play now' : 'Play offline'}
            </Link>
          ) : (
            <button type="button" onClick={onImport} disabled={importing} className={cardBtn}>
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {importing ? 'Importing…' : missing ? 'Re-import MP4' : 'Import MP4'}
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-fog/70">
          {ready
            ? builtin
              ? 'Included with Annivie. Plays from the site while you are online.'
              : 'Stored on this device. Plays with no internet connection.'
            : available && builtin
              ? 'Included with Annivie, but it needs internet. Import your own MP4 copy to watch offline.'
              : 'Opens your device file picker for an MP4 file you already own.'}
        </p>
      </div>
    </article>
  );
}
