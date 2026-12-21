import { GITHUB_CONFIG, RELEASES_FALLBACK, formatBytes } from '../config/releases.js';
import { animateSwap } from './main.js';

const CLI_SNIPPETS = {
  windows: `git clone https://github.com/aadityashekhar321/BeatVault.git
cd BeatVault
python -m venv venv
.\\venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
python main.py`,
  browser: `git clone https://github.com/aadityashekhar321/BeatVault.git
cd BeatVault
python -m venv venv
pip install -r requirements.txt
# Run 223 desktop tests + launch browser UI bridge on port 8080
python run_tests.py
python main.py --browser --port 8080`,
  android: `# Requires JDK 17, Android SDK 35 & Gradle 8.9 (Python 3.11 for Chaquopy)
git clone https://github.com/aadityashekhar321/BeatVault.git
cd BeatVault
python -B -m unittest discover -s BeatVault-Android/tests -v
cd BeatVault-Android
gradle assembleDebug`,
};

document.addEventListener('DOMContentLoaded', () => {
  // 1. Platform Spotlight Switcher (Windows v* vs Android android-v*)
  const spotBtns = document.querySelectorAll('.spot-btn');
  const spotMeta = document.getElementById('spot-meta');
  const spotPlatformPill = document.getElementById('spot-platform-pill');
  const spotTitle = document.getElementById('spot-title');
  const spotDesc = document.getElementById('spot-desc');
  const spotSpecs = document.getElementById('spot-specs');
  const spotCta = document.getElementById('spot-cta');
  const spotCtaLabel = document.getElementById('spot-cta-label');
  const spotNotes = document.getElementById('spot-notes');

  let currentReleases = {
    windows: RELEASES_FALLBACK.windows,
    android: RELEASES_FALLBACK.android,
    recent: [],
  };
  let activePlatform = 'windows';

  function renderSpotlight(platform, withMotion = false) {
    activePlatform = platform;
    const isAndroid = platform === 'android';
    const win = currentReleases.windows;
    const and = currentReleases.android;

    spotBtns.forEach((btn) => {
      const selected = btn.getAttribute('data-platform') === platform;
      btn.setAttribute('aria-pressed', String(selected));
      btn.classList.toggle('bg-light-primary', selected);
      btn.classList.toggle('dark:bg-dark-primary', selected);
      btn.classList.toggle('text-light-on-primary', selected);
      btn.classList.toggle('dark:text-dark-on-primary', selected);
      btn.classList.toggle('border-light-primary', selected);
      btn.classList.toggle('dark:border-dark-primary', selected);
      btn.classList.toggle('text-light-on-surface-variant', !selected);
      btn.classList.toggle('dark:text-dark-on-surface-variant', !selected);
    });

    if (!isAndroid) {
      if (spotPlatformPill) spotPlatformPill.textContent = `TAG: ${win.tag.toUpperCase()}`;
      if (spotMeta) spotMeta.textContent = `${win.platform} • v${win.version} • ${win.installer.sizeLabel}`;
      if (spotTitle) spotTitle.textContent = win.installer.filename;
      if (spotDesc) {
        spotDesc.textContent =
          'Native PyWebView 5 + Edge WebView2 desktop studio featuring FFmpeg transcoding, LRCLIB synced lyrics, Windows tray controls, global media keys, and automatic update notifications.';
      }
      if (spotSpecs) {
        spotSpecs.textContent = `Installer (${win.installer.sizeLabel}) & Portable (${win.portable.sizeLabel}) • SHA256 verified`;
      }
      if (spotCta) spotCta.href = win.installer.url;
      if (spotCtaLabel) spotCtaLabel.textContent = `Download ${win.installer.filename}`;
      if (spotNotes) spotNotes.href = win.releasePageUrl;
    } else {
      if (spotPlatformPill) spotPlatformPill.textContent = `TAG: ${and.tag.toUpperCase()}`;
      if (spotMeta) {
        const codePart = and.versionCode ? ` (code ${and.versionCode})` : '';
        spotMeta.textContent = `${and.platform} • v${and.version}${codePart}`;
      }
      if (spotTitle) spotTitle.textContent = and.apk.filename;
      if (spotDesc) {
        spotDesc.textContent =
          'Standalone Kotlin + Chaquopy Python 3.11 APK powered by ffmpeg-kit-audio JNI, MediaPlaybackService notification controls, custom phone folder picker (SAF), and automatic release alerts with 1-tap browser updates.';
      }
      if (spotSpecs) {
        spotSpecs.textContent = `${and.apk.sizeLabel} • Built cleanly by GitHub Actions (${and.tag})`;
      }
      if (spotCta) spotCta.href = and.apk.url;
      if (spotCtaLabel) spotCtaLabel.textContent = `Download ${and.apk.filename}`;
      if (spotNotes) spotNotes.href = and.releasePageUrl;
    }

    if (withMotion) {
      animateSwap(document.getElementById('spotlight-content-grid'), { duration: 220, y: 6 });
    }
  }

  spotBtns.forEach((btn) => {
    btn.addEventListener('click', () => renderSpotlight(btn.getAttribute('data-platform') || 'windows', true));
  });

  // 2. Source CLI Tabs
  const cliTabs = document.querySelectorAll('.cli-tab');
  const cliPanel = document.getElementById('cli-panel');
  const cliCode = document.getElementById('cli-code');
  const cliCopyBtn = document.getElementById('cli-copy-btn');

  cliTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const osKey = tab.getAttribute('data-os') || 'windows';
      const snippet = CLI_SNIPPETS[osKey];
      if (!snippet) return;

      cliTabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.classList.toggle('bg-light-surface-container-high', selected);
        t.classList.toggle('dark:bg-dark-surface-container-high', selected);
        t.classList.toggle('text-light-primary', selected);
        t.classList.toggle('dark:text-dark-primary', selected);
        t.classList.toggle('text-light-on-surface-variant', !selected);
        t.classList.toggle('dark:text-dark-on-surface-variant', !selected);
      });

      if (cliPanel && tab.id) cliPanel.setAttribute('aria-labelledby', tab.id);
      if (cliCode) {
        cliCode.textContent = snippet;
        animateSwap(cliCode, { duration: 180, y: 4 });
      }
      if (cliCopyBtn) cliCopyBtn.setAttribute('data-copy-text', snippet);
    });
  });

  // 3. Hydrate Live Recent GitHub Releases Feed (retaining release summary text)
  const liveFeedContainer = document.getElementById('live-github-releases');
  function renderLiveReleaseFeed(recent) {
    if (!liveFeedContainer || !Array.isArray(recent) || recent.length === 0) return;

    const cards = recent.map((rel) => {
      const card = document.createElement('article');
      card.className =
        'p-5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3';

      const top = document.createElement('div');
      top.className = 'flex items-center justify-between gap-2 flex-wrap';

      const tagBadge = document.createElement('span');
      tagBadge.className = `px-2.5 py-0.5 rounded-full font-mono text-label-sm ${
        rel.isAndroid
          ? 'bg-light-tertiary/15 dark:bg-dark-tertiary/15 text-light-tertiary dark:text-dark-tertiary'
          : 'bg-light-primary/15 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
      }`;
      tagBadge.textContent = rel.tag;

      const dateSpan = document.createElement('span');
      dateSpan.className = 'font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';
      dateSpan.textContent = rel.publishedAt ? new Date(rel.publishedAt).toLocaleDateString() : 'GitHub Release';

      top.append(tagBadge, dateSpan);

      const h3 = document.createElement('h3');
      h3.className = 'font-display text-title-md text-light-on-surface dark:text-dark-on-surface';
      h3.textContent = rel.name;

      card.append(top, h3);

      if (rel.summary) {
        const desc = document.createElement('p');
        desc.className = 'text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant';
        desc.textContent = rel.summary;
        card.appendChild(desc);
      }

      const assetsRow = document.createElement('div');
      assetsRow.className = 'flex flex-wrap gap-2 mt-auto pt-1';

      if (rel.assets.length > 0) {
        rel.assets.slice(0, 3).forEach((asset) => {
          const a = document.createElement('a');
          a.href = asset.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.className =
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors';
          const sz = formatBytes(asset.size);
          a.textContent = sz ? `${asset.name} (${sz})` : asset.name;
          assetsRow.appendChild(a);
        });
      } else {
        const a = document.createElement('a');
        a.href = rel.url || GITHUB_CONFIG.releasesUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'font-mono text-label-sm text-light-primary dark:text-dark-primary hover:underline';
        a.textContent = 'View release notes on GitHub →';
        assetsRow.appendChild(a);
      }

      card.appendChild(assetsRow);
      return card;
    });

    liveFeedContainer.replaceChildren(...cards);
  }

  document.addEventListener('bv:releases-ready', (e) => {
    if (e.detail) {
      currentReleases = e.detail;
      renderSpotlight(activePlatform);
      renderLiveReleaseFeed(e.detail.recent);
    }
  });

  renderSpotlight('windows');
});
