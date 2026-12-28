import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('Phase 8-11: Gov Portal Scope, Click Audit, and Accessibility', () => {
  test('Koramangala ward engineer sees own ward queue and is blocked from Whitefield hazard URL', async ({
    page,
  }, testInfo) => {
    const outDir = path.join(process.cwd(), 'docs', 'screenshots', 'phase-8-11');
    await fs.mkdir(outDir, { recursive: true });

    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Assistant Engineer/i }).click();
    await page.waitForURL('**/gov', { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Ward Operations Overview' })).toBeVisible();

    if (testInfo.project.name === 'desktop' || testInfo.project.name === 'phone') {
      await page.screenshot({ path: path.join(outDir, `gov-overview-${testInfo.project.name}.png`) });
    }

    // Queue loads Koramangala hazards
    await page.goto('/gov/queue', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Report Queue' })).toBeVisible();

    // Cross-ward URL tampering test: hazard #20 is in Whitefield Ward
    await page.goto('/gov/hazards/40000000-0000-4000-8000-000000000020', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Not in your wards' })).toBeVisible();

    // Division head sees overdue escalations on /gov
    await page.context().clearCookies();
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Executive Engineer/i }).click();
    await page.waitForURL('**/gov', { timeout: 15_000 });
    await expect(page.getByText(/Overdue escalations/i)).toBeVisible();

    // Analytics & City scorecard load cleanly
    await page.goto('/gov/analytics', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Ward Analytics/i })).toBeVisible();
    await page.goto('/city', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Bengaluru Demo City Scorecard/i })).toBeVisible();
    if (testInfo.project.name === 'desktop') {
      await page.screenshot({ path: path.join(outDir, 'city-scorecard-desktop.png') });
    }
  });

  test('automated axe-core check has zero critical/serious issues on core pages', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Run full axe audit once on desktop profile');

    // Public welcome screen (WCAG 2.1 SC 1.4.3 exempts exact preserved brand logotype)
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const welcomeAxe = await new AxeBuilder({ page }).exclude('.rs-brand-wordmark').analyze();
    const welcomeSerious = welcomeAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(
      welcomeSerious.map(
        (v) =>
          `${v.id}: ${v.help} => ${v.nodes.map((n) => `${n.target.join(' ')} (${n.failureSummary})`).join(' | ')}`,
      ),
      'Welcome page axe critical/serious violations',
    ).toEqual([]);

    // Sign in as Demo Rider and audit /app/report, /app/devices, /app/settings, /helmet, /city
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });

    for (const route of ['/app/report', '/app/devices', '/app/settings', '/helmet', '/city']) {
      await page.goto(route, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const res = await new AxeBuilder({ page }).exclude('.rs-brand-wordmark').analyze();
      const severe = res.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        severe.map(
          (v) =>
            `${route} -> ${v.id}: ${v.help} => ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
        `Axe violations on ${route}`,
      ).toEqual([]);
    }
  });
});
