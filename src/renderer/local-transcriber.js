(function (root, factory) {
  const localTranscriber = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = localTranscriber;
  } else {
    root.VideoStudioLocalTranscriber = localTranscriber;
  }
}(globalThis, function () {
  const TRANSFORMERS_MODULE_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2';
  const MODEL_ID = 'Xenova/whisper-tiny';
  const TARGET_SAMPLE_RATE = 16_000;
  const MAX_AUDIO_SECONDS = 15 * 60;

  function toMono16k(channels, sourceRate) {
    if (!Array.isArray(channels) || channels.length === 0 || !Number.isFinite(sourceRate) || sourceRate <= 0) {
      throw new TypeError('Audio samples and a valid sample rate are required.');
    }
    const frameCount = Math.max(...channels.map((channel) => channel?.length || 0));
    if (!frameCount) return new Float32Array();
    const targetCount = Math.ceil(frameCount * TARGET_SAMPLE_RATE / sourceRate);
    const mono = new Float32Array(targetCount);
    for (let targetIndex = 0; targetIndex < targetCount; targetIndex++) {
      const sourceIndex = targetIndex * sourceRate / TARGET_SAMPLE_RATE;
      const lower = Math.floor(sourceIndex);
      const fraction = sourceIndex - lower;
      let sum = 0;
      let count = 0;
      for (const channel of channels) {
        if (!channel?.length) continue;
        const first = channel[Math.min(lower, channel.length - 1)];
        const second = channel[Math.min(lower + 1, channel.length - 1)];
        sum += first + (second - first) * fraction;
        count++;
      }
      mono[targetIndex] = count ? sum / count : 0;
    }
    return mono;
  }

  function normalizeSegments(result, duration) {
    const segments = Array.isArray(result?.chunks) ? result.chunks : [];
    return segments.map((segment) => {
      const timestamp = segment.timestamp || [];
      const start = Math.max(0, Number(timestamp[0]) || 0);
      const end = Math.min(duration, Number(timestamp[1]) || start + 2);
      return { start, end: Math.max(start + 0.1, end), text: String(segment.text || '').trim() };
    }).filter((segment) => segment.text && segment.end > segment.start);
  }

  function transcriberWorkerSource() {
    return `
      import { pipeline } from '${TRANSFORMERS_MODULE_URL}';
      let transcriber;
      self.onmessage = async ({ data }) => {
        if (data.type !== 'transcribe') return;
        try {
          if (!transcriber) {
            transcriber = await pipeline('automatic-speech-recognition', '${MODEL_ID}', {
              device: 'wasm',
              dtype: 'q8',
              progress_callback: (item) => self.postMessage({
                type: 'progress',
                status: String(item.status || ''),
                progress: Number.isFinite(item.progress) ? item.progress : null,
                file: String(item.file || '')
              })
            });
          }
          const audio = new Float32Array(data.samples);
          const result = await transcriber(audio, {
            sampling_rate: ${TARGET_SAMPLE_RATE},
            return_timestamps: true,
            chunk_length_s: 30,
            stride_length_s: 5,
            task: 'transcribe',
            ...(data.language && data.language !== 'auto' ? { language: data.language } : {})
          });
          self.postMessage({ type: 'complete', result });
        } catch (error) {
          self.postMessage({ type: 'error', message: error?.message || 'Whisper không thể chép lời tệp âm thanh.' });
        }
      };
    `;
  }

  async function decodeAudioFile(file) {
    if (typeof AudioContext === 'undefined') throw new Error('Trình duyệt này không hỗ trợ giải mã âm thanh.');
    const context = new AudioContext();
    try {
      const audioBuffer = await context.decodeAudioData(await file.arrayBuffer());
      if (!audioBuffer.length || audioBuffer.duration > MAX_AUDIO_SECONDS) {
        throw new Error('Phụ đề tự động hỗ trợ tệp âm thanh tối đa 15 phút.');
      }
      const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) =>
        audioBuffer.getChannelData(index));
      return { samples: toMono16k(channels, audioBuffer.sampleRate), duration: audioBuffer.duration };
    } finally {
      await context.close();
    }
  }

  async function transcribeFile(file, language = 'auto', { signal, onProgress } = {}) {
    if (!(file instanceof Blob) || !file.size) throw new TypeError('Cần tệp âm thanh hợp lệ để tạo phụ đề.');
    if (signal?.aborted) throw new Error('Đã hủy tạo phụ đề.');
    const { samples, duration } = await decodeAudioFile(file);
    if (signal?.aborted) throw new Error('Đã hủy tạo phụ đề.');
    const workerUrl = URL.createObjectURL(new Blob([transcriberWorkerSource()], { type: 'text/javascript' }));
    const worker = new Worker(workerUrl, { type: 'module' });
    onProgress?.({ stage: 'model', progress: null });
    try {
      return await new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          signal?.removeEventListener('abort', onAbort);
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
        };
        const finish = (callback, value) => {
          if (settled) return;
          settled = true;
          cleanup();
          callback(value);
        };
        const onAbort = () => finish(reject, new Error('Đã hủy tạo phụ đề.'));
        signal?.addEventListener('abort', onAbort, { once: true });
        worker.onerror = (event) => finish(reject, new Error(event.message || 'Không thể khởi động mô hình Whisper cục bộ.'));
        worker.onmessage = ({ data }) => {
          if (data.type === 'progress') {
            onProgress?.({ stage: data.status || 'model', progress: data.progress, file: data.file });
          } else if (data.type === 'error') {
            finish(reject, new Error(data.message));
          } else if (data.type === 'complete') {
            finish(resolve, normalizeSegments(data.result, duration));
          }
        };
        worker.postMessage({ type: 'transcribe', samples: samples.buffer, language }, [samples.buffer]);
      });
    } catch (error) {
      if (signal?.aborted) throw new Error('Đã hủy tạo phụ đề.');
      throw error;
    }
  }

  return Object.freeze({ TARGET_SAMPLE_RATE, MAX_AUDIO_SECONDS, toMono16k, normalizeSegments, transcribeFile });
}));
