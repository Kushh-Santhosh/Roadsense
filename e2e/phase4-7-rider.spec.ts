import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('Phases 4-7: Report, Route, Ride Mode & Helmet Simulator', () => {
  test('rider completes report submission, simulates ride with warnings, and tests helmet simulator', async ({
    page,
  }, testInfo) => {
    const outDir = path.join(process.cwd(), 'docs', 'screenshots', 'phase-4-7');
    await fs.mkdir(outDir, { recursive: true });

    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });

    // Report flow (3 taps)
    await page.goto('/app/report', { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Choose category' }).click();
    await expect(page.getByRole('button', { name: /Waterlogged road/i })).toBeVisible();
    await page.getByRole('button', { name: /Waterlogged road/i }).click();
    await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByRole('heading', { name: /Reported|Confirmation added/i })).toBeVisible({
      timeout: 10_000,
    });
    if (testInfo.project.name === 'phone' || testInfo.project.name === 'desktop') {
      await page.screenshot({ path: path.join(outDir, `report-done-${testInfo.project.name}.png`) });
    }

    // Devices & Virtual Helmet Simulator
    await page.goto('/app/devices', { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Test critical alert' }).click();
    await expect(page.getByText(/Three strong pulses/i)).toBeVisible();
    if (testInfo.project.name === 'phone' || testInfo.project.name === 'desktop') {
      await page.screenshot({ path: path.join(outDir, `helmet-sim-${testInfo.project.name}.png`) });
    }

    // Ride Mode simulation
    await page.goto('/app/ride', { waitUntil: 'load' });
    await page.getByRole('button', { name: '5x' }).click();
    await page.getByRole('button', { name: /Simulate Bengaluru ride/i }).click();
    await expect(page.getByText(/Simulated location/i)).toBeVisible();
    await page.waitForTimeout(1200);
    if (testInfo.project.name === 'phone' || testInfo.project.name === 'desktop') {
      await page.screenshot({ path: path.join(outDir, `ride-mode-${testInfo.project.name}.png`) });
    }
    await page.getByRole('button', { name: 'End ride' }).click();
    await expect(page.getByRole('heading', { name: 'Ride summary' })).toBeVisible();
  });
});
