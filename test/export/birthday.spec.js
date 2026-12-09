const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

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

    await expect(page.locator('#scene-two-title')).toContainText('Tặng bạn');
    await expect(page.locator('#cosmos-wish')).toContainText('nâng đỡ bạn');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('.wish-card.feature')).toContainText('tuổi mới của bạn');

    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    await expect(page.locator('#birthday-recipient-select option')).toHaveCount(11);
  });

  test('initializes a preset recipient from the sharing URL', async ({ page }) => {
    await page.goto('/birthday/index.html?to=m%E1%BA%B9');

    await expect(page.locator('#creator-section')).toHaveCount(0);
    await expect(page.locator('#birthday-builder-form')).toHaveCount(0);
    await expect(page.locator('#scene-one .letter-kicker')).toHaveText('GỬI ĐẾN mẹ');
    await expect(page.locator('#one-top-note')).toHaveText('Một điều nhỏ dành riêng cho mẹ');
    await expect(page.locator('#scene-two-title')).toContainText('Tặng mẹ');
    await expect(page.locator('#galaxy-canvas')).toHaveAttribute('aria-label', /dành tặng mẹ/);
  });

  test('places the share builder in the main directory and keeps the greeting clean', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();

    const builder = page.locator('.birthday-builder');
    await expect(builder).toBeVisible();
    await expect(builder.getByLabel('Người nhận')).toBeVisible();
    await expect(builder.getByLabel(/Base URL trang web sau khi đăng/)).toBeVisible();
    const bounds = await builder.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(375);

    await page.goto('/birthday/index.html?to=m%E1%BA%B9&view=1');
    await expect(page.locator('#birthday-builder-form, #creator-section, #creator-dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Tạo link mới/ })).toHaveCount(0);
    await expect(page.locator('#scene-two-title')).toContainText('Tặng mẹ');
  });

  test('keeps custom recipient copy clean and does not show creator controls', async ({ page }) => {
    await page.goto('/birthday/index.html?to=Lan%20Anh');

    await expect(page.locator('#creator-section, #birthday-builder-form')).toHaveCount(0);
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('.wish-card.feature')).toContainText('tuổi mới của Lan Anh');

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.getByRole('heading', { name: /Tặng Lan Anh cả dải ngân hà/ })).toBeVisible();
    await page.getByRole('button', { name: /Gửi một điều ước/ }).click();
    await expect(page.locator('#wish-status')).toContainText('dành cho Lan Anh');
    await page.getByRole('button', { name: /Quay lại thư chúc/ }).click();
    await expect(page.locator('#scene-one')).toBeVisible();
  });

  test('keeps the low-wide cake inside a soft irregular nebula aura', async ({ page }) => {
    await page.goto('/birthday/index.html');

    const geometry = await page.locator('#galaxy-canvas').evaluate(canvas => ({
      bodyRatio: Number(canvas.dataset.cakeBodyRatio),
      tierCount: Number(canvas.dataset.cakeTierCount),
      lowerHalfWidth: Number(canvas.dataset.cakeLowerHalfWidth),
      upperHalfWidth: Number(canvas.dataset.cakeUpperHalfWidth),
      upperWidthRatio: Number(canvas.dataset.cakeUpperWidthRatio),
      upperTop: Number(canvas.dataset.cakeUpperTop),
      upperBottom: Number(canvas.dataset.cakeUpperBottom),
      upperBaseCenterY: Number(canvas.dataset.cakeUpperBaseCenterY),
      lowerTopY: Number(canvas.dataset.cakeLowerTopY),
      upperBaseRadiusY: Number(canvas.dataset.cakeUpperBaseRadiusY),
      perspectiveRatio: Number(canvas.dataset.cakePerspectiveRatio),
      lowerBottomY: Number(canvas.dataset.cakeLowerBottomY),
      auraStyle: canvas.dataset.auraStyle,
      candleCount: Number(canvas.dataset.candleCount),
      dustCount: Number(canvas.dataset.dustCount),
      haloDustCount: Number(canvas.dataset.haloDustCount),
      haloDustRadiusMin: Number(canvas.dataset.haloDustRadiusMin),
      haloDustRadiusMax: Number(canvas.dataset.haloDustRadiusMax),
      haloDustRadiusXMin: Number(canvas.dataset.haloDustRadiusXMin),
      haloDustRadiusXMaxExclusive: Number(canvas.dataset.haloDustRadiusXMaxExclusive),
      haloDustRadiusYMin: Number(canvas.dataset.haloDustRadiusYMin),
      haloDustRadiusYMaxExclusive: Number(canvas.dataset.haloDustRadiusYMaxExclusive),
      haloDustSpreadX: Number(canvas.dataset.haloDustSpreadX),
      haloDustSpreadYMin: Number(canvas.dataset.haloDustSpreadYMin),
      haloDustSpreadYMax: Number(canvas.dataset.haloDustSpreadYMax),
      sparkleCount: Number(canvas.dataset.sparkleCount),
      glintCount: Number(canvas.dataset.glintCount),
      creamRimTierCount: Number(canvas.dataset.creamRimTierCount),
      topRimPearlsPerTier: Number(canvas.dataset.topRimPearlsPerTier),
      lowerRimPearlsPerTier: Number(canvas.dataset.lowerRimPearlsPerTier),
      bottomRimArc: canvas.dataset.bottomRimArc,
      nebulaTextureTierCount: Number(canvas.dataset.nebulaTextureTierCount),
      candleWash: canvas.dataset.candleWash,
      flameScale: Number(canvas.dataset.flameScale),
      flameGlow: Number(canvas.dataset.flameGlow),
      flameHaloRadius: Number(canvas.dataset.flameHaloRadius),
      label: canvas.getAttribute('aria-label')
    }));
    expect(geometry.bodyRatio).toBeCloseTo(.522, 3);
    expect(geometry.bodyRatio).toBeGreaterThanOrEqual(.45);
    expect(geometry.bodyRatio).toBeLessThanOrEqual(.60);
    expect(geometry.tierCount).toBe(2);
    expect(geometry.lowerHalfWidth).toBeGreaterThan(geometry.upperHalfWidth);
    expect(geometry.upperWidthRatio).toBeGreaterThanOrEqual(.62);
    expect(geometry.upperWidthRatio).toBeLessThanOrEqual(.68);
    expect(geometry.upperWidthRatio).toBeCloseTo(
      geometry.upperHalfWidth / geometry.lowerHalfWidth, 5
    );
    expect(geometry.upperTop).toBeLessThan(geometry.upperBottom);
    expect(geometry.upperBottom).toBeLessThan(-30);
    expect(geometry.upperBaseCenterY).toBe(geometry.lowerTopY);
    expect(geometry.upperBaseRadiusY / geometry.upperHalfWidth).toBeCloseTo(
      geometry.perspectiveRatio, 5
    );
    expect(geometry.upperBaseRadiusY).toBeCloseTo(
      geometry.upperHalfWidth * geometry.perspectiveRatio, 5
    );
    expect(geometry.auraStyle).toBe('soft-irregular');
    expect(geometry.candleCount).toBe(4);
    expect(geometry.dustCount).toBe(102);
    expect(geometry.haloDustCount).toBe(70);
    expect(geometry.haloDustRadiusMin).toBe(1.5);
    expect(geometry.haloDustRadiusMax).toBe(3);
    expect(geometry.haloDustRadiusXMin).toBe(170);
    expect(geometry.haloDustRadiusXMaxExclusive).toBe(270);
    expect(geometry.haloDustRadiusYMin).toBe(72);
    expect(geometry.haloDustRadiusYMaxExclusive).toBe(97);
    expect(geometry.haloDustRadiusXMin - geometry.lowerHalfWidth).toBeGreaterThanOrEqual(30);
    expect(geometry.haloDustSpreadX - geometry.lowerHalfWidth).toBeGreaterThan(80);
    expect(geometry.haloDustSpreadYMin).toBeLessThanOrEqual(geometry.upperTop);
    expect(geometry.haloDustSpreadYMax).toBeGreaterThan(geometry.lowerBottomY);
    expect(geometry.sparkleCount).toBe(12);
    expect(geometry.glintCount).toBe(8);
    expect(geometry.flameScale).toBeGreaterThan(.4);
    expect(geometry.flameScale).toBeLessThan(.5);
    expect(geometry.flameGlow).toBeGreaterThan(8);
    expect(geometry.flameGlow).toBeLessThan(12);
    expect(geometry.flameHaloRadius).toBeGreaterThan(16);
    expect(geometry.flameHaloRadius).toBeLessThan(20);
    expect(geometry.creamRimTierCount).toBe(2);
    expect(geometry.topRimPearlsPerTier).toBe(18);
    expect(geometry.lowerRimPearlsPerTier).toBe(17);
    expect(geometry.bottomRimArc).toBe('front-half');
    expect(geometry.nebulaTextureTierCount).toBe(2);
    expect(geometry.candleWash).toBe('warm-soft');
    expect(geometry.label).toContain('dáng thấp rộng');
    expect(geometry.label).toContain('quầng tinh vân mềm');
    expect(geometry.label).toContain('bốn ngọn nến');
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
    await expect(page.locator('.heart-card')).toHaveCount(24);
    await expect(page.locator('.overflow-card')).toHaveCount(32);
    await expect(page.locator('.scatter')).toHaveCount(28);
    await expect(page.locator('.wish-card')).toHaveCount(85);
    await expect(continueButton).toBeDisabled();
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'heart');
    await expect(page.locator('.scatter.is-visible')).toHaveCount(0);
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'scatter', { timeout: 10_000 });
    await expect(page.locator('.heart-card.is-visible')).toHaveCount(24);
    await expect(page.locator('.edge-card.is-visible')).toHaveCount(60);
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
    expect(canvasReady.label).toContain('quầng tinh vân mềm');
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

  test('opens Scene 2 from Continue at 812x375 after the heart sequence', async ({ page }) => {
    await page.setViewportSize({ width: 812, height: 375 });
    await page.goto('/birthday/index.html');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();

    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready', { timeout: 10_000 });
    const continueButton = page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ });
    await expect(continueButton).toBeVisible();
    await expect(continueButton).toBeEnabled();
    const decorativePointerEvents = await page.evaluate(() => [
      getComputedStyle(document.querySelector('.heart-stage')).pointerEvents,
      getComputedStyle(document.querySelector('#heart-field')).pointerEvents,
      getComputedStyle(document.querySelector('.heart-card')).pointerEvents
    ]);
    expect(decorativePointerEvents).toEqual(['none', 'none', 'none']);
    const hitTarget = await continueButton.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      return document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)?.id;
    });
    expect(hitTarget).toBe('continue-one');
    await continueButton.click();

    await expect(page.locator('#scene-two')).toHaveClass(/is-active/);
    const title = page.getByRole('heading', { name: /Tặng bạn cả dải ngân hà/ });
    const wishCopy = page.locator('#cosmos-wish');
    const wishButton = page.getByRole('button', { name: /Gửi một điều ước/ });
    const wishStatus = page.locator('#wish-status');
    const backButton = page.getByRole('button', { name: /Quay lại thư chúc/ });
    await expect(title).toBeVisible();

    const layout = await page.evaluate(() => {
      const bounds = selector => {
        const { left, right, top, bottom } = document.querySelector(selector).getBoundingClientRect();
        return { left, right, top, bottom };
      };
      const canvas = document.querySelector('#galaxy-canvas');
      const width = window.innerWidth;
      const height = window.innerHeight;
      const scale = Math.min(width / 470, height / 650, 1.12);
      const cakeCenterX = width * .72;
      const cakeCenterY = height * .61;
      return {
        viewport: { width, height },
        copy: bounds('.cosmos-copy'),
        title: bounds('#scene-two-title'),
        wishCopy: bounds('#cosmos-wish'),
        wishButton: bounds('#wish-button'),
        wishStatus: bounds('#wish-status'),
        backButton: bounds('#back-one'),
        cake: {
          left: cakeCenterX - (Number(canvas.dataset.cakeLowerHalfWidth) + 48) * scale,
          right: cakeCenterX + (Number(canvas.dataset.cakeLowerHalfWidth) + 48) * scale,
          top: cakeCenterY - 180 * scale,
          bottom: cakeCenterY + 138 * scale
        }
      };
    });
    expect(layout.viewport).toEqual({ width: 812, height: 375 });
    for (const [name, bounds] of Object.entries(layout)) {
      if (name === 'viewport' || name === 'cake') continue;
      expect(bounds.top, `${name} top: ${JSON.stringify(bounds)}`).toBeGreaterThanOrEqual(0);
      expect(bounds.bottom, `${name} bottom: ${JSON.stringify(bounds)}`).toBeLessThanOrEqual(375);
    }
    expect(layout.cake.top).toBeGreaterThanOrEqual(0);
    expect(layout.cake.bottom).toBeLessThanOrEqual(375);
    expect(layout.copy.right).toBeLessThan(layout.cake.left);
    await wishButton.click();
    await expect(wishStatus).toContainText('Điều ước');
    for (const [name, locator] of [['wish status', wishStatus], ['Back control', backButton]]) {
      const bounds = await locator.boundingBox();
      expect(bounds.y, `${name} top: ${JSON.stringify(bounds)}`).toBeGreaterThanOrEqual(0);
      expect(bounds.y + bounds.height, `${name} bottom: ${JSON.stringify(bounds)}`).toBeLessThanOrEqual(375);
    }
    await backButton.click();
    await expect(page.locator('#scene-one')).toBeVisible();
  });

  test('reflows a bounded heart outline around the feature on desktop and rotated mobile', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/birthday/index.html');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready');

    for (const viewport of [
      { width: 1280, height: 800, outlineCount: 24 },
      { width: 375, height: 812, outlineCount: 16 },
      { width: 812, height: 375, outlineCount: 16 }
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(800);
      const layout = await page.evaluate(() => {
        const field = document.querySelector('#heart-field');
        const feature = document.querySelector('.wish-card.feature').getBoundingClientRect();
        const header = document.querySelector('.one-top').getBoundingClientRect();
        const continueButton = document.querySelector('#continue-one').getBoundingClientRect();
        const safeTop = Number(field.dataset.safeTop);
        const safeBottom = Number(field.dataset.safeBottom);
        const cards = [...field.querySelectorAll('.wish-card:not(.feature)')].map(element => {
          const rect = element.getBoundingClientRect();
          return {
            text: element.textContent,
            className: element.className,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            featureOverlap: rect.left < feature.right && rect.right > feature.left
              && rect.top < feature.bottom && rect.bottom > feature.top,
            headerOverlap: rect.left < header.right && rect.right > header.left
              && rect.top < header.bottom && rect.bottom > header.top,
            continueOverlap: rect.left < continueButton.right && rect.right > continueButton.left
              && rect.top < continueButton.bottom && rect.bottom > continueButton.top
          };
        });
        const edgeCenters = [...field.querySelectorAll('.edge-card')].map(element => {
          const rect = element.getBoundingClientRect();
          return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
        });
        return {
          width: window.innerWidth,
          height: window.innerHeight,
          layout: field.dataset.layout,
          fieldWidth: field.getBoundingClientRect().width,
          fieldHeight: field.getBoundingClientRect().height,
          sceneOpen: document.querySelector('#scene-one').classList.contains('is-open'),
          sceneHidden: document.querySelector('#scene-one').hidden,
          outlineCount: Number(field.dataset.heartCardCount),
          edgeCount: Number(field.dataset.edgeCardCount),
          safeTop,
          safeBottom,
          safeInset: Number(field.dataset.safeInset),
          edgeCenters,
          cards
        };
      });

      expect(layout.layout).toBe('responsive-heart-outline');
      expect(layout.outlineCount, JSON.stringify(layout)).toBe(viewport.outlineCount);
      expect(layout.edgeCount).toBe(85 - viewport.outlineCount - 1);
      expect(layout.cards).toHaveLength(84);
      for (const card of layout.cards) {
        const label = `${layout.width}x${layout.height}: ${card.className} "${card.text}" ${JSON.stringify(card)}`;
        expect(card.left, label).toBeGreaterThanOrEqual(0);
        expect(card.right, label).toBeLessThanOrEqual(layout.width);
        expect(card.top, label).toBeGreaterThanOrEqual(0);
        expect(card.bottom, label).toBeLessThanOrEqual(layout.height);
        expect(card.featureOverlap, `${layout.width}x${layout.height}: ${card.className} "${card.text}" ${JSON.stringify(card)}`)
          .toBe(false);
      }
      expect(layout.safeInset).toBe(12);
      expect(layout.safeTop).toBeGreaterThan(0);
      expect(layout.safeBottom).toBeLessThan(layout.height);
      for (const card of layout.cards) {
        expect(card.headerOverlap, `${viewport.width}x${viewport.height}: header overlap ${JSON.stringify(card)}`)
          .toBe(false);
        expect(card.continueOverlap, `${viewport.width}x${viewport.height}: Continue overlap ${JSON.stringify(card)}`)
          .toBe(false);
      }
      const symmetryCenterY = (layout.safeTop + layout.safeBottom) / 2;
      for (const center of layout.edgeCenters) {
        const reflected = layout.edgeCenters.find(candidate =>
          Math.abs(candidate.x - (layout.width - center.x)) < 1.5
          && Math.abs(candidate.y - (2 * symmetryCenterY - center.y)) < 1.5
        );
        expect(reflected, `${viewport.width}x${viewport.height}: unpaired overflow card`)
          .toBeDefined();
      }
      const overlaps = [];
      for (let i = 0; i < layout.cards.length; i++) {
        for (let j = i + 1; j < layout.cards.length; j++) {
          const a = layout.cards[i];
          const b = layout.cards[j];
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) {
            overlaps.push([a, b]);
          }
        }
      }
      expect(overlaps, `${viewport.width}x${viewport.height}: ${JSON.stringify(overlaps.slice(0, 4))}`)
        .toEqual([]);
    }
  });

  test('keeps all wish cards positioned through mobile resize and rotation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/birthday/index.html');
    await page.getByRole('button', { name: /Chạm nhẹ để mở thư chúc/ }).click();
    await expect(page.locator('#heart-field')).toHaveAttribute('data-phase', 'ready');

    for (const viewport of [
      { width: 320, height: 568 },
      { width: 568, height: 320 }
    ]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
      const field = page.locator('#heart-field');
      await expect(field).toHaveAttribute('data-layout-viewport-width', String(viewport.width));
      await expect(field).toHaveAttribute('data-layout-viewport-height', String(viewport.height));
      await expect(field).toHaveAttribute('data-phase', 'ready');
      await page.waitForTimeout(750);

      const layout = await page.evaluate(() => {
        const field = document.querySelector('#heart-field');
        const feature = field.querySelector('.wish-card.feature').getBoundingClientRect();
        const cards = [...field.querySelectorAll('.wish-card')].map(element => {
          const rect = element.getBoundingClientRect();
          return {
            className: element.className,
            text: element.textContent,
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            featureOverlap: !element.classList.contains('feature')
              && rect.left < feature.right && rect.right > feature.left
              && rect.top < feature.bottom && rect.bottom > feature.top
          };
        });
        const outlineElements = [...field.querySelectorAll('.wish-card.heart-card')];
        const outline = outlineElements.map(element => element.getBoundingClientRect());
        return {
          cards,
          outlineCount: outline.length,
          outlineWidth: Math.max(...outline.map(rect => rect.right))
            - Math.min(...outline.map(rect => rect.left)),
          outlineHeight: Math.max(...outline.map(rect => rect.bottom))
            - Math.min(...outline.map(rect => rect.top)),
          edgeCount: Number(field.dataset.edgeCardCount)
        };
      });

      expect(layout.cards).toHaveLength(85);
      expect(layout.outlineCount).toBe(16);
      expect(layout.edgeCount).toBe(68);
      const outlineLabel = `${viewport.width}x${viewport.height}: heart outline ${layout.outlineWidth}x${layout.outlineHeight}`;
      expect(layout.outlineWidth, outlineLabel).toBeGreaterThan(100);
      expect(layout.outlineHeight, outlineLabel).toBeGreaterThan(100);
      for (const card of layout.cards) {
        const label = `${viewport.width}x${viewport.height}: ${card.className} "${card.text}" ${JSON.stringify(card)}`;
        expect(card.left, label).toBeGreaterThanOrEqual(0);
        expect(card.right, label).toBeLessThanOrEqual(viewport.width);
        expect(card.top, label).toBeGreaterThanOrEqual(0);
        expect(card.bottom, label).toBeLessThanOrEqual(viewport.height);
        expect(card.featureOverlap, `${viewport.width}x${viewport.height}: feature overlap ${JSON.stringify(card)}`)
          .toBe(false);
      }
    }

    expect(pageErrors).toEqual([]);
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
    await expect(page.locator('.heart-card.is-visible')).toHaveCount(24);
    await expect(page.locator('.scatter.is-visible')).toHaveCount(28);
    await expect(page.locator('.wish-card.feature')).toHaveClass(/is-visible/);
    await expect(page.locator('#continue-one')).toBeEnabled();

    await page.getByRole('button', { name: /Tiếp tục đến dải ngân hà/ }).click();
    await expect(page.locator('#scene-one')).toBeHidden();
    await expect(page.locator('#scene-one')).toHaveCSS('display', 'none');
    await expect(page.locator('#scene-two')).toBeVisible();
  });

  test('hides all creator and name-edit controls for blank to and view=1', async ({ page }) => {
    for (const suffix of ['?to=', '?view=1']) {
      await page.goto(`/birthday/index.html${suffix}`);
      await expect(page.locator('#creator-section, #birthday-builder-form')).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Tạo link mới/ })).toHaveCount(0);
    }
  });

  test('generates encoded public links under a deployment subpath', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    await page.evaluate(() => localStorage.removeItem('kuon-video-studio:birthday-links:v1'));

    await page.locator('#birthday-recipient-select').selectOption('custom');
    await page.locator('#birthday-recipient-custom').fill('Chị Lan');
    await page.locator('#birthday-base-url').fill('https://ten-mien-cua-ban.vercel.app/nhat-ky/');
    await page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ }).click();

    const url = await page.locator('#birthday-generated-url').getAttribute('href');
    expect(url).toContain('https://ten-mien-cua-ban.vercel.app/nhat-ky/birthday/index.html');
    expect(new URL(url).searchParams.get('to')).toBe('Chị Lan');
    expect(new URL(url).searchParams.get('view')).toBe('1');
    expect(Number(new URL(url).searchParams.get('exp'))).toBeGreaterThan(Date.now());
    await expect(page.locator('#birthday-builder-status')).toContainText('Đã tạo và lưu link mới');
    const entries = await page.evaluate(() => JSON.parse(
      localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'
    ));
    expect(entries).toHaveLength(1);
    expect(entries[0].name).toBe('Chị Lan');
    await expect(page.locator('.birthday-card').filter({ hasText: 'Chị Lan' })).toHaveCount(1);
  });

  test('uses the same-origin deployed address when Base URL is blank', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    await page.evaluate(() => localStorage.removeItem('kuon-video-studio:birthday-links:v1'));

    await page.locator('#birthday-recipient-select').selectOption('bạn');
    await page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ }).click();

    const generated = await page.locator('#birthday-generated-url').getAttribute('href');
    const parsed = new URL(generated);
    expect(parsed.origin).toBe(new URL(page.url()).origin);
    expect(parsed.pathname).toBe('/birthday/index.html');
    expect(parsed.searchParams.get('view')).toBe('1');
  });

  test('warns for local links, supports a public override, and saves copyable/openable cards', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    await page.evaluate(() => localStorage.removeItem('kuon-video-studio:birthday-links:v1'));
    const baseNotice = page.locator('#birthday-base-notice');
    await expect(baseNotice).toContainText('link mặc định chỉ sử dụng được tại đây');
    await expect(baseNotice).toContainText('Base URL công khai');

    await page.locator('#birthday-recipient-select').selectOption('mẹ');
    await page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ }).click();
    const localUrl = await page.locator('#birthday-generated-url').getAttribute('href');
    expect(new URL(localUrl).origin).toBe('http://127.0.0.1:5173');
    expect(new URL(localUrl).pathname).toBe('/birthday/index.html');
    await expect(page.locator('#birthday-builder-status')).toContainText('chỉ mở được trên máy này');

    const savedCard = page.locator('.birthday-card').filter({ hasText: 'Lời chúc sinh nhật dành cho mẹ' });
    await expect(savedCard).toHaveCount(1);
    await savedCard.getByRole('button', { name: 'Sao chép link' }).click();
    await expect(page.locator('#birthday-feedback')).toContainText('Đã sao chép');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(localUrl);

    const popupPromise = context.waitForEvent('page');
    await savedCard.getByRole('link', { name: /Mở trang/ }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup).toHaveURL(/birthday\/index\.html\?to=m%E1%BA%B9&view=1/);
    await expect(popup.locator('#birthday-builder-form, #creator-section')).toHaveCount(0);
    await expect(popup.locator('#scene-one .letter-kicker')).toHaveText('GỬI ĐẾN mẹ');

    await page.locator('#birthday-recipient-select').selectOption('custom');
    await page.locator('#birthday-recipient-custom').fill('Chị Lan');
    await page.locator('#birthday-base-url').fill('https://ten-mien-cua-ban.vercel.app');
    await page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ }).click();
    const publicUrl = await page.locator('#birthday-generated-url').getAttribute('href');
    expect(new URL(publicUrl).origin).toBe('https://ten-mien-cua-ban.vercel.app');
    expect(new URL(publicUrl).pathname).toBe('/birthday/index.html');
    expect(new URL(publicUrl).searchParams.get('to')).toBe('Chị Lan');
    await expect(page.locator('#birthday-builder-status')).toContainText('Đã tạo và lưu link mới');
    await expect(page.locator('.birthday-card').filter({ hasText: 'Lời chúc sinh nhật dành cho Chị Lan' })).toHaveCount(1);
  });

  test('rejects unsafe and local deployment base URLs', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    const baseUrl = page.locator('#birthday-base-url');
    const create = page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ });

    for (const invalidUrl of ['javascript:alert(1)', 'https://user:pass@example.com', 'http://127.0.0.1:8080']) {
      await baseUrl.fill(invalidUrl);
      await create.click();
      await expect(page.locator('#birthday-builder-status')).toContainText('Base URL chưa hợp lệ');
    }
    expect(await page.evaluate(() => JSON.parse(
      localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'
    ))).toHaveLength(0);
  });

  test('loads and opens a valid sibling file link from the real file app', async ({ page, context }) => {
    const appUrl = pathToFileURL(path.resolve(__dirname, '../../index.html')).href;
    const appDir = pathToFileURL(path.resolve(__dirname, '../..')).href.replace(/\/$/, '');
    const validUrl = `${appDir}/birthday/index.html?to=Lan%20Anh&view=1`;

    await page.goto(appUrl);
    await page.evaluate((url) => {
      localStorage.setItem('kuon-video-studio:birthday-links:v1', JSON.stringify([
        { name: 'Liên kết file', description: 'Lời chúc từ thư mục dự án', url },
        { name: 'Liên kết file ngoài', description: 'Không cùng thư mục', url: url.replace('/birthday/index.html', '/outside/index.html') }
      ]));
    }, validUrl);

    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();
    const validCard = page.locator('.birthday-card').filter({ hasText: 'Liên kết file' });
    await expect(validCard).toHaveCount(1);
    await expect(validCard.getByRole('link', { name: /Mở trang/ })).toHaveAttribute(
      'href',
      /birthday\/index\.html\?to=Lan.*&view=1&exp=\d+$/
    );

    const popupPromise = context.waitForEvent('page');
    await validCard.getByRole('link', { name: /Mở trang/ }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup).toHaveURL(/birthday\/index\.html\?to=Lan/);
    await expect(popup.locator('#creator-section, #birthday-builder-form')).toHaveCount(0);
    await expect(popup.locator('#scene-one .letter-kicker')).toHaveText('GỬI ĐẾN Lan Anh');
  });

  test('persists exp, prunes invalid links, renders countdown, and deletes saved links', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const liveExp = Date.now() + 3600000;
      const expiredExp = Date.now() - 1000;
      localStorage.setItem('kuon-video-studio:birthday-links:v1', JSON.stringify([
        { name: 'Còn hạn', description: 'Liên kết còn hạn', url: `${location.origin}/birthday/index.html?to=B%E1%BA%A1n&view=1&exp=${liveExp}`, expiresAt: liveExp },
        { name: 'Bản cũ có exp', description: 'Liên kết cũ đã có exp', url: `${location.origin}/birthday/index.html?to=M%E1%BA%B9&view=1&exp=${liveExp}` },
        { name: 'Bản cũ không exp', description: 'Liên kết cũ chưa có exp', url: `${location.origin}/birthday/index.html?to=B%E1%BB%91&view=1` },
        { name: 'Đã hết hạn', description: 'Liên kết hết hạn', url: `${location.origin}/birthday/index.html?to=M%E1%BA%B9&view=1&exp=${expiredExp}`, expiresAt: expiredExp },
        { name: 'Sai thời hạn', description: 'Liên kết sai thời hạn', url: `${location.origin}/birthday/index.html?to=B%E1%BB%91&view=1&exp=abc`, expiresAt: 'abc' }
      ]));
    });
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();

    await expect(page.locator('.birthday-card')).toHaveCount(4);
    const liveCard = page.locator('.birthday-card').filter({ hasText: 'Còn hạn' });
    await expect(liveCard.locator('.birthday-expiry')).toContainText(/Còn \d+ giờ \d+ phút|Còn \d+ phút/);
    await expect(page.locator('.birthday-card').filter({ hasText: 'Bản cũ có exp' }).locator('.birthday-expiry')).toBeVisible();
    await expect(page.locator('.birthday-card').filter({ hasText: 'Bản cũ không exp' }).locator('.birthday-expiry')).toBeVisible();

    const migrated = await page.evaluate(() => JSON.parse(
      localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'
    ));
    expect(migrated).toHaveLength(3);
    for (const entry of migrated) {
      expect(entry.expiresAt).toBeGreaterThan(Date.now());
      expect(new URL(entry.url).searchParams.get('exp')).toBe(String(entry.expiresAt));
    }

    await liveCard.getByRole('button', { name: /Xóa liên kết sinh nhật/ }).click();
    await expect(page.locator('.birthday-card')).toHaveCount(3);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'))).toHaveLength(2);

    await page.getByRole('button', { name: /Xóa tất cả link đã tạo/ }).click();
    await expect(page.locator('.birthday-card')).toHaveCount(1);
    await expect(page.locator('#birthday-feedback')).toContainText('Mẫu mặc định vẫn được giữ');
    expect(await page.evaluate(() => JSON.parse(
      localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'
    ))).toHaveLength(0);

    await page.evaluate(() => localStorage.removeItem('kuon-video-studio:birthday-links:v1'));
    await page.locator('#birthday-recipient-select').selectOption('mẹ');
    await page.locator('#birthday-builder-form').getByRole('button', { name: /Tạo link mới/ }).click();
    const generated = await page.locator('#birthday-generated-url').getAttribute('href');
    const parsed = new URL(generated);
    const exp = Number(parsed.searchParams.get('exp'));
    expect(exp).toBeGreaterThan(Date.now());
    expect(exp - Date.now()).toBeGreaterThan(23 * 60 * 60 * 1000);
    const entries = await page.evaluate(() => JSON.parse(localStorage.getItem('kuon-video-studio:birthday-links:v1') || '[]'));
    expect(entries).toHaveLength(1);
    expect(entries[0].expiresAt).toBe(exp);
  });

  test('expired links show a calm expiry screen and direct links remain usable', async ({ page }) => {
    await page.addInitScript(() => {
      window.__birthdayAnimationFrames = 0;
      window.__birthdayCanvasContextCalls = 0;
      const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        window.__birthdayAnimationFrames++;
        return nativeRequestAnimationFrame(callback);
      };
      const nativeGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (...args) {
        window.__birthdayCanvasContextCalls++;
        return nativeGetContext.apply(this, args);
      };
    });
    await page.goto(`/birthday/index.html?to=m%E1%BA%B9&view=1&exp=${Date.now() - 1000}`);
    await expect(page.locator('#expired-screen')).toContainText('Thiệp chúc mừng này đã hết hạn sau 24 giờ');
    await expect(page.locator('main')).toBeHidden();
    await expect(page.locator('#scene-one')).toBeHidden();
    await expect(page.locator('#scene-two')).toBeHidden();
    const expiredSetup = await page.evaluate(() => ({
      animationFrames: window.__birthdayAnimationFrames,
      canvasContextCalls: window.__birthdayCanvasContextCalls,
      heartCards: document.querySelectorAll('.wish-card').length,
      canvasWidth: document.querySelector('#galaxy-canvas').width
    }));
    expect(expiredSetup.animationFrames).toBe(0);
    expect(expiredSetup.canvasContextCalls).toBe(0);
    expect(expiredSetup.heartCards).toBe(0);
    expect(expiredSetup.canvasWidth).toBe(300);

    await page.goto('/birthday/index.html?to=m%E1%BA%B9&view=1');
    await expect(page.getByRole('heading', { name: /Chúc Mừng Sinh Nhật/ })).toBeVisible();
    await expect(page.locator('#expired-screen')).toBeHidden();

    await page.goto('/birthday/index.html?exp=not-a-timestamp');
    await expect(page.getByRole('heading', { name: /Chúc Mừng Sinh Nhật/ })).toBeVisible();
  });

  test('directory lists persisted birthday links and storage updates', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('kuon-video-studio:birthday-links:v1', JSON.stringify([
        { name: 'Người <bạn>', description: 'Lời chúc riêng', url: `${location.origin}/birthday/index.html?to=Ng%C6%B0%E1%BB%9Di%20Anh&view=1` },
        { name: 'Liên kết xấu', description: 'Không được phép', url: 'javascript:alert(1)' }
      ]));
    });
    await page.getByRole('button', { name: 'Web Sinh Nhật' }).click();

    const cards = page.locator('.birthday-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(1)).toContainText('Người <bạn>');
    await expect(cards.nth(1).locator('h2 b')).toHaveCount(0);
    const openLink = cards.nth(1).getByRole('link', { name: /Mở trang/ });
    await expect(openLink).toHaveAttribute('href', /birthday\/index\.html\?to=.+&view=1/);

    await cards.nth(1).getByRole('button', { name: 'Sao chép link' }).click();
    await expect(page.locator('#birthday-feedback')).toContainText('Đã sao chép');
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
