import { ACCENT_THEMES, ALL_RING_CLASSES, resolveThemeAccent } from '../config/themes.js';
import { animateSwap, formatClockTime, initSeekBar, prefersReducedMotion } from './main.js';

const PIPELINE_STAGES = {
  extract: {
    module: 'platform_service.py + spotify_service.py',
    badge: '4 Platforms + Direct Search',
    title: 'Multi-Platform Links & No-Link Song Search',
    desc: 'Paste any Spotify playlist, album, or track URL—BeatVault parses Spotify embed metadata plus Pathfinder GraphQL pagination for complete >100-track lists without developer API keys. Prefer no link at all? Type any song or artist name for Direct Song Search (600×600 cover art + preview) on both Desktop and Android.',
    input: 'URL or Song Name (No Link)',
    engine: 'yt-dlp + Pathfinder + Search',
    output: 'Normalized Track List',
  },
  workers: {
    module: 'downloader.py',
    badge: '1x–4x Concurrent Pool',
    title: 'Parallel Worker Queue with Pause, Resume & Cancel',
    desc: 'Configure 1 to 4 concurrent download workers with live per-track progress percentages, aggregate bandwidth telemetry, ETA calculation, and immediate Pause, Resume, or single-track Cancel controls.',
    input: 'Normalized Track List',
    engine: 'ThreadPoolExecutor (1–4x)',
    output: 'Raw Audio Streams',
  },
  ffmpeg: {
    module: 'downloader.py (Windows) + ffmpeg_bridge.py (Android)',
    badge: '128k / 192k / 320k / FLAC',
    title: 'Studio-Grade FFmpeg Audio Transcoding',
    desc: 'Transcodes audio streams cleanly into 192 kbps Recommended, 128 kbps, or 320 kbps CBR MP3 (or native lossless FLAC) using static-ffmpeg on Windows and ffmpeg-kit-audio JNI (16 KB page-size compliant) on Android.',
    input: 'Raw Audio Streams',
    engine: 'FFmpeg / ffmpeg-kit JNI',
    output: 'MP3 (CBR) / FLAC Audio',
  },
  tagger: {
    module: 'lyrics_service.py + mutagen',
    badge: 'ID3v2.3 + LRCLIB',
    title: 'Embedded Cover Art & Synced .lrc Sidecars',
    desc: 'Embeds ID3v2.3 Title, Artist, Album, Year, and high-resolution cover art directly inside each audio file, plus fetches timestamped LRCLIB lyrics written into both ID3 USLT frames and matching .lrc sidecar files.',
    input: 'Encoded Audio File',
    engine: 'Mutagen + LRCLIB API',
    output: 'Tagged Track + .lrc',
  },
};

const MINI_TRACKS = [
  {
    title: 'Midnight Telemetry',
    meta: 'BeatVault Studio • MP3 192 kbps (Rec.)',
    cover: './assets/images/cover-sonic.svg',
    total: '03:42',
    curSec: 102,
    sec: 222,
  },
  {
    title: 'Obsidian Horizon',
    meta: 'BeatVault Studio • MP3 320 kbps',
    cover: './assets/images/cover-cyan.svg',
    total: '04:14',
    curSec: 72,
    sec: 254,
  },
  {
    title: 'Velvet Resonance',
    meta: 'BeatVault Studio • FLAC Lossless',
    cover: './assets/images/cover-violet.svg',
    total: '03:18',
    curSec: 125,
    sec: 198,
  },
  {
    title: 'Solar Drift',
    meta: 'BeatVault Studio • Sunset Amber Preview',
    cover: './assets/images/cover-amber.svg',
    total: '03:56',
    curSec: 142,
    sec: 236,
  },
];

document.addEventListener('DOMContentLoaded', () => {
  // 1. 4-Stage Pipeline Tabs
  const stageTabs = document.querySelectorAll('.stage-tab');
  const stagePanel = document.getElementById('stage-detail-card');
  const stageEls = {
    module: document.getElementById('stage-module'),
    badge: document.getElementById('stage-latency'),
    title: document.getElementById('stage-title'),
    desc: document.getElementById('stage-desc'),
    input: document.getElementById('stage-input'),
    engine: document.getElementById('stage-engine'),
    output: document.getElementById('stage-output'),
  };

  stageTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-stage');
      const data = PIPELINE_STAGES[key];
      if (!data) return;

      stageTabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-selected', String(active));
        t.classList.toggle('bg-light-surface-container-high', active);
        t.classList.toggle('dark:bg-dark-surface-container-high', active);
        t.classList.toggle('border-light-primary', active);
        t.classList.toggle('dark:border-dark-primary', active);
        t.classList.toggle('bg-light-surface-container-lowest', !active);
        t.classList.toggle('dark:bg-dark-surface-container-lowest', !active);
        t.classList.toggle('border-light-outline-variant', !active);
        t.classList.toggle('dark:border-dark-outline-variant', !active);
      });

      if (stagePanel && tab.id) stagePanel.setAttribute('aria-labelledby', tab.id);
      if (stageEls.module) stageEls.module.textContent = data.module;
      if (stageEls.badge) stageEls.badge.textContent = data.badge;
      if (stageEls.title) stageEls.title.textContent = data.title;
      if (stageEls.desc) stageEls.desc.textContent = data.desc;
      if (stageEls.input) stageEls.input.textContent = data.input;
      if (stageEls.engine) stageEls.engine.textContent = data.engine;
      if (stageEls.output) stageEls.output.textContent = data.output;
      animateSwap(stagePanel, { duration: 220, y: 6 });
    });
  });

  // 2. Studio Theme Vinyl Preview + Accessible Pause Toggle
  const fThemeBtns = document.querySelectorAll('.f-theme-btn');
  const fThemeArt = document.getElementById('feature-theme-art');
  const fThemeName = document.getElementById('feature-theme-name');
  const fVinylToggle = document.getElementById('feature-vinyl-toggle');
  let featureSpinning = true;
  let activeThemeKey = 'sonic';

  fVinylToggle?.addEventListener('click', () => {
    featureSpinning = !featureSpinning;
    fThemeArt?.classList.toggle('vinyl-paused', !featureSpinning);
    fVinylToggle.textContent = featureSpinning ? 'Pause disc' : 'Spin disc';
  });

  function applyFeatureTheme(key, withMotion = true) {
    const theme = ACCENT_THEMES[key] || ACCENT_THEMES.sonic;
    activeThemeKey = key;
    const accent = resolveThemeAccent(key);
    if (fThemeArt) {
      fThemeArt.src = theme.cover;
      fThemeArt.style.borderColor = accent;
      if (withMotion) animateSwap(fThemeArt, { duration: 220, y: 0, scale: 0.94 });
    }
    if (fThemeName) {
      fThemeName.textContent = theme.name;
      if (withMotion) animateSwap(fThemeName, { duration: 180, y: 2 });
    }
    fThemeBtns.forEach((b) => {
      const active = b.getAttribute('data-f-theme') === key;
      b.setAttribute('aria-pressed', String(active));
      b.classList.toggle('ring-2', active);
      b.classList.toggle('ring-offset-2', active);
      b.classList.remove(...ALL_RING_CLASSES);
      if (active) {
        b.classList.add(...theme.ringClasses);
      }
      b.classList.toggle('opacity-70', !active);
    });
  }

  fThemeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFeatureTheme(btn.getAttribute('data-f-theme') || 'sonic', true);
    });
  });

  document.addEventListener('bv:theme-change', () => {
    applyFeatureTheme(activeThemeKey, false);
  });

  // 3. Vault Duplicate Scanner Demo (re-entrancy guarded)
  const rescanBtn = document.getElementById('vault-rescan-btn');
  const scanLabel = document.getElementById('vault-scan-label');
  const scanNote = document.getElementById('vault-scan-note');
  let isScanning = false;
  rescanBtn?.addEventListener('click', () => {
    if (!scanLabel || isScanning) return;
    isScanning = true;
    rescanBtn.disabled = true;
    scanLabel.textContent = 'Scanning...';
    if (scanNote) scanNote.textContent = 'Checking Title + Artist + Duration across destination folder...';
    setTimeout(() => {
      scanLabel.textContent = 'Verified';
      if (scanNote) scanNote.textContent = '1 duplicate auto-skipped • zero wasted bandwidth';
    }, 380);
    setTimeout(() => {
      scanLabel.textContent = 'Re-scan Vault';
      isScanning = false;
      rescanBtn.disabled = false;
    }, 2000);
  });

  // 4. Mini-Player + Lyrics Interactive Demo
  let trackIdx = 0;
  let isPlaying = true;
  let miniInView = true;
  let curSec = MINI_TRACKS[0].curSec;
  let totalSec = MINI_TRACKS[0].sec;

  const miniCard = document.getElementById('mini-player-card');
  const miniPlayBtn = document.getElementById('mini-play-btn');
  const miniPlayIcon = document.getElementById('mini-play-icon');
  const miniEqBars = document.getElementById('mini-eq-bars');
  const miniSeekTrack = document.getElementById('mini-seek-track');
  const miniSeekFill = document.getElementById('mini-seek-fill');
  const miniTimeCur = document.getElementById('mini-time-cur');
  const miniTrackArt = document.getElementById('mini-track-art');
  const miniTrackTitle = document.getElementById('mini-track-title');
  const miniTrackMeta = document.getElementById('mini-track-meta');
  const miniTimeTotal = document.getElementById('mini-time-total');

  function updateMiniProgress(sec) {
    curSec = Math.max(0, Math.min(totalSec, sec));
    const ratio = totalSec > 0 ? curSec / totalSec : 0;
    if (miniSeekFill) miniSeekFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    miniSeekTrack?.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    if (miniTimeCur) miniTimeCur.textContent = formatClockTime(curSec);
  }

  miniPlayBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    if (miniPlayIcon) miniPlayIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
    miniPlayBtn.setAttribute('aria-label', isPlaying ? 'Pause mini-player preview' : 'Play mini-player preview');
    miniEqBars?.classList.toggle('eq-paused', !isPlaying);
  });

  initSeekBar({
    trackEl: miniSeekTrack,
    fillEl: miniSeekFill,
    curTimeEl: miniTimeCur,
    getDurationSec: () => totalSec,
    getCurrentSec: () => curSec,
    onSeek: (sec) => {
      curSec = sec;
    },
  });

  function loadMiniTrack(nextIdx) {
    trackIdx = (nextIdx + MINI_TRACKS.length) % MINI_TRACKS.length;
    const tr = MINI_TRACKS[trackIdx];
    totalSec = tr.sec;
    if (miniTrackArt) {
      miniTrackArt.src = tr.cover;
      animateSwap(miniTrackArt, { duration: 200, y: 0, scale: 0.94 });
    }
    if (miniTrackTitle) {
      miniTrackTitle.textContent = tr.title;
      animateSwap(miniTrackTitle, { duration: 180, y: 4 });
    }
    if (miniTrackMeta) miniTrackMeta.textContent = tr.meta;
    if (miniTimeTotal) miniTimeTotal.textContent = tr.total;
    updateMiniProgress(tr.curSec);
  }

  document.getElementById('mini-prev-btn')?.addEventListener('click', () => loadMiniTrack(trackIdx - 1));
  document.getElementById('mini-next-btn')?.addEventListener('click', () => loadMiniTrack(trackIdx + 1));

  if (miniCard && typeof IntersectionObserver === 'function') {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          miniInView = e.isIntersecting;
        });
      },
      { threshold: 0.05 }
    );
    obs.observe(miniCard);
  }

  setInterval(() => {
    if (!isPlaying || !miniInView || document.hidden || prefersReducedMotion()) return;
    const nextSec = curSec + 1 >= totalSec ? 0 : curSec + 1;
    updateMiniProgress(nextSec);
  }, 1000);

  // Synced Lyric Click Highlight
  const lyricLines = document.querySelectorAll('.lyric-line');
  lyricLines.forEach((line) => {
    line.addEventListener('click', () => {
      lyricLines.forEach((l) => {
        const active = l === line;
        l.setAttribute('aria-pressed', String(active));
        l.classList.toggle('bg-light-surface-container-high', active);
        l.classList.toggle('dark:bg-dark-surface-container-high', active);
        l.classList.toggle('border-l-2', active);
        l.classList.toggle('border-light-secondary', active);
        l.classList.toggle('dark:border-dark-secondary', active);
        const spans = l.querySelectorAll('span');
        if (spans[0]) {
          spans[0].classList.toggle('text-light-secondary', active);
          spans[0].classList.toggle('dark:text-dark-secondary', active);
          spans[0].classList.toggle('text-light-on-surface-variant', !active);
          spans[0].classList.toggle('dark:text-dark-on-surface-variant', !active);
        }
        if (spans[1]) {
          spans[1].classList.toggle('text-light-on-surface', active);
          spans[1].classList.toggle('dark:text-dark-on-surface', active);
          spans[1].classList.toggle('font-semibold', active);
          spans[1].classList.toggle('text-light-on-surface-variant', !active);
          spans[1].classList.toggle('dark:text-dark-on-surface-variant', !active);
        }
      });
    });
  });
});
