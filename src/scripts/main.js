import { GITHUB_CONFIG, RELEASES_FALLBACK, fetchLiveReleases } from '../config/releases.js';

const THEME_KEY = 'bv-site-theme';
const RELEASE_CACHE_KEY = `bv-live-releases-v2-${RELEASES_FALLBACK.windows.version}-${RELEASES_FALLBACK.android.version}`;
const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000;

document.documentElement.classList.add('bv-js');

let supportsDisplayTransitionCache;

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function canTransitionDisplay() {
  if (supportsDisplayTransitionCache !== undefined) return supportsDisplayTransitionCache;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    supportsDisplayTransitionCache = false;
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransitionCache = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransitionCache;
}

export function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

export async function waitForAnimations(el, timeoutMs = 450) {
  if (!el || typeof el.getAnimations !== 'function') return;
  const anims = el.getAnimations({ subtree: true });
  if (!anims.length) return;
  await Promise.race([
    Promise.allSettled(anims.map((a) => a.finished)),
    new Promise((r) => setTimeout(r, timeoutMs)),
  ]);
}

export function formatClockTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function initSeekBar({ trackEl, fillEl, curTimeEl, getDurationSec, getCurrentSec, onSeek }) {
  if (!trackEl) return;

  const commitRatio = (rawRatio) => {
    const ratio = Math.max(0, Math.min(1, rawRatio));
    const dur = Math.max(1, Number(getDurationSec?.() || 1));
    const sec = Math.round(ratio * dur);
    const pct = Math.round(ratio * 100);
    if (fillEl) fillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    trackEl.setAttribute('aria-valuenow', String(pct));
    if (curTimeEl) curTimeEl.textContent = formatClockTime(sec);
    onSeek?.(sec, ratio);
  };

  trackEl.addEventListener('click', (e) => {
    const rect = trackEl.getBoundingClientRect();
    if (!rect.width) return;
    commitRatio((e.clientX - rect.left) / rect.width);
  });

  trackEl.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const dur = Math.max(1, Number(getDurationSec?.() || 1));
    const curVal =
      typeof getCurrentSec === 'function'
        ? (getCurrentSec() / dur) * 100
        : Number(trackEl.getAttribute('aria-valuenow') || '0');
    let nextVal = curVal;
    if (e.key === 'ArrowRight') nextVal = curVal + 5;
    else if (e.key === 'ArrowLeft') nextVal = curVal - 5;
    else if (e.key === 'Home') nextVal = 0;
    else if (e.key === 'End') nextVal = 100;
    commitRatio(nextVal / 100);
  });
}

export function animateSwap(el, options = {}) {
  if (!el || prefersReducedMotion() || typeof el.animate !== 'function') return;
  el.getAnimations().forEach((anim) => anim.cancel());
  const { duration = 220, y = 6, scale = 1 } = options;
  el.animate(
    [
      { opacity: 0.25, transform: `translateY(${y}px) scale(${scale})` },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ],
    { duration, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
  );
}

export function getSavedTheme() {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'light' || val === 'dark' ? val : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(theme, persist = true) {
  const isDark = theme !== 'light';
  const resolvedScheme = isDark ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', isDark);

  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) {
    schemeMeta.setAttribute('content', resolvedScheme);
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, resolvedScheme);
    } catch {
      // ignore storage errors
    }
  }

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(!isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light studio mode' : 'Switch to dark obsidian mode');
    const icon = btn.querySelector('[data-theme-icon]');
    const label = btn.querySelector('[data-theme-label]');
    if (icon) icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    if (label) label.textContent = isDark ? 'Light' : 'Dark';
  });

  document.dispatchEvent(new CustomEvent('bv:theme-change', { detail: { theme: resolvedScheme } }));
}

function initThemeToggle() {
  applyTheme(getSavedTheme(), false);
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next, true);
      const icon = btn.querySelector('[data-theme-icon]');
      if (icon && !prefersReducedMotion() && typeof icon.animate === 'function') {
        icon.getAnimations().forEach((a) => a.cancel());
        icon.animate(
          [
            { transform: 'rotate(-75deg) scale(0.8)', opacity: 0.5 },
            { transform: 'rotate(0deg) scale(1)', opacity: 1 },
          ],
          { duration: 220, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
      }
    });
  });

  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
      applyTheme(e.newValue, false);
    }
  });
}

function initMobileNav() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!menuBtn || !mobileMenu) return;

  const setOpen = async (open) => {
    const icon = menuBtn.querySelector('.material-symbols-outlined');
    if (open) {
      mobileMenu.removeAttribute('data-closing');
      mobileMenu.hidden = false;
      menuBtn.setAttribute('aria-expanded', 'true');
      if (icon) icon.textContent = 'close';
      return;
    }

    menuBtn.setAttribute('aria-expanded', 'false');
    if (icon) icon.textContent = 'menu';

    if (canTransitionDisplay() || prefersReducedMotion()) {
      mobileMenu.hidden = true;
      return;
    }

    mobileMenu.setAttribute('data-closing', '');
    await waitForAnimations(mobileMenu, 300);
    if (mobileMenu.hasAttribute('data-closing')) {
      mobileMenu.removeAttribute('data-closing');
      mobileMenu.hidden = true;
    }
  };

  menuBtn.addEventListener('click', () => {
    const isClosed = mobileMenu.hasAttribute('hidden') || mobileMenu.hasAttribute('data-closing');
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

function initScrollProgress() {
  const bar = document.querySelector('.scroll-progress-line');
  if (!bar || prefersReducedMotion()) return;
  if (window.CSS?.supports?.('animation-timeline', 'scroll()')) return;

  document.documentElement.classList.add('bv-scroll-js');
  let ticking = false;

  const update = () => {
    ticking = false;
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
}

function initOffscreenMotionPause() {
  const targets = document.querySelectorAll('.hero-aura, .vinyl-spinning, #hero-eq-bars, #mini-eq-bars, #docs-eq-bars');
  if (!targets.length || typeof IntersectionObserver !== 'function') return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('bv-offscreen', !entry.isIntersecting);
      });
    },
    { threshold: 0 }
  );

  targets.forEach((t) => observer.observe(t));

  document.addEventListener('visibilitychange', () => {
    targets.forEach((t) => {
      if (document.hidden) t.classList.add('bv-offscreen');
    });
  });
}

export function initAllTablists() {
  document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    const syncRovingTabindex = (activeTab) => {
      tabs.forEach((t) => {
        const isSel = t === activeTab || t.getAttribute('aria-selected') === 'true';
        t.setAttribute('tabindex', isSel ? '0' : '-1');
      });
    };

    const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    syncRovingTabindex(initial);

    const isVertical = tablist.getAttribute('aria-orientation') === 'vertical';

    tablist.addEventListener('click', (e) => {
      const btn = e.target.closest('[role="tab"]');
      if (btn && tablist.contains(btn)) {
        syncRovingTabindex(btn);
      }
    });

    tablist.addEventListener('keydown', (e) => {
      const current = document.activeElement;
      const idx = tabs.indexOf(current);
      if (idx === -1) return;

      const nextKey = isVertical ? 'ArrowDown' : 'ArrowRight';
      const prevKey = isVertical ? 'ArrowUp' : 'ArrowLeft';

      let targetIdx = null;
      if (e.key === nextKey || (!isVertical && e.key === 'ArrowDown')) {
        targetIdx = (idx + 1) % tabs.length;
      } else if (e.key === prevKey || (!isVertical && e.key === 'ArrowUp')) {
        targetIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        targetIdx = 0;
      } else if (e.key === 'End') {
        targetIdx = tabs.length - 1;
      }

      if (targetIdx === null) return;
      e.preventDefault();
      const targetTab = tabs[targetIdx];
      syncRovingTabindex(targetTab);
      targetTab.focus();
      targetTab.click();
    });
  });
}

function initCopyButtons() {
  const copyTimers = new WeakMap();

  document.querySelectorAll('[data-copy-target], [data-copy-text]').forEach((btn) => {
    const labelEl = btn.querySelector('[data-copy-label]');
    const iconEl = btn.querySelector('[data-copy-icon]');
    const origLabel = labelEl ? labelEl.textContent : btn.textContent;
    const origIcon = iconEl ? iconEl.textContent : null;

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

      if (labelEl) {
        labelEl.textContent = 'Copied!';
      } else {
        btn.textContent = 'Copied!';
      }
      if (iconEl) iconEl.textContent = 'check';
      animateSwap(btn, { duration: 180, y: 0, scale: 0.96 });

      const prevTimer = copyTimers.get(btn);
      if (prevTimer) clearTimeout(prevTimer);

      const timer = setTimeout(() => {
        if (labelEl) {
          labelEl.textContent = origLabel;
        } else {
          btn.textContent = origLabel;
        }
        if (iconEl && origIcon) iconEl.textContent = origIcon;
      }, 1500);
      copyTimers.set(btn, timer);
    });
  });
}

function initReveal() {
  document.querySelectorAll('[data-reveal-group]').forEach((group) => {
    Array.from(group.children).forEach((child, idx) => {
      child.style.setProperty('--bv-i', String(Math.min(idx, 5)));
    });
  });

  const nodes = document.querySelectorAll('[data-reveal]');
  if (!nodes.length) return;

  if (prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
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

  const allTriggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
  let visibleTriggers = allTriggers;
  let activeIdx = 0;

  const getVisibleTriggers = () => {
    const filtered = allTriggers.filter((el) => {
      const card = el.closest('[data-showcase-category]');
      return !card || (!card.hidden && !card.classList.contains('hidden'));
    });
    return filtered.length ? filtered : allTriggers;
  };

  const closeTopLayer = async () => {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    if (!supportsTopLayerExit() && !prefersReducedMotion()) {
      dialog.setAttribute('data-closing', '');
      await waitForAnimations(dialog, 320);
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };

  const showAt = (idx, direction = 0) => {
    visibleTriggers = getVisibleTriggers();
    if (!visibleTriggers.length) return;
    activeIdx = (idx + visibleTriggers.length) % visibleTriggers.length;
    const item = visibleTriggers[activeIdx];
    const src = item.getAttribute('data-lightbox-src');
    const title = item.getAttribute('data-lightbox-title') || '';
    const desc = item.getAttribute('data-lightbox-desc') || '';
    const badge = item.getAttribute('data-lightbox-badge') || '';

    if (imgEl && src) {
      imgEl.src = src;
      imgEl.alt = title || 'BeatVault preview screenshot';
      if (direction !== 0 && !prefersReducedMotion() && typeof imgEl.animate === 'function') {
        imgEl.getAnimations().forEach((a) => a.cancel());
        imgEl.animate(
          [
            { opacity: 0.2, transform: `translateX(${direction * 14}px)` },
            { opacity: 1, transform: 'translateX(0)' },
          ],
          { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
        );
      }
    }
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
    if (badgeEl) badgeEl.textContent = badge;
  };

  allTriggers.forEach((el) => {
    el.addEventListener('click', () => {
      if (dialog.hasAttribute('data-closing')) {
        dialog.removeAttribute('data-closing');
        if (dialog.open && typeof dialog.close === 'function') dialog.close();
      }
      visibleTriggers = getVisibleTriggers();
      const idx = Math.max(0, visibleTriggers.indexOf(el));
      showAt(idx, 0);
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    });
  });

  closeBtn?.addEventListener('click', closeTopLayer);
  prevBtn?.addEventListener('click', () => showAt(activeIdx - 1, -1));
  nextBtn?.addEventListener('click', () => showAt(activeIdx + 1, 1));

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer();
  });

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      closeTopLayer();
    }
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      showAt(activeIdx - 1, -1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      showAt(activeIdx + 1, 1);
    }
  });
}

async function getCachedOrLiveReleases() {
  try {
    const raw = sessionStorage.getItem(RELEASE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.data?.live && Date.now() - parsed.ts < RELEASE_CACHE_TTL_MS) {
        return parsed.data;
      }
    }
  } catch {}

  const data = await fetchLiveReleases();
  if (data?.live) {
    try {
      sessionStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    } catch {}
  }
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
    'win.portable.sha256': win.portable.sha256 ? `SHA256: ${win.portable.sha256}` : 'Verify via GitHub Releases',
    'win.portable.sha256Short': win.portable.sha256
      ? `SHA256: ${win.portable.sha256.slice(0, 12)}... • Standalone`
      : 'Single-file executable',
    'android.version': `v${and.version}`,
    'android.tag': and.tag,
    'android.apk.filename': and.apk.filename,
    'android.apk.size': and.apk.sizeLabel || 'Universal APK',
    'android.apk.sha256': and.apk.sha256 ? `SHA256: ${and.apk.sha256}` : 'Verify via GitHub Releases',
    'android.apk.sha256Short': and.apk.sha256
      ? `SHA256: ${and.apk.sha256.slice(0, 12)}... • Signed APK`
      : `Tag ${and.tag} • Built via GitHub Actions`,
  };

  Object.entries(textMap).forEach(([key, value]) => {
    document.querySelectorAll(`[data-release-text="${key}"]`).forEach((el) => {
      el.textContent = value;
    });
  });

  const copyMap = {
    'win.installer.sha256': win.installer.sha256,
    'win.portable.sha256': win.portable.sha256,
    'android.apk.sha256': and.apk.sha256,
  };

  Object.entries(copyMap).forEach(([key, sha]) => {
    document.querySelectorAll(`[data-release-copy="${key}"]`).forEach((btn) => {
      if (sha) {
        btn.setAttribute('data-copy-text', sha);
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
      } else {
        btn.removeAttribute('data-copy-text');
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
      }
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
  initScrollProgress();
  initOffscreenMotionPause();
  initAllTablists();
  initCopyButtons();
  initReveal();
  initLightbox();
  initReleases();
});
