import { test } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Multi-viewport design audit capture script.
 * Runs at 390x844 (phone), 768x1024 (tablet), and 1440x900 (desktop) in light & dark modes.
 * Usage: AUDIT_DIR=before|after npx playwright test e2e/capture-design-audit.spec.ts --project=desktop
 */
const VIEWPORTS = [
  { name: '390', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '768', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: '1440', width: 1440, height: 900, isMobile: false, hasTouch: false },
];

test('capture full redesign audit matrix (light & dark)', async ({ browser }, testInfo) => {
  test.setTimeout(180_000);
  test.skip(testInfo.project.name !== 'desktop', 'Runs all 3 widths from one invocation');

  const phase = process.env.AUDIT_DIR || 'before';
  const outRoot = path.join(process.cwd(), 'docs', 'screenshots', `redesign-${phase}`);
  await fs.mkdir(outRoot, { recursive: true });

  for (const vp of VIEWPORTS) {
    for (const theme of ['light', 'dark'] as const) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
        colorScheme: theme,
      });
      await context.addInitScript((t) => {
        window.localStorage.setItem('theme', t);
      }, theme);
      const page = await context.newPage();

      // Public landing
      await page.goto('/', { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      await page.screenshot({
        path: path.join(outRoot, `welcome-${vp.name}-${theme}.png`),
        fullPage: false,
      });

      // Demo rider
      await page.goto('/demo', { waitUntil: 'load' });
      await page.getByRole('button', { name: /Demo Rider/i }).click();
      await page.waitForURL('**/app', { timeout: 15_000 });
      await page.waitForTimeout(1600);
      await page.screenshot({
        path: path.join(outRoot, `map-${vp.name}-${theme}.png`),
        fullPage: false,
      });

      for (const r of [
        { slug: 'report', url: '/app/report' },
        { slug: 'route', url: '/app/route' },
        { slug: 'ride', url: '/app/ride' },
        { slug: 'devices', url: '/app/devices' },
        { slug: 'reports', url: '/app/reports' },
        { slug: 'me', url: '/app/me' },
        { slug: 'settings', url: '/app/settings' },
        { slug: 'city', url: '/city' },
      ]) {
        await page.goto(r.url, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(350);
        await page.screenshot({
          path: path.join(outRoot, `${r.slug}-${vp.name}-${theme}.png`),
          fullPage: false,
        });
      }

      // Government portal
      await context.clearCookies();
      await page.goto('/demo', { waitUntil: 'load' });
      await page.getByRole('button', { name: /Executive Engineer/i }).click();
      await page.waitForURL('**/gov', { timeout: 15_000 });
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(outRoot, `gov-${vp.name}-${theme}.png`),
        fullPage: false,
      });

      for (const g of [
        { slug: 'gov-queue', url: '/gov/queue' },
        { slug: 'gov-wo', url: '/gov/work-orders' },
        { slug: 'gov-analytics', url: '/gov/analytics' },
      ]) {
        await page.goto(g.url, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        await page.screenshot({
          path: path.join(outRoot, `${g.slug}-${vp.name}-${theme}.png`),
          fullPage: false,
        });
      }

      await context.close();
    }
  }
});
