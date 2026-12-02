(function (root, factory) {
  const mp4Export = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = mp4Export;
  } else {
    root.VideoStudioMp4Export = mp4Export;
  }
}(globalThis, function () {
  const FFMPEG_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js';
  const FFMPEG_MODULE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm';
  const FFMPEG_CORE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

  function transcodeArguments(inputName = 'input.webm', outputName = 'output.mp4') {
    return [
      '-i', inputName,
      '-map', '0:v:0',
      '-map', '0:a?',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-crf', '23',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-movflags', '+faststart',
      outputName
    ];
  }

  function rewriteWorkerModuleImports(source) {
    const rewritten = source.replace(
      /(from\s+|import\s*\(\s*)(["'])\.\/([^"']+\.js)\2/g,
      (_, prefix, quote, file) => `${prefix}${quote}${FFMPEG_MODULE_BASE}/${file}${quote}`
    );
    if (rewritten === source) throw new Error('Không thể chuẩn bị worker FFmpeg cho trình duyệt.');
    return rewritten;
  }

  async function fetchBlobUrl(url, contentType, signal, onProgress) {
    const response = await fetch(url, { signal, mode: 'cors' });
    if (!response.ok) throw new Error(`Không tải được thành phần FFmpeg (${response.status}).`);
    const reader = response.body?.getReader();
    if (!reader) {
      const blob = await response.blob();
      return URL.createObjectURL(new Blob([blob], { type: contentType }));
    }

    const total = Number(response.headers.get('content-length')) || 0;
    const chunks = [];
    let received = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        onProgress?.(total ? Math.min(1, received / total) : null);
      }
    } finally {
      reader.releaseLock();
    }
    return URL.createObjectURL(new Blob(chunks, { type: contentType }));
  }

  async function fetchWorkerBlobUrl(signal) {
    const response = await fetch(`${FFMPEG_MODULE_BASE}/worker.js`, { signal, mode: 'cors' });
    if (!response.ok) throw new Error(`Không tải được worker FFmpeg (${response.status}).`);
    const source = await response.text();
    return URL.createObjectURL(new Blob([rewriteWorkerModuleImports(source)], { type: 'text/javascript' }));
  }

  async function convertWebmToMp4(blob, { signal, onProgress } = {}) {
    if (!(blob instanceof Blob) || !blob.size) throw new TypeError('Cần tệp WebM hợp lệ để chuyển sang MP4.');
    if (signal?.aborted) throw new Error('Đã hủy chuyển mã MP4.');

    onProgress?.({ stage: 'loading-library', progress: null });
    const { FFmpeg } = await import(FFMPEG_MODULE_URL);
    if (signal?.aborted) throw new Error('Đã hủy chuyển mã MP4.');
    const ffmpeg = new FFmpeg();
    let classWorkerUrl = '';
    let coreUrl = '';
    let wasmUrl = '';
    let abortHandler;
    const logs = [];
    const onLog = ({ message }) => {
      if (typeof message === 'string') logs.push(message);
    };
    const onEncodeProgress = ({ progress }) => {
      onProgress?.({
        stage: 'encoding',
        progress: Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : null
      });
    };

    try {
      signal?.addEventListener('abort', abortHandler = () => ffmpeg.terminate(), { once: true });
      ffmpeg.on('log', onLog);
      ffmpeg.on('progress', onEncodeProgress);

      const coreJs = `${FFMPEG_CORE_URL}/ffmpeg-core.js`;
      onProgress?.({ stage: 'loading-core-js', progress: null });
      coreUrl = await fetchBlobUrl(coreJs, 'text/javascript', signal, (progress) =>
        onProgress?.({ stage: 'loading-core-js', progress }));
      classWorkerUrl = await fetchWorkerBlobUrl(signal);
      onProgress?.({ stage: 'loading-core-wasm', progress: null });
      wasmUrl = await fetchBlobUrl(`${FFMPEG_CORE_URL}/ffmpeg-core.wasm`, 'application/wasm', signal, (progress) =>
        onProgress?.({ stage: 'loading-core-wasm', progress }));
      if (signal?.aborted) throw new Error('Đã hủy chuyển mã MP4.');

      await ffmpeg.load({ coreURL: coreUrl, wasmURL: wasmUrl, classWorkerURL: classWorkerUrl });
      logs.length = 0;
      await ffmpeg.exec(['-hide_banner', '-encoders']);
      if (!logs.some((line) => /\blibx264\b/.test(line))) {
        throw new Error('Bản FFmpeg hiện tải về không có bộ mã hóa H.264 (libx264).');
      }

      onProgress?.({ stage: 'preparing', progress: null });
      await ffmpeg.writeFile('input.webm', new Uint8Array(await blob.arrayBuffer()));
      onProgress?.({ stage: 'encoding', progress: 0 });
      const exitCode = await ffmpeg.exec(transcodeArguments(), 60 * 60 * 1000);
      if (exitCode !== 0) {
        const detail = logs.slice(-8).join(' ').trim();
        throw new Error(`FFmpeg dừng với mã lỗi ${exitCode}.${detail ? ` ${detail}` : ''}`);
      }
      const data = await ffmpeg.readFile('output.mp4');
      if (!(data instanceof Uint8Array) || !data.length) throw new Error('FFmpeg không tạo được dữ liệu MP4.');
      return new Blob([data], { type: 'video/mp4' });
    } catch (error) {
      if (signal?.aborted) throw new Error('Đã hủy chuyển mã MP4.');
      throw error;
    } finally {
      signal?.removeEventListener('abort', abortHandler);
      ffmpeg.off('log', onLog);
      ffmpeg.off('progress', onEncodeProgress);
      ffmpeg.terminate();
      if (classWorkerUrl) URL.revokeObjectURL(classWorkerUrl);
      if (coreUrl) URL.revokeObjectURL(coreUrl);
      if (wasmUrl) URL.revokeObjectURL(wasmUrl);
    }
  }

  return Object.freeze({ transcodeArguments, rewriteWorkerModuleImports, convertWebmToMp4 });
}));
