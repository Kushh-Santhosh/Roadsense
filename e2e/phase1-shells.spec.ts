import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROUTES = [
  { slug: 'welcome', url: '/' },
  { slug: 'rider', url: '/app' },
  { slug: 'gov', url: '/gov' },
  { slug: 'admin', url: '/admin' },
];

test.describe('Phase 1: Responsive shells, themes, i18n, and PWA manifest', () => {
  test('manifest and PWA icons are served cleanly', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('RoadSense');
    expect(manifest.display).toBe('standalone');

    for (const iconPath of [
      '/icons/icon-192.png',
      '/icons/icon-512.png',
      '/icons/icon-maskable-512.png',
      '/brand/logo-icon.svg',
      '/brand/favicon.svg',
    ]) {
      const res = await request.get(iconPath);
      expect(res.status(), `Expected 200 for ${iconPath}`).toBe(200);
    }
  });

  test('all 4 shells render cleanly in light & dark with zero console errors', async ({
    page,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    const outDir = path.join(process.cwd(), 'docs', 'screenshots', 'phase-1');
    await fs.mkdir(outDir, { recursive: true });

    for (const route of ROUTES) {
      for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        await page.addInitScript((t) => {
          window.localStorage.setItem('theme', t);
        }, theme);

        const res = await page.goto(route.url, { waitUntil: 'load' });
        expect(res?.status()).toBe(200);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(150);

        // Verify no horizontal overflow
        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
        });
        expect(
          hasOverflow,
          `Horizontal overflow on ${route.url} (${testInfo.project.name}, ${theme})`,
        ).toBe(false);

        await page.screenshot({
          path: path.join(outDir, `${route.slug}-${testInfo.project.name}-${theme}.png`),
          fullPage: false,
        });
      }
    }

    expect(errors, `Console/page errors: ${errors.join('; ')}`).toEqual([]);
  });

  test('language switcher toggles between EN and Kannada on Welcome page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Know the road before it surprises you.',
    );
    await page.getByRole('radio', { name: 'ಕನ್ನಡ' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'ಮುಂದಿನ ರಸ್ತೆಯ ಅಪಾಯವನ್ನು ಮೊದಲೇ ತಿಳಿಯಿರಿ.',
    );
    await page.getByRole('radio', { name: 'EN' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Know the road before it surprises you.',
    );
  });
});
