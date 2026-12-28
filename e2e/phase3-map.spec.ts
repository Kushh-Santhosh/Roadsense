import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

test.describe('Phase 3: Live Bengaluru Map Engine', () => {
  test('signed-in rider loads map canvas, search bar, and filter controls', async ({
    page,
  }, testInfo) => {
    const outDir = path.join(process.cwd(), 'docs', 'screenshots', 'phase-3');
    await fs.mkdir(outDir, { recursive: true });

    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });

    await expect(page.getByTestId('road-map-container')).toBeVisible();
    await expect(page.getByPlaceholder(/Search Bengaluru places/i)).toBeVisible();

    // Open filter popover and toggle critical
    await page.getByRole('button', { name: 'Filter hazards' }).click();
    await expect(page.getByText('Severity filter')).toBeVisible();
    await page.getByRole('button', { name: 'critical', exact: true }).click();
    await page.getByRole('button', { name: 'all', exact: true }).click();
    await page.getByRole('button', { name: 'Filter hazards' }).click();

    await page.waitForTimeout(2800);
    await page.screenshot({
      path: path.join(outDir, `rider-map-${testInfo.project.name}.png`),
      fullPage: false,
    });
  });
});
