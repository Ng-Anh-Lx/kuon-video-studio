const { test, expect } = require('@playwright/test');

test.describe('Web Sinh Nhật directory', () => {
  test('keeps the birthday UI comfortably spaced at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const nav = page.getByRole('button', { name: 'Web Sinh Nhật' });
    await expect(nav).toBeVisible();
    const navMetrics = await nav.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      scrollHeight: element.scrollHeight,
      lineHeight: getComputedStyle(element).lineHeight,
      whiteSpace: getComputedStyle(element).whiteSpace
    }));
    expect(navMetrics.whiteSpace).toBe('nowrap');
    expect(navMetrics.scrollHeight).toBeLessThanOrEqual(Math.ceil(navMetrics.height));

    await nav.click();
    const card = page.locator('.birthday-card');
    await expect(card).toHaveCount(1);
    const cardMetrics = await card.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, width: rect.width, scrollWidth: element.scrollWidth };
    });
    expect(cardMetrics.left).toBeGreaterThanOrEqual(0);
    expect(cardMetrics.right).toBeLessThanOrEqual(375);
    expect(cardMetrics.scrollWidth).toBeLessThanOrEqual(Math.ceil(cardMetrics.width));

    await page.goto('/birthday/index.html');
    await expect(page.getByRole('heading', { name: /Một ngày rực rỡ/ })).toBeVisible();
    const sampleMetrics = await page.evaluate(() => {
      const cake = document.querySelector('.cake').getBoundingClientRect();
      const copy = document.querySelector('.copy').getBoundingClientRect();
      const pageRect = document.querySelector('.page').getBoundingClientRect();
      return {
        cakeLeft: cake.left,
        cakeRight: cake.right,
        copyLeft: copy.left,
        copyRight: copy.right,
        pageLeft: pageRect.left,
        pageRight: pageRect.right
      };
    });
    expect(sampleMetrics.cakeLeft).toBeGreaterThanOrEqual(sampleMetrics.pageLeft);
    expect(sampleMetrics.cakeRight).toBeLessThanOrEqual(sampleMetrics.pageRight);
    expect(sampleMetrics.copyLeft).toBeGreaterThanOrEqual(sampleMetrics.pageLeft);
    expect(sampleMetrics.copyRight).toBeLessThanOrEqual(sampleMetrics.pageRight);
  });

  test('navigates, renders links, copies, and opens the local sample', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');

    const nav = page.getByRole('button', { name: 'Web Sinh Nhật' });
    await expect(nav).toBeVisible();
    await nav.click();

    await expect(page.getByRole('heading', { name: 'Web Sinh Nhật' })).toBeVisible();
    await expect(page.locator('#library')).toBeHidden();
    await expect(page.locator('#editor')).toBeHidden();
    await expect(page.locator('.game-library')).toBeHidden();

    const card = page.locator('.birthday-card');
    await expect(card).toHaveCount(1);
    const openLink = card.getByRole('link', { name: /Mở trang/ });
    await expect(openLink).toHaveAttribute('href', './birthday/index.html');
    await expect(openLink).toHaveAttribute('target', '_blank');
    await expect(openLink).toHaveAttribute('rel', 'noopener noreferrer');

    await card.getByRole('button', { name: 'Sao chép link' }).click();
    await expect(page.locator('#birthday-feedback')).toContainText('Đã sao chép');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe('./birthday/index.html');

    const popupPromise = context.waitForEvent('page');
    await openLink.click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup).toHaveURL(/birthday\/index\.html$/);
    await expect(popup.getByRole('heading', { name: /Một ngày rực rỡ/ })).toBeVisible();

    await page.getByRole('button', { name: /Về thư viện/ }).click();
    await expect(page.locator('#birthday-directory')).toBeHidden();
    await expect(page.locator('#library')).toBeVisible();

    await page.locator('#template-grid [data-template]').first().click();
    await expect(page.locator('#editor')).toBeVisible();
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    await page.getByRole('button', { name: /Về thư viện/ }).click();
    await expect(page.locator('#editor')).toBeVisible();
    await expect(page.locator('#library')).toBeHidden();
  });
});
