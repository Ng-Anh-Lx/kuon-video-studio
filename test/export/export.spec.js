const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

async function createPngFixture(page, color = null) {
  const base64 = await page.evaluate((fillColor) => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const context = canvas.getContext('2d');
    if (!context) {
      reject(new Error('Canvas 2D context is unavailable'));
      return;
    }
    if (fillColor) {
      context.fillStyle = fillColor;
    } else {
      const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, '#ff4455');
      gradient.addColorStop(1, '#3355ff');
      context.fillStyle = gradient;
    }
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
  }), color);
  return Buffer.from(base64, 'base64');
}

async function createMovingWebmFixture(page, backgroundColor, markerY, reverse = false) {
  const base64 = await page.evaluate(({ color, y, isReversed }) => new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 90;
    const context = canvas.getContext('2d');
    if (!context || typeof canvas.captureStream !== 'function' ||
      typeof MediaRecorder !== 'function' || !MediaRecorder.isTypeSupported('video/webm')) {
      reject(new Error('Browser cannot create the moving WebM fixture'));
      return;
    }
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks = [];
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size) chunks.push(event.data);
    });
    recorder.addEventListener('error', (event) => reject(event.error || new Error('WebM fixture recording failed')));
    recorder.addEventListener('stop', () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      stream.getTracks().forEach((track) => track.stop());
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    }, { once: true });

    const duration = 3;
    const startedAt = performance.now();
    const drawFrame = () => {
      const elapsed = Math.min(duration, (performance.now() - startedAt) / 1000);
      const progress = elapsed / duration;
      const x = isReversed ? 130 - progress * 120 : 10 + progress * 120;
      context.fillStyle = color;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#00ff00';
      context.fillRect(x, y, 20, 12);
      if (elapsed >= duration) recorder.stop();
      else requestAnimationFrame(drawFrame);
    };
    recorder.start();
    drawFrame();
  }), { color: backgroundColor, y: markerY, isReversed: reverse });
  return Buffer.from(base64, 'base64');
}

function createWavFixture() {
  const sampleRate = 44_100;
  const sampleCount = sampleRate * 4;
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let index = 0; index < sampleCount; index++) {
    const sample = Math.sin(2 * Math.PI * 440 * index / sampleRate) * 0.2;
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + index * 2);
  }
  return buffer;
}

async function createAvSyncWebmFixture(page, sourceFps = 30) {
  const base64 = await page.evaluate(async (captureFps) => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable');

    const videoStream = canvas.captureStream(captureFps);
    const audioContext = new AudioContext();
    await audioContext.resume();
    const destination = audioContext.createMediaStreamDestination();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0, audioContext.currentTime);
    oscillator.connect(gain).connect(destination);
    oscillator.start();

    const stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...destination.stream.getAudioTracks()
    ]);
    const mimeType = ['video/webm;codecs=vp8,opus', 'video/webm']
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error('No supported WebM A/V MediaRecorder type');
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];
    const stopped = new Promise((resolve, reject) => {
      recorder.addEventListener('dataavailable', (event) => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener('stop', resolve, { once: true });
      recorder.addEventListener('error', (event) => reject(event.error || new Error('MediaRecorder failed')), { once: true });
    });

    try {
      recorder.start();
      const visualMarkerStartAt = performance.now() + 2_450;
      const audioMarkerStartAt = audioContext.currentTime + 2.45;
      gain.gain.setValueAtTime(0.25, audioMarkerStartAt);
      gain.gain.setValueAtTime(0, audioMarkerStartAt + 0.8);
      const draw = () => {
        const elapsed = (performance.now() - visualMarkerStartAt) / 1000;
        context.fillStyle = elapsed >= 0 && elapsed < 0.8 ? '#00ff00' : '#ff0000';
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (elapsed >= 8) {
          recorder.stop();
          return;
        }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
      await stopped;
      const blob = new Blob(chunks, { type: recorder.mimeType });
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',').pop());
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
    } finally {
      stream.getTracks().forEach((track) => track.stop());
      videoStream.getTracks().forEach((track) => track.stop());
      oscillator.stop();
      await audioContext.close();
    }
  }, sourceFps);
  return Buffer.from(base64, 'base64');
}

async function measureAvMarkerSync(page, bytes, expectedTimes) {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, expected }) => {
    const blob = await fetch(`data:video/webm;base64,${encoded}`).then((response) => response.blob());
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    document.body.append(video);
    const audioContext = new AudioContext();
    try {
      if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
        await new Promise((resolve, reject) => {
          video.addEventListener('loadedmetadata', resolve, { once: true });
          video.addEventListener('error', () => reject(new Error('Could not decode exported A/V metadata')), { once: true });
        });
      }
      const audioBuffer = await audioContext.decodeAudioData(await blob.arrayBuffer());
      const samples = audioBuffer.getChannelData(0);
      const windowSize = Math.floor(audioBuffer.sampleRate * 0.02);
      const levels = [];
      const toneCoefficient = 2 * Math.cos(2 * Math.PI * 880 / audioBuffer.sampleRate);
      for (let offset = 0; offset + windowSize < samples.length; offset += Math.floor(windowSize / 2)) {
        let energy = 0;
        let q1 = 0;
        let q2 = 0;
        for (let index = offset; index < offset + windowSize; index++) {
          const sample = samples[index];
          energy += sample ** 2;
          const q0 = sample + toneCoefficient * q1 - q2;
          q2 = q1;
          q1 = q0;
        }
        const tonePower = Math.max(0, q1 ** 2 + q2 ** 2 - toneCoefficient * q1 * q2);
        levels.push({
          time: offset / audioBuffer.sampleRate,
          rms: Math.sqrt(energy / windowSize),
          tone: 2 * Math.sqrt(tonePower) / windowSize
        });
      }
      const peakTone = Math.max(...levels.map((level) => level.tone));
      const threshold = Math.max(0.005, peakTone * 0.5);

      const markers = expected.map((expectedTime) => ({
        expectedTime,
        audioMarkerTime: levels.find((level) =>
          level.time >= Math.max(0, expectedTime - 0.5) &&
          level.time <= expectedTime + 0.8 &&
          level.tone > threshold
        )?.time ?? null,
        videoMarkerTime: null
      }));
      if (typeof video.requestVideoFrameCallback !== 'function') {
        throw new Error('Chromium does not support requestVideoFrameCallback for frame-accurate sync measurement');
      }
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 24;
      const context = canvas.getContext('2d');
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => finish(reject, new Error('Timed out while decoding exported video frames')), 20_000);
        let frameCallbackId = 0;
        const finish = (callback, value) => {
          clearTimeout(timer);
          if (frameCallbackId) video.cancelVideoFrameCallback(frameCallbackId);
          video.removeEventListener('ended', onEnded);
          video.removeEventListener('error', onError);
          callback(value);
        };
        const onEnded = () => finish(resolve);
        const onError = () => finish(reject, new Error('Could not decode exported A/V frames'));
        const inspectFrame = (_now, metadata) => {
          frameCallbackId = 0;
          try {
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
            let greenPixels = 0;
            let sampledPixels = 0;
            for (let index = 0; index < pixels.length; index += 16) {
              const [red, green, blue] = pixels.subarray(index, index + 3);
              if (green > red * 1.35 && green > blue * 1.2) greenPixels++;
              sampledPixels++;
            }
            if (greenPixels / sampledPixels > 0.6) {
              const marker = markers.find((item) =>
                item.videoMarkerTime === null &&
                metadata.mediaTime >= Math.max(0, item.expectedTime - 0.5) &&
                metadata.mediaTime <= item.expectedTime + 0.8
              );
              if (marker) marker.videoMarkerTime = metadata.mediaTime;
            }
            if (video.ended) {
              finish(resolve);
            } else {
              frameCallbackId = video.requestVideoFrameCallback(inspectFrame);
            }
          } catch (error) {
            finish(reject, error);
          }
        };
        video.addEventListener('ended', onEnded, { once: true });
        video.addEventListener('error', onError, { once: true });
        frameCallbackId = video.requestVideoFrameCallback(inspectFrame);
        video.play().catch((error) => finish(reject, error));
      });
      return { markers, duration: audioBuffer.duration };
    } finally {
      await audioContext.close();
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    }
  }, { encoded: base64, expected: expectedTimes });
}

function createTimedToneWavFixture(onsetSeconds, durationSeconds = 0.18, totalDurationSeconds = 30) {
  const sampleRate = 44_100;
  const sampleCount = sampleRate * totalDurationSeconds;
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let index = 0; index < sampleCount; index++) {
    const time = index / sampleRate;
    const offset = time - onsetSeconds;
    let envelope = 0;
    if (offset >= 0 && offset < durationSeconds) {
      envelope = Math.min(1, offset / 0.01, (durationSeconds - offset) / 0.02);
    }
    const sample = Math.sin(2 * Math.PI * 1000 * offset) * envelope * 0.7;
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + index * 2);
  }
  return buffer;
}

async function createSingleImageProject(page, output = {}) {
  await page.addInitScript(() => {
    const resetKey = 'kuon-video-export-test-storage-reset';
    if (sessionStorage.getItem(resetKey) !== '1') {
      localStorage.removeItem('kuon-video-templates-v1');
      localStorage.removeItem('kuon-video-project-v1');
      sessionStorage.setItem(resetKey, '1');
    }
  });
  await page.route('**/*supabase-js*', (route) => route.abort());
  await page.route('**/*.supabase.co/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('[data-template]').first()).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-template]').first().click();

  if (output.outputFormat) await page.locator('#export-format').selectOption(output.outputFormat);
  if (output.format) await page.locator('#format-select').selectOption(output.format);
  if (output.resolution) await page.locator('#export-resolution').selectOption(output.resolution);
  if (output.fps) await page.locator('#export-fps').selectOption(output.fps);

  while (await page.locator('#scene-list [data-scene]').count() > 1) {
    await page.locator('#scene-list [data-scene]').last().click();
    await page.locator('#delete-scene').click();
  }
  await page.locator('#scene-duration').evaluate((input) => {
    input.value = '3';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#media-input').setInputFiles({
    name: 'export-fixture.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page)
  });
  await expect(page.locator('#media-status')).toContainText('export-fixture.png');
}

async function exportAndInspect(page) {
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await waitForExportResult(page, 45_000);
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).toBeTruthy();
  const output = await fs.readFile(outputPath);
  expect(output.length).toBeGreaterThan(0);
  return inspectPlayableVideo(page, output);
}

async function waitForExportResult(page, timeout) {
  await page.waitForFunction(() => {
    const status = document.querySelector('#status-message');
    const text = status?.textContent || '';
    const expectedOfflineNotice = text.startsWith('Không kết nối được thư viện trực tuyến.');
    return (!expectedOfflineNotice && status?.classList.contains('error')) || text.includes('Đã xuất');
  }, null, { timeout });
  const status = await page.locator('#status-message').innerText();
  expect(status, `Export did not succeed: ${status}`).toContain('Đã xuất');
  return status;
}

async function inspectPlayableVideo(page, bytes, mimeType = 'video/webm') {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, type }) => {
    const blob = await fetch(`data:${type};base64,${encoded}`).then((response) => response.blob());
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    document.body.append(video);
    try {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadeddata', resolve, { once: true });
        video.addEventListener('error', () => reject(new Error(
          `WebM decode failed (${video.error?.code}): ${video.error?.message}`
        )), { once: true });
        setTimeout(() => reject(new Error('WebM decode timed out')), 10_000);
      });
      const playbackStartedAt = performance.now();
      await video.play();
      await new Promise((resolve, reject) => {
        video.addEventListener('ended', resolve, { once: true });
        video.addEventListener('error', () => reject(new Error(
          `WebM playback failed (${video.error?.code}): ${video.error?.message}`
        )), { once: true });
        setTimeout(() => reject(new Error('WebM playback did not reach the end')), 15_000);
      });
      const playbackSeconds = (performance.now() - playbackStartedAt) / 1000;
      const decodedFrames = video.getVideoPlaybackQuality?.().totalVideoFrames || 0;
      return {
        duration: video.duration,
        playbackSeconds,
        width: video.videoWidth,
        height: video.videoHeight,
        decodedFrames,
        decodedFps: playbackSeconds > 0 ? decodedFrames / playbackSeconds : 0,
        decodedAudioBytes: video.webkitAudioDecodedByteCount || 0
      };
    } finally {
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    }
  }, { encoded: base64, type: mimeType });
}

async function inspectVideoPixels(page, bytes, times) {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, sampleTimes }) => {
    const blob = await fetch(`data:video/webm;base64,${encoded}`).then((response) => response.blob());
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.src = url;
    document.body.append(video);
    try {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadedmetadata', resolve, { once: true });
        video.addEventListener('error', () => reject(new Error('Could not decode WebM metadata')), { once: true });
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      const pixels = [];
      for (const time of sampleTimes) {
        await new Promise((resolve, reject) => {
          video.addEventListener('seeked', resolve, { once: true });
          video.addEventListener('error', () => reject(new Error('Could not seek in WebM')), { once: true });
          video.currentTime = Math.min(time, video.duration);
        });
        context.drawImage(video, 0, 0);
        pixels.push(Array.from(context.getImageData(20, Math.floor(canvas.height / 2), 1, 1).data));
      }
      return pixels;
    } finally {
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    }
  }, { encoded: base64, sampleTimes: times });
}

async function findVideoColorTransition(page, bytes, expectedTime) {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, transitionTime }) => {
    const blob = await fetch(`data:video/webm;base64,${encoded}`).then((response) => response.blob());
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.src = url;
    document.body.append(video);
    try {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadedmetadata', resolve, { once: true });
        video.addEventListener('error', () => reject(new Error('Could not decode WebM metadata')), { once: true });
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      const isBlueFrame = async (time) => {
        await new Promise((resolve, reject) => {
          video.addEventListener('seeked', resolve, { once: true });
          video.addEventListener('error', () => reject(new Error('Could not seek in WebM')), { once: true });
          video.currentTime = Math.min(time, video.duration);
        });
        context.drawImage(video, 0, 0);
        const pixel = context.getImageData(20, Math.floor(canvas.height / 2), 1, 1).data;
        return pixel[2] > pixel[0] * 1.3;
      };
      let before = Math.max(0, transitionTime - 0.5);
      let after = Math.min(video.duration, transitionTime + 0.5);
      if (await isBlueFrame(before) || !(await isBlueFrame(after))) {
        throw new Error('Exported video does not contain the expected red-to-blue cut.');
      }
      for (let index = 0; index < 7; index++) {
        const midpoint = (before + after) / 2;
        if (await isBlueFrame(midpoint)) after = midpoint;
        else before = midpoint;
      }
      return after;
    } finally {
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    }
  }, { encoded: base64, transitionTime: expectedTime });
}

async function inspectMovingTransitionMarkers(page, bytes, sampleTimes) {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, times }) => {
    const blob = await fetch(`data:video/webm;base64,${encoded}`).then((response) => response.blob());
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.src = url;
    document.body.append(video);
    try {
      await new Promise((resolve, reject) => {
        video.addEventListener('loadedmetadata', resolve, { once: true });
        video.addEventListener('error', () => reject(new Error('Could not decode WebM metadata')), { once: true });
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      const markerCenterAt = (yRatio) => {
        const row = context.getImageData(0, Math.floor(canvas.height * yRatio), canvas.width, 1).data;
        let totalScore = 0;
        let weightedPosition = 0;
        for (let x = 0; x < canvas.width; x++) {
          const offset = x * 4;
          const score = Math.max(0, row[offset + 1] - Math.max(row[offset], row[offset + 2]));
          totalScore += score;
          weightedPosition += score * x;
        }
        return totalScore > 0 ? weightedPosition / totalScore : -1;
      };
      const markers = [];
      for (const time of times) {
        await new Promise((resolve, reject) => {
          video.addEventListener('seeked', resolve, { once: true });
          video.addEventListener('error', () => reject(new Error('Could not seek in WebM')), { once: true });
          video.currentTime = Math.min(time, video.duration);
        });
        context.drawImage(video, 0, 0);
        markers.push({
          incoming: markerCenterAt(10 / 90),
          outgoing: markerCenterAt(68 / 90)
        });
      }
      return markers;
    } finally {
      video.pause();
      video.remove();
      URL.revokeObjectURL(url);
    }
  }, { encoded: base64, times: sampleTimes });
}

async function findAudioToneOnset(page, bytes, expectedTime) {
  const base64 = bytes.toString('base64');
  return page.evaluate(async ({ encoded, expectedTime }) => {
    const blob = await fetch(`data:video/webm;base64,${encoded}`).then((response) => response.blob());
    const context = new AudioContext();
    try {
      const audio = await context.decodeAudioData(await blob.arrayBuffer());
      const windowSize = Math.round(audio.sampleRate * 0.01);
      const expectedSamples = Math.round(audio.sampleRate * expectedTime);
      for (let start = Math.max(0, expectedSamples - Math.round(audio.sampleRate * 0.5));
        start < Math.min(audio.length, expectedSamples + Math.round(audio.sampleRate * 0.5));
        start += windowSize) {
        let squares = 0;
        let count = 0;
        for (let channel = 0; channel < audio.numberOfChannels; channel++) {
          const samples = audio.getChannelData(channel);
          const end = Math.min(samples.length, start + windowSize);
          for (let index = start; index < end; index++) {
            squares += samples[index] * samples[index];
            count++;
          }
        }
        if (count && Math.sqrt(squares / count) > 0.04) return start / audio.sampleRate;
      }
      throw new Error('The synchronized audio tone was not found in the exported file.');
    } finally {
      await context.close();
    }
  }, { encoded: base64, expectedTime });
}

test('exports a playable WebM using the browser MediaRecorder', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#status-message')?.textContent || '';
    return /Đã xuất|Tệp video|Cảnh \d+/.test(status);
  }, null, { timeout: 45_000 });
  const status = await page.locator('#status-message').innerText();
  expect(status).toContain('Đã xuất');
  expect(status).toContain('FPS mục tiêu');
  expect(status).toContain('tốc độ vẽ Canvas');
  expect(status).toContain('FPS mã hóa WebM chưa được đo trực tiếp');
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).toBeTruthy();

  const output = await fs.readFile(outputPath);
  expect(output.length).toBeGreaterThan(0);
  const playback = await inspectPlayableVideo(page, output);
  expect(playback.playbackSeconds).toBeGreaterThan(2.5);
  expect(playback.playbackSeconds).toBeLessThan(5);
  expect(playback.width).toBe(720);
  expect(playback.height).toBe(1280);
  expect(playback.decodedFrames).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test('stops recording when in-memory WebM chunks exceed the device limit', async ({ page }) => {
  await page.addInitScript(() => {
    class OversizedChunkRecorder {
      static isTypeSupported() {
        return true;
      }

      constructor(_stream, options) {
        this.mimeType = options.mimeType;
        this.videoBitsPerSecond = options.videoBitsPerSecond;
        this.state = 'inactive';
        this.listeners = new Map();
      }

      addEventListener(type, listener, options = {}) {
        const listeners = this.listeners.get(type) || [];
        listeners.push({ listener, once: options.once });
        this.listeners.set(type, listeners);
      }

      dispatch(type, event = {}) {
        const handler = this[`on${type}`];
        if (typeof handler === 'function') handler(event);
        const listeners = this.listeners.get(type) || [];
        for (const entry of [...listeners]) {
          entry.listener(event);
          if (entry.once) {
            const current = this.listeners.get(type) || [];
            this.listeners.set(type, current.filter((candidate) => candidate !== entry));
          }
        }
      }

      start() {
        this.state = 'recording';
        setTimeout(() => {
          this.dispatch('dataavailable', { data: { size: 401 * 1024 * 1024 } });
        }, 0);
      }

      stop() {
        if (this.state === 'inactive') return;
        this.state = 'inactive';
        setTimeout(() => this.dispatch('stop'), 0);
      }
    }

    window.MediaRecorder = OversizedChunkRecorder;
  });
  await createSingleImageProject(page);

  await page.locator('#export-main').click();
  await page.waitForFunction(
    () => document.querySelector('#status-message')?.textContent.includes('vượt quá giới hạn'),
    null,
    { timeout: 45_000 }
  );
  await expect(page.locator('#status-message')).toContainText('MiB');
  await expect(page.locator('#export-main')).toBeEnabled();
});

test('supports and persists five-minute projects with 30-second scenes', async ({ page }) => {
  await createSingleImageProject(page);
  for (let sceneIndex = 0; sceneIndex < 10; sceneIndex++) {
    if (sceneIndex > 0) await page.locator('#add-scene').click();
    await page.locator('#scene-duration').evaluate((input) => {
      input.value = '30';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  await expect(page.locator('#duration-total')).toHaveText('05:00');
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem('kuon-video-project-v1') || 'null');
    return saved?.scenes?.length === 10 && saved.scenes.every((scene) => scene.duration === 30);
  });
  expect(await page.locator('#scene-duration').getAttribute('max')).toBe('30');

  await page.reload();
  await expect(page.locator('#duration-total')).toHaveText('05:00');
});

test('cross-dissolve blends both scenes in preview and the exported WebM', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.locator('#media-input').setInputFiles({
    name: 'red-scene.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#ff0000')
  });
  await page.locator('#add-scene').click();
  await page.locator('#scene-transition-type').selectOption('cross-dissolve');
  await page.locator('#scene-transition-duration').evaluate((input) => {
    input.value = '1500';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#media-input').setInputFiles({
    name: 'blue-scene.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#0000ff')
  });
  await page.locator('#scene-list [data-scene]').last().click();
  await expect.poll(() => page.locator('#media-layer img').evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.locator('#scene-list [data-scene]').first().click();
  await expect.poll(() => page.locator('#media-layer img').evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.waitForTimeout(450);
  await page.locator('#scene-list [data-scene]').last().click();
  await expect.poll(() => page.locator('#media-layer img').evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  const previewPixelHandle = await page.waitForFunction(() => {
    const canvas = document.querySelector('#preview-canvas');
    const pixel = canvas.getContext('2d').getImageData(20, Math.floor(canvas.height / 2), 1, 1).data;
    return pixel[0] > 20 && pixel[2] > 30 ? Array.from(pixel) : false;
  }, null, { timeout: 1_000 });
  const previewPixel = await previewPixelHandle.jsonValue();
  expect(previewPixel[0]).toBeGreaterThan(20);
  expect(previewPixel[2]).toBeGreaterThan(30);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#status-message')?.textContent || '';
    return /Đã xuất|Tệp video|Cảnh \d+/.test(status);
  }, null, { timeout: 60_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  const download = await downloadPromise;
  const output = await fs.readFile(await download.path());
  const pixels = await inspectVideoPixels(page, output, [1.5, 3.15, 3.45, 3.75, 4.05, 5]);
  const [outgoing, incoming] = [pixels[0], pixels[5]];
  const blendedFrame = pixels.slice(1, 5).find((pixel) => pixel[0] > 40 && pixel[2] > 20);
  expect(outgoing[0]).toBeGreaterThan(outgoing[2] * 1.5);
  expect(incoming[2]).toBeGreaterThan(incoming[0] * 1.5);
  expect(blendedFrame).toBeTruthy();
  const playback = await inspectPlayableVideo(page, output);
  expect(playback.playbackSeconds).toBeGreaterThan(5.5);
  expect(playback.playbackSeconds).toBeLessThan(7.5);
  expect(pageErrors).toEqual([]);
});

test('cross-dissolve keeps two moving video sources live during export', async ({ page }) => {
  test.setTimeout(120_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page, { format: 'landscape' });
  await page.locator('#media-input').setInputFiles({
    name: 'moving-outgoing.webm',
    mimeType: 'video/webm',
    buffer: await createMovingWebmFixture(page, '#ff0000', 68)
  });
  await page.locator('#add-scene').click();
  await page.locator('#scene-transition-type').selectOption('cross-dissolve');
  await page.locator('#scene-transition-duration').evaluate((input) => {
    input.value = '800';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#media-input').setInputFiles({
    name: 'moving-incoming.webm',
    mimeType: 'video/webm',
    buffer: await createMovingWebmFixture(page, '#0000ff', 10, true)
  });

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => /Đã xuất|Tệp video|Cảnh \d+/.test(
    document.querySelector('#status-message')?.textContent || ''
  ), null, { timeout: 90_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  const output = await fs.readFile(await (await downloadPromise).path());
  const markers = await inspectMovingTransitionMarkers(page, output, [3.05, 3.35, 3.45, 3.75]);
  expect(Math.abs(markers[1].outgoing - markers[0].outgoing)).toBeGreaterThan(60);
  expect(Math.abs(markers[3].incoming - markers[2].incoming)).toBeGreaterThan(60);
  expect(pageErrors).toEqual([]);
});

test('keeps a late audio cue aligned with a scene cut in the 30-second WebM', async ({ page }) => {
  test.setTimeout(180_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.locator('#media-input').setInputFiles({
    name: 'sync-red-scene.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#ff0000')
  });
  for (let index = 1; index < 9; index++) {
    await page.locator('#add-scene').click();
    await page.locator('#media-input').setInputFiles({
      name: `sync-red-scene-${index}.png`,
      mimeType: 'image/png',
      buffer: await createPngFixture(page, '#ff0000')
    });
  }
  await page.locator('#add-scene').click();
  await page.locator('#scene-transition-type').selectOption('cut');
  await page.locator('#media-input').setInputFiles({
    name: 'sync-blue-scene.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#0000ff')
  });
  await page.locator('#audio-input').setInputFiles({
    name: 'scene-cut-tone.wav',
    mimeType: 'audio/wav',
    buffer: createTimedToneWavFixture(27)
  });

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => /Đã xuất|Tệp video|Cảnh \d+/.test(
    document.querySelector('#status-message')?.textContent || ''
  ), null, { timeout: 90_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  const output = await fs.readFile(await (await downloadPromise).path());
  const [videoCut, audioCue] = await Promise.all([
    findVideoColorTransition(page, output, 27),
    findAudioToneOnset(page, output, 27)
  ]);
  expect(Math.abs(videoCut - audioCue)).toBeLessThan(0.15);
  expect(pageErrors).toEqual([]);
});

test('scene transform keyframes can be added at the playhead and persisted', async ({ page }) => {
  await createSingleImageProject(page);
  await page.locator('#inspector-tab-media').click();
  await page.locator('#keyframe-panel summary').click();
  const zoomTrack = page.locator('.scene-keyframe-track').nth(0);
  const opacityTrack = page.locator('.scene-keyframe-track').nth(3);
  await expect(zoomTrack.locator('.scene-keyframe')).toHaveCount(2);
  await expect(opacityTrack.locator('.scene-keyframe')).toHaveCount(2);

  await page.locator('#play-button').click();
  await page.waitForTimeout(600);
  await page.locator('#play-button').click();
  await zoomTrack.locator('[data-keyframe-add-property="zoom"]').click();
  await expect(zoomTrack.locator('.scene-keyframe')).toHaveCount(3);
  await expect(opacityTrack.locator('.scene-keyframe')).toHaveCount(2);
  await opacityTrack.locator('[data-keyframe-add-property="opacity"]').click();
  await expect(zoomTrack.locator('.scene-keyframe')).toHaveCount(3);
  await expect(opacityTrack.locator('.scene-keyframe')).toHaveCount(3);
  const middleKeyframe = zoomTrack.locator('.scene-keyframe').nth(1);
  const positionControl = middleKeyframe.locator('[data-keyframe-field="position"]');
  const position = Number(await positionControl.inputValue());
  expect(position).toBeGreaterThan(0);
  expect(position).toBeLessThan(1000);
  await positionControl.evaluate((input) => {
    input.value = '400';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await middleKeyframe.locator('[data-keyframe-field="value"]').evaluate((input) => {
    input.value = '200';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const savedProject = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('kuon-video-project-v1'))
  );
  const savedTracks = savedProject.scenes[0].keyframes.tracks;
  expect(savedTracks.zoom).toHaveLength(3);
  expect(savedTracks.opacity).toHaveLength(3);
  expect(savedTracks.zoom.find((frame) => frame.position === 0.4).value).toBe(2);
  expect(savedTracks.opacity.find((frame) => frame.position > 0 && frame.position < 1).position).not.toBe(0.4);
});

test('project-wide image tracks remain visible across scene boundaries in preview and export', async ({ page }) => {
  test.setTimeout(120_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.locator('#add-scene').click();
  await page.locator('#scene-duration').evaluate((input) => {
    input.value = '3';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#scene-transition-type').selectOption('cut');
  await page.locator('#project-track-input').setInputFiles({
    name: 'independent-overlay.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#ff0000')
  });
  await expect(page.locator('#project-track-list')).toContainText('independent-overlay.png');
  const start = page.locator('[data-project-track-field="start"]');
  await start.fill('2.5');
  await start.press('Tab');
  const end = page.locator('[data-project-track-field="end"]');
  await end.fill('4.5');
  await end.press('Tab');
  const opacity = page.locator('[data-project-track-field="opacity"]');
  await opacity.fill('100');
  await opacity.press('Tab');
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('kuon-video-project-v1'));
    return saved.timelineClips[0].opacity;
  })).toBe(1);

  const pixelIsRed = () => page.locator('#preview-canvas').evaluate((canvas) => {
    const pixel = canvas.getContext('2d').getImageData(20, Math.floor(canvas.height / 2), 1, 1).data;
    return pixel[0] > pixel[1] * 1.5 && pixel[0] > pixel[2] * 1.5;
  });
  const secondSceneId = await page.locator('#scene-list [data-scene]').last().getAttribute('data-scene');
  await page.locator(`#scene-list [data-scene="${secondSceneId}"]`).click();
  await expect(page.locator(`#scene-list [data-scene="${secondSceneId}"].active`)).toBeVisible();
  await expect.poll(pixelIsRed, { timeout: 5000 }).toBe(true);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => /Đã xuất|Tệp video|Cảnh \d+/.test(
    document.querySelector('#status-message')?.textContent || ''
  ), null, { timeout: 60_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  const output = await fs.readFile(await (await downloadPromise).path());
  const [beforeBoundary, afterBoundary] = await inspectVideoPixels(page, output, [2.75, 3.25]);
  for (const pixel of [beforeBoundary, afterBoundary]) {
    expect(pixel[0]).toBeGreaterThan(pixel[1] * 1.05);
    expect(pixel[0]).toBeGreaterThan(pixel[2] * 1.05);
  }
  expect(pageErrors).toEqual([]);
});

test('independent timeline track states hide, lock, mute, solo, and persist', async ({ page }) => {
  await createSingleImageProject(page);
  await page.locator('#project-track-input').setInputFiles({
    name: 'track-state-overlay.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#00ff00')
  });
  const imageTrack = page.locator('[data-project-track-clip]').first();
  await imageTrack.locator('[data-project-track-field="opacity"]').fill('100');
  await imageTrack.locator('[data-project-track-field="opacity"]').press('Tab');

  const pixelIsGreen = () => page.locator('#preview-canvas').evaluate((canvas) => {
    const pixel = canvas.getContext('2d').getImageData(20, Math.floor(canvas.height / 2), 1, 1).data;
    return pixel[1] > pixel[0] * 1.3 && pixel[1] > pixel[2] * 1.3;
  });
  await expect.poll(pixelIsGreen).toBe(true);
  await imageTrack.locator('[data-project-track-toggle="hidden"]').click();
  await expect.poll(pixelIsGreen).toBe(false);
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem('kuon-video-project-v1')).timelineClips[0].hidden
  )).toBe(true);

  await imageTrack.locator('[data-project-track-toggle="locked"]').click();
  await expect(imageTrack.locator('[data-project-track-field="start"]')).toBeDisabled();
  await expect(imageTrack.locator('[data-project-track-remove]')).toBeDisabled();
  await imageTrack.locator('[data-project-track-toggle="locked"]').click();
  await expect(imageTrack.locator('[data-project-track-field="start"]')).toBeEnabled();

  await page.locator('#project-track-input').setInputFiles({
    name: 'solo-audio.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  const audioTrack = page.locator('[data-project-track-clip]').filter({ hasText: 'solo-audio.wav' });
  await audioTrack.locator('[data-project-track-toggle="muted"]').click();
  await audioTrack.locator('[data-project-track-toggle="solo"]').click();
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('kuon-video-project-v1'));
    const clip = saved.timelineClips.find((item) => item.fileName === 'solo-audio.wav');
    return [clip.muted, clip.solo];
  })).toEqual([true, true]);
});

test('custom timeline tracks can own, rename, lock, hide, and persist clips', async ({ page }) => {
  await createSingleImageProject(page);
  await page.locator('#project-track-input').setInputFiles({
    name: 'custom-track-overlay.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#00ff00')
  });
  await page.locator('#project-track-add-visual').click();

  const secondTrack = page.locator('[data-project-timeline-track]').last();
  const trackName = secondTrack.locator('[data-project-timeline-track-field="name"]');
  await trackName.fill('Effects');
  await trackName.press('Tab');
  const customTrackId = await secondTrack.getAttribute('data-project-timeline-track');
  const clip = page.locator('[data-project-track-clip]').filter({ hasText: 'custom-track-overlay.png' });
  await clip.locator('[data-project-track-field="trackId"]').selectOption(customTrackId);

  const pixelIsGreen = () => page.locator('#preview-canvas').evaluate((canvas) => {
    const pixel = canvas.getContext('2d').getImageData(20, Math.floor(canvas.height / 2), 1, 1).data;
    return pixel[1] > pixel[0] * 1.3 && pixel[1] > pixel[2] * 1.3;
  });
  await clip.locator('[data-project-track-field="opacity"]').fill('100');
  await clip.locator('[data-project-track-field="opacity"]').press('Tab');
  await expect.poll(pixelIsGreen).toBe(true);

  await secondTrack.locator('[data-project-track-control="hidden"]').click();
  await expect.poll(pixelIsGreen).toBe(false);
  await secondTrack.locator('[data-project-track-control="locked"]').click();
  await expect(clip.locator('[data-project-track-field="start"]')).toBeDisabled();
  await secondTrack.locator('[data-project-track-control="locked"]').click();

  await page.locator('#project-track-input').setInputFiles({
    name: 'custom-track-audio.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  const audioClip = page.locator('[data-project-track-clip]').filter({ hasText: 'custom-track-audio.wav' });
  const audioTrackId = await audioClip.locator('[data-project-track-field="trackId"]').inputValue();
  const audioTrack = page.locator(`[data-project-timeline-track="${audioTrackId}"]`);
  await audioTrack.locator('[data-project-track-control="muted"]').click();
  await audioTrack.locator('[data-project-track-control="solo"]').click();

  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('kuon-video-project-v1'));
    const savedClip = saved.timelineClips.find((item) => item.fileName === 'custom-track-overlay.png');
    const savedTrack = saved.timelineTracks.find((item) => item.id === savedClip.trackId);
    const savedAudioClip = saved.timelineClips.find((item) => item.fileName === 'custom-track-audio.wav');
    const savedAudioTrack = saved.timelineTracks.find((item) => item.id === savedAudioClip.trackId);
    return [savedTrack.name, savedTrack.hidden, savedClip.trackId, savedAudioTrack.muted, savedAudioTrack.solo];
  })).toEqual(['Effects', true, customTrackId, true, true]);
});

test('MP4 requires AAC for an independent audio timeline clip', async ({ page }) => {
  test.setTimeout(240_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page, {
    outputFormat: 'mp4',
    resolution: '720',
    fps: '30',
    format: 'landscape'
  });

  await page.locator('#project-track-input').setInputFiles({
    name: 'timeline-only-audio.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  await expect(page.locator('[data-project-track-clip]')).toHaveCount(1);
  await expect(page.locator('[data-project-track-field="volume"]')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  const status = await waitForExportResult(page, 210_000);
  expect(status).toContain('âm thanh AAC');

  const download = await downloadPromise;
  const output = await fs.readFile(await download.path());
  const playback = await inspectPlayableVideo(page, output, 'video/mp4');
  expect(playback.decodedFrames).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

const exportMatrix = [
  { resolution: '720', fps: '30', format: 'landscape', width: 1280, height: 720 },
  { resolution: '720', fps: '60', format: 'square', width: 720, height: 720 },
  { resolution: '1080', fps: '30', format: 'landscape', width: 1920, height: 1080 },
  { resolution: '1080', fps: '60', format: 'landscape', width: 1920, height: 1080 },
  { resolution: '1080', fps: '60', format: 'portrait', width: 1080, height: 1920 }
];

for (const config of exportMatrix) {
  test(`exports playable ${config.width}x${config.height} video at ${config.fps} FPS`, async ({ page }) => {
    page.setDefaultTimeout(30_000);
    test.setTimeout(180_000);
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await createSingleImageProject(page, config);

    const playback = await exportAndInspect(page);
    expect(playback.width).toBe(config.width);
    expect(playback.height).toBe(config.height);
    expect(playback.decodedFrames).toBeGreaterThan(0);
    expect(playback.decodedFps).toBeGreaterThan(0);
    expect(pageErrors).toEqual([]);
  });
}

test('exports a playable H.264 MP4 with selected VBR target and verified metadata', async ({ page }) => {
  test.setTimeout(240_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page, {
    outputFormat: 'mp4',
    resolution: '720',
    fps: '30',
    format: 'landscape'
  });
  await page.locator('#export-mp4-mode').selectOption('bitrate');
  await page.locator('#export-rate-control').selectOption('vbr');
  await page.locator('#export-bitrate').selectOption('5000000');
  await page.locator('#audio-input').setInputFiles({
    name: 'mp4-export-fixture.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  await expect(page.locator('#audio-name')).toContainText('mp4-export-fixture.wav');
  await page.locator('#media-layer-input').setInputFiles({
    name: 'mp4-audio-layer.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  await expect(page.locator('[data-media-layer]')).toHaveCount(1);

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  const status = await waitForExportResult(page, 210_000);
  expect(status).toContain('H.264');
  expect(status).toContain('1280×720');
  expect(status).toContain('FPS mã hóa MP4 theo metadata: 30.00');
  expect(status).toContain('âm thanh AAC');
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.mp4$/);
  const output = await fs.readFile(await download.path());
  expect(output.toString('ascii', 4, 8)).toBe('ftyp');
  const playback = await inspectPlayableVideo(page, output, 'video/mp4');
  expect(playback.width).toBe(1280);
  expect(playback.height).toBe(720);
  expect(playback.decodedFrames).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

for (const mp4Case of [
  { name: 'Quality CRF', mode: 'quality', crf: '18', preset: 'medium' },
  { name: 'CBR bitrate', mode: 'bitrate', rateControl: 'cbr', bitrate: '8000000' }
]) {
  test(`exports playable H.264 MP4 using ${mp4Case.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await createSingleImageProject(page, {
      outputFormat: 'mp4',
      resolution: '720',
      fps: '30',
      format: 'landscape'
    });
    await page.locator('#export-mp4-mode').selectOption(mp4Case.mode);
    if (mp4Case.mode === 'quality') {
      await page.locator('#export-crf').fill(mp4Case.crf);
      await page.locator('#export-preset').selectOption(mp4Case.preset);
    } else {
      await page.locator('#export-rate-control').selectOption(mp4Case.rateControl);
      await page.locator('#export-bitrate').selectOption(mp4Case.bitrate);
    }

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#export-main').click();
    const status = await waitForExportResult(page, 210_000);
    expect(status).toContain('H.264');
    expect(status).toContain('1280×720');

    const download = await downloadPromise;
    const output = await fs.readFile(await download.path());
    const playback = await inspectPlayableVideo(page, output, 'video/mp4');
    expect(playback.width).toBe(1280);
    expect(playback.height).toBe(720);
    expect(playback.decodedFrames).toBeGreaterThan(0);
    expect(pageErrors).toEqual([]);
  });
}

test('media layer start/end keeps a delayed layer absent before its timeline window', async ({ page }) => {
  test.setTimeout(90_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.locator('#media-layer-input').setInputFiles({
    name: 'delayed-layer.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#00ff00')
  });
  await page.locator('#media-layer-input').setInputFiles({
    name: 'early-layer.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#ff00ff')
  });
  await expect(page.locator('[data-media-layer]')).toHaveCount(2);
  await page.locator('#inspector-tab-media').click();
  const starts = page.locator('[data-layer-property="start"]');
  const ends = page.locator('[data-layer-property="end"]');
  await starts.nth(0).fill('1');
  await ends.nth(0).fill('2');
  await starts.nth(0).dispatchEvent('change');
  await ends.nth(0).dispatchEvent('change');
  await starts.nth(1).fill('0');
  await ends.nth(1).fill('1');
  await starts.nth(1).dispatchEvent('change');
  await ends.nth(1).dispatchEvent('change');

  await page.waitForTimeout(500);
  const delayedState = await page.evaluate(() => {
    const scene = document.querySelector('#scene-duration');
    return {
      starts: Array.from(document.querySelectorAll('[data-layer-property="start"]')).map((input) => input.value),
      ends: Array.from(document.querySelectorAll('[data-layer-property="end"]')).map((input) => input.value),
      sceneDuration: scene?.value
    };
  });
  expect(delayedState.starts).toContain('1');
  expect(delayedState.ends).toContain('2');
  expect(delayedState.starts).toContain('0');
  expect(delayedState.ends).toContain('1');

  await page.locator('#export-format').selectOption('webm');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => /Đã xuất|Cảnh \d+/.test(
    document.querySelector('#status-message')?.textContent || ''
  ), null, { timeout: 60_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  await downloadPromise;
  expect(pageErrors).toEqual([]);
});

for (const fps of ['30', '60']) {
  for (const speed of [0.5, 1, 2]) {
    test(`keeps audio and video markers aligned at ${fps} FPS and ${speed}x with multiple video layers`, async ({ page }) => {
      test.setTimeout(180_000);
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      page.setDefaultTimeout(15_000);
      page.setDefaultNavigationTimeout(30_000);
      await createSingleImageProject(page, {
        format: 'landscape',
        resolution: '720',
        fps
      });

      const setSceneDuration = async () => {
        await page.locator('#scene-duration').evaluate((input) => {
          input.value = '6.5';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.locator('#scene-transition-type').selectOption('none');
      };
      await setSceneDuration();

      const sourceVideo = await createAvSyncWebmFixture(page, Number(fps));
      expect(sourceVideo.subarray(0, 4).toString('hex')).toBe('1a45dfa3');
      if (speed === 1) {
        const sourceSync = await measureAvMarkerSync(page, sourceVideo, [2.45]);
        expect(Math.abs(sourceSync.markers[0].audioMarkerTime - sourceSync.markers[0].videoMarkerTime))
          .toBeLessThan(0.08);
      }
      for (let sceneIndex = 0; sceneIndex < 2; sceneIndex++) {
        if (sceneIndex > 0) {
          await page.locator('#add-scene').click();
          await page.locator('#inspector-tab-scene').click();
          await setSceneDuration();
        }
        await page.locator('#media-input').setInputFiles({
          name: `av-sync-${fps}-${speed}-${sceneIndex}.webm`,
          mimeType: 'video/webm',
          buffer: sourceVideo
        });
        await expect(page.locator('#media-status')).toContainText(`av-sync-${fps}-${speed}-${sceneIndex}.webm`);
        await page.locator('#inspector-tab-media').click();
        await expect(page.locator('#clip-speed')).toBeVisible();
        await page.locator('#clip-speed').selectOption(String(speed));
        await page.locator('#media-layer-input').setInputFiles({
          name: `av-sync-layer-${sceneIndex}.webm`,
          mimeType: 'video/webm',
          buffer: sourceVideo
        });
        await expect(page.locator('[data-media-layer]')).toHaveCount(1);
        const layerSpeed = page.locator('[data-layer-property="speed"]');
        await expect(layerSpeed).toHaveCount(1);
        await layerSpeed.selectOption(String(speed));
        const layerVolume = page.locator('[data-layer-property="volume"]');
        await expect(layerVolume).toHaveCount(1);
        await layerVolume.evaluate((input) => {
          input.value = '0';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
      }

      const downloadPromise = page.waitForEvent('download', { timeout: 150_000 });
      await page.locator('#export-main').click();
      await page.waitForFunction(() => /Đã xuất|Không thể|Cảnh \d+/.test(
        document.querySelector('#status-message')?.textContent || ''
      ), null, { timeout: 150_000 });
      const status = await page.locator('#status-message').innerText();
      expect(status).toContain('Đã xuất');
      const download = await downloadPromise;
      const output = await fs.readFile(await download.path());
      expect(output.subarray(0, 4).toString('hex')).toBe('1a45dfa3');

      const expectedTimes = Array.from({ length: 2 }, (_, index) =>
        index * 6.5 + 2.45 / speed
      );
      const result = await measureAvMarkerSync(page, output, expectedTimes);
      expect(result.duration).toBeGreaterThanOrEqual(12);
      expect(result.markers).toHaveLength(2);
      const candidateDriftSeconds = speed === 1 ? 0.08 : 0.12;
      const maxAvDriftSeconds = Math.max(...result.markers.map((marker) =>
        Math.abs(marker.audioMarkerTime - marker.videoMarkerTime)
      ));
      console.log(
        `AV_SYNC_RESULT ${fps}fps ${speed}x maxDrift=${maxAvDriftSeconds.toFixed(3)}s ` +
        `candidate=${maxAvDriftSeconds < candidateDriftSeconds ? 'met' : 'not-met'} ` +
        `${JSON.stringify(result.markers)}`
      );
      for (const marker of result.markers) {
        expect(marker.audioMarkerTime, `audio marker near ${marker.expectedTime}s`).not.toBeNull();
        expect(marker.videoMarkerTime, `video marker near ${marker.expectedTime}s`).not.toBeNull();
        expect(Math.abs(marker.audioMarkerTime - marker.expectedTime)).toBeLessThan(0.5);
        expect(Math.abs(marker.videoMarkerTime - marker.expectedTime)).toBeLessThan(0.5);
        expect(Math.abs(marker.audioMarkerTime - marker.videoMarkerTime))
          .toBeLessThan(0.5 + 1 / Number(fps));
      }
      expect(pageErrors).toEqual([]);
    });
  }
}

test('mixes background music into the exported WebM', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.locator('#audio-input').setInputFiles({
    name: 'export-fixture.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  await expect(page.locator('#audio-name')).toContainText('export-fixture.wav');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#status-message')?.textContent || '';
    return /Đã xuất|Tệp video|Cảnh \d+/.test(status);
  }, null, { timeout: 45_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  const download = await downloadPromise;
  const outputPath = await download.path();
  expect(outputPath).toBeTruthy();

  const playback = await inspectPlayableVideo(page, await fs.readFile(outputPath));
  expect(playback.decodedFrames).toBeGreaterThan(0);
  expect(playback.decodedAudioBytes).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test('persists the selected speech-band ducking mode', async ({ page }) => {
  await createSingleImageProject(page);
  await page.locator('#audio-input').setInputFiles({
    name: 'ducking-mode-fixture.wav',
    mimeType: 'audio/wav',
    buffer: createWavFixture()
  });
  await expect(page.locator('#audio-name')).toContainText('ducking-mode-fixture.wav');
  await page.locator('#inspector-tab-audio').click();
  await page.locator('#audio-mixer-settings summary').click();
  const mode = page.locator('#music-ducking-mode');
  await expect(mode).toBeVisible();
  await mode.selectOption('voice-band');
  await expect.poll(async () => page.evaluate(() =>
    JSON.parse(localStorage.getItem('kuon-video-project-v1')).audioSettings.duckingMode
  )).toBe('voice-band');
});

test('rejects a WebM that the browser cannot decode instead of reporting success', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.evaluate(() => {
    const createObjectURL = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => blob.type.startsWith('video/webm')
      ? createObjectURL(new Blob(['invalid WebM'], { type: blob.type }))
      : createObjectURL(blob);
  });

  const downloadPromise = page.waitForEvent('download', { timeout: 1_500 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await expect(page.locator('#status-message')).toContainText('Không thể xác thực video đã xuất');
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('handles a MediaRecorder error without creating a download', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.evaluate(() => {
    const start = MediaRecorder.prototype.start;
    MediaRecorder.prototype.start = function (...args) {
      const result = start.apply(this, args);
      setTimeout(() => this.dispatchEvent(new Event('error')), 300);
      return result;
    };
  });

  const downloadPromise = page.waitForEvent('download', { timeout: 1_500 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await expect(page.locator('#status-message')).toContainText('Lỗi trong khi mã hóa video.');
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('cancelling an active recording creates no download and restores the editor', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);

  const downloadPromise = page.waitForEvent('download', { timeout: 1_500 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await page.waitForFunction(() => {
    const cancelButton = document.querySelector('#cancel-export');
    const progress = Number.parseFloat(document.querySelector('#preview-progress')?.style.width || '0');
    return cancelButton && !cancelButton.hidden && progress > 0;
  }, null, { timeout: 20_000 });
  await page.locator('#cancel-export').click();

  await expect(page.locator('#status-message')).toContainText('Đã hủy xuất video.');
  await expect(page.locator('#cancel-export')).toBeHidden();
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('cancelling WebM integrity validation stops playback promptly', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    window.__validationPlayAttempts = 0;
    HTMLMediaElement.prototype.play = function (...args) {
      if (this instanceof HTMLVideoElement && this.src.startsWith('blob:')) {
        window.__validationPlayAttempts++;
        return Promise.resolve();
      }
      return play.apply(this, args);
    };
  });

  const downloadPromise = page.waitForEvent('download', { timeout: 1_500 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await page.waitForFunction(() => window.__validationPlayAttempts > 0, null, { timeout: 30_000 });
  const cancelStartedAt = await page.evaluate(() => performance.now());
  await page.locator('#cancel-export').click();

  await expect(page.locator('#status-message')).toContainText('Đã hủy xuất video.');
  const cancellationDuration = await page.evaluate((startedAt) => performance.now() - startedAt, cancelStartedAt);
  expect(cancellationDuration).toBeLessThan(3_000);
  await expect(page.locator('#cancel-export')).toBeHidden();
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('cancelling during media preparation creates no download and restores the editor', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  await page.evaluate(() => {
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    window.__pendingImageLoads = 0;
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true,
      get() {
        return source.get.call(this);
      },
      set(value) {
        if (String(value).startsWith('blob:')) {
          window.__pendingImageLoads++;
          setTimeout(() => source.set.call(this, value), 3_000);
          return;
        }
        source.set.call(this, value);
      }
    });
  });

  const downloadPromise = page.waitForEvent('download', { timeout: 1_500 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await page.waitForFunction(() => window.__pendingImageLoads > 0, null, { timeout: 20_000 });
  await page.locator('#cancel-export').click();

  await expect(page.locator('#status-message')).toContainText('Đã hủy xuất video.');
  await expect(page.locator('#cancel-export')).toBeHidden();
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('exports a 30-second timeline with multiple media layers', async ({ page }) => {
  test.setTimeout(180_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page);
  for (let index = 1; index < 10; index++) {
    await page.locator('#add-scene').click();
    await page.locator('#scene-duration').evaluate((input) => {
      input.value = '3';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#media-input').setInputFiles({
      name: `long-fixture-${index}.png`,
      mimeType: 'image/png',
      buffer: await createPngFixture(page, index % 2 ? '#ff0000' : '#0000ff')
    });
  }
  await page.locator('#media-layer-input').setInputFiles({
    name: 'long-layer.png',
    mimeType: 'image/png',
    buffer: await createPngFixture(page, '#00ff00')
  });

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#export-main').click();
  await page.waitForFunction(() => /Đã xuất|Cảnh \d+/.test(
    document.querySelector('#status-message')?.textContent || ''
  ), null, { timeout: 150_000 });
  expect(await page.locator('#status-message').innerText()).toContain('Đã xuất');
  await downloadPromise;
  expect(pageErrors).toEqual([]);
});

test('cancelling during FFmpeg MP4 transcoding creates no download and restores resources', async ({ page }) => {
  test.setTimeout(240_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await createSingleImageProject(page, {
    outputFormat: 'mp4',
    resolution: '720',
    fps: '30',
    format: 'landscape'
  });

  await page.route('**/ffmpeg-core.wasm', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    await route.continue();
  });

  const downloadPromise = page.waitForEvent('download', { timeout: 2_000 })
    .then(() => true, () => false);
  await page.locator('#export-main').click();
  await page.waitForFunction(() => {
    const status = document.querySelector('#status-message')?.textContent || '';
    return /FFmpeg|H\.264|chuyển mã|tải/.test(status);
  }, null, { timeout: 90_000 });
  await page.locator('#cancel-export').click();

  await expect(page.locator('#status-message')).toContainText(/Đã hủy xuất|hủy chuyển mã/i);
  await expect(page.locator('#cancel-export')).toBeHidden();
  await expect(page.locator('#export-main')).toBeEnabled();
  expect(await downloadPromise).toBe(false);
  expect(pageErrors).toEqual([]);
});
