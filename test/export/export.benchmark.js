const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const MAX_PROJECT_SCENE_DURATION_SECONDS = 30;
const MAX_PROJECT_SCENES = 12;
const MAX_BENCHMARK_SECONDS = MAX_PROJECT_SCENE_DURATION_SECONDS * MAX_PROJECT_SCENES;
const TARGET_FPS = 60;
const JS_HEAP_SAMPLE_INTERVAL_MS = 250;
const CHROME_MEMORY_SAMPLE_INTERVAL_MS = 1_000;
const requestedSeconds = Number(process.env.EXPORT_BENCHMARK_SECONDS || 96);
const outputFormat = process.env.EXPORT_BENCHMARK_FORMAT || 'webm';

if (!Number.isFinite(requestedSeconds) || requestedSeconds < 2 || requestedSeconds > MAX_BENCHMARK_SECONDS) {
  throw new Error(`EXPORT_BENCHMARK_SECONDS must be between 2 and ${MAX_BENCHMARK_SECONDS}.`);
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

async function createVideoFixture(page, seed) {
  const base64 = await page.evaluate((fixtureSeed) => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const context = canvas.getContext('2d');
    if (!context) {
      reject(new Error('Canvas 2D context is unavailable'));
      return;
    }
    const videoStream = canvas.captureStream(30);
    const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm']
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      videoStream.getTracks().forEach((track) => track.stop());
      reject(new Error('No supported WebM A/V MediaRecorder type'));
      return;
    }
    const audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = 180 + fixtureSeed * 90;
    gain.gain.value = 0.08;
    oscillator.connect(gain).connect(destination);
    const stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...destination.stream.getAudioTracks()
    ]);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];
    let frameId = 0;
    let oscillatorStarted = false;
    const stopped = new Promise((resolve, rejectStopped) => {
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener('stop', resolve, { once: true });
      recorder.addEventListener('error', (event) =>
        rejectStopped(event.error || new Error('MediaRecorder failed')), { once: true });
    });
    const startedAt = performance.now();
    const draw = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      const hue = (elapsed * 75 + fixtureSeed * 105) % 360;
      const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, `hsl(${hue}, 85%, 42%)`);
      gradient.addColorStop(1, `hsl(${(hue + 145) % 360}, 90%, 58%)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (let index = 0; index < 18; index++) {
        const x = (index * 97 + elapsed * (35 + index % 5) * 20 + fixtureSeed * 83) % canvas.width;
        const y = (index * 61 + Math.sin(elapsed * 2 + index) * 90 + fixtureSeed * 29) % canvas.height;
        context.beginPath();
        context.arc(x, y, 12 + index % 17, 0, Math.PI * 2);
        context.fillStyle = `hsla(${(hue + index * 19) % 360}, 90%, 70%, 0.72)`;
        context.fill();
      }
      if (elapsed >= 6) {
        recorder.stop();
        return;
      }
      frameId = requestAnimationFrame(draw);
    };

    (async () => {
      try {
        await audioContext.resume();
        oscillator.start();
        oscillatorStarted = true;
        recorder.start();
        frameId = requestAnimationFrame(draw);
        await stopped;
        const blob = new Blob(chunks, { type: recorder.mimeType });
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',').pop());
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      } catch (error) {
        reject(error);
      } finally {
        cancelAnimationFrame(frameId);
        if (recorder.state !== 'inactive') recorder.stop();
        stream.getTracks().forEach((track) => track.stop());
        if (oscillatorStarted) oscillator.stop();
        await audioContext.close();
      }
    })();
  }), seed);
  return Buffer.from(base64, 'base64');
}

async function serveVideoForInspection(filePath, format) {
  const fileSize = (await fs.stat(filePath)).size;
  const contentType = format === 'mp4' ? 'video/mp4' : 'video/webm';
  const server = http.createServer((request, response) => {
    const range = request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (request.headers.range && !range) {
      response.writeHead(416, { 'Content-Range': `bytes */${fileSize}` }).end();
      return;
    }
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), fileSize - 1) : fileSize - 1;
    if (start >= fileSize || end < start) {
      response.writeHead(416, { 'Content-Range': `bytes */${fileSize}` }).end();
      return;
    }
    const headers = {
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Content-Length': end - start + 1,
      'Content-Type': contentType
    };
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${fileSize}`;
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    fsSync.createReadStream(filePath, { start, end }).pipe(response);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/benchmark-output.${format}`,
    close: () => new Promise((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()))
  };
}

async function inspectOutputPlayback(page, url, expectedSeconds, format) {
  return page.evaluate(async ({ sourceUrl, expectedDuration, outputFormat }) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.src = sourceUrl;
    document.body.append(video);
    const waitFor = (eventName, timeoutMs) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error(`Timed out waiting for ${eventName}`)), timeoutMs);
      const finish = (error) => {
        clearTimeout(timer);
        video.removeEventListener(eventName, onEvent);
        video.removeEventListener('error', onError);
        if (error) reject(error);
        else resolve();
      };
      const onEvent = () => finish();
      const onError = () => finish(new Error(
        `Output decode failed (${video.error?.code}): ${video.error?.message}`
      ));
      video.addEventListener(eventName, onEvent, { once: true });
      video.addEventListener('error', onError, { once: true });
    });
    try {
      await waitFor('loadedmetadata', 30_000);
      const metadata = {
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight
      };
      if ((Number.isFinite(metadata.duration) && metadata.duration <= 0) ||
        metadata.width !== 1920 || metadata.height !== 1080) {
        throw new Error(`Unexpected output metadata: ${JSON.stringify(metadata)}`);
      }
      const playbackStartedAt = performance.now();
      await video.play();
      await waitFor('ended', Math.max(120_000, expectedDuration * 2_000));
      const playbackSeconds = (performance.now() - playbackStartedAt) / 1000;
      const duration = Number.isFinite(video.duration) ? video.duration : video.currentTime;
      if (!Number.isFinite(duration) || duration <= 0) {
        throw new Error('Could not measure the full decoded output duration.');
      }
      const quality = video.getVideoPlaybackQuality?.();
      const presentedFrames = quality?.totalVideoFrames || 0;
      const droppedFrames = quality?.droppedVideoFrames || 0;
      const presentedFps = presentedFrames / duration;
      return {
        ...metadata,
        duration,
        durationMetadataAvailable: Number.isFinite(metadata.duration),
        playbackSeconds,
        presentedFrames,
        droppedFrames,
        presentedFps,
        audioDecodedBytes: video.webkitAudioDecodedByteCount || 0,
        format: outputFormat
      };
    } finally {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    }
  }, { sourceUrl: url, expectedDuration: expectedSeconds, outputFormat: format });
}

async function browserProcessMemoryBytes(processIds) {
  if (!processIds.length) throw new Error('Chrome did not report any process IDs.');
  if (process.platform === 'win32') {
    const command = `$ids = @(${processIds.join(',')}); $processes = Get-Process -Id $ids -ErrorAction SilentlyContinue; $workingSet = ($processes | Measure-Object -Property WorkingSet64 -Sum).Sum; $privateBytes = ($processes | Measure-Object -Property PrivateMemorySize64 -Sum).Sum; [pscustomobject]@{ workingSetBytes = [int64]$workingSet; privateBytes = [int64]$privateBytes } | ConvertTo-Json -Compress`;
    const output = execFileSync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-Command', command
    ], { encoding: 'utf8' }).trim();
    const memory = JSON.parse(output);
    if (![memory.workingSetBytes, memory.privateBytes].every(Number.isSafeInteger) ||
      memory.workingSetBytes < 0 || memory.privateBytes < 0) {
      throw new Error(`Could not parse Chrome process-memory sample: "${output}".`);
    }
    return memory;
  }
  if (process.platform === 'linux') {
    const residentBytes = await Promise.all(processIds.map(async (processId) => {
      let status;
      try {
        status = await fs.readFile(`/proc/${processId}/status`, 'utf8');
      } catch (error) {
        if (error.code === 'ENOENT') return 0;
        throw error;
      }
      const residentKiB = Number(status.match(/^VmRSS:\s+(\d+)\s+kB$/m)?.[1]);
      if (!Number.isSafeInteger(residentKiB) || residentKiB < 0) {
        throw new Error(`Could not parse resident memory for Chrome process ${processId}.`);
      }
      return residentKiB * 1024;
    }));
    return {
      workingSetBytes: residentBytes.reduce((total, bytes) => total + bytes, 0),
      privateBytes: null
    };
  }
  return null;
}

async function startBrowserMemorySampler(browser, page) {
  if (!['win32', 'linux'].includes(process.platform)) {
    return {
      async stop() {
        return { peakWorkingSetBytes: null, peakPrivateBytes: null, sampleCount: 0 };
      }
    };
  }

  const session = await browser.newBrowserCDPSession();
  let peakWorkingSetBytes = null;
  let peakPrivateBytes = null;
  let sampleCount = 0;
  let samplerError = null;
  let currentSample = null;
  let lastSampleAt = null;
  let maximumSampleGapMs = 0;
  const sample = () => {
    if (currentSample) return currentSample;
    currentSample = (async () => {
      try {
        const { processInfo } = await session.send('SystemInfo.getProcessInfo');
        const processIds = [...new Set(processInfo.map(({ id }) => id))];
        const memory = await browserProcessMemoryBytes(processIds);
        if (memory && Number.isFinite(memory.workingSetBytes)) {
          peakWorkingSetBytes = Math.max(peakWorkingSetBytes || 0, memory.workingSetBytes);
          if (Number.isFinite(memory.privateBytes)) {
            peakPrivateBytes = Math.max(peakPrivateBytes || 0, memory.privateBytes);
          }
          sampleCount++;
          const sampledAt = Date.now();
          if (lastSampleAt !== null) maximumSampleGapMs = Math.max(maximumSampleGapMs, sampledAt - lastSampleAt);
          lastSampleAt = sampledAt;
        }
      } catch (error) {
        samplerError = error;
      } finally {
        currentSample = null;
      }
    })();
    return currentSample;
  };
  void sample();
  const timer = setInterval(() => { void sample(); }, CHROME_MEMORY_SAMPLE_INTERVAL_MS);
  timer.unref();
  page.once('close', () => clearInterval(timer));

  return {
    async stop() {
      clearInterval(timer);
      await sample();
      await session.detach();
      if (samplerError) throw new Error(`Chrome memory sampling failed: ${samplerError.message}`);
      return { peakWorkingSetBytes, peakPrivateBytes, sampleCount, maximumSampleGapMs };
    }
  };
}

test('benchmarks sustained 1080p60 export and reports measured resource data', async ({ page, browser }) => {
  const sceneCount = Math.ceil(requestedSeconds / MAX_PROJECT_SCENE_DURATION_SECONDS);
  const durations = Array(sceneCount).fill(MAX_PROJECT_SCENE_DURATION_SECONDS);
  const remainder = requestedSeconds - (sceneCount - 1) * MAX_PROJECT_SCENE_DURATION_SECONDS;
  durations[sceneCount - 1] = Math.max(2, Math.round(remainder * 10) / 10);
  const actualDuration = durations.reduce((sum, duration) => sum + duration, 0);
  const benchmarkTimeoutMs = Math.min(
    55 * 60_000,
    actualDuration * (outputFormat === 'mp4' ? 30_000 : 5_000) + 300_000
  );
  test.setTimeout(benchmarkTimeoutMs);

  await page.addInitScript(() => {
    localStorage.removeItem('kuon-video-templates-v1');
    localStorage.removeItem('kuon-video-project-v1');
  });
  await page.route('**/*supabase-js*', (route) => route.abort());
  await page.route('**/*.supabase.co/**', (route) => route.abort());
  await page.goto('/');
  page.setDefaultTimeout(15_000);
  await expect(page.locator('[data-template]').first()).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-template]').first().click();

  while (await page.locator('#scene-list [data-scene]').count() > 1) {
    await page.locator('#scene-list [data-scene]').last().click();
    await page.locator('#delete-scene').click();
  }

  await page.locator('#export-format').selectOption(outputFormat);
  await page.locator('#export-resolution').selectOption('1080');
  await page.locator('#export-fps').selectOption(String(TARGET_FPS));
  await page.locator('#format-select').selectOption('landscape');
  await setDuration(page, durations[0]);
  for (const duration of durations.slice(1)) {
    await page.locator('#add-scene').click();
    await setDuration(page, duration);
  }
  const sourceVideos = await Promise.all([
    createVideoFixture(page, 0),
    createVideoFixture(page, 1),
    createVideoFixture(page, 2)
  ]);
  for (let sceneIndex = 0; sceneIndex < sceneCount; sceneIndex++) {
    await page.locator('#scene-list [data-scene]').nth(sceneIndex).click();
    await page.locator('#inspector-tab-scene').click();
    await page.locator('#scene-transition-type').selectOption('cross-dissolve');
    await page.locator('#inspector-tab-media').click();
    await page.locator('#media-input').setInputFiles({
      name: `benchmark-source-${sceneIndex}.webm`,
      mimeType: 'video/webm',
      buffer: sourceVideos[0]
    });
    await expect(page.locator('#media-status')).toContainText(`benchmark-source-${sceneIndex}.webm`);
    await page.locator('#color-filter').selectOption('vivid');
    for (let layerIndex = 0; layerIndex < 2; layerIndex++) {
      await page.locator('#media-layer-input').setInputFiles({
        name: `benchmark-layer-${sceneIndex}-${layerIndex}.webm`,
        mimeType: 'video/webm',
        buffer: sourceVideos[layerIndex + 1]
      });
    }
    await expect(page.locator('[data-media-layer]')).toHaveCount(2);
    const speeds = page.locator('[data-layer-property="speed"]');
    await speeds.nth(0).selectOption('0.75');
    await speeds.nth(1).selectOption('1.25');
    const volumes = page.locator('[data-layer-property="volume"]');
    await volumes.nth(0).evaluate((input) => {
      input.value = '15';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await volumes.nth(1).evaluate((input) => {
      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  await page.evaluate(() => {
    const memory = performance.memory;
    const tracker = {
      startedAt: performance.now(),
      sampleCount: 0,
      peakHeapBytes: memory ? memory.usedJSHeapSize : null,
      heapMeasurementAvailable: Boolean(memory),
      stageSeconds: { recording: 0, ffmpeg: 0, browserValidation: 0 },
      currentStage: '',
      stageStartedAt: 0,
      lastHeapSampleAt: null,
      maximumHeapSampleGapMs: 0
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
      const sampledAt = performance.now();
      if (tracker.lastHeapSampleAt !== null) {
        tracker.maximumHeapSampleGapMs = Math.max(
          tracker.maximumHeapSampleGapMs, sampledAt - tracker.lastHeapSampleAt
        );
      }
      tracker.lastHeapSampleAt = sampledAt;
    };
    sample();
    tracker.timer = setInterval(sample, 250);
    window.__exportBenchmark = tracker;
  });

  const browserMemorySampler = await startBrowserMemorySampler(browser, page);
  const downloadPromise = page.waitForEvent('download', { timeout: 0 });
  let inspectionServer = null;
  let browserMemory = null;
  let inspection;
  let status;
  let outputPath;
  let outputBytes;
  let outputSignature;
  let decodeVerificationSeconds = 0;
  try {
    await page.locator('#export-main').click();
    await expect(page.locator('#status-message')).toContainText('Đã xuất', {
      timeout: benchmarkTimeoutMs
    });
    status = await page.locator('#status-message').innerText();
    let downloadTimer;
    const download = await Promise.race([
      downloadPromise,
      new Promise((resolve, reject) => {
        downloadTimer = setTimeout(() =>
          reject(new Error('Export completed but the benchmark download event did not arrive.')), 30_000);
      })
    ]).finally(() => clearTimeout(downloadTimer));
    outputPath = await download.path();
    expect(outputPath).toBeTruthy();

    const outputStat = await fs.stat(outputPath);
    outputBytes = outputStat.size;
    expect(outputBytes).toBeGreaterThan(0);
    const outputFile = await fs.open(outputPath, 'r');
    try {
      const signatureBytes = Buffer.alloc(12);
      await outputFile.read(signatureBytes, 0, signatureBytes.length, 0);
      outputSignature = outputFormat === 'webm'
        ? signatureBytes.subarray(0, 4).toString('hex')
        : signatureBytes.subarray(4, 8).toString('ascii');
    } finally {
      await outputFile.close();
    }
    expect(outputSignature).toBe(outputFormat === 'webm' ? '1a45dfa3' : 'ftyp');

    inspectionServer = await serveVideoForInspection(outputPath, outputFormat);
    const decodeStartedAt = Date.now();
    inspection = await inspectOutputPlayback(page, inspectionServer.url, actualDuration, outputFormat);
    decodeVerificationSeconds = (Date.now() - decodeStartedAt) / 1000;
    expect(Math.abs(inspection.duration - actualDuration)).toBeLessThan(1);
    expect(inspection.presentedFrames).toBeGreaterThan(0);
    expect(inspection.presentedFps).toBeGreaterThan(0);
  } finally {
    if (inspectionServer) await inspectionServer.close();
    browserMemory = await browserMemorySampler.stop();
  }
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
      maximumHeapSampleGapMs: tracker.maximumHeapSampleGapMs,
      heapMeasurementAvailable: tracker.heapMeasurementAvailable,
      deviceMemoryGiB: navigator.deviceMemory || null
    };
  });
  const canvasFps = status.match(/tốc độ vẽ Canvas ước tính ([\d.]+) FPS/i)?.[1] || null;
  const encodedFps = status.match(/, mã hóa ([\d.]+) FPS/i)?.[1] || null;
  const missedDeadlines = Number(status.match(/đã trễ (\d+) mốc khung hình/i)?.[1] || 0);
  const result = {
    environment: {
      recordedAt: new Date().toISOString(),
      commit: process.env.GITHUB_SHA ||
        execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
      workingTreeDirty: Boolean(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim()),
      os: `${os.type()} ${os.release()}`,
      architecture: os.arch(),
      cpu: os.cpus()[0]?.model || null,
      logicalProcessors: os.cpus().length,
      installedMemoryBytes: os.totalmem(),
      nodeVersion: process.version,
      playwrightVersion: require('@playwright/test/package.json').version,
      chromeVersion: browser.version()
    },
    format: outputFormat,
    resolution: '1920x1080',
    targetFps: TARGET_FPS,
    timelineSeconds: actualDuration,
    workload: {
      sourceResolution: '640x360',
      sourceFps: 30,
      uniqueSyntheticVideoFixtures: sourceVideos.length,
      videoClipInstances: sceneCount * 3,
      videoMediaElementsPerScene: 3,
      sceneCount,
      videoLayersPerScene: 2,
      transitions: 'cross-dissolve',
      colorFilter: 'vivid'
    },
    outputBytes,
    recordingSeconds: Number(measurements.stageSeconds.recording.toFixed(1)),
    ffmpegProcessingSeconds: Number(measurements.stageSeconds.ffmpeg.toFixed(1)),
    browserValidationSeconds: Number(measurements.stageSeconds.browserValidation.toFixed(1)),
    decodeVerificationSeconds: Number(decodeVerificationSeconds.toFixed(1)),
    totalElapsedSeconds: Number(measurements.elapsedSeconds.toFixed(1)),
    renderRealtimeFactor: measurements.stageSeconds.recording
      ? Number((actualDuration / measurements.stageSeconds.recording).toFixed(3))
      : null,
    totalRealtimeFactor: Number((actualDuration / measurements.elapsedSeconds).toFixed(3)),
    canvasFps,
    encodedFps,
    presentedFrames: inspection.presentedFrames,
    presentedFps: Number(inspection.presentedFps.toFixed(2)),
    presentedFpsMeets90PercentTarget: inspection.presentedFps >= TARGET_FPS * 0.9,
    decodedDurationMetadataAvailable: inspection.durationMetadataAvailable,
    droppedFrames: inspection.droppedFrames,
    decodedPlaybackSeconds: Number(inspection.playbackSeconds.toFixed(1)),
    decodedAudioBytes: inspection.audioDecodedBytes,
    outputDurationSeconds: Number(inspection.duration.toFixed(3)),
    missedDeadlines,
    sampledPeakJsHeapMiB: measurements.peakHeapBytes === null
      ? null
      : Number((measurements.peakHeapBytes / (1024 * 1024)).toFixed(1)),
    sampledPeakChromeWorkingSetMiB: browserMemory.peakWorkingSetBytes
      ? Number((browserMemory.peakWorkingSetBytes / (1024 * 1024)).toFixed(1))
      : null,
    sampledPeakChromePrivateMiB: browserMemory.peakPrivateBytes
      ? Number((browserMemory.peakPrivateBytes / (1024 * 1024)).toFixed(1))
      : null,
    heapMeasurementAvailable: measurements.heapMeasurementAvailable,
    memorySampleCount: measurements.sampleCount,
    jsHeapSampleIntervalMs: JS_HEAP_SAMPLE_INTERVAL_MS,
    maximumJsHeapSampleGapMs: Number(measurements.maximumHeapSampleGapMs.toFixed(1)),
    chromeWorkingSetSampleCount: browserMemory.sampleCount,
    chromeProcessSampleIntervalMs: CHROME_MEMORY_SAMPLE_INTERVAL_MS,
    maximumChromeProcessSampleGapMs: browserMemory.maximumSampleGapMs,
    chromeProcessMemoryMeasurementAvailable: browserMemory.sampleCount > 0,
    deviceMemoryGiB: measurements.deviceMemoryGiB
  };
  const resultPath = process.env.EXPORT_BENCHMARK_RESULT_PATH;
  if (resultPath) {
    const absoluteResultPath = path.resolve(resultPath);
    await fs.mkdir(path.dirname(absoluteResultPath), { recursive: true });
    await fs.writeFile(absoluteResultPath, `${JSON.stringify(result, null, 2)}\n`);
    console.log(`EXPORT_BENCHMARK_RESULT_FILE ${absoluteResultPath}`);
  }
  console.log(`EXPORT_BENCHMARK_RESULT ${JSON.stringify(result)}`);
  expect(status).toContain('FPS mục tiêu 60');
  expect(inspection.width).toBe(1920);
  expect(inspection.height).toBe(1080);
  if (['win32', 'linux'].includes(process.platform)) {
    expect(browserMemory.sampleCount).toBeGreaterThan(0);
  }
});
