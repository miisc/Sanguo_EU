import { expect, test } from '@playwright/test';

async function getStepCount(page: import('@playwright/test').Page): Promise<number> {
  const card = page.locator('.stats div').filter({ hasText: 'Step count' });
  return Number(await card.locator('dd').textContent());
}

test('loads in Chromium and controls paused real-time simulation', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Sanguo EU Phase 0' })).toBeVisible();
  await expect(page.getByText('Paused', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await expect(page.getByRole('button', { name: '1x' })).toHaveAttribute('aria-pressed', 'true');

  const initialStepCount = await getStepCount(page);
  await page.waitForTimeout(400);
  await expect.poll(() => getStepCount(page)).toBe(initialStepCount);

  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByText('Running', { exact: true })).toBeVisible();
  await expect.poll(() => getStepCount(page)).toBeGreaterThan(initialStepCount);

  await page.getByRole('button', { name: 'Pause' }).click();
  const pausedStepCount = await getStepCount(page);
  await page.waitForTimeout(400);
  await expect.poll(() => getStepCount(page)).toBe(pausedStepCount);

  await page.getByRole('button', { name: 'Resume' }).click();
  const normalStart = await getStepCount(page);
  await page.waitForTimeout(700);
  const normalAdvance = (await getStepCount(page)) - normalStart;

  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: '4x' }).click();
  await expect(page.getByRole('button', { name: '4x' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Resume' }).click();
  const fastStart = await getStepCount(page);
  await page.waitForTimeout(700);
  const fastAdvance = (await getStepCount(page)) - fastStart;

  expect(fastAdvance).toBeGreaterThan(normalAdvance);
  expect(pageErrors).toEqual([]);
});
