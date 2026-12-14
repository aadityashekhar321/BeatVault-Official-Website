# BeatVault Official Website

The official multi-page static product website for **[BeatVault](https://github.com/aadityashekhar321/BeatVault)** — the open-source, keyless Windows Desktop & Android audio archival and synchronized lyrics studio built with Python, PyWebView, FFmpeg, Mutagen, and Chaquopy.

| Project Resource | Link |
| :--- | :--- |
| **Live Official Website** | [beatvault-app.pages.dev](https://beatvault-app.pages.dev/) |
| **Website Repository** | [aadityashekhar321/BeatVault-Official-Website](https://github.com/aadityashekhar321/BeatVault-Official-Website) |
| **Desktop GUI & Main App Repo** | [aadityashekhar321/BeatVault](https://github.com/aadityashekhar321/BeatVault) ([Desktop GUI `gui/`](https://github.com/aadityashekhar321/BeatVault/tree/main/gui)) |
| **Android APK Source (`android-v1.7.6`)** | [BeatVault-Android](https://github.com/aadityashekhar321/BeatVault/tree/main/BeatVault-Android) |

This project lives in its own isolated repository directory (`BeatVault-Official-Website`) so website dependencies, builds, and deployments remain completely decoupled from the BeatVault desktop and Android source codebase.

---

## Pages & Architecture

- **Framework / Build Tooling:** Vite (`v6.4`) + compiled Tailwind CSS (`v3.4`) + modular Vanilla ES Modules (zero heavy runtime JS framework overhead, zero Tailwind Play CDN dependency in production).
- **Theme System:** Obsidian Sonic Design System (`Sora`, `Geist`, `Geist Mono`) with persistent Dark Obsidian (default) & Light Studio toggle.
- **Pages:**
  - `index.html` — Product overview, interactive 4-theme Vinyl/Lyrics studio console preview, Windows (`v1.7.2`) & Android (`v1.7.6`) screenshot gallery with native `<dialog>` lightbox, direct download cards, source quickstart, and keyboard shortcuts.
  - `features.html` — Interactive 4-stage pipeline explorer (`platform_service.py`, `downloader.py`, FFmpeg / `ffmpeg-kit-audio` JNI, Mutagen + LRCLIB), accent theme switcher, duplicate scanner preview, mini-player demo, synced lyrics demo, and Windows vs Android parity table.
  - `downloads.html` — Live GitHub Releases API hydration (`v*` Windows vs `android-v*` Android separation) with static fallback, interactive platform switcher, verified SHA256 checksum copy buttons, source/test CLI commands, and changelog.
  - `docs.html` — Layer inspector (Core Python / Windows Shell / Android Bridge), interactive local loopback HTTP route explorer (`/api/health`, `/api/load_playlist`, `/api/start_download`, `/api/stream`), HTTP 206 byte-range scrubber demo, and real config/storage paths.

---

## Project Structure

```text
BeatVault-Official-Website/
├── index.html                        # Home page + Interactive Studio Console & Screenshot Lightbox
├── features.html                     # Capabilities, 4-stage pipeline, Windows vs Android parity
├── downloads.html                    # Platform-separated releases, SHA256 hashes & source CLI
├── docs.html                         # Architecture layers, HTTP loopback bridge & storage paths
├── 404.html                          # Branded fallback route page
├── playwright.config.js              # Playwright Chromium E2E test runner config
├── .github/workflows/ci.yml          # Automated JS, CSP hash, Vite build & Playwright E2E CI
├── tests/
│   └── e2e/
│       ├── preview-with-headers.mjs  # Local dist/ preview server enforcing Cloudflare _headers CSP
│       └── site.spec.js              # Multi-route interactive, WAI-ARIA, animation & release E2E suite
├── src/
│   ├── config/
│   │   ├── releases.js               # Single source of truth for GitHub repo & fallback release URLs
│   │   └── themes.js                 # Shared Obsidian Sonic Studio accent palette (WCAG calibrated)
│   ├── scripts/
│   │   ├── main.js                   # Theme + meta sync, mobile nav, scroll bar, WAI-ARIA tabs, lightbox
│   │   ├── home.js                   # Home console player/vinyl/lyrics/theme & screenshot filter logic
│   │   ├── features.js               # Pipeline tabs, accent switcher, vault rescan & mini-player logic
│   │   ├── downloads.js              # Platform spotlight toggle, source CLI tabs & live release feed
│   │   └── docs.js                   # Stack layer inspector, API JSON explorer & HTTP 206 preview
│   └── styles/
│       └── main.css                  # Compiled Tailwind CSS entry + GPU-composited studio animations
├── public/
│   ├── _headers                      # Cloudflare Pages security headers (CSP, XFO) & asset cache rules
│   ├── robots.txt                    # Search crawler directives & sitemap reference
│   ├── sitemap.xml                   # Canonical route index
│   ├── site.webmanifest              # Web app metadata & icons
│   └── assets/
│       ├── images/                   # Optimized app logos, multi-res favicon & studio vinyl SVG covers
│       └── screenshots/              # Captured BeatVault Desktop (v1.7.2) & Android (v1.7.6) UI WebP previews
├── tailwind.config.js                # Obsidian Sonic design tokens (light/dark colors, type, spacing)
├── postcss.config.js
├── vite.config.js                    # Multi-page static build config (`base: './'`)
├── package.json
└── .gitignore
```

---

## Local Development & Production Build

Requires **Node.js 20+** and **npm**.

```powershell
# 1. Install dependencies
npm install

# 2. Start local development server with live reload
npm run dev

# 3. Build optimized static production files into dist/
npm run build

# 4. Preview the compiled dist/ build locally
npm run preview

# 5. (Optional locally; runs automatically in GitHub Actions CI) Run Playwright E2E tests
npx playwright install chromium
npm run test:e2e
```

`vite.config.js` configures `base: './'`, ensuring generated HTML/CSS/JS work cleanly on root custom domains as well as repository subpaths (such as `https://<username>.github.io/<repo>/`).

---

## Configuring Download URLs & Releases

All release links and fallback metadata live in [`src/config/releases.js`](src/config/releases.js):

1. **Automatic Live Sync (`fetchLiveReleases`)**: On page load (cached 5 minutes per browser session), the site queries `https://api.github.com/repos/aadityashekhar321/BeatVault/releases?per_page=15` and separates:
   - **Windows Releases:** Latest non-draft tag matching `v*` containing `.exe` installer and portable assets.
   - **Android Releases:** Latest non-draft tag matching `android-v*` containing `.apk` assets.
2. **Offline / Rate-Limit Fallback (`RELEASES_FALLBACK`)**: If GitHub's API is rate-limited or unreachable, the site cleanly falls back to the verified baseline release URLs and SHA256 hashes defined in `RELEASES_FALLBACK` inside `src/config/releases.js`. When cutting a major release, update `RELEASES_FALLBACK` in that one file so initial first-paint badges match immediately.

---

## Hosting & Binary Storage Recommendation

### Binary Hosting: Keep `.exe` & `.apk` on GitHub Releases
Do **not** commit compiled installers (`BeatVault-Setup.exe` at ~35.3 MB, `BeatVault.exe` at ~34.6 MB, or the universal Android `.apk` at ~57.6 MB) into the website Git repository or deploy them inside static web assets:
- Cloudflare Pages enforces a **25 MB maximum per individual file** (which both Windows binaries exceed).
- Committing binaries bloats Git clone history and slows static CI/CD pushes.
- **GitHub Releases** already hosts automated CI artifacts produced by `.github/workflows/build-release.yml` (`v*`) and `.github/workflows/build-android-apk.yml` (`android-v*`) with unlimited release download bandwidth, download counters, and built-in release digests — and `src/config/releases.js` connects straight to it.

### Static Website Hosting Comparison

| Platform | Free Tier Bandwidth / Limits | GitHub Auto-Deploy | Custom Domain + SSL | Static Site Fit & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Pages** *(Recommended)* | **Unlimited bandwidth**; 500 builds/mo; 25 MB/file max (handled via GitHub Releases) | Native GitHub App integration | Free automated SSL + fast Anycast CDN | **Best production choice:** zero commercial-use restrictions, unlimited global bandwidth, and trivial `npm run build` -> `dist` deployment. |
| **GitHub Pages** *(Simpler Alternative)* | 100 GB/month soft bandwidth limit; public repo friendly | Native GitHub Actions workflow | Free custom domain + HTTPS | **Easiest zero-new-account option:** keeps source, app releases, and website inside one GitHub ecosystem. |
| **Netlify** | 100 GB/month bandwidth; 300 build mins/mo | Native GitHub integration | Free Let's Encrypt SSL | Solid DX, though Cloudflare Pages avoids the 100 GB/month free bandwidth ceiling. |
| **Vercel** | 100 GB/month bandwidth; **non-commercial Hobby plan restriction** | Native GitHub integration | Free SSL | Optimized for Next.js SSR backends rather than pure static HTML/Vite bundles. |
| **Firebase Hosting** | 10 GB storage; **~360 MB/day (~10 GB/mo) transfer limit** | CLI or GitHub Action setup | Free SSL | Low daily transfer ceiling makes it the weakest free-tier fit for public software traffic spikes. |

**Recommendation:** Use **Cloudflare Pages** for production (unlimited free bandwidth + fast global CDN + native GitHub CI) paired with **GitHub Releases** for binary distribution, or **GitHub Pages** if you prefer zero third-party hosting accounts.

---

## Deployment Instructions

### 1. Push Website Project to GitHub

From inside `BeatVault-Official-Website` (verify `node_modules/` and `dist/` are ignored by `.gitignore`):

```powershell
cd "C:\Users\aadit\Desktop\Website Projects\BeatVault-Official-Website"
git init
git branch -M main
git add .
git status
git commit -m "feat: initial production BeatVault official website"
git remote add origin https://github.com/aadityashekhar321/BeatVault-Official-Website.git
git push -u origin main
```

### 2A. Deploy on Cloudflare Pages (Recommended)

1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Select your `BeatVault-Official-Website` GitHub repository.
3. Configure build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy**. Every push to `main` automatically rebuilds and publishes globally over HTTPS. Optionally add a custom domain under **Custom domains**.

### 2B. Deploy on GitHub Pages (Zero-External-Account Option)

1. Push the repository to GitHub (public repository).
2. Add `.github/workflows/deploy-pages.yml` running `npm ci && npm run build` and uploading `dist/` via `actions/upload-pages-artifact` + `actions/deploy-pages`.
3. In **Settings -> Pages**, set **Source** to **GitHub Actions**. Because `vite.config.js` uses `base: './'`, all CSS, JS, images, and navigation links resolve accurately on subpath URLs too.
