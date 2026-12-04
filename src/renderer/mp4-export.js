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

  const PRESETS = new Set(['ultrafast', 'veryfast', 'medium']);

  function normalizeTranscodeOptions(options = {}) {
    const mode = options.mode || 'quality';
    const rateControl = options.rateControl || 'vbr';
    const preset = options.preset || 'medium';
    const crf = Number(options.crf ?? 21);
    const bitrate = Number(options.bitrate ?? 8_000_000);
    const fps = Number(options.fps ?? 30);
    const width = Number(options.width ?? 0);
    const height = Number(options.height ?? 0);
    const requireAudio = Boolean(options.requireAudio);
    const expectedDuration = Number(options.expectedDuration ?? 0);

    if (!['quality', 'bitrate'].includes(mode)) throw new TypeError('Chế độ chất lượng MP4 không hợp lệ.');
    if (!['vbr', 'cbr'].includes(rateControl)) throw new TypeError('Chế độ bitrate MP4 không hợp lệ.');
    if (!PRESETS.has(preset)) throw new TypeError('Preset H.264 không được hỗ trợ.');
    if (!Number.isInteger(crf) || crf < 18 || crf > 28) throw new RangeError('CRF phải nằm trong khoảng 18–28.');
    if (!Number.isSafeInteger(bitrate) || bitrate < 1_000_000 || bitrate > 100_000_000) {
      throw new RangeError('Bitrate MP4 phải nằm trong khoảng 1–100 Mbps.');
    }
    if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw new RangeError('FPS MP4 không hợp lệ.');
    if ((width && (!Number.isInteger(width) || width < 2)) ||
      (height && (!Number.isInteger(height) || height < 2))) {
      throw new RangeError('Kích thước MP4 không hợp lệ.');
    }

    if (expectedDuration < 0 || !Number.isFinite(expectedDuration)) {
      throw new RangeError('Thời lượng MP4 dự kiến không hợp lệ.');
    }
    return { mode, rateControl, preset, crf, bitrate, fps, width, height, requireAudio, expectedDuration };
  }

  function transcodeArguments(inputName = 'input.webm', outputName = 'output.mp4', options = {}) {
    const settings = normalizeTranscodeOptions(options);
    const args = [
      '-i', inputName,
      '-map', '0:v:0',
      '-map',
      settings.requireAudio ? '0:a:0' : '0:a?',
      '-c:v', 'libx264',
      '-preset', settings.preset,
      '-vf', 'scale=iw:ih:in_range=auto:out_range=tv,format=yuv420p',
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv',
      '-fps_mode', 'cfr',
      '-r', String(settings.fps)
    ];

    if (settings.mode === 'quality') {
      args.push('-crf', String(settings.crf));
    } else {
      args.push('-b:v', String(settings.bitrate));
      if (settings.rateControl === 'cbr') {
        args.push(
          '-minrate', String(settings.bitrate),
          '-maxrate', String(settings.bitrate),
          '-bufsize', String(settings.bitrate),
          '-x264-params', 'nal-hrd=cbr:force-cfr=1'
        );
      } else {
        args.push(
          '-maxrate', String(Math.round(settings.bitrate * 1.5)),
          '-bufsize', String(settings.bitrate * 2)
        );
      }
    }

    args.push(
      '-c:a', 'aac',
      '-b:a', '192k',
      '-movflags', '+faststart',
      outputName
    );
    return args;
  }

  function hasFastStart(data) {
    if (!(data instanceof Uint8Array) || data.byteLength < 16) return false;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let offset = 0;
    let moovOffset = -1;
    let mediaDataOffset = -1;

    while (offset + 8 <= data.byteLength) {
      let size = view.getUint32(offset, false);
      const type = String.fromCharCode(data[offset + 4], data[offset + 5], data[offset + 6], data[offset + 7]);
      let headerSize = 8;
      if (size === 1) {
        if (offset + 16 > data.byteLength) return false;
        const high = view.getUint32(offset + 8, false);
        const low = view.getUint32(offset + 12, false);
        size = high * 0x100000000 + low;
        headerSize = 16;
      } else if (size === 0) {
        size = data.byteLength - offset;
      }
      if (size < headerSize || offset + size > data.byteLength) return false;
      if (type === 'moov') moovOffset = offset;
      if (type === 'mdat' && mediaDataOffset < 0) mediaDataOffset = offset;
      offset += size;
    }

    return moovOffset >= 0 && mediaDataOffset >= 0 && moovOffset < mediaDataOffset;
  }

  function parseMp4Metadata(messages, data) {
    const lines = (Array.isArray(messages) ? messages : [messages])
      .filter((line) => typeof line === 'string');
    const videoLine = lines.find((line) => /\bVideo:\s*/i.test(line));
    if (!videoLine) throw new Error('Không đọc được metadata luồng video MP4.');

    const codec = videoLine.match(/\bVideo:\s*([a-z0-9_]+)/i)?.[1]?.toLowerCase();
    const dimensions = videoLine.match(/\b(\d{2,5})x(\d{2,5})\b/);
    const frameRate = videoLine.match(/\b(\d+(?:\.\d+)?)\s*fps\b/i);
    const pixelFormat = videoLine.match(/,\s*([a-z0-9_]+)(?:\([^)]*\))?,\s*\d{2,5}x\d{2,5}\b/i)?.[1];
    const audioLine = lines.find((line) => /\bAudio:\s*/i.test(line));
    const durationLine = lines.find((line) => /\bDuration:\s*/i.test(line));
    const durationMatch = durationLine?.match(/\bDuration:\s*(\d+):(\d+):([\d.]+)/i);
    const duration = durationMatch
      ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3])
      : null;
    const bitrateMatch = videoLine.match(/\b([\d.]+)\s*(kb|mb|b)\/s\b/i);
    const bitrateUnit = bitrateMatch?.[2]?.toLowerCase();
    const videoBitrate = bitrateMatch
      ? Number(bitrateMatch[1]) * (bitrateUnit === 'mb' ? 1_000_000 : bitrateUnit === 'kb' ? 1_000 : 1)
      : null;
    const audioCodec = audioLine?.match(/\bAudio:\s*([a-z0-9_]+)/i)?.[1]?.toLowerCase() || null;
    const sampleRateMatch = audioLine?.match(/(\d{5,6})\s*Hz/i);
    const channels = /,\s*stereo(?:,|$)/i.test(audioLine || '')
      ? 2
      : /,\s*mono(?:,|$)/i.test(audioLine || '') ? 1
        : /,\s*([0-9]+)\s*channels(?:,|$)/i.test(audioLine || '') ? Number(audioLine.match(/,\s*([0-9]+)\s*channels(?:,|$)/i)?.[1]) : null;
    const audioDurationMatch = audioLine?.match(/(?:,|\s)(\d+(?:\.\d+)?)\s*s(?:,|$)/i);
    const streamTiming = (line) => {
      if (!line) return { start: null, duration: null };
      const startNamed = line.match(/\bstart:\s*(\d+(?:\.\d+)?)/i);
      const startSuffix = line.match(/\b(\d+(?:\.\d+)?)\s+start\b/i);
      const durationNamed = line.match(/\bduration:\s*(\d+(?:\.\d+)?)/i);
      const durationSuffix = line.match(/\b(\d+(?:\.\d+)?)\s+duration\b/i);
      return {
        start: startNamed ? Number(startNamed[1]) : startSuffix ? Number(startSuffix[1]) : null,
        duration: durationNamed ? Number(durationNamed[1]) : durationSuffix ? Number(durationSuffix[1]) : null
      };
    };
    const videoTiming = streamTiming(videoLine);
    const audioTiming = streamTiming(audioLine);

    if (!codec || !dimensions || !frameRate || !pixelFormat) {
      throw new Error('Metadata MP4 thiếu codec, kích thước, FPS hoặc pixel format.');
    }
    return {
      videoCodec: codec,
      audioCodec,
      sampleRate: sampleRateMatch ? Number(sampleRateMatch[1]) : null,
      channels,
      audioDuration: audioDurationMatch ? Number(audioDurationMatch[1]) : duration,
      videoStartTime: videoTiming.start,
      videoDuration: videoTiming.duration,
      audioStartTime: audioTiming.start,
      audioStreamDuration: audioTiming.duration,
      pixelFormat: pixelFormat.toLowerCase(),
      width: Number(dimensions[1]),
      height: Number(dimensions[2]),
      fps: Number(frameRate[1]),
      duration,
      videoBitrate,
      fastStart: hasFastStart(data)
    };
  }

  function validateMp4Metadata(metadata, expected = {}) {
    if (metadata.videoCodec !== 'h264') throw new Error('Tệp MP4 không chứa video H.264.');
    if (metadata.pixelFormat !== 'yuv420p') {
      throw new Error(`Tệp MP4 dùng pixel format ${metadata.pixelFormat || 'không xác định'} thay vì yuv420p.`);
    }
    if (!metadata.fastStart) throw new Error('MP4 thiếu metadata fast-start hợp lệ.');
    if (expected.width && metadata.width !== expected.width) {
      throw new Error(`Độ rộng MP4 thực tế ${metadata.width}px không khớp ${expected.width}px.`);
    }
    if (expected.height && metadata.height !== expected.height) {
      throw new Error(`Chiều cao MP4 thực tế ${metadata.height}px không khớp ${expected.height}px.`);
    }
    if (expected.fps && Math.abs(metadata.fps - expected.fps) > 0.1) {
      throw new Error(`FPS MP4 thực tế ${metadata.fps} không khớp mục tiêu ${expected.fps}.`);
    }
    if (expected.requireAudio) {
      if (metadata.audioCodec !== 'aac') {
        throw new Error('Dự án có âm thanh nhưng tệp MP4 không chứa luồng AAC.');
      }
      if (!metadata.sampleRate || metadata.sampleRate < 8000 || metadata.sampleRate > 192000) {
        throw new Error('Luồng AAC không cung cấp sample rate hợp lệ.');
      }
      if (!metadata.channels || metadata.channels < 1 || metadata.channels > 8) {
        throw new Error('Luồng AAC không cung cấp số kênh hợp lệ.');
      }
      if (Number.isFinite(expected.expectedDuration) && expected.expectedDuration > 0 &&
        Number.isFinite(metadata.duration) && metadata.duration > 0 &&
        Math.abs(metadata.duration - expected.expectedDuration) > 1) {
        throw new Error(`Thời lượng MP4 ${metadata.duration.toFixed(2)}s lệch quá 1s so với timeline ${expected.expectedDuration.toFixed(2)}s.`);
      }
      if (Number.isFinite(metadata.audioDuration) && Number.isFinite(metadata.duration) &&
        Math.abs(metadata.audioDuration - metadata.duration) > 1) {
        throw new Error(`Luồng AAC lệch hơn 1s so với video (${metadata.audioDuration.toFixed(2)}s vs ${metadata.duration.toFixed(2)}s).`);
      }
      if (Number.isFinite(metadata.videoStartTime) && Number.isFinite(metadata.audioStartTime) &&
        Math.abs(metadata.audioStartTime - metadata.videoStartTime) > 0.25) {
        throw new Error(`Audio/video lệch start time ${Math.abs(metadata.audioStartTime - metadata.videoStartTime).toFixed(3)}s.`);
      }
      if (Number.isFinite(metadata.videoDuration) && Number.isFinite(metadata.audioStreamDuration) &&
        Math.abs(metadata.audioStreamDuration - metadata.videoDuration) > 1) {
        throw new Error(`Stream audio/video lệch duration ${Math.abs(metadata.audioStreamDuration - metadata.videoDuration).toFixed(3)}s.`);
      }
    }
    return metadata;
  }

  function integrityArguments(outputName = 'output.mp4') {
    return [
      '-v', 'error',
      '-i', outputName,
      '-map', '0:v:0',
      '-map', '0:a:0?',
      '-f', 'null',
      '-'
    ];
  }

  function validateIntegrityExit(exitCode, logs = []) {
    if (exitCode !== 0) {
      const detail = logs.slice(-8).join(' ').trim();
      throw new Error(`MP4 thất bại trong kiểm tra toàn luồng (mã ${exitCode}).${detail ? ` ${detail}` : ''}`);
    }
    const fatal = logs.find((line) =>
      /\b(?:invalid data|corrupt|decode error|no data found|error while decoding)\b/i.test(line)
    );
    if (fatal) throw new Error(`MP4 bị lỗi hoặc dữ liệu hỏng: ${fatal}`);
    return true;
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
    const blob = new Blob(chunks, { type: contentType });
    chunks.length = 0;
    return URL.createObjectURL(blob);
  }

  async function fetchWorkerBlobUrl(signal) {
    const response = await fetch(`${FFMPEG_MODULE_BASE}/worker.js`, { signal, mode: 'cors' });
    if (!response.ok) throw new Error(`Không tải được worker FFmpeg (${response.status}).`);
    const source = await response.text();
    return URL.createObjectURL(new Blob([rewriteWorkerModuleImports(source)], { type: 'text/javascript' }));
  }

  async function convertWebmToMp4(blob, options = {}) {
    const { signal, onProgress, ...transcodeOptions } = options;
    if (!(blob instanceof Blob) || !blob.size) throw new TypeError('Cần tệp WebM hợp lệ để chuyển sang MP4.');
    if (signal?.aborted) throw new Error('Đã hủy chuyển mã MP4.');
    const settings = normalizeTranscodeOptions(transcodeOptions);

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
      if (typeof message === 'string') {
        logs.push(message);
        if (logs.length > 200) logs.shift();
      }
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
      let inputBlob = blob;
      let inputData = new Uint8Array(await inputBlob.arrayBuffer());
      inputBlob = null;
      blob = null;
      await ffmpeg.writeFile('input.webm', inputData);
      inputData = null;
      onProgress?.({ stage: 'encoding', progress: 0 });
      const exitCode = await ffmpeg.exec(transcodeArguments('input.webm', 'output.mp4', settings), 60 * 60 * 1000);
      if (exitCode !== 0) {
        const detail = logs.slice(-8).join(' ').trim();
        throw new Error(`FFmpeg dừng với mã lỗi ${exitCode}.${detail ? ` ${detail}` : ''}`);
      }
      await ffmpeg.deleteFile('input.webm');
      onProgress?.({ stage: 'validating', progress: null });
      logs.length = 0;
      await ffmpeg.exec(['-hide_banner', '-i', 'output.mp4']);
      const metadataLogs = logs.slice();
      onProgress?.({ stage: 'integrity', progress: null });
      logs.length = 0;
      const integrityExit = await ffmpeg.exec(integrityArguments('output.mp4'), 60 * 60 * 1000);
      validateIntegrityExit(integrityExit, logs);
      let data = await ffmpeg.readFile('output.mp4');
      if (!(data instanceof Uint8Array) || !data.length) throw new Error('FFmpeg không tạo được dữ liệu MP4.');
      const metadata = validateMp4Metadata(parseMp4Metadata(metadataLogs, data), settings);
      const outputBlob = new Blob([data], { type: 'video/mp4' });
      data = null;
      await Promise.allSettled([ffmpeg.deleteFile('output.mp4')]);
      return { blob: outputBlob, metadata };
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

  return Object.freeze({
    transcodeArguments,
    normalizeTranscodeOptions,
    parseMp4Metadata,
    validateMp4Metadata,
    hasFastStart,
    integrityArguments,
    validateIntegrityExit,
    rewriteWorkerModuleImports,
    convertWebmToMp4
  });
}));
