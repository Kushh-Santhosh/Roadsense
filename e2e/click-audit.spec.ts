import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = ['/', '/demo', '/privacy', '/terms'];
const RIDER_ROUTES = [
  '/app',
  '/app/route',
  '/app/ride',
  '/app/report',
  '/app/reports',
  '/app/alerts',
  '/app/devices',
  '/app/me',
  '/app/settings',
  '/city',
  '/city/koramangala',
  '/helmet',
  '/how-it-works',
  '/safety',
];
const GOV_ROUTES = [
  '/gov',
  '/gov/queue',
  '/gov/map',
  '/gov/work-orders',
  '/gov/field',
  '/gov/analytics',
  '/gov/team',
  '/gov/profile',
  '/gov/settings',
];

test.describe('Phase 11: Full Route Click Audit & Security Self-Check', () => {
  test('all routes load with zero page errors, zero 5xx, and zero horizontal overflow', async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    test.skip(testInfo.project.name !== 'desktop' && testInfo.project.name !== 'phone');

    const pageErrors: string[] = [];
    const serverErrors: string[] = [];
    let currentRoute = '';
    page.on('pageerror', (err) => pageErrors.push(`[${currentRoute}] ${err.message}`));
    page.on('response', (res) => {
      if (res.status() >= 500 && res.url().startsWith('http://127.0.0.1:3000')) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    const auditRoutes = async (routes: string[]) => {
      for (const route of routes) {
        currentRoute = route;
        const res = await page.goto(route, { waitUntil: 'load' });
        expect(res?.status(), `Expected HTTP 200 on ${route}`).toBe(200);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(100);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow, `Horizontal overflow on ${route} (${testInfo.project.name})`).toBe(false);
      }
    };

    // 1. Public routes
    await auditRoutes(PUBLIC_ROUTES);

    // 2. Demo Rider routes
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });
    await auditRoutes(RIDER_ROUTES);

    // 3. Demo Ward Engineer routes
    await page.context().clearCookies();
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Assistant Engineer/i }).click();
    await page.waitForURL('**/gov', { timeout: 15_000 });
    await auditRoutes(GOV_ROUTES);

    // 4. Platform Admin
    await page.context().clearCookies();
    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Platform Admin/i }).click();
    await page.waitForURL('**/admin', { timeout: 15_000 });
    await auditRoutes(['/admin']);

    expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
    expect(serverErrors, `Server 5xx errors: ${serverErrors.join('; ')}`).toEqual([]);
  });

  test('security self-check: XSS payload in report note is safely escaped', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop');

    await page.goto('/demo', { waitUntil: 'load' });
    await page.getByRole('button', { name: /Demo Rider/i }).click();
    await page.waitForURL('**/app', { timeout: 15_000 });

    await page.goto('/app/report', { waitUntil: 'load' });
    await page.getByRole('button', { name: 'Choose category' }).click();
    await page.getByLabel('Optional note').fill('<script>window.__xss=1</script>');
    await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByRole('heading', { name: /Reported|Confirmation added/i })).toBeVisible({
      timeout: 10_000,
    });

    await page.goto('/app/reports', { waitUntil: 'load' });
    const xssTriggered = await page.evaluate(
      () => (window as unknown as { __xss?: number }).__xss === 1,
    );
    expect(xssTriggered).toBe(false);
  });

  test('security self-check: account export API requires auth when signed out', async ({
    request,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop');
    const res = await request.get('/api/account/export', { maxRedirects: 0 });
    expect([302, 307, 401]).toContain(res.status());
  });
});
