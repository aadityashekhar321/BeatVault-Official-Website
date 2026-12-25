import { expect, test } from '@playwright/test';

const MOCK_LIVE_RELEASES = [
  {
    draft: false,
    prerelease: false,
    tag_name: 'v9.8.7',
    name: 'BeatVault Desktop v9.8.7',
    body: 'Mocked CI Windows release verifying live GitHub hydration and SHA-256 copy sync.',
    published_at: '2026-12-14T10:00:00Z',
    html_url: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/v9.8.7',
    assets: [
      {
        name: 'BeatVault-Setup.exe',
        size: 37_065_451,
        digest: 'sha256:' + 'a'.repeat(64),
        browser_download_url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v9.8.7/BeatVault-Setup.exe',
        download_count: 10,
      },
      {
        name: 'BeatVault.exe',
        size: 36_259_808,
        digest: 'sha256:' + 'b'.repeat(64),
        browser_download_url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/v9.8.7/BeatVault.exe',
        download_count: 5,
      },
    ],
  },
  {
    draft: false,
    prerelease: false,
    tag_name: 'android-v9.8.8',
    name: 'BeatVault Android v9.8.8',
    body: 'Mocked CI Android release verifying APK SHA-256 hydration.',
    published_at: '2026-12-14T11:00:00Z',
    html_url: 'https://github.com/aadityashekhar321/BeatVault/releases/tag/android-v9.8.8',
    assets: [
      {
        name: 'BeatVault-v9.8.8-android.apk',
        size: 60_405_332,
        digest: 'sha256:' + 'c'.repeat(64),
        browser_download_url: 'https://github.com/aadityashekhar321/BeatVault/releases/download/android-v9.8.8/BeatVault-v9.8.8-android.apk',
        download_count: 20,
      },
    ],
  },
];

async function attachGuards(page, { mockGitHub = 'empty' } = {}) {
  const errors = [];
  const cspViolations = [];

  await page.route('https://api.github.com/**', async (route) => {
    if (mockGitHub === 'live') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_LIVE_RELEASES),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '[]',
      });
    }
  });

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('fonts.googleapis.com') && !txt.includes('fonts.gstatic.com')) {
        errors.push(`console.error: ${txt}`);
      }
    }
  });

  await page.addInitScript(() => {
    window.__bvCspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__bvCspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
    });
  });

  return {
    assertClean: async () => {
      const csp = await page.evaluate(() => window.__bvCspViolations || []);
      cspViolations.push(...csp);
      expect(errors, `Unexpected runtime errors: ${errors.join(' | ')}`).toEqual([]);
      expect(cspViolations, `Unexpected CSP violations: ${cspViolations.join(' | ')}`).toEqual([]);
    },
  };
}

test.describe('BeatVault Official Website E2E', () => {
  test('all routes render cleanly on desktop and mobile with zero CSP/JS errors and loaded assets', async ({ page }) => {
    const guards = await attachGuards(page);

    for (const route of ['/index.html', '/features.html', '/downloads.html', '/docs.html']) {
      await page.setViewportSize({ width: 1280, height: 800 });
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveClass(/bv-js/);

      await expect
        .poll(
          async () =>
            page.evaluate(() => {
              const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
                const style = getComputedStyle(img);
                return style.display !== 'none' && img.getAttribute('loading') !== 'lazy';
              });
              return imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src);
            }),
          { message: `Broken eager images on ${route}`, timeout: 5000 }
        )
        .toEqual([]);

      await page.setViewportSize({ width: 390, height: 844 });
      const overflowDetail = await page.evaluate(() => {
        const vw = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        if (sw <= vw + 1) return null;
        const offenders = [];
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.right > vw + 1 && r.width > 0 && r.height > 0) {
            offenders.push(`${el.tagName.toLowerCase()}#${el.id}.${String(el.className).slice(0, 40)}(right=${Math.round(r.right)})`);
          }
        }
        return { vw, sw, offenders: offenders.slice(0, 6) };
      });
      expect(overflowDetail, `Horizontal overflow on mobile for ${route}: ${JSON.stringify(overflowDetail)}`).toBeNull();
    }

    await guards.assertClean();

    const res404 = await page.goto('/nonexistent-route-check', { waitUntil: 'domcontentloaded' });
    expect(res404?.status()).toBe(404);
    await expect(page.locator('h1')).toContainText('Track missing from the vault.');
  });

  test('theme toggle updates <meta name="color-scheme"> and persists across reloads', async ({ page }) => {
    const guards = await attachGuards(page);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    const html = page.locator('html');
    const schemeMeta = page.locator('meta[name="color-scheme"]');

    await expect(html).toHaveClass(/dark/);
    await expect(schemeMeta).toHaveAttribute('content', 'dark');

    await page.locator('[data-theme-toggle]').click();
    await expect(html).not.toHaveClass(/dark/);
    await expect(schemeMeta).toHaveAttribute('content', 'light');
    expect(await page.evaluate(() => localStorage.getItem('bv-site-theme'))).toBe('light');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(html).not.toHaveClass(/dark/);
    await expect(schemeMeta).toHaveAttribute('content', 'light');

    await guards.assertClean();
  });

  test('scroll reveal surfaces all below-the-fold sections on scroll', async ({ page }) => {
    const guards = await attachGuards(page);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(async () => {
        return page.evaluate(() => {
          const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
          return reveals.filter((el) => el.getAttribute('data-reveal') !== 'visible').length;
        });
      })
      .toBe(0);

    await guards.assertClean();
  });

  test('home console switches tabs via keyboard, cycles all 4 themes, and seeks cleanly', async ({ page }) => {
    const guards = await attachGuards(page);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    const tabVinyl = page.locator('#tab-vinyl');
    const tabLyrics = page.locator('#tab-lyrics');
    const panelLyrics = page.locator('#panel-lyrics');

    await tabVinyl.focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabLyrics).toHaveAttribute('aria-selected', 'true');
    await expect(panelLyrics).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await expect(tabVinyl).toHaveAttribute('aria-selected', 'true');

    const badge = page.locator('#hero-theme-badge');
    await expect(badge).toHaveText('Sonic Green');
    await page.locator('#hero-next-btn').click();
    await expect(badge).toHaveText('Cyber Cyan');
    await page.locator('#hero-next-btn').click();
    await expect(badge).toHaveText('Velvet Violet');
    await page.locator('#hero-next-btn').click();
    await expect(badge).toHaveText('Sunset Amber');

    const slider = page.locator('#hero-seek-track');
    const beforeVal = Number(await slider.getAttribute('aria-valuenow'));
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    const afterVal = Number(await slider.getAttribute('aria-valuenow'));
    expect(afterVal).toBeGreaterThan(beforeVal);

    await guards.assertClean();
  });

  test('showcase filter does not break card hover transform and scopes lightbox navigation', async ({ page }) => {
    const guards = await attachGuards(page);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    await page.locator('[data-showcase-filter="android"]').click();
    await expect(page.locator('[data-showcase-category="android"]:visible')).toHaveCount(4);
    await expect(page.locator('[data-showcase-category="desktop"]:visible')).toHaveCount(0);

    await page.locator('[data-showcase-filter="desktop"]').click();
    const desktopCards = page.locator('[data-showcase-category="desktop"]:visible');
    await expect(desktopCards).toHaveCount(5);

    // Wait past the 240ms WAAPI reveal and verify hover transform (translateY(-2px)) works freely
    await page.waitForTimeout(450);
    const lingeringAnims = await desktopCards.first().evaluate((el) =>
      el.getAnimations().filter((a) => a.playState === 'finished').length
    );
    expect(lingeringAnims).toBe(0);

    await desktopCards.first().hover();
    await expect
      .poll(async () => desktopCards.first().evaluate((el) => getComputedStyle(el).transform))
      .toBe('matrix(1, 0, 0, 1, 0, -2)');

    // Lightbox opens and cycles strictly through the 5 filtered Desktop cards
    await desktopCards.first().locator('[data-lightbox-src]').click();
    const dialog = page.locator('#screenshot-dialog');
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 6; i += 1) {
      await expect(page.locator('#lightbox-badge')).toHaveText('WINDOWS V1.7.8');
      await page.keyboard.press('ArrowRight');
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Mobile nav drawer opens and closes cleanly on Escape
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileBtn = page.locator('#mobile-menu-btn');
    const mobileMenu = page.locator('#mobile-menu');
    await mobileBtn.click();
    await expect(mobileBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(mobileMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mobileBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(mobileMenu).toBeHidden();

    await guards.assertClean();
  });

  test('features page vertical WAI-ARIA tabs, light-mode amber contrast, vault scan, and slider work', async ({ page }) => {
    const guards = await attachGuards(page);
    await page.goto('/features.html', { waitUntil: 'domcontentloaded' });

    await page.locator('#stage-tab-extract').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#stage-tab-workers')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#stage-detail-card')).toHaveAttribute('aria-labelledby', 'stage-tab-workers');

    // Light mode uses accessible dark amber (#B45309 -> rgb(180, 83, 9)) rather than low-contrast #F59E0B
    await page.locator('[data-theme-toggle]').click();
    const taggerColor = await page.locator('#stage-tab-tagger .font-mono').evaluate((el) => getComputedStyle(el).color);
    expect(taggerColor).toBe('rgb(180, 83, 9)');

    const rescanBtn = page.locator('#vault-rescan-btn');
    await rescanBtn.click();
    await expect(rescanBtn).toBeDisabled();
    await expect(rescanBtn).toBeEnabled({ timeout: 3500 });

    const miniSlider = page.locator('#mini-seek-track');
    const prevNow = Number(await miniSlider.getAttribute('aria-valuenow'));
    await miniSlider.focus();
    await page.keyboard.press('ArrowRight');
    expect(Number(await miniSlider.getAttribute('aria-valuenow'))).toBeGreaterThan(prevNow);

    await guards.assertClean();
  });

  test('downloads page hydrates live GitHub releases and syncs Windows + Android SHA copy targets', async ({ page }) => {
    const guards = await attachGuards(page, { mockGitHub: 'live' });
    await page.goto('/downloads.html', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#release-sync-status')).toContainText('v9.8.7 / android-v9.8.8');
    await expect(page.locator('[data-release-copy="win.installer.sha256"]')).toHaveAttribute('data-copy-text', 'a'.repeat(64));
    await expect(page.locator('[data-release-copy="android.apk.sha256"]')).toHaveAttribute('data-copy-text', 'c'.repeat(64));

    await page.locator('[data-platform="android"]').click();
    await expect(page.locator('#spot-platform-pill')).toHaveText('TAG: ANDROID-V9.8.8');
    await expect(page.locator('#spot-title')).toHaveText('BeatVault-v9.8.8-android.apk');

    await page.locator('#cli-tab-windows').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#cli-panel')).toHaveAttribute('aria-labelledby', 'cli-tab-browser');

    await guards.assertClean();
  });

  test('docs page reflects BeatVault nested playlist JSON and live Android version', async ({ page }) => {
    const guards = await attachGuards(page, { mockGitHub: 'live' });
    await page.goto('/docs.html', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#api-json')).toContainText('"version": "9.8.8"');

    await page.locator('#api-tab-health').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#api-detail-panel')).toHaveAttribute('aria-labelledby', 'api-tab-playlist');
    await expect(page.locator('#api-json')).toContainText('"platform_name": "Spotify"');
    await expect(page.locator('#api-json')).toContainText('"duration_ms": 222000');

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#api-detail-panel')).toHaveAttribute('aria-labelledby', 'api-tab-search');
    await expect(page.locator('#api-method')).toHaveText('POST /api/search_single_song');
    await expect(page.locator('#api-json')).toContainText('"id": "direct_1049281"');
    await expect(page.locator('#api-json')).toContainText('600x600bb.jpg');

    await guards.assertClean();
  });

  test('technical SEO metadata, clean canonical URLs, JSON-LD, FAQ, sitemap, and robots work cleanly', async ({ page, request }) => {
    const guards = await attachGuards(page);

    const routes = [
      { path: '/', canonical: 'https://beatvault-app.pages.dev/' },
      { path: '/features', canonical: 'https://beatvault-app.pages.dev/features' },
      { path: '/downloads', canonical: 'https://beatvault-app.pages.dev/downloads' },
      { path: '/docs', canonical: 'https://beatvault-app.pages.dev/docs' },
    ];

    for (const r of routes) {
      const res = await page.goto(r.path, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', r.canonical);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', r.canonical);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        'https://beatvault-app.pages.dev/assets/images/og-preview.png'
      );
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index,\s*follow/i);
      await expect(page.locator('h1')).toHaveCount(1);

      const ldText = await page.locator('script[type="application/ld+json"]').first().textContent();
      expect(() => JSON.parse(ldText || '')).not.toThrow();

      const dotHtmlInternalLinks = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a[href]'))
          .map((a) => a.getAttribute('href') || '')
          .filter((href) => /^\.\/(?:index|features|downloads|docs)\.html$/.test(href))
      );
      expect(dotHtmlInternalLinks, `Internal .html redirect links found on ${r.path}`).toEqual([]);
    }

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const firstFaq = page.locator('#faq details').first();
    await firstFaq.locator('summary').click();
    await expect(firstFaq).toHaveAttribute('open', '');

    const ogImgRes = await request.get('/assets/images/og-preview.png');
    expect(ogImgRes.status()).toBe(200);

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap: https://beatvault-app.pages.dev/sitemap.xml');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('https://beatvault-app.pages.dev/downloads');
    expect(sitemapXml).not.toContain('.html');

    await guards.assertClean();
  });
});
