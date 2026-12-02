const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

const requestedSeconds = Number(process.env.EXPORT_BENCHMARK_SECONDS || 96);
const outputFormat = process.env.EXPORT_BENCHMARK_FORMAT || 'webm';

if (!Number.isFinite(requestedSeconds) || requestedSeconds < 2 || requestedSeconds > 96) {
  throw new Error('EXPORT_BENCHMARK_SECONDS must be between 2 and 96 for the current 12-scene editor limit.');
}
if (!['webm', 'mp4'].includes(outputFormat)) {
  throw new Error('EXPORT_BENCHMARK_FORMAT must be webm or mp4.');
}

async function setDuration(page, seconds) {
  await page.locator('#scene-duration').evaluate((input, duration) => {
    input.value = String(duration);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, seconds);
}

async function createFixture(page) {
  const base64 = await page.evaluate(() => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const context = canvas.getContext('2d');
    if (!context) {
      reject(new Error('Canvas 2D context is unavailable'));
      return;
    }
    const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#ff4455');
    gradient.addColorStop(1, '#3355ff');
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG fixture could not be encoded'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    }, 'image/png');
  }));
  return Buffer.from(base64, 'base64');
}

test('benchmarks sustained 1080p60 export and reports measured resource data', async ({ page }) => {
  const sceneCount = Math.ceil(requestedSeconds / 8);
  const durations = Array(sceneCount).fill(8);
  const remainder = requestedSeconds - (sceneCount - 1) * 8;
  durations[sceneCount - 1] = Math.max(2, Math.round(remainder * 10) / 10);
  const actualDuration = durations.reduce((sum, duration) => sum + duration, 0);
  test.setTimeout(actualDuration * 5_000 + 300_000);

  await page.addInitScript(() => {
    localStorage.removeItem('kuon-video-templates-v1');
    localStorage.removeItem('kuon-video-project-v1');
  });
  await page.route('**/*supabase-js*', (route) => route.abort());
  await page.route('**/*.supabase.co/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('[data-template]').first()).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-template]').first().click();

  while (await page.locator('#scene-list [data-scene]').count() > 1) {
    await page.locator('#scene-list [data-scene]').last().click();
    await page.locator('#delete-scene').click();
  }

  await page.locator('#export-format').selectOption(outputFormat);
  await page.locator('#export-resolution').selectOption('1080');
  await page.locator('#export-fps').selectOption('60');
  await page.locator('#format-select').selectOption('landscape');
  await setDuration(page, durations[0]);
  for (const duration of durations.slice(1)) {
    await page.locator('#add-scene').click();
    await setDuration(page, duration);
  }
  await page.locator('#media-input').setInputFiles({
    name: 'export-benchmark.png',
    mimeType: 'image/png',
    buffer: await createFixture(page)
  });
  await expect(page.locator('#media-status')).toContainText('export-benchmark.png');

  await page.evaluate(() => {
    const memory = performance.memory;
    const tracker = {
      startedAt: performance.now(),
      sampleCount: 0,
      peakHeapBytes: memory ? memory.usedJSHeapSize : null,
      heapMeasurementAvailable: Boolean(memory),
      stageSeconds: { recording: 0, ffmpeg: 0, browserValidation: 0 },
      currentStage: '',
      stageStartedAt: 0
    };
    const status = document.querySelector('#status-message');
    const updateStage = () => {
      const message = status?.textContent || '';
      const nextStage = message.startsWith('Đã xuất')
        ? 'complete'
        : /kiểm tra tính toàn vẹn|phát và kiểm tra/i.test(message)
          ? 'browserValidation'
          : /chuyển mã|mã hóa H\.264|FFmpeg/i.test(message)
            ? 'ffmpeg'
            : /dựng các cảnh/i.test(message) ? 'recording' : '';
      if (!nextStage || nextStage === tracker.currentStage) return;
      const now = performance.now();
      if (tracker.currentStage) {
        tracker.stageSeconds[tracker.currentStage] += (now - tracker.stageStartedAt) / 1000;
      }
      tracker.currentStage = nextStage === 'complete' ? '' : nextStage;
      tracker.stageStartedAt = now;
      if (nextStage === 'complete') tracker.completedAt = now;
    };
    tracker.observer = new MutationObserver(updateStage);
    tracker.observer.observe(status, { childList: true, characterData: true, subtree: true });
    const sample = () => {
      const usedHeapBytes = performance.memory?.usedJSHeapSize;
      tracker.sampleCount++;
      if (Number.isFinite(usedHeapBytes)) {
        tracker.peakHeapBytes = Math.max(tracker.peakHeapBytes || 0, usedHeapBytes);
      }
    };
    sample();
    tracker.timer = setInterval(sample, 1_000);
    window.__exportBenchmark = tracker;
  });

  const downloadPromise = page.waitForEvent('download', {
    timeout: actualDuration * 5_000 + 300_000
  });
  await page.locator('#export-main').click();
  await expect(page.locator('#status-message')).toContainText('Đã xuất', {
    timeout: actualDuration * 5_000 + 300_000
  });
  const status = await page.locator('#status-message').innerText();
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).toBeTruthy();

  const output = await fs.readFile(outputPath);
  expect(output.length).toBeGreaterThan(0);
  expect(outputFormat === 'webm'
    ? output.subarray(0, 4).toString('hex')
    : output.subarray(4, 8).toString('ascii')
  ).toBe(outputFormat === 'webm' ? '1a45dfa3' : 'ftyp');
  const measurements = await page.evaluate(() => {
    const tracker = window.__exportBenchmark;
    const status = document.querySelector('#status-message');
    tracker.observer.disconnect();
    const message = status?.textContent || '';
    if (message.startsWith('Đã xuất') && tracker.currentStage) {
      tracker.stageSeconds[tracker.currentStage] +=
        (performance.now() - tracker.stageStartedAt) / 1000;
      tracker.currentStage = '';
    }
    clearInterval(tracker.timer);
    return {
      elapsedSeconds: (performance.now() - tracker.startedAt) / 1000,
      stageSeconds: tracker.stageSeconds,
      sampleCount: tracker.sampleCount,
      peakHeapBytes: tracker.peakHeapBytes,
      heapMeasurementAvailable: tracker.heapMeasurementAvailable,
      deviceMemoryGiB: navigator.deviceMemory || null
    };
  });
  const canvasFps = status.match(/tốc độ vẽ Canvas ước tính ([\d.]+) FPS/i)?.[1] || null;
  const missedDeadlines = Number(status.match(/đã trễ (\d+) mốc khung hình/i)?.[1] || 0);
  const result = {
    format: outputFormat,
    resolution: '1920x1080',
    targetFps: 60,
    timelineSeconds: actualDuration,
    outputBytes: output.length,
    recordingSeconds: Number(measurements.stageSeconds.recording.toFixed(1)),
    ffmpegProcessingSeconds: Number(measurements.stageSeconds.ffmpeg.toFixed(1)),
    browserValidationSeconds: Number(measurements.stageSeconds.browserValidation.toFixed(1)),
    totalElapsedSeconds: Number(measurements.elapsedSeconds.toFixed(1)),
    renderRealtimeFactor: measurements.stageSeconds.recording
      ? Number((actualDuration / measurements.stageSeconds.recording).toFixed(3))
      : null,
    totalRealtimeFactor: Number((actualDuration / measurements.elapsedSeconds).toFixed(3)),
    canvasFps,
    missedDeadlines,
    sampledPeakJsHeapMiB: measurements.peakHeapBytes === null
      ? null
      : Number((measurements.peakHeapBytes / (1024 * 1024)).toFixed(1)),
    heapMeasurementAvailable: measurements.heapMeasurementAvailable,
    memorySampleCount: measurements.sampleCount,
    deviceMemoryGiB: measurements.deviceMemoryGiB
  };
  console.log(`EXPORT_BENCHMARK_RESULT ${JSON.stringify(result)}`);
  expect(status).toContain('FPS mục tiêu 60');
});
