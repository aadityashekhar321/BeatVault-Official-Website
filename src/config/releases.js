/**
 * Central Release & Download Configuration for BeatVault Official Website.
 *
 * Update ONLY this file (or let live GitHub Releases API hydration run automatically)
 * when publishing new BeatVault Windows (`v*`) or Android (`android-v*`) releases.
 */

export const GITHUB_CONFIG = {
  owner: 'aadityashekhar321',
  repo: 'BeatVault',
  repoUrl: 'https://github.com/aadityashekhar321/BeatVault',
  releasesUrl: 'https://github.com/aadityashekhar321/BeatVault/releases',
  apiReleasesUrl: 'https://api.github.com/repos/aadityashekhar321/BeatVault/releases?per_page=30',
  actionsUrl: 'https://github.com/aadityashekhar321/BeatVault/actions',
  licenseUrl: 'https://github.com/aadityashekhar321/BeatVault/blob/main/LICENSE',
};

/**
 * Verified baseline release metadata (used immediately on initial render and as
 * offline/rate-limit fallback if the GitHub API is unreachable in the visitor's browser).
 * Windows and Android ship under separate GitHub Release tags (`v*` vs `android-v*`).
 */
export const RELEASES_FALLBACK = {
  windows: {
    tag: 'v1.8.2',
    version: '1.8.2',
    platform: 'Windows 10 / 11 (x64)',
    releasePageUrl: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/v1.8.2',
    installer: {
      filename: 'BeatVault-Setup.exe',
      label: 'Windows Setup Installer (.exe)',
      sizeLabel: '35.6 MB',
      bytes: 37319594,
      sha256: '63556caa48584124cca48a15166913a8d10111ee0c0c34a91332a15f72411b7b',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v1.8.2/BeatVault-Setup.exe',
    },
    portable: {
      filename: 'BeatVault.exe',
      label: 'Portable Single Executable (.exe)',
      sizeLabel: '34.8 MB',
      bytes: 36515541,
      sha256: 'dbcc9fb508cafbe47e517a8e785095d92e8f12fa1ae64b44d6d5a2e650316a70',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v1.8.2/BeatVault.exe',
    },
    publishedAt: null,
  },
  android: {
    tag: 'android-v1.8.2',
    version: '1.8.2',
    versionCode: 189,
    platform: 'Android 7.0+ (API 24+ • Signed Release APK)',
    releasePageUrl: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/android-v1.8.2',
    apk: {
      filename: 'BeatVault-v1.8.2-android.apk',
      label: 'Android APK (Universal Signed)',
      sizeLabel: '57.9 MB',
      bytes: 60669790,
      sha256: '06caaab1d34babb2ff82c2b226293d2062651be8116ff56a2d6495f130ff4b68',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/android-v1.8.2/BeatVault-v1.8.2-android.apk',
    },
    publishedAt: null,
  },
};

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
}

export function normalizeSha256(digest) {
  if (!digest || typeof digest !== 'string') return null;
  const cleaned = digest.replace(/^sha256:/i, '').trim().toLowerCase();
  return /^[a-f0-9]{64}$/.test(cleaned) ? cleaned : null;
}

function summarizeReleaseBody(body) {
  if (!body || typeof body !== 'string') return '';
  const cleaned = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > 180 ? `${cleaned.slice(0, 177).trimEnd()}...` : cleaned;
}

/**
 * Fetches live release metadata from GitHub Releases API (non-blocking).
 * Cleanly separates Windows releases (`v*` tags) from Android releases (`android-v*` tags).
 */
export async function fetchLiveReleases() {
  let fallbackController = null;
  let fallbackTimer = null;
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(6500)
      : (() => {
          fallbackController = new AbortController();
          fallbackTimer = setTimeout(() => fallbackController.abort(), 6500);
          return fallbackController.signal;
        })();

  try {
    const res = await fetch(GITHUB_CONFIG.apiReleasesUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      signal,
    });
    if (fallbackTimer) clearTimeout(fallbackTimer);

    if (!res.ok) {
      throw new Error(`GitHub API HTTP ${res.status}`);
    }

    const releases = await res.json();
    if (!Array.isArray(releases)) {
      throw new Error('Unexpected GitHub API response');
    }

    const valid = releases.filter((r) => !r.draft && !r.prerelease);
    const winRelease = valid.find(
      (r) =>
        /^v\d+/i.test(r.tag_name || '') &&
        Array.isArray(r.assets) &&
        r.assets.some((a) => /\.exe$/i.test(a.name || ''))
    );
    const androidRelease = valid.find(
      (r) =>
        /^android-v?\d+/i.test(r.tag_name || '') &&
        Array.isArray(r.assets) &&
        r.assets.some((a) => /\.apk$/i.test(a.name || ''))
    );

    const resolved = {
      live: Boolean(winRelease || androidRelease),
      windows: structuredClone(RELEASES_FALLBACK.windows),
      android: structuredClone(RELEASES_FALLBACK.android),
      recent: valid.slice(0, 6).map((r) => ({
        tag: r.tag_name,
        name: r.name || r.tag_name,
        summary: summarizeReleaseBody(r.body),
        publishedAt: r.published_at || null,
        url: r.html_url || `${GITHUB_CONFIG.releasesUrl}/tag/${r.tag_name}`,
        isAndroid: /^android-/i.test(r.tag_name || ''),
        assets: (r.assets || []).map((a) => ({
          name: a.name,
          size: a.size,
          url: a.browser_download_url,
          downloadCount: a.download_count,
        })),
      })),
    };

    if (winRelease) {
      resolved.windows.tag = winRelease.tag_name;
      resolved.windows.version = winRelease.tag_name.replace(/^v/i, '');
      resolved.windows.releasePageUrl = winRelease.html_url;
      resolved.windows.publishedAt = winRelease.published_at;

      const setupAsset =
        winRelease.assets.find((a) => /setup.*\.exe$/i.test(a.name)) ||
        winRelease.assets.find((a) => /\.exe$/i.test(a.name));
      const portableAsset = winRelease.assets.find(
        (a) => /\.exe$/i.test(a.name) && (!setupAsset || a.name !== setupAsset.name)
      );

      if (setupAsset) {
        resolved.windows.installer = {
          filename: setupAsset.name,
          label: 'Windows Setup Installer (.exe)',
          sizeLabel: formatBytes(setupAsset.size) || resolved.windows.installer.sizeLabel,
          bytes: setupAsset.size,
          sha256:
            normalizeSha256(setupAsset.digest) ||
            (setupAsset.name === RELEASES_FALLBACK.windows.installer.filename &&
            winRelease.tag_name === RELEASES_FALLBACK.windows.tag
              ? RELEASES_FALLBACK.windows.installer.sha256
              : null),
          url: setupAsset.browser_download_url,
        };
      }
      if (portableAsset) {
        resolved.windows.portable = {
          filename: portableAsset.name,
          label: 'Portable Single Executable (.exe)',
          sizeLabel: formatBytes(portableAsset.size) || resolved.windows.portable.sizeLabel,
          bytes: portableAsset.size,
          sha256:
            normalizeSha256(portableAsset.digest) ||
            (portableAsset.name === RELEASES_FALLBACK.windows.portable.filename &&
            winRelease.tag_name === RELEASES_FALLBACK.windows.tag
              ? RELEASES_FALLBACK.windows.portable.sha256
              : null),
          url: portableAsset.browser_download_url,
        };
      }
    }

    if (androidRelease) {
      resolved.android.tag = androidRelease.tag_name;
      resolved.android.version = androidRelease.tag_name.replace(/^android-v?/i, '');
      resolved.android.versionCode =
        androidRelease.tag_name === RELEASES_FALLBACK.android.tag ? RELEASES_FALLBACK.android.versionCode : null;
      resolved.android.releasePageUrl = androidRelease.html_url;
      resolved.android.publishedAt = androidRelease.published_at;

      const apkAsset = androidRelease.assets.find((a) => /\.apk$/i.test(a.name));
      if (apkAsset) {
        resolved.android.apk = {
          filename: apkAsset.name,
          label: 'Android APK (Universal Signed)',
          sizeLabel: formatBytes(apkAsset.size) || resolved.android.apk.sizeLabel,
          bytes: apkAsset.size,
          sha256:
            normalizeSha256(apkAsset.digest) ||
            (apkAsset.name === RELEASES_FALLBACK.android.apk.filename &&
            androidRelease.tag_name === RELEASES_FALLBACK.android.tag
              ? RELEASES_FALLBACK.android.apk.sha256
              : null),
          url: apkAsset.browser_download_url,
        };
      }
    }

    return resolved;
  } catch (err) {
    if (fallbackTimer) clearTimeout(fallbackTimer);
    return {
      live: false,
      error: err?.message || 'Fallback release config active',
      windows: structuredClone(RELEASES_FALLBACK.windows),
      android: structuredClone(RELEASES_FALLBACK.android),
      recent: [],
    };
  }
}
