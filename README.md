<div align="center">

<img src="public/assets/images/logo-192.png" width="96" height="96" alt="BeatVault Logo" />

# BeatVault Official Website

**The official multi-page product launch website for [BeatVault](https://github.com/aadityashekhar321/BeatVault) — Multi-Platform Music Archival, Synced Lyrics Workstation & Native Android App**

[![Live Website](https://img.shields.io/badge/Live%20Site-beatvault--app.pages.dev-63539B?style=flat-square&logo=cloudflarepages)](https://beatvault-app.pages.dev/)
[![Website CI](https://github.com/aadityashekhar321/BeatVault-Official-Website/actions/workflows/ci.yml/badge.svg)](https://github.com/aadityashekhar321/BeatVault-Official-Website/actions/workflows/ci.yml)
[![Stack](https://img.shields.io/badge/Stack-Vite%206%20%7C%20Tailwind%203.4%20%7C%20ESM-68DCA6?style=flat-square)](package.json)
[![Playwright E2E](https://img.shields.io/badge/Playwright-8%20E2E%20Tests-2EAD33?style=flat-square&logo=playwright)](tests/e2e/site.spec.js)
[![Windows Release](https://img.shields.io/badge/Windows-v1.7.9-10b981?style=flat-square&logo=github)](https://github.com/aadityashekhar321/BeatVault/releases/tag/v1.7.9)
[![Android Release](https://img.shields.io/badge/Android-android--v1.7.10-3198DC?style=flat-square&logo=android)](https://github.com/aadityashekhar321/BeatVault/releases/tag/android-v1.7.10)

[Live Website](https://beatvault-app.pages.dev/) • [Pages & Features](#pages--interactive-modules) • [Design & Security](#design-system-accessibility--security) • [Quick Start](#getting-started) • [Testing & CI](#testing-csp--ci) • [Release Sync](#release-sync--download-configuration) • [Deployment](#hosting--deployment)

</div>

---

## Ecosystem & Repository Isolation

This project lives in its own dedicated repository (`BeatVault-Official-Website`) so web dependencies, Vite builds, Cloudflare Pages deploys, and Playwright tests remain completely decoupled from the BeatVault Windows Desktop and Android application codebase.

| Resource | Link |
| :--- | :--- |
| **Live Production Website** | [beatvault-app.pages.dev](https://beatvault-app.pages.dev/) |
| **Website Repository** | [aadityashekhar321/BeatVault-Official-Website](https://github.com/aadityashekhar321/BeatVault-Official-Website) |
| **Main App Repository** | [aadityashekhar321/BeatVault](https://github.com/aadityashekhar321/BeatVault) |
| **Windows Desktop GUI (`v1.7.9`)** | [`BeatVault/gui/`](https://github.com/aadityashekhar321/BeatVault/tree/main/gui) |
| **Android APK Source (`android-v1.7.10`)** | [`BeatVault/BeatVault-Android/`](https://github.com/aadityashekhar321/BeatVault/tree/main/BeatVault-Android) |

---

## Pages & Interactive Modules

Built with **Vite 6**, compiled **Tailwind CSS v3.4**, and modular **Vanilla ES Modules** — zero runtime framework bloat and zero Tailwind Play CDN dependency in production.

| Route | Script Module | Purpose & Key Interactive Elements |
| :--- | :--- | :--- |
| [`index.html`](index.html) | [`src/scripts/home.js`](src/scripts/home.js) | Hero studio preview console (4 switchable accent themes, rotating vinyl view, synced lyrics panel, keyboard-accessible seekbar), Desktop (`v1.7.9`) & Android (`v1.7.10`) screenshot showcase with native `<dialog>` lightbox, and quick download cards. |
| [`features.html`](features.html) | [`src/scripts/features.js`](src/scripts/features.js) | Interactive 4-stage archival pipeline explorer (`platform_service.py`, `downloader.py`, FFmpeg / `ffmpeg-kit-audio` JNI, Mutagen + LRCLIB), accent theme switcher, duplicate vault rescan simulation, mini-player demo, synced lyrics demo, and Windows vs Android parity matrix. |
| [`downloads.html`](downloads.html) | [`src/scripts/downloads.js`](src/scripts/downloads.js) | Platform spotlight switcher (`v*` Windows vs `android-v*` Android), live GitHub Releases API hydration with static fallback, one-click **SHA-256 checksum copy buttons**, source/test CLI tabs, and recent changelog feed. |
| [`docs.html`](docs.html) | [`src/scripts/docs.js`](src/scripts/docs.js) | Architecture layer inspector (Core Python, Windows PyWebView Shell, Android Chaquopy/Kotlin Bridge), interactive loopback HTTP route explorer (`/api/health`, `/api/load_playlist`, `/api/search_single_song`, `/api/start_download`, `/api/stream`), HTTP 206 byte-range scrubber demo, and OS storage paths. |
| [`404.html`](404.html) | [`src/scripts/main.js`](src/scripts/main.js) | Branded 404 fallback route sharing site navigation and theme state. |

Shared navigation, theme state, scroll reveals, WAI-ARIA tab/slider helpers, and lightbox orchestration live in [`src/scripts/main.js`](src/scripts/main.js).

---

## Design System, Accessibility & Security

- **Obsidian Sonic Design System:** Defined in [`tailwind.config.js`](tailwind.config.js) with Dark Obsidian (`#111318`, default) and Light Studio (`#F9F9FF`) modes, persistent `localStorage` (`bv-site-theme`) state, `<meta name="color-scheme">` synchronization, and an inline pre-paint bootstrap script preventing flash-of-unstyled-theme (FOUT/FOUC).
- **WCAG AA Accent Palette (`src/config/themes.js`):** Four studio themes — **Sonic Green**, **Cyber Cyan**, **Velvet Violet**, and **Sunset Amber** (calibrated to `#B45309` in light mode for accessible contrast) — paired with `Sora`, `Geist`, and `Geist Mono` typography.
- **Accessibility & Motion:** Keyboard-navigable WAI-ARIA tablists/tabpanels and seek sliders, native modal `<dialog>` focus management, GPU-composited Web Animations API (WAAPI) transitions, and `prefers-reduced-motion` support.
- **Security Headers & Caching ([`public/_headers`](public/_headers)):** Enforces strict `Content-Security-Policy` (pinning the inline theme bootstrap script by SHA-256 hash), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `upgrade-insecure-requests`, and immutable `/assets/*` caching on Cloudflare Pages.
- **SEO & Web App Metadata:** Configured via [`public/robots.txt`](public/robots.txt), [`public/sitemap.xml`](public/sitemap.xml), [`public/site.webmanifest`](public/site.webmanifest), canonical URLs, and Open Graph / Twitter cards.

---

## Project Structure

```text
BeatVault-Official-Website/
├── index.html                        # Home page, studio console preview & screenshot lightbox
├── features.html                     # Pipeline stages, theme demos & desktop/mobile parity matrix
├── downloads.html                    # Platform-separated releases, SHA-256 copy & CLI snippets
├── docs.html                         # Architecture layers, HTTP loopback explorer & OS paths
├── 404.html                          # Branded 404 fallback page
├── src/
│   ├── config/
│   │   ├── releases.js               # GitHub Releases API client + offline baseline fallback
│   │   └── themes.js                 # Shared Obsidian Sonic accent tokens (light/dark WCAG contrast)
│   ├── scripts/
│   │   ├── main.js                   # Shared theme sync, mobile menu, reveals, ARIA & lightbox
│   │   ├── home.js                   # Home console & screenshot category filtering
│   │   ├── features.js               # Pipeline tabs, vault rescan & mini-player demos
│   │   ├── downloads.js              # Platform spotlight, CLI tabs & live release feed
│   │   └── docs.js                   # Layer inspector, JSON explorer & HTTP 206 demo
│   └── styles/
│       └── main.css                  # Compiled Tailwind CSS entry & motion rules
├── public/
│   ├── _headers                      # Cloudflare Pages security (CSP + headers) & cache rules
│   ├── robots.txt                    # Search crawler directives
│   ├── sitemap.xml                   # Canonical route sitemap
│   ├── site.webmanifest              # Web manifest & app icons
│   └── assets/
│       ├── images/                   # Brand marks, favicons & 4 studio vinyl SVG covers
│       └── screenshots/              # Desktop (v1.7.9) & Android (v1.7.10) WebP captures
├── tests/
│   └── e2e/
│       ├── preview-with-headers.mjs  # Local dist/ HTTP server enforcing public/_headers rules
│       └── site.spec.js              # 8 Chromium Playwright E2E scenarios
├── .github/workflows/ci.yml          # Syntax check, Vite build, CSP hash check & Playwright CI
├── playwright.config.js              # Playwright runner config
├── vite.config.js                    # Multi-page Vite config (`base: './'`)
├── tailwind.config.js                # Design system tokens
├── postcss.config.js                 # Tailwind + Autoprefixer pipeline
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm**

```powershell
git clone https://github.com/aadityashekhar321/BeatVault-Official-Website.git
cd BeatVault-Official-Website
npm install
npm run dev
```

### Available `npm` Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite development server with hot module reload (default port `5173`). |
| `npm run build` | Compiles production static bundles into `dist/` (uses `base: './'` for subpath portability). |
| `npm run preview` | Serves the compiled `dist/` bundle locally via Vite on port `4173`. |
| `npm run test:e2e` | Runs the Playwright Chromium test suite against `tests/e2e/preview-with-headers.mjs`. |
| `npm run test:e2e:ui` | Opens Playwright's interactive UI test runner for debugging E2E specs. |

---

## Testing, CSP & CI

Every push and pull request targeting `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on `ubuntu-latest`:

1. **JS Syntax Check:** Executes `node --check` on every ES module inside `src/config/` and `src/scripts/`.
2. **Production Build:** Runs `npm run build` (`vite build`) and confirms all 5 built pages (`index.html`, `features.html`, `downloads.html`, `docs.html`, `404.html`) exist inside `dist/`.
3. **CSP Hash Integrity:** Computes the SHA-256 digest of the inline bootstrap `<script>` in every built HTML page and asserts it matches the `script-src` allowlist in `public/_headers`.
4. **Playwright E2E Suite (8 Tests):** Executes [`tests/e2e/site.spec.js`](tests/e2e/site.spec.js) against [`tests/e2e/preview-with-headers.mjs`](tests/e2e/preview-with-headers.mjs) (Desktop `1280×800` & Mobile `390×844`) checking zero console/page errors, zero CSP violations, zero mobile horizontal overflow, image loading, `404` handling, theme persistence, scroll reveals, WAI-ARIA keyboard navigation, WAAPI hover stability, live GitHub release hydration, and docs JSON sync.

To run the full browser verification suite locally:

```powershell
npm run build
npx playwright install chromium   # first time only
npm run test:e2e
```

> **Note:** If you ever modify the inline bootstrap `<script>` inside the `<head>` of the HTML pages, update its SHA-256 hash in `public/_headers` (`ci.yml` verifies this automatically).

---

## Release Sync & Download Configuration

All repository metadata and release hydration logic live in [`src/config/releases.js`](src/config/releases.js):

1. **Live GitHub Releases Sync (`fetchLiveReleases`):** On initial load (cached 5 minutes in `sessionStorage` under `bv-live-releases-v1`), the frontend queries `https://api.github.com/repos/aadityashekhar321/BeatVault/releases?per_page=30` and cleanly separates non-draft releases:
   - **Windows (`v*`):** Matches the latest tag starting with `v` containing `.exe` setup/portable binaries (`BeatVault-Setup.exe`, `BeatVault.exe`).
   - **Android (`android-v*`):** Matches the latest tag starting with `android-v` containing the universal signed `.apk` (`BeatVault-v*-android.apk`).
2. **Offline / First-Paint Baseline (`RELEASES_FALLBACK`):** When offline or before API hydration completes, pages display verified fallback versions, byte sizes, and SHA-256 digests. When cutting a new release or overwriting a release asset, keep these two files aligned if you want initial first-paint metadata to match immediately:
   - [`src/config/releases.js`](src/config/releases.js) (`RELEASES_FALLBACK`)
   - [`downloads.html`](downloads.html) (static SHA-256 display blocks & `data-copy-text` attributes)

---

## Hosting & Deployment

### Keep Binaries on GitHub Releases

Do **not** commit compiled installers or APKs (`BeatVault-Setup.exe` at ~35.5 MB, `BeatVault.exe` at ~34.8 MB, or `BeatVault-v1.7.10-android.apk` at ~57.8 MB) into this website repository:
- Cloudflare Pages enforces a **25 MB maximum file size** per static asset.
- Storing binaries in Git bloats repository clones and slows CI builds.
- **GitHub Releases** hosts automated CI builds from BeatVault's `build-release.yml` (`v*`) and `build-android-apk.yml` (`android-v*`) pipelines with native asset digests and download links consumed directly by `src/config/releases.js`.

### Static Hosting Comparison

| Platform | Free Tier Limits | GitHub Integration | HTTPS & Custom Domain | Fit for BeatVault Website |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Pages** *(Active)* | Unlimited bandwidth; 500 builds/mo; 25 MB/file max (binaries offloaded to GitHub Releases) | Native GitHub App auto-deploy | Automated SSL + global Anycast CDN | **Best fit:** unlimited free bandwidth, supports `public/_headers` CSP rules natively, zero commercial restrictions. |
| **GitHub Pages** | 100 GB/mo soft bandwidth limit | Native Actions workflow | Free HTTPS + custom domain | Good zero-external-account alternative (`base: './'` supports subpath URLs). Note: custom CSP headers cannot be sent via `_headers` on GitHub Pages. |
| **Netlify** | 100 GB/mo bandwidth; 300 build mins/mo | Native GitHub App | Free Let's Encrypt SSL | Clean DX, though capped at 100 GB/mo bandwidth on free tier. |
| **Vercel** | 100 GB/mo bandwidth; Hobby plan non-commercial clause | Native GitHub App | Free SSL | Built primarily for Next.js SSR apps rather than pure static Vite bundles. |
| **Firebase Hosting** | 10 GB storage; ~360 MB/day free egress | CLI / GitHub Action | Free SSL | Strict daily egress cap makes it unsuitable for public download traffic spikes. |

### Normal Update Workflow (`main` -> CI + Live Site)

1. Edit HTML/CSS/JS locally and test with `npm run build` (and `npm run test:e2e` if available).
2. Commit and push to `main`:
   ```powershell
   git status
   git add <files>
   git commit -m "chore: describe your website update"
   git push origin main
   ```
3. **GitHub Actions CI** validates syntax, CSP hashes, and Playwright E2E checks while **Cloudflare Pages** automatically builds (`npm run build`) and publishes `dist/` to [beatvault-app.pages.dev](https://beatvault-app.pages.dev/).

<details>
<summary>Initial Setup Reference (Cloudflare Pages / GitHub Pages)</summary>

- **Cloudflare Pages:** **Workers & Pages -> Create -> Pages -> Connect to Git** -> select `aadityashekhar321/BeatVault-Official-Website` -> Framework preset `Vite` -> Build command `npm run build` -> Output directory `dist`.
- **GitHub Pages Alternative:** Enable **Settings -> Pages -> GitHub Actions** and add a workflow running `npm ci && npm run build` + `actions/upload-pages-artifact` / `actions/deploy-pages` targeting `dist/`.

</details>

---

## License

Website source and assets are licensed alongside the main project under the [BeatVault MIT License](https://github.com/aadityashekhar321/BeatVault/blob/main/LICENSE).
