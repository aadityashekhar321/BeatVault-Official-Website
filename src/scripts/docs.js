import { animateSwap } from './main.js';

const LAYER_DATA = {
  core: {
    pill: 'core',
    title: 'Core Ingest & Transcoding Pipeline',
    runtime: 'Python 3.11 • Shared Desktop & Mobile',
    modules: 'platform_service.py, spotify_service.py, downloader.py, lyrics_service.py, duplicate_detector.py',
    bridge: 'AppAPI / AndroidAppAPI',
    output: 'MP3 (128/192/320k CBR) / FLAC + .lrc',
    desc: 'Handles keyless Spotify embed parsing, YouTube/YouTube Music, Apple Music, SoundCloud extraction, ThreadPoolExecutor downloads with pause/resume/cancel events, fuzzy folder duplicate checks, and ID3v2.3 + LRCLIB tagging.',
  },
  desktop: {
    pill: 'desktop',
    title: 'Desktop Shell & Windows Workstation',
    runtime: 'PyWebView 5 + Edge WebView2 + static-ffmpeg',
    modules: 'main.py, api.py, tray_and_media_service.py, updater.py, gui/index.html',
    bridge: 'pywebview.api (IPC) / --browser HTTP',
    output: 'BeatVault-Setup.exe & BeatVault.exe (x64)',
    desc: 'Launches an isolated WebView2 window with %APPDATA%/BeatVault settings persistence, native Windows folder picker, pystray system tray controls, global media key hooks, and GitHub Release v* update checks.',
  },
  android: {
    pill: 'android',
    title: 'Native Android Kotlin + Chaquopy Bridge',
    runtime: 'JDK 17 • SDK 35 • Chaquopy 3.11 • ffmpeg-kit-audio:8.1.9',
    modules: 'MainActivity.kt, MediaPlaybackService.kt, StorageHelper.kt, mobile_server_bridge.py, android_api.py',
    bridge: '127.0.0.1 HTTP 206 Range + JavascriptInterface',
    output: 'BeatVault-v1.7.1-android-debug.apk (android-v*)',
    desc: 'Runs the Python engine in-process via Chaquopy over a local HTTP/206 byte-range loopback server with Storage Access Framework (SAF) custom phone folders, background notification media controls, and Play-Protect-safe update alerts that hand off APK downloads to your browser.',
  },
};

const API_ENDPOINTS = {
  health: {
    method: 'GET /api/health',
    json: `{
  "ok": true,
  "version": "1.7.1",
  "port": 18765
}`,
    m1: 'BeatVaultMobileServer',
    m2: '200 OK • Loopback Health',
    m3: '127.0.0.1 Local Only',
  },
  playlist: {
    method: 'POST /api/load_playlist',
    json: `{
  "success": true,
  "platform_name": "Spotify Embed",
  "title": "Midnight Audiophile Sessions",
  "tracks": [
    {
      "title": "Midnight Telemetry",
      "artist": "Kaelen Vance",
      "album": "Signal Horizon",
      "duration_sec": 222
    }
  ]
}`,
    m1: 'PlatformService.load_playlist()',
    m2: '200 OK • Keyless Parser',
    m3: 'Desktop & Android',
  },
  download: {
    method: 'POST /api/start_download',
    json: `{
  "tracks": [{ "title": "Midnight Telemetry", "artist": "Kaelen Vance" }],
  "folder": "C:\\\\Users\\\\<you>\\\\Music\\\\BeatVault Downloads",
  "quality": "192",
  "concurrency": 2,
  "embed_lyrics": true,
  "save_lrc_file": true
}`,
    m1: 'DownloadWorker (ThreadPool)',
    m2: 'Progress Events via IPC / /api/poll_events',
    m3: '128k / 192k Rec. / 320k / FLAC',
  },
  stream: {
    method: 'GET /api/stream?path=...',
    json: `HTTP/1.1 206 Partial Content
Content-Type: audio/mpeg
Accept-Ranges: bytes
Content-Range: bytes 0-65535/4512890
Content-Length: 65536`,
    m1: '_serve_audio_stream()',
    m2: '206 Partial Content (64 KB chunks)',
    m3: 'SAF & Local Vault Scrubbing',
  },
};

document.addEventListener('DOMContentLoaded', () => {
  // 1. Architecture Stack Layer Tabs
  const layerTabs = document.querySelectorAll('.layer-tab');
  const layerTitle = document.getElementById('layer-title');
  const layerRuntime = document.getElementById('layer-runtime');
  const layerModules = document.getElementById('layer-modules');
  const layerBridge = document.getElementById('layer-bridge');
  const layerOutput = document.getElementById('layer-output');
  const layerDesc = document.getElementById('layer-desc');

  layerTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-layer');
      const data = LAYER_DATA[key];
      if (!data) return;

      layerTabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.classList.toggle('bg-light-surface-container-high', selected);
        t.classList.toggle('dark:bg-dark-surface-container-high', selected);
        t.classList.toggle('border-light-tertiary', selected);
        t.classList.toggle('dark:border-dark-tertiary', selected);
        t.classList.toggle('bg-light-surface-container-lowest', !selected);
        t.classList.toggle('dark:bg-dark-surface-container-lowest', !selected);
        t.classList.toggle('border-light-outline-variant', !selected);
        t.classList.toggle('dark:border-dark-outline-variant', !selected);
      });

      if (layerTitle) layerTitle.textContent = data.title;
      if (layerRuntime) layerRuntime.textContent = data.runtime;
      if (layerModules) layerModules.textContent = data.modules;
      if (layerBridge) layerBridge.textContent = data.bridge;
      if (layerOutput) layerOutput.textContent = data.output;
      if (layerDesc) layerDesc.textContent = data.desc;
      animateSwap(document.getElementById('layer-detail-card'), { duration: 220, y: 6 });
    });
  });

  // 2. Local HTTP API Explorer
  const apiTabs = document.querySelectorAll('.api-tab');
  const apiMethod = document.getElementById('api-method');
  const apiJson = document.getElementById('api-json');
  const apiM1 = document.getElementById('api-meta-1');
  const apiM2 = document.getElementById('api-meta-2');
  const apiM3 = document.getElementById('api-meta-3');

  apiTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-api');
      const ep = API_ENDPOINTS[key];
      if (!ep) return;

      apiTabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.classList.toggle('bg-light-surface-container-high', selected);
        t.classList.toggle('dark:bg-dark-surface-container-high', selected);
        t.classList.toggle('text-light-tertiary', selected);
        t.classList.toggle('dark:text-dark-tertiary', selected);
        t.classList.toggle('text-light-on-surface-variant', !selected);
        t.classList.toggle('dark:text-dark-on-surface-variant', !selected);
      });

      if (apiMethod) apiMethod.textContent = ep.method;
      if (apiJson) {
        apiJson.textContent = ep.json;
        animateSwap(apiJson, { duration: 180, y: 4 });
      }
      if (apiM1) apiM1.textContent = ep.m1;
      if (apiM2) apiM2.textContent = ep.m2;
      if (apiM3) apiM3.textContent = ep.m3;
    });
  });

  // Simulated Ping Check
  const pingBtn = document.getElementById('api-ping-btn');
  const pingLabel = document.getElementById('api-ping-label');
  pingBtn?.addEventListener('click', () => {
    if (!pingLabel) return;
    pingLabel.textContent = '200 OK • 4ms';
    animateSwap(pingBtn, { duration: 180, y: 0, scale: 0.96 });
    setTimeout(() => {
      pingLabel.textContent = 'Simulate Ping';
    }, 1800);
  });

  // 3. HTTP 206 Byte-Range Audio Scrubber Preview
  const docsPlayBtn = document.getElementById('docs-play-btn');
  const docsPlayIcon = document.getElementById('docs-play-icon');
  const docsEqBars = document.getElementById('docs-eq-bars');
  const docsSeekTrack = document.getElementById('docs-seek-track');
  const docsSeekFill = document.getElementById('docs-seek-fill');
  const docsTimeCur = document.getElementById('docs-time-cur');
  let isPlaying = false;
  const totalSec = 222;

  docsPlayBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    if (docsPlayIcon) docsPlayIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
    docsPlayBtn.setAttribute('aria-label', isPlaying ? 'Pause HTTP 206 stream preview' : 'Play HTTP 206 stream preview');
    docsEqBars?.classList.toggle('eq-paused', !isPlaying);
  });

  docsSeekTrack?.addEventListener('click', (e) => {
    const rect = docsSeekTrack.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(0.02, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (docsSeekFill) docsSeekFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    const sec = Math.round(pct * totalSec);
    if (docsTimeCur) {
      docsTimeCur.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }
  });
});
