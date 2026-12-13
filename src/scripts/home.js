import { animateSwap, prefersReducedMotion } from './main.js';

export const CONSOLE_TRACKS = [
  {
    title: 'Midnight Telemetry',
    artist: 'Kaelen Vance • Signal Horizon',
    theme: 'sonic',
    themeName: 'Sonic Green',
    cover: './assets/images/cover-sonic.svg',
    durationSec: 222,
    durationLabel: '03:42',
    curSec: 102,
    curLabel: '01:42',
    pct: 46,
    lyrics: [
      { time: '00:14', text: 'Neon hums across the console glass', active: false },
      { time: '00:19', text: 'Every transient locked to local disk', active: false },
      { time: '01:42', text: 'Lossless archive playing clean and crisp', active: true },
      { time: '01:58', text: 'Turn the platter past midnight static', active: false },
    ],
  },
  {
    title: 'Obsidian Analog',
    artist: 'Sora Drift • Studio Vol. 4',
    theme: 'cyan',
    themeName: 'Cyber Cyan',
    cover: './assets/images/cover-cyan.svg',
    durationSec: 254,
    durationLabel: '04:14',
    curSec: 84,
    curLabel: '01:24',
    pct: 33,
    lyrics: [
      { time: '00:22', text: 'Subcarrier locked at forty-four-one', active: false },
      { time: '00:48', text: 'Metadata sealed inside the frame', active: false },
      { time: '01:24', text: 'Clear signal through the midnight wire', active: true },
      { time: '02:04', text: 'No buffer drops, no cloud delay', active: false },
    ],
  },
  {
    title: 'Velvet Resonance',
    artist: 'Nora Vale • Late Frequency',
    theme: 'violet',
    themeName: 'Velvet Violet',
    cover: './assets/images/cover-violet.svg',
    durationSec: 198,
    durationLabel: '03:18',
    curSec: 118,
    curLabel: '01:58',
    pct: 60,
    lyrics: [
      { time: '00:31', text: 'Timecodes drifting across warm tape', active: false },
      { time: '01:10', text: 'Sidecar lines glow inside the drawer', active: false },
      { time: '01:58', text: 'Velvet frequencies fill the quiet room', active: true },
      { time: '02:30', text: 'Every chorus saved to keep offline', active: false },
    ],
  },
  {
    title: 'Solar Drift',
    artist: 'Aether Pulse • Horizon Gold',
    theme: 'amber',
    themeName: 'Sunset Amber',
    cover: './assets/images/cover-amber.svg',
    durationSec: 236,
    durationLabel: '03:56',
    curSec: 142,
    curLabel: '02:22',
    pct: 60,
    lyrics: [
      { time: '00:24', text: 'Amber dials warm under low light', active: false },
      { time: '01:18', text: 'ID3 artwork sealed inside every frame', active: false },
      { time: '02:22', text: 'Sunset resonance spinning clean offline', active: true },
      { time: '03:05', text: 'Four studio accents synced end to end', active: false },
    ],
  },
];

const THEME_MAP = {
  sonic: {
    name: 'Sonic Green',
    cover: './assets/images/cover-sonic.svg',
    accent: '#68DCA6',
    ringClasses: ['ring-light-primary', 'dark:ring-dark-primary'],
  },
  cyan: {
    name: 'Cyber Cyan',
    cover: './assets/images/cover-cyan.svg',
    accent: '#93CCFF',
    ringClasses: ['ring-light-tertiary', 'dark:ring-dark-tertiary'],
  },
  violet: {
    name: 'Velvet Violet',
    cover: './assets/images/cover-violet.svg',
    accent: '#CCBEFF',
    ringClasses: ['ring-light-secondary', 'dark:ring-dark-secondary'],
  },
  amber: {
    name: 'Sunset Amber',
    cover: './assets/images/cover-amber.svg',
    accent: '#F59E0B',
    ringClasses: ['ring-sunset-amber'],
  },
};

function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

document.addEventListener('DOMContentLoaded', () => {
  const tabVinyl = document.getElementById('tab-vinyl');
  const tabLyrics = document.getElementById('tab-lyrics');
  const panelVinyl = document.getElementById('panel-vinyl');
  const panelLyrics = document.getElementById('panel-lyrics');

  const vinylArt = document.getElementById('hero-vinyl-art');
  const vinylSpinner = document.getElementById('hero-vinyl-spinner');
  const eqBars = document.getElementById('hero-eq-bars');
  const playBtn = document.getElementById('hero-play-btn');
  const playIcon = document.getElementById('hero-play-icon');
  const prevBtn = document.getElementById('hero-prev-btn');
  const nextBtn = document.getElementById('hero-next-btn');

  const trackTitleEl = document.getElementById('hero-track-title');
  const trackMetaEl = document.getElementById('hero-track-meta');
  const formatBadgeEl = document.getElementById('hero-format-badge');
  const themeBadgeEl = document.getElementById('hero-theme-badge');
  const themeDotEl = document.getElementById('hero-theme-dot');
  const lyricsBody = document.getElementById('hero-lyrics-body');

  const seekTrack = document.getElementById('hero-seek-track');
  const seekFill = document.getElementById('hero-seek-fill');
  const curTimeEl = document.getElementById('hero-time-cur');
  const totalTimeEl = document.getElementById('hero-time-total');

  let currentTrackIdx = 0;
  let isPlaying = true;
  let activeFormatLabel = 'MP3 • 192 kbps (Rec.)';
  let activeThemeKey = 'sonic';

  function switchConsoleTab(target) {
    const isVinyl = target === 'vinyl';
    if (tabVinyl) tabVinyl.setAttribute('aria-selected', String(isVinyl));
    if (tabLyrics) tabLyrics.setAttribute('aria-selected', String(!isVinyl));
    if (panelVinyl) {
      panelVinyl.hidden = !isVinyl;
      if (isVinyl) animateSwap(panelVinyl, { duration: 220, y: 6 });
    }
    if (panelLyrics) {
      panelLyrics.hidden = isVinyl;
      if (!isVinyl) animateSwap(panelLyrics, { duration: 220, y: 6 });
    }
  }

  tabVinyl?.addEventListener('click', () => switchConsoleTab('vinyl'));
  tabLyrics?.addEventListener('click', () => switchConsoleTab('lyrics'));

  function renderLyricsList(lines) {
    if (!lyricsBody) return;
    lyricsBody.innerHTML = '';
    lines.forEach((line, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `console-lyric-line w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-state-change ${
        line.active
          ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-l-2 border-light-secondary dark:border-dark-secondary'
          : 'hover:bg-light-surface-container-high/50 dark:hover:bg-dark-surface-container-high/50'
      }`;
      btn.setAttribute('data-time', line.time);

      const timeSpan = document.createElement('span');
      timeSpan.className = `font-mono text-mono-sm shrink-0 ${
        line.active
          ? 'text-light-secondary dark:text-dark-secondary font-semibold'
          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
      }`;
      timeSpan.textContent = line.time;

      const textSpan = document.createElement('span');
      textSpan.className = `text-label-lg ${
        line.active
          ? 'text-light-on-surface dark:text-dark-on-surface font-semibold'
          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
      }`;
      textSpan.textContent = line.text;

      btn.append(timeSpan, textSpan);
      btn.addEventListener('click', () => {
        renderLyricsList(
          lines.map((l, i) => ({
            ...l,
            active: i === idx,
          }))
        );
        const parts = line.time.split(':').map(Number);
        const sec = (parts[0] || 0) * 60 + (parts[1] || 0);
        const tr = CONSOLE_TRACKS[currentTrackIdx];
        if (curTimeEl) curTimeEl.textContent = line.time;
        if (seekFill && tr.durationSec > 0) {
          const ratio = Math.min(1, Math.max(0.02, sec / tr.durationSec));
          seekFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
      });
      lyricsBody.appendChild(btn);
    });
  }

  const ALL_RING_CLASSES = [
    'ring-light-primary',
    'dark:ring-dark-primary',
    'ring-light-tertiary',
    'dark:ring-dark-tertiary',
    'ring-light-secondary',
    'dark:ring-dark-secondary',
    'ring-sunset-amber',
  ];

  function applyThemeSelection(themeKey) {
    const info = THEME_MAP[themeKey] || THEME_MAP.sonic;
    activeThemeKey = themeKey;
    if (vinylArt) {
      vinylArt.src = info.cover;
      vinylArt.style.borderColor = info.accent;
      animateSwap(vinylArt, { duration: 240, y: 0, scale: 0.94 });
    }
    if (themeDotEl) {
      themeDotEl.style.backgroundColor = info.accent;
    }
    if (seekFill) {
      seekFill.style.backgroundColor = info.accent;
    }
    if (themeBadgeEl) {
      themeBadgeEl.textContent = info.name;
      animateSwap(themeBadgeEl, { duration: 180, y: 2 });
    }
    document.querySelectorAll('[data-console-theme]').forEach((b) => {
      const selected = b.getAttribute('data-console-theme') === themeKey;
      b.setAttribute('aria-pressed', String(selected));
      b.classList.toggle('ring-2', selected);
      b.classList.toggle('bg-light-surface-container-high', selected);
      b.classList.toggle('dark:bg-dark-surface-container-high', selected);
      b.classList.remove(...ALL_RING_CLASSES);
      if (selected) {
        b.classList.add(...info.ringClasses);
      }
    });
  }

  function loadTrack(idx, withMotion = true) {
    currentTrackIdx = (idx + CONSOLE_TRACKS.length) % CONSOLE_TRACKS.length;
    const tr = CONSOLE_TRACKS[currentTrackIdx];
    if (trackTitleEl) {
      trackTitleEl.textContent = tr.title;
      if (withMotion) animateSwap(trackTitleEl, { duration: 200, y: 4 });
    }
    if (trackMetaEl) trackMetaEl.textContent = `${tr.artist} • ${activeFormatLabel}`;
    if (curTimeEl) curTimeEl.textContent = tr.curLabel;
    if (totalTimeEl) totalTimeEl.textContent = tr.durationLabel;
    if (seekFill) seekFill.style.transform = `scaleX(${(tr.pct / 100).toFixed(4)})`;
    applyThemeSelection(tr.theme);
    renderLyricsList(tr.lyrics);
  }

  document.querySelectorAll('[data-console-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyThemeSelection(btn.getAttribute('data-console-theme') || 'sonic');
    });
  });

  document.querySelectorAll('[data-console-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fmt = btn.getAttribute('data-console-format') || '192';
      activeFormatLabel =
        fmt === 'flac'
          ? 'FLAC Lossless'
          : fmt === '320'
            ? 'MP3 • 320 kbps'
            : 'MP3 • 192 kbps (Rec.)';
      if (formatBadgeEl) formatBadgeEl.textContent = activeFormatLabel;
      const tr = CONSOLE_TRACKS[currentTrackIdx];
      if (trackMetaEl) trackMetaEl.textContent = `${tr.artist} • ${activeFormatLabel}`;

      document.querySelectorAll('[data-console-format]').forEach((b) => {
        const selected = b === btn;
        b.setAttribute('aria-pressed', String(selected));
        b.classList.toggle('bg-light-primary', selected);
        b.classList.toggle('dark:bg-dark-primary', selected);
        b.classList.toggle('text-light-on-primary', selected);
        b.classList.toggle('dark:text-dark-on-primary', selected);
        b.classList.toggle('bg-light-surface-container-lowest', !selected);
        b.classList.toggle('dark:bg-dark-surface-container-lowest', !selected);
        b.classList.toggle('text-light-on-surface-variant', !selected);
        b.classList.toggle('dark:text-dark-on-surface-variant', !selected);
      });
    });
  });

  playBtn?.addEventListener('click', () => {
    isPlaying = !isPlaying;
    if (playIcon) playIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
    playBtn.setAttribute('aria-label', isPlaying ? 'Pause preview animation' : 'Play preview animation');
    vinylSpinner?.classList.toggle('vinyl-paused', !isPlaying);
    eqBars?.classList.toggle('eq-paused', !isPlaying);
  });

  prevBtn?.addEventListener('click', () => loadTrack(currentTrackIdx - 1));
  nextBtn?.addEventListener('click', () => loadTrack(currentTrackIdx + 1));

  seekTrack?.addEventListener('click', (e) => {
    const rect = seekTrack.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(0.02, Math.min(1, (e.clientX - rect.left) / rect.width));
    const tr = CONSOLE_TRACKS[currentTrackIdx];
    const rounded = Math.round(pct * 100);
    if (seekFill) seekFill.style.transform = `scaleX(${pct.toFixed(4)})`;
    seekTrack.setAttribute('aria-valuenow', String(rounded));
    if (curTimeEl) curTimeEl.textContent = fmtTime(pct * tr.durationSec);
  });

  seekTrack?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const curVal = Number(seekTrack.getAttribute('aria-valuenow') || '46');
    const nextVal = Math.max(0, Math.min(100, curVal + (e.key === 'ArrowRight' ? 5 : -5)));
    const tr = CONSOLE_TRACKS[currentTrackIdx];
    if (seekFill) seekFill.style.transform = `scaleX(${(nextVal / 100).toFixed(4)})`;
    seekTrack.setAttribute('aria-valuenow', String(nextVal));
    if (curTimeEl) curTimeEl.textContent = fmtTime((nextVal / 100) * tr.durationSec);
  });

  loadTrack(0, false);

  // Showcase filter tabs (Desktop / Android APK / All Views)
  const showcaseTabs = document.querySelectorAll('[data-showcase-filter]');
  const showcaseCards = document.querySelectorAll('[data-showcase-category]');
  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.getAttribute('data-showcase-filter') || 'all';
      showcaseTabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-pressed', String(active));
        t.classList.toggle('bg-light-primary', active);
        t.classList.toggle('dark:bg-dark-primary', active);
        t.classList.toggle('text-light-on-primary', active);
        t.classList.toggle('dark:text-dark-on-primary', active);
        t.classList.toggle('bg-light-surface-container-lowest', !active);
        t.classList.toggle('dark:bg-dark-surface-container-lowest', !active);
        t.classList.toggle('text-light-on-surface-variant', !active);
        t.classList.toggle('dark:text-dark-on-surface-variant', !active);
      });
      let visibleIndex = 0;
      showcaseCards.forEach((card) => {
        const cat = card.getAttribute('data-showcase-category');
        const shouldHide = filter !== 'all' && cat !== filter;
        card.hidden = shouldHide;
        card.classList.toggle('hidden', shouldHide);
        if (!shouldHide && !prefersReducedMotion() && typeof card.animate === 'function') {
          const delay = Math.min(visibleIndex, 6) * 35;
          card.animate(
            [
              { opacity: 0, transform: 'translateY(10px) scale(0.985)' },
              { opacity: 1, transform: 'translateY(0) scale(1)' },
            ],
            { duration: 240, delay, fill: 'both', easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
          visibleIndex += 1;
        }
      });
    });
  });
});
