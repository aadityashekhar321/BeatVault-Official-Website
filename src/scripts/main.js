import { GITHUB_CONFIG, RELEASES_FALLBACK, fetchLiveReleases } from '../config/releases.js';

const THEME_KEY = 'bv-site-theme';
const RELEASE_CACHE_KEY = 'bv-live-releases-v1';
const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000;

export function getSavedTheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme) {
  const isDark = theme !== 'light';
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  } catch {
    // ignore storage errors
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(!isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light studio mode' : 'Switch to dark obsidian mode');
    const icon = btn.querySelector('[data-theme-icon]');
    const label = btn.querySelector('[data-theme-label]');
    if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    if (label) label.textContent = isDark ? 'Light' : 'Dark';
  });
}

function initThemeToggle() {
  applyTheme(getSavedTheme());
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
    });
  });
}

function initMobileNav() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!menuBtn || !mobileMenu) return;

  const setOpen = (open) => {
    if (open) {
      mobileMenu.removeAttribute('hidden');
      menuBtn.setAttribute('aria-expanded', 'true');
      const icon = menuBtn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'close';
    } else {
      mobileMenu.setAttribute('hidden', '');
      menuBtn.setAttribute('aria-expanded', 'false');
      const icon = menuBtn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'menu';
    }
  };

  menuBtn.addEventListener('click', () => {
    const isClosed = mobileMenu.hasAttribute('hidden');
    setOpen(isClosed);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mobileMenu.hasAttribute('hidden')) {
      setOpen(false);
      menuBtn.focus();
    }
  });

  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
}

function initCopyButtons() {
  document.querySelectorAll('[data-copy-target], [data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      let text = btn.getAttribute('data-copy-text') || '';
      const targetSel = btn.getAttribute('data-copy-target');
      if (!text && targetSel) {
        const el = document.querySelector(targetSel);
        if (el) text = el.textContent || '';
      }
      if (!text.trim()) return;

      try {
        await navigator.clipboard.writeText(text.trim());
      } catch {
        const area = document.createElement('textarea');
        area.value = text.trim();
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
        } catch {}
        area.remove();
      }

      const labelEl = btn.querySelector('[data-copy-label]');
      const iconEl = btn.querySelector('[data-copy-icon]');
      const origLabel = labelEl ? labelEl.textContent : btn.textContent;
      const origIcon = iconEl ? iconEl.textContent : null;

      if (labelEl) {
        labelEl.textContent = 'Copied!';
      } else {
        btn.textContent = 'Copied!';
      }
      if (iconEl) iconEl.textContent = 'check';

      setTimeout(() => {
        if (labelEl) {
          labelEl.textContent = origLabel;
        } else {
          btn.textContent = origLabel;
        }
        if (iconEl && origIcon) iconEl.textContent = origIcon;
      }, 1500);
    });
  });
}

function initReveal() {
  const nodes = document.querySelectorAll('[data-reveal]');
  if (!nodes.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver !== 'function') {
    nodes.forEach((n) => n.setAttribute('data-reveal', 'visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-reveal', 'visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
  );

  const revealVisible = () => {
    nodes.forEach((n) => {
      if (n.getAttribute('data-reveal') === 'visible') return;
      const rect = n.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 120) {
        n.setAttribute('data-reveal', 'visible');
        observer.unobserve(n);
      }
    });
  };

  nodes.forEach((n) => observer.observe(n));
  revealVisible();
  window.addEventListener('hashchange', revealVisible);
  window.addEventListener('scroll', revealVisible, { passive: true });
}

function initLightbox() {
  const dialog = document.getElementById('screenshot-dialog');
  if (!dialog) return;

  const imgEl = document.getElementById('lightbox-img');
  const titleEl = document.getElementById('lightbox-title');
  const descEl = document.getElementById('lightbox-desc');
  const badgeEl = document.getElementById('lightbox-badge');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  const triggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
  let activeIdx = 0;

  const showAt = (idx) => {
    if (!triggers.length) return;
    activeIdx = (idx + triggers.length) % triggers.length;
    const item = triggers[activeIdx];
    const src = item.getAttribute('data-lightbox-src');
    const title = item.getAttribute('data-lightbox-title') || '';
    const desc = item.getAttribute('data-lightbox-desc') || '';
    const badge = item.getAttribute('data-lightbox-badge') || '';

    if (imgEl && src) {
      imgEl.src = src;
      imgEl.alt = title || 'BeatVault preview screenshot';
    }
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
    if (badgeEl) badgeEl.textContent = badge;
  };

  triggers.forEach((el, idx) => {
    el.addEventListener('click', () => {
      showAt(idx);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    });
  }
  if (prevBtn) prevBtn.addEventListener('click', () => showAt(activeIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => showAt(activeIdx + 1));

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  });
}

async function getCachedOrLiveReleases() {
  try {
    const raw = sessionStorage.getItem(RELEASE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Date.now() - parsed.ts < RELEASE_CACHE_TTL_MS && parsed.data) {
        return parsed.data;
      }
    }
  } catch {}

  const data = await fetchLiveReleases();
  try {
    sessionStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {}
  return data;
}

export function applyReleaseData(data) {
  const win = data?.windows || RELEASES_FALLBACK.windows;
  const and = data?.android || RELEASES_FALLBACK.android;

  const textMap = {
    'win.version': `v${win.version}`,
    'win.tag': win.tag,
    'win.installer.filename': win.installer.filename,
    'win.installer.size': win.installer.sizeLabel || 'Windows x64',
    'win.installer.sha256': win.installer.sha256 ? `SHA256: ${win.installer.sha256}` : 'Verify via GitHub Releases',
    'win.installer.sha256Short': win.installer.sha256
      ? `SHA256: ${win.installer.sha256.slice(0, 12)}... • Verified`
      : 'Verify with Get-FileHash',
    'win.portable.filename': win.portable.filename,
    'win.portable.size': win.portable.sizeLabel || 'Portable x64',
    'win.portable.sha256Short': win.portable.sha256
      ? `SHA256: ${win.portable.sha256.slice(0, 12)}... • Standalone`
      : 'Single-file executable',
    'android.version': `v${and.version}`,
    'android.tag': and.tag,
    'android.apk.filename': and.apk.filename,
    'android.apk.size': and.apk.sizeLabel || 'Universal APK',
    'android.apk.sha256Short': and.apk.sha256
      ? `SHA256: ${and.apk.sha256.slice(0, 12)}... • Signed APK`
      : `Tag ${and.tag} • Built via GitHub Actions`,
  };

  Object.entries(textMap).forEach(([key, value]) => {
    document.querySelectorAll(`[data-release-text="${key}"]`).forEach((el) => {
      el.textContent = value;
    });
  });

  const hrefMap = {
    'win.installer.url': win.installer.url,
    'win.portable.url': win.portable.url,
    'win.releasePageUrl': win.releasePageUrl,
    'android.apk.url': and.apk.url,
    'android.releasePageUrl': and.releasePageUrl,
    'repo.releases': GITHUB_CONFIG.releasesUrl,
  };

  Object.entries(hrefMap).forEach(([key, url]) => {
    if (!url) return;
    document.querySelectorAll(`[data-release-href="${key}"]`).forEach((el) => {
      el.setAttribute('href', url);
    });
  });

  const statusBadge = document.getElementById('release-sync-status');
  if (statusBadge) {
    statusBadge.textContent = data?.live
      ? `Synced live with GitHub Releases (${win.tag} / ${and.tag})`
      : `Baseline release manifest (${win.tag} / ${and.tag}) • View GitHub Releases for latest`;
  }

  document.dispatchEvent(new CustomEvent('bv:releases-ready', { detail: data }));
}

async function initReleases() {
  applyReleaseData({
    live: false,
    windows: RELEASES_FALLBACK.windows,
    android: RELEASES_FALLBACK.android,
    recent: [],
  });
  const live = await getCachedOrLiveReleases();
  applyReleaseData(live);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initMobileNav();
  initCopyButtons();
  initReveal();
  initLightbox();
  initReleases();
});
