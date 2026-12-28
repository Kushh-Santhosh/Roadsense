import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('Phase 2b: Sign-in first gate, demo switcher, and role routing', () => {
  test('protected routes redirect to / with next= when signed out', async ({ page }) => {
    const protectedPaths = ['/app', '/app/report', '/app/ride', '/gov', '/gov/queue', '/admin'];
    for (const p of protectedPaths) {
      await page.goto(p, { waitUntil: 'load' });
      const current = new URL(page.url());
      expect(current.pathname, `${p} should redirect signed-out visitor to /`).toBe('/');
      expect(current.searchParams.get('next')).toBe(p);
    }
  });

  test('demo rider signs into /app and demo ward engineer signs into /gov', async ({ page }) => {
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });
    expect(new URL(page.url()).pathname).toBe('/app');

    // Clear cookies and test ward engineer
    await page.context().clearCookies();
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Assistant Engineer/i }).click();
    await page.waitForURL('**/gov', { timeout: 15_000 });
    expect(new URL(page.url()).pathname).toBe('/gov');

    // Ward engineer cannot open /admin
    await page.goto('/admin', { waitUntil: 'load' });
    expect(new URL(page.url()).pathname).toBe('/app');
  });

  test('capture Phase 2b auth screenshots across themes', async ({ page }, testInfo) => {
    const outDir = path.join(process.cwd(), 'docs', 'screenshots', 'phase-2b');
    await fs.mkdir(outDir, { recursive: true });

    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((t) => window.localStorage.setItem('theme', t), theme);

      for (const route of [
        { slug: 'welcome', url: '/' },
        { slug: 'demo', url: '/demo' },
      ]) {
        await page.goto(route.url, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(120);
        await page.screenshot({
          path: path.join(outDir, `${route.slug}-${testInfo.project.name}-${theme}.png`),
          fullPage: false,
        });
      }
    }
  });
});
