# Annivie — Greendale TV

A separate, offline-first TV library app for the TV series *Community*. It is a
standalone app and does not use or change the Anniefy music app.

## What it does

- **Greendale TV hub**: featured Community banner, Continue Watching, Offline
  Downloads section, season selector (seasons 1–6) and episode cards.
- **Complete catalogue**: all 110 Community episodes in broadcast order.
  Durations and thumbnails were not verified, so they are shown as unverified.
  There are no streaming URLs.
- **Playable episodes**: Season 1, Episodes 1–4 are bundled as MP4 files in
  `public/videos/` and play from the site while you are online. They are
  labelled **Online** when online and **Needs internet** when offline, because
  they are not stored on the device. Every other episode, and any included one
  you import, plays from an MP4 on the device with no internet connection.
- **Offline video**: import an MP4 you own from device storage. On the web the
  file is kept in IndexedDB (`annivie-tv`); on Android the `OfflineVideo` plugin
  (see `android-plugin/OfflineVideoPlugin.java`) copies it into app-private
  storage. Playback needs no internet.
- **Playback**: saves the position (in IndexedDB), resumes where you stopped,
  auto-plays the next imported episode, supports optional local `.vtt`/`.srt`
  subtitles and a full-screen mode, and reports missing or damaged files
  clearly.
- **Downloads**: file size, storage used, available/missing status, re-import and
  delete.

Nothing here downloads from streaming services, bypasses subscriptions or copies
protected video. Episodes without a bundled or imported file are never shown as
playable. The bundled episode details (file path and size) live in
`src/tv/community.ts`; the files themselves are `public/videos/community-s01e01.mp4`
to `public/videos/community-s01e04.mp4`.

The four bundled MP4s are stored in Git (each is about 83–87 MB, below GitHub's
100 MB file limit). They are standard H.264 Main 960×540 video with AAC-LC
stereo audio and the index at the start of the file, so they play in Chrome,
Firefox, Safari, Edge and on Android and iOS. The original 720p source files are
kept locally in `originals/`, which is in `.gitignore`. To make new episode
files in the same format, run:

```bash
python scripts/encode_videos.py public/videos/community-s01e05.mp4 out.mp4
```

It needs `pip install imageio-ffmpeg`.

## Offline use and install

After the first visit, the service worker (`dist/sw.js`, generated at build
from `sw-template.js`) caches the whole app shell: HTML, JS, CSS, icons and the
self-hosted Sora/Inter fonts. The app then opens and plays imported videos with
no internet connection. No external URLs are loaded at runtime.

What is stored, and where:

- **App shell** (HTML, JS, CSS, fonts, icons, manifest): service worker cache.
  This is what lets the app open in airplane mode.
- **Catalogue and metadata**: all 110 episodes and their descriptions are part
  of the precached JavaScript bundle, so browsing and navigation work offline.
- **Artwork**: drawn by CSS. No thumbnail is fetched from the network.
- **Imported MP4 files**: IndexedDB (`anniefy-tv`, store `videos`).
- **Viewing progress**: IndexedDB (`annivie-tv-meta`, store `progress`), with a
  localStorage copy as a fallback.

The app asks for persistent storage (`navigator.storage.persist()`) at start so
the browser keeps the videos and progress. The Downloads page shows whether
persistent storage is on, how much space the site uses, and lets you delete
imported files to free space.

Remote video is never shown as playable offline. Only files on the device (the
bundled MP4s in `public/videos/` when the site serves them, and MP4s you import)
can play without a connection.

The web manifest and PNG icons let the browser install Annivie as a standalone
app. Chromium browsers show an **Install app** button in the header when the app
can be installed. On iOS use Share → Add to Home Screen.

## Deploy to Vercel

Import the repository on Vercel, or run `npx vercel --prod`. The included
`vercel.json` sets the Vite build, serves `dist/`, rewrites every route to
`index.html` for deep links, and keeps `sw.js` uncached so updates arrive.

Regenerate the PNG icons from `scripts/make_icons.py` (needs Pillow) if you
change the logo.

## Run

```bash
npm install
npm run dev       # http://localhost:5173/tv
npm run build     # type check + production build into dist/
npm test          # progress, navigation, persistence and offline tests
npm run preview
```

## Layout

```
src/
  App.tsx              header, routes, toast
  pages/tv/            TvHome, TvDownloads, TvWatch
  components/          EpisodeArt, download badge, section header
  store/               TV store and toast
  tv/
    community.ts       all 110 episodes
    catalog.ts         series registry and bundled video URLs
    library.ts         bundled episodes merged with imported MP4 files
    progress.ts        viewing progress and episode navigation
    offline.ts         IndexedDB / Android storage for imported MP4 files
    subtitles.ts       local sidecar subtitles
tests/                 vitest suites
android-plugin/        OfflineVideoPlugin.java for the Android app
scripts/               icon generator (make_icons.py)
sw-template.js         source for the generated offline service worker
vercel.json            Vercel build, rewrites and headers
```
