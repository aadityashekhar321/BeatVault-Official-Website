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
  apiReleasesUrl: 'https://api.github.com/repos/aadityashekhar321/BeatVault/releases?per_page=15',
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
    tag: 'v1.7.1',
    version: '1.7.1',
    platform: 'Windows 10 / 11 (x64)',
    releasePageUrl: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/v1.7.1',
    installer: {
      filename: 'BeatVault-Setup.exe',
      label: 'Windows Setup Installer (.exe)',
      sizeLabel: '35.3 MB',
      bytes: 37057923,
      sha256: '4ede8cd63eea930b69146508dd4659bbb9314230b39248b8352c4d43001581a6',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v1.7.1/BeatVault-Setup.exe',
    },
    portable: {
      filename: 'BeatVault.exe',
      label: 'Portable Single Executable (.exe)',
      sizeLabel: '34.6 MB',
      bytes: 36253710,
      sha256: '02d5294208be8b6914bc98ebfcce6e424b63cd82347df55247f1f4dc2e7c5f63',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v1.7.1/BeatVault.exe',
    },
    publishedAt: null,
  },
  android: {
    tag: 'android-v1.7.5',
    version: '1.7.5',
    versionCode: 175,
    platform: 'Android 7.0+ (API 24+ • Signed Release APK)',
    releasePageUrl: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/android-v1.7.5',
    apk: {
      filename: 'BeatVault-v1.7.5-android.apk',
      label: 'Android APK (Universal Signed)',
      sizeLabel: '57.6 MB',
      bytes: 60398404,
      sha256: '08ab4f57fdc7c8d9d038c01c26003ce5dc26c6a010dace56f3afd7bdb96877b2',
      url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/android-v1.7.5/BeatVault-v1.7.5-android.apk',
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

/**
 * Fetches live release metadata from GitHub Releases API (non-blocking).
 * Cleanly separates Windows releases (`v*` tags) from Android releases (`android-v*` tags).
 */
export async function fetchLiveReleases() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(GITHUB_CONFIG.apiReleasesUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`GitHub API HTTP ${res.status}`);
    }

    const releases = await res.json();
    if (!Array.isArray(releases)) {
      throw new Error('Unexpected GitHub API response');
    }

    const valid = releases.filter((r) => !r.draft);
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
          sha256: normalizeSha256(setupAsset.digest) || (setupAsset.name === RELEASES_FALLBACK.windows.installer.filename && winRelease.tag_name === RELEASES_FALLBACK.windows.tag ? RELEASES_FALLBACK.windows.installer.sha256 : null),
          url: setupAsset.browser_download_url,
        };
      }
      if (portableAsset) {
        resolved.windows.portable = {
          filename: portableAsset.name,
          label: 'Portable Single Executable (.exe)',
          sizeLabel: formatBytes(portableAsset.size) || resolved.windows.portable.sizeLabel,
          bytes: portableAsset.size,
          sha256: normalizeSha256(portableAsset.digest) || (portableAsset.name === RELEASES_FALLBACK.windows.portable.filename && winRelease.tag_name === RELEASES_FALLBACK.windows.tag ? RELEASES_FALLBACK.windows.portable.sha256 : null),
          url: portableAsset.browser_download_url,
        };
      }
    }

    if (androidRelease) {
      resolved.android.tag = androidRelease.tag_name;
      resolved.android.version = androidRelease.tag_name.replace(/^android-v?/i, '');
      resolved.android.releasePageUrl = androidRelease.html_url;
      resolved.android.publishedAt = androidRelease.published_at;

      const apkAsset = androidRelease.assets.find((a) => /\.apk$/i.test(a.name));
      if (apkAsset) {
        resolved.android.apk = {
          filename: apkAsset.name,
          label: 'Android APK (Universal)',
          sizeLabel: formatBytes(apkAsset.size) || resolved.android.apk.sizeLabel,
          bytes: apkAsset.size,
          sha256: normalizeSha256(apkAsset.digest),
          url: apkAsset.browser_download_url,
        };
      }
    }

    return resolved;
  } catch (err) {
    clearTimeout(timer);
    return {
      live: false,
      error: err?.message || 'Fallback release config active',
      windows: structuredClone(RELEASES_FALLBACK.windows),
      android: structuredClone(RELEASES_FALLBACK.android),
      recent: [],
    };
  }
}
