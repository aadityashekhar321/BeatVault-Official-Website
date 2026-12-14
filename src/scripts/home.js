import { ACCENT_THEMES, ALL_RING_CLASSES, resolveThemeAccent } from '../config/themes.js';
import { animateSwap, formatClockTime, initSeekBar, prefersReducedMotion } from './main.js';

export const CONSOLE_TRACKS = [
  {
    title: 'Midnight Telemetry',
    artist: 'Kaelen Vance • Signal Horizon',
    theme: 'sonic',
    themeName: 'Sonic Green',
    durationSec: 222,
    durationLabel: '03:42',
    curSec: 102,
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
    durationSec: 254,
    durationLabel: '04:14',
    curSec: 84,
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
    durationSec: 198,
    durationLabel: '03:18',
    curSec: 118,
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
    durationSec: 236,
    durationLabel: '03:56',
    curSec: 142,
    lyrics: [
      { time: '00:24', text: 'Amber dials warm under low light', active: false },
      { time: '01:18', text: 'ID3 artwork sealed inside every frame', active: false },
      { time: '02:22', text: 'Sunset resonance spinning clean offline', active: true },
      { time: '03:05', text: 'Four studio accents synced end to end', active: false },
    ],
  },
];

document.addEventListener('DOMContentLoaded', () => {
  const consoleRoot = document.getElementById('studio-console-preview');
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
  let currentSec = CONSOLE_TRACKS[0].curSec;
  let isPlaying = true;
  let consoleInView = true;
  let activeFormatLabel = 'MP3 • 192 kbps (Rec.)';
  let activeThemeKey = 'sonic';

  function syncPlayStateVisuals() {
    if (playIcon) playIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
    playBtn?.setAttribute('aria-label', isPlaying ? 'Pause preview animation' : 'Play preview animation');
    vinylSpinner?.classList.toggle('vinyl-paused', !isPlaying);
    eqBars?.classList.toggle('eq-paused', !isPlaying);
  }

  function updateProgressUI(sec) {
    const tr = CONSOLE_TRACKS[currentTrackIdx];
    currentSec = Math.max(0, Math.min(tr.durationSec, sec));
    const ratio = tr.durationSec > 0 ? currentSec / tr.durationSec : 0;
    if (seekFill) seekFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    seekTrack?.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    if (curTimeEl) curTimeEl.textContent = formatClockTime(currentSec);
  }

  function switchConsoleTab(target) {
    const isVinyl = target === 'vinyl';
    [
      [tabVinyl, isVinyl],
      [tabLyrics, !isVinyl],
    ].forEach(([tabEl, selected]) => {
      if (!tabEl) return;
      tabEl.setAttribute('aria-selected', String(selected));
      tabEl.classList.toggle('bg-light-surface-container-high', selected);
      tabEl.classList.toggle('dark:bg-dark-surface-container-high', selected);
      tabEl.classList.toggle('text-light-primary', selected);
      tabEl.classList.toggle('dark:text-dark-primary', selected);
      tabEl.classList.toggle('text-light-on-surface-variant', !selected);
      tabEl.classList.toggle('dark:text-dark-on-surface-variant', !selected);
    });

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
    const nodes = lines.map((line, idx) => {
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
        updateProgressUI(sec);
      });
      return btn;
    });
    lyricsBody.replaceChildren(...nodes);
  }

  function applyThemeSelection(themeKey, withMotion = true) {
    const info = ACCENT_THEMES[themeKey] || ACCENT_THEMES.sonic;
    const resolvedAccent = resolveThemeAccent(themeKey);
    activeThemeKey = themeKey;

    if (vinylArt) {
      if (vinylArt.getAttribute('src') !== info.cover) {
        vinylArt.src = info.cover;
      }
      vinylArt.style.borderColor = resolvedAccent;
      if (withMotion) animateSwap(vinylArt, { duration: 240, y: 0, scale: 0.94 });
    }
    if (themeDotEl) {
      themeDotEl.style.backgroundColor = resolvedAccent;
    }
    if (seekFill) {
      seekFill.style.backgroundColor = resolvedAccent;
    }
    if (themeBadgeEl) {
      themeBadgeEl.textContent = info.name;
      if (withMotion) animateSwap(themeBadgeEl, { duration: 180, y: 2 });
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
    if (totalTimeEl) totalTimeEl.textContent = tr.durationLabel;
    updateProgressUI(tr.curSec);
    applyThemeSelection(tr.theme, withMotion);
    renderLyricsList(tr.lyrics);
  }

  document.querySelectorAll('[data-console-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyThemeSelection(btn.getAttribute('data-console-theme') || 'sonic', true);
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
    syncPlayStateVisuals();
  });

  prevBtn?.addEventListener('click', () => loadTrack(currentTrackIdx - 1));
  nextBtn?.addEventListener('click', () => loadTrack(currentTrackIdx + 1));

  initSeekBar({
    trackEl: seekTrack,
    fillEl: seekFill,
    curTimeEl,
    getDurationSec: () => CONSOLE_TRACKS[currentTrackIdx].durationSec,
    getCurrentSec: () => currentSec,
    onSeek: (sec) => {
      currentSec = sec;
    },
  });

  if (consoleRoot && typeof IntersectionObserver === 'function') {
    const viewObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          consoleInView = entry.isIntersecting;
        });
      },
      { threshold: 0.05 }
    );
    viewObserver.observe(consoleRoot);
  }

  setInterval(() => {
    if (!isPlaying || !consoleInView || document.hidden || prefersReducedMotion()) return;
    const tr = CONSOLE_TRACKS[currentTrackIdx];
    const nextSec = currentSec + 1 >= tr.durationSec ? 0 : currentSec + 1;
    updateProgressUI(nextSec);
  }, 1000);

  document.addEventListener('bv:theme-change', () => {
    applyThemeSelection(activeThemeKey, false);
  });

  syncPlayStateVisuals();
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
          card.getAnimations().forEach((a) => a.cancel());
          const delay = Math.min(visibleIndex, 6) * 35;
          card.animate(
            [
              { opacity: 0, transform: 'translateY(10px) scale(0.985)' },
              { opacity: 1, transform: 'translateY(0) scale(1)' },
            ],
            { duration: 240, delay, fill: 'backwards', easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
          visibleIndex += 1;
        }
      });
    });
  });
});
