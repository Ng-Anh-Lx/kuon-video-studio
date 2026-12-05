const { test, expect } = require('@playwright/test');

test.describe('Web Sinh Nhật directory', () => {
  test('uses UTF-8 Vietnamese fonts and full-screen scene bounds', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/birthday/index.html');

    const setup = await page.evaluate(() => ({
      charset: document.characterSet,
      fontHref: document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]')?.href,
      sans: getComputedStyle(document.querySelector('.one-top')).fontFamily,
      serif: getComputedStyle(document.querySelector('.letter h1')).fontFamily,
      scene: (() => {
        const { width, height } = document.querySelector('#scene-one').getBoundingClientRect();
        return { width, height };
      })(),
      pageWidth: document.documentElement.scrollWidth,
      pageHeight: document.documentElement.scrollHeight
    }));

    expect(setup.charset).toBe('UTF-8');
    expect(setup.fontHref).toContain('subset=vietnamese');
    expect(setup.sans).toContain('Be Vietnam Pro');
    expect(setup.serif).toContain('Lora');
    expect(setup.scene).toEqual({ width: 1280, height: 800 });
    expect(setup.pageWidth).toBeLessThanOrEqual(1280);
    expect(setup.pageHeight).toBeLessThanOrEqual(800);
  });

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
    await expect(page.getByRole('heading', { name: /Chúc Mừng Sinh Nhật/ })).toBeVisible();
    const sampleMetrics = await page.evaluate(() => {
      const letter = document.querySelector('.letter').getBoundingClientRect();
      const shell = document.querySelector('.scene-one-shell').getBoundingClientRect();
      return {
        letterLeft: letter.left,
        letterRight: letter.right,
        shellLeft: shell.left,
        shellRight: shell.right
      };
    });
    expect(sampleMetrics.letterLeft).toBeGreaterThanOrEqual(sampleMetrics.shellLeft - 1);
    expect(sampleMetrics.letterRight).toBeLessThanOrEqual(sampleMetrics.shellRight + 1);
  });

  test('personalizes the default greeting and exposes recipient choices', async ({ page }) => {
    await page.goto('/birthday/index.html');

    await expect(page.locator('#recipient-select')).toHaveValue('bạn');
    await expect(page.locator('#recipient-select option')).toHaveCount(11);
    await expect(page.locator('#recipient-custom')).toBeHidden();
    await expect(page.locator('#scene-two-title')).toContainText('Tặng bạn');
    await expect(page.locator('#cosmos-wish')).toContainText('nâng đỡ bạn');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('.wish-card.feature')).toContainText('tuổi mới của bạn');
  });

  test('initializes a preset recipient from the sharing URL', async ({ page }) => {
    await page.goto('/birthday/index.html?to=m%E1%BA%B9');

    await expect(page.locator('#recipient-select')).toHaveValue('mẹ');
    await expect(page.locator('#scene-one .letter-kicker')).toHaveText('GỬI ĐẾN mẹ');
    await expect(page.locator('#one-top-note')).toHaveText('Một điều nhỏ dành riêng cho mẹ');
    await expect(page.locator('#scene-two-title')).toContainText('Tặng mẹ');
    await expect(page.locator('#galaxy-canvas')).toHaveAttribute('aria-label', /dành tặng mẹ/);
  });

  test('keeps the recipient picker usable in Scene 2 at desktop and mobile sizes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const viewport of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
      await page.setViewportSize(viewport);
      await page.goto('/birthday/index.html');
      await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
      const continueButton = page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ });
      await expect(continueButton).toBeEnabled({ timeout: 10_000 });
      await continueButton.click();
      await expect(page.locator('#scene-two')).toBeVisible();

      const controls = page.getByRole('group', { name: 'Chọn người nhận lời chúc sinh nhật' });
      await expect(controls).toBeVisible();
      await expect(page.locator('.recipient-controls')).toHaveCount(1);
      const placement = await page.evaluate(() => {
        const controls = document.querySelector('.recipient-controls').getBoundingClientRect();
        const copy = document.querySelector('.cosmos-copy').getBoundingClientRect();
        const sceneLabel = document.querySelector('.scene-two-top').getBoundingClientRect();
        const overlaps = rect => controls.left < rect.right && controls.right > rect.left
          && controls.top < rect.bottom && controls.bottom > rect.top;
        return {
          left: controls.left,
          right: controls.right,
          top: controls.top,
          bottom: controls.bottom,
          overlapsText: overlaps(copy) || overlaps(sceneLabel),
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight
        };
      });
      expect(placement.left).toBeGreaterThanOrEqual(0);
      expect(placement.right).toBeLessThanOrEqual(placement.viewportWidth);
      expect(placement.top).toBeGreaterThanOrEqual(0);
      expect(placement.bottom).toBeLessThanOrEqual(placement.viewportHeight);
      expect(placement.overlapsText).toBe(false);

      const recipientSelect = page.getByLabel('Gửi đến');
      await recipientSelect.selectOption('mẹ');
      await expect(page.locator('#scene-two-title')).toContainText('Tặng mẹ');
      await recipientSelect.selectOption('custom');
      const customRecipient = page.getByLabel('Tên hoặc cách xưng hô riêng');
      await expect(customRecipient).toBeVisible();
      await customRecipient.fill('Lan Anh');
      await expect(page.locator('#scene-two-title')).toContainText('Tặng Lan Anh');
    }
  });

  test('updates custom recipient copy, announcements, and the share URL live', async ({ page }) => {
    await page.goto('/birthday/index.html?to=Lan%20Anh');

    const recipient = page.locator('#recipient-custom');
    await expect(page.locator('#recipient-select')).toHaveValue('custom');
    await expect(recipient).toBeVisible();
    await expect(recipient).toHaveValue('Lan Anh');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('.wish-card.feature')).toContainText('tuổi mới của Lan Anh');

    await recipient.fill('chị Lan');
    await expect(page.locator('#one-top-note')).toHaveText('Một điều nhỏ dành riêng cho chị Lan');
    await expect(page.locator('.wish-card.feature')).toContainText('tuổi mới của chị Lan');
    await expect(page.locator('#scene-two-title')).toContainText('Tặng chị Lan');
    await expect(page.locator('#cosmos-wish')).toContainText('nâng đỡ chị Lan');
    await expect(page.locator('#galaxy-canvas')).toHaveAttribute('aria-label', /dành tặng chị Lan/);
    await expect(page.locator('#scene-status')).toContainText('dành tặng chị Lan');
    expect(await page.evaluate(() => new URLSearchParams(location.search).get('to'))).toBe('chị Lan');

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.getByRole('heading', { name: /Tặng chị Lan cả dải ngân hà/ })).toBeVisible();
    await page.getByRole('button', { name: /Gửi một điều ước/ }).click();
    await expect(page.locator('#wish-status')).toContainText('dành cho chị Lan');
    await page.getByRole('button', { name: /Quay lại thư chúc/ }).click();
    await expect(page.locator('#scene-one')).toBeVisible();
    await recipient.fill('Minh');
    await expect(page.locator('#wish-status')).toContainText('dành cho Minh');
    await expect(page.locator('#scene-status')).toContainText('dành tặng Minh');
  });

  test('keeps the cake body shorter and wider inside the tighter orbit', async ({ page }) => {
    await page.goto('/birthday/index.html');

    const geometry = await page.locator('#galaxy-canvas').evaluate(canvas => ({
      bodyRatio: Number(canvas.dataset.cakeBodyRatio),
      orbitRadius: Number(canvas.dataset.orbitRadius),
      orbitVerticalScale: Number(canvas.dataset.orbitVerticalScale),
      label: canvas.getAttribute('aria-label')
    }));
    expect(geometry.bodyRatio).toBeGreaterThan(1);
    expect(geometry.bodyRatio).toBeLessThan(1.25);
    expect(geometry.orbitRadius).toBeLessThan(200);
    expect(geometry.orbitVerticalScale).toBeGreaterThan(1);
    const minimumVerticalReach = geometry.orbitRadius * Math.min(1, geometry.orbitVerticalScale) + 15;
    expect(minimumVerticalReach).toBeGreaterThanOrEqual(94 + 49 + 39);
    expect(minimumVerticalReach).toBeGreaterThanOrEqual(135 + 40);
    expect(geometry.label).toContain('dáng thấp rộng');
  });

  test('opens the letter, reveals the heart, and completes both birthday scenes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/birthday/index.html');

    await expect(page.getByText('Chúc Mừng Sinh Nhật', { exact: false })).toBeVisible();
    await expect(page.getByText('Happy Birthday', { exact: true })).toBeVisible();
    const continueButton = page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ });
    await expect(continueButton).toBeDisabled();
    const open = page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ });
    await open.focus();
    await open.press('Enter');

    await expect(page.locator('#scene-one')).toHaveClass(/is-open/);
    await expect(page.locator('.heart-card')).toHaveCount(56);
    await expect(page.locator('.scatter')).toHaveCount(28);
    await expect(page.locator('.wish-card')).toHaveCount(85);
    await expect(continueButton).toBeDisabled();
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'heart');
    await expect(page.locator('.scatter.is-visible')).toHaveCount(0);
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'scatter', { timeout: 10_000 });
    await expect(page.locator('.heart-card.is-visible')).toHaveCount(56);
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready', { timeout: 10_000 });
    await expect(page.locator('.scatter.is-visible')).toHaveCount(28);
    await expect(page.locator('.wish-card.feature')).toBeVisible();
    await expect(continueButton).toBeEnabled();
    await expect(page.locator('#scene-status')).toContainText('đã sẵn sàng');

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.locator('#scene-one')).toBeVisible();
    await expect(page.locator('#scene-two')).toBeVisible();
    await expect(page.locator('#scene-two')).toHaveClass(/is-active/);
    await page.waitForTimeout(160);
    const forwardFade = await page.evaluate(() => ({
      outgoing: Number(getComputedStyle(document.querySelector('#scene-one')).opacity),
      incoming: Number(getComputedStyle(document.querySelector('#scene-two')).opacity),
      stableBackground: getComputedStyle(document.body).backgroundColor
    }));
    expect(forwardFade.outgoing).toBeGreaterThan(0);
    expect(forwardFade.outgoing).toBeLessThan(1);
    expect(forwardFade.incoming).toBeGreaterThan(0);
    expect(forwardFade.incoming).toBeLessThan(1);
    expect(forwardFade.stableBackground).toBe('rgb(9, 11, 29)');
    await expect(page.locator('#scene-one')).toBeHidden();
    await expect(page.locator('#scene-one')).toHaveCSS('display', 'none');
    const hiddenWishCards = await page.locator('#scene-one .wish-card').evaluateAll(elements =>
      elements.every(element => element.getClientRects().length === 0)
    );
    expect(hiddenWishCards).toBe(true);
    await expect(continueButton).toBeHidden();
    await expect(page.getByRole('heading', { name: /Tặng bạn cả dải ngân hà/ })).toBeVisible();
    await expect(page.locator('#galaxy-canvas')).toBeVisible();

    const canvasReady = await page.evaluate(() => {
      const canvas = document.querySelector('#galaxy-canvas');
      const rect = canvas.getBoundingClientRect();
      const scene = document.querySelector('#scene-two').getBoundingClientRect();
      const pixels = canvas.getContext('2d').getImageData(
        Math.floor(canvas.width * .72), Math.floor(canvas.height * .61), 1, 1
      ).data;
      return {
        width: canvas.width,
        height: canvas.height,
        cssWidth: rect.width,
        cssHeight: rect.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        sceneLeft: scene.left,
        sceneTop: scene.top,
        sceneWidth: scene.width,
        sceneHeight: scene.height,
        copyRight: document.querySelector('.cosmos-copy').getBoundingClientRect().right,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        pixelAlpha: pixels[3],
        label: canvas.getAttribute('aria-label')
      };
    });
    expect(canvasReady.cssWidth).toBe(canvasReady.viewportWidth);
    expect(canvasReady.cssHeight).toBe(canvasReady.viewportHeight);
    expect(canvasReady.sceneLeft).toBe(0);
    expect(canvasReady.sceneTop).toBe(0);
    expect(canvasReady.sceneWidth).toBe(canvasReady.viewportWidth);
    expect(canvasReady.sceneHeight).toBe(canvasReady.viewportHeight);
    expect(canvasReady.copyRight).toBeLessThan(canvasReady.viewportWidth * .5);
    expect(canvasReady.width).toBe(Math.round(canvasReady.viewportWidth * canvasReady.dpr));
    expect(canvasReady.height).toBe(Math.round(canvasReady.viewportHeight * canvasReady.dpr));
    expect(canvasReady.pixelAlpha).toBeGreaterThan(0);
    expect(canvasReady.label).toContain('vòng quỹ đạo');
    expect(canvasReady.label).toContain('bốn ngọn nến');
    if (!await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const firstFrame = await page.locator('#galaxy-canvas').evaluate(canvas => canvas.toDataURL());
      await page.waitForTimeout(450);
      const laterFrame = await page.locator('#galaxy-canvas').evaluate(canvas => canvas.toDataURL());
      expect(laterFrame).not.toBe(firstFrame);
    }

    await page.getByRole('button', { name: /Gửi một điều ước/ }).click();
    await expect(page.locator('#wish-status')).toContainText(/sao|mong|vì sao/i);

    await page.getByRole('button', { name: /Quay lại thư chúc/ }).click();
    await expect(page.locator('#scene-one')).toBeVisible();
    await expect(page.locator('#scene-two')).toBeVisible();
    await page.waitForTimeout(160);
    const reverseFade = await page.evaluate(() => ({
      outgoing: Number(getComputedStyle(document.querySelector('#scene-two')).opacity),
      incoming: Number(getComputedStyle(document.querySelector('#scene-one')).opacity)
    }));
    expect(reverseFade.outgoing).toBeGreaterThan(0);
    expect(reverseFade.outgoing).toBeLessThan(1);
    expect(reverseFade.incoming).toBeGreaterThan(0);
    expect(reverseFade.incoming).toBeLessThan(1);
    await expect(page.locator('#scene-two')).toBeHidden();
    await expect(page.locator('#scene-two')).toHaveCSS('display', 'none');
  });

  test('keeps every opened wish card inside a 375px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/birthday/index.html');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();

    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready', { timeout: 10_000 });
    await expect(page.locator('.wish-card.scatter').last()).toHaveCSS('opacity', '0.96');
    const measurements = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.wish-card')].map(element => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      });
      const scatter = [...document.querySelectorAll('.wish-card.scatter')].map(element => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return { left, right, top, bottom };
      });
      const scene = document.querySelector('#scene-one').getBoundingClientRect();
      return {
        cards,
        scatter,
        scene: { left: scene.left, top: scene.top, width: scene.width, height: scene.height },
        pageWidth: document.documentElement.scrollWidth,
        pageHeight: document.documentElement.scrollHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight
      };
    });
    const { cards } = measurements;
    expect(cards).toHaveLength(85);
    expect(measurements.scene).toEqual({ left: 0, top: 0, width: 375, height: 812 });
    expect(measurements.pageWidth).toBeLessThanOrEqual(measurements.viewportWidth);
    expect(measurements.pageHeight).toBeLessThanOrEqual(measurements.viewportHeight);
    expect(Math.min(...measurements.scatter.map(card => card.left))).toBeLessThan(375 * .12);
    expect(Math.max(...measurements.scatter.map(card => card.right))).toBeGreaterThan(375 * .88);
    expect(Math.min(...measurements.scatter.map(card => card.top))).toBeLessThan(812 * .14);
    expect(Math.max(...measurements.scatter.map(card => card.bottom))).toBeGreaterThan(812 * .86);
    for (const card of cards) {
      expect(card.left).toBeGreaterThanOrEqual(0);
      expect(card.right).toBeLessThanOrEqual(375);
      expect(card.top).toBeGreaterThanOrEqual(0);
      expect(card.bottom).toBeLessThanOrEqual(812);
    }

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.locator('#scene-one')).toBeHidden();
    await expect(page.locator('#scene-one')).toHaveCSS('display', 'none');
    const hiddenWishCards = await page.locator('#scene-one .wish-card').evaluateAll(elements =>
      elements.every(element => element.getClientRects().length === 0)
    );
    expect(hiddenWishCards).toBe(true);
    await expect(page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ })).toBeHidden();
    await expect(page.locator('#scene-two')).toBeVisible();
    await expect(page.locator('#wish-button')).toBeVisible();
    await expect(page.locator('#back-one')).toBeVisible();
    const canvasBounds = await page.locator('#galaxy-canvas').evaluate(canvas => {
      const rect = canvas.getBoundingClientRect();
      const scene = document.querySelector('#scene-two').getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        sceneLeft: scene.left,
        sceneTop: scene.top,
        sceneWidth: scene.width,
        sceneHeight: scene.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        pageWidth: document.documentElement.scrollWidth,
        pageHeight: document.documentElement.scrollHeight
      };
    });
    expect(canvasBounds.width).toBe(canvasBounds.viewportWidth);
    expect(canvasBounds.height).toBe(canvasBounds.viewportHeight);
    expect(canvasBounds.sceneLeft).toBe(0);
    expect(canvasBounds.sceneTop).toBe(0);
    expect(canvasBounds.sceneWidth).toBe(canvasBounds.viewportWidth);
    expect(canvasBounds.sceneHeight).toBe(canvasBounds.viewportHeight);
    expect(canvasBounds.backingWidth).toBe(Math.round(canvasBounds.viewportWidth * canvasBounds.dpr));
    expect(canvasBounds.backingHeight).toBe(Math.round(canvasBounds.viewportHeight * canvasBounds.dpr));
    expect(canvasBounds.pageWidth).toBeLessThanOrEqual(canvasBounds.viewportWidth);
    expect(canvasBounds.pageHeight).toBeLessThanOrEqual(canvasBounds.viewportHeight);
  });

  test('shows the complete sequence immediately with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/birthday/index.html');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();

    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready');
    await expect(page.locator('.heart-card.is-visible')).toHaveCount(56);
    await expect(page.locator('.scatter.is-visible')).toHaveCount(28);
    await expect(page.locator('.wish-card.feature')).toHaveClass(/is-visible/);
    await expect(page.locator('#continue-one')).toBeEnabled();

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.locator('#scene-one')).toBeHidden();
    await expect(page.locator('#scene-one')).toHaveCSS('display', 'none');
    await expect(page.locator('#scene-two')).toBeVisible();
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
    await expect(popup.getByRole('heading', { name: /Chúc Mừng Sinh Nhật/ })).toBeVisible();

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
