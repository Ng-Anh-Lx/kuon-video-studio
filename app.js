(() => {
  'use strict';

  const sceneManager = window.VideoStudioSceneManager;
  if (!sceneManager) throw new Error('Không tải được mô-đun quản lý cảnh.');
  const exportQuality = window.VideoStudioExportQuality;
  if (!exportQuality) throw new Error('Không tải được mô-đun theo dõi chất lượng xuất.');
  const mediaCrop = window.VideoStudioMediaCrop;
  if (!mediaCrop) throw new Error('Không tải được mô-đun căn chỉnh media.');
  const videoTrim = window.VideoStudioVideoTrim;
  if (!videoTrim) throw new Error('Không tải được mô-đun cắt video.');
  const textLayout = window.VideoStudioTextLayout;
  if (!textLayout) throw new Error('Không tải được mô-đun bố cục chữ.');
  const transitions = window.VideoStudioTransitions;
  if (!transitions) throw new Error('Không tải được mô-đun hiệu ứng chuyển cảnh.');
  const audioMixer = window.VideoStudioAudioMixer;
  if (!audioMixer) throw new Error('Không tải được mô-đun trộn âm thanh.');
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    library: $('#library'), editor: $('#editor'), templateGrid: $('#template-grid'),
    back: $('#back-to-library'), editorTitle: $('#editor-title'), sceneList: $('#scene-list'),
    sceneCount: $('#scene-count'), addScene: $('#add-scene'), deleteScene: $('#delete-scene'),
    undo: $('#undo-action'), redo: $('#redo-action'), duplicateScene: $('#duplicate-scene'),
    title: $('#scene-title'), caption: $('#scene-caption'), duration: $('#scene-duration'),
    durationOutput: $('#duration-output'), durationTotal: $('#duration-total'),
    transitionType: $('#scene-transition-type'), transitionDirection: $('#scene-transition-direction'),
    transitionDirectionField: $('#transition-direction-field'), transitionDuration: $('#scene-transition-duration'),
    transitionDurationOutput: $('#scene-transition-duration-output'), transitionEasing: $('#scene-transition-easing'),
    transitionIntensity: $('#scene-transition-intensity'), transitionIntensityOutput: $('#scene-transition-intensity-output'),
    sceneAudioControls: $('#scene-audio-controls'), sceneAudioGain: $('#scene-audio-gain'),
    sceneAudioGainOutput: $('#scene-audio-gain-output'),
    previewFrame: $('#preview-frame'), previewArt: $('#preview-art'), previewCanvas: $('#preview-canvas'), mediaLayer: $('#media-layer'),
    videoTrimControls: $('#video-trim-controls'), videoTrimStart: $('#video-trim-start'), videoTrimEnd: $('#video-trim-end'),
    previewTitle: $('#preview-title'), previewCaption: $('#preview-caption'),
    previewKicker: $('#preview-kicker'), previewLabel: $('#preview-scene-label'),
    previewCounter: $('#preview-counter'), format: $('#format-select'),
    mediaInput: $('#media-input'), mediaStatus: $('#media-status'), removeMedia: $('#remove-media'),
    mediaCropControls: $('#media-crop-controls'), mediaPositionX: $('#media-position-x'),
    mediaPositionXOutput: $('#media-position-x-output'), mediaPositionY: $('#media-position-y'),
    mediaPositionYOutput: $('#media-position-y-output'), mediaScale: $('#media-scale'),
    mediaScaleOutput: $('#media-scale-output'),
    audioInput: $('#audio-input'), audioName: $('#audio-name'), clearAudio: $('#clear-audio'),
    audioMixerSettings: $('#audio-mixer-settings'), musicGain: $('#music-gain'), musicGainOutput: $('#music-gain-output'),
    masterGain: $('#master-gain'), masterGainOutput: $('#master-gain-output'),
    musicFadeIn: $('#music-fade-in'), musicFadeInOutput: $('#music-fade-in-output'),
    musicFadeOut: $('#music-fade-out'), musicFadeOutOutput: $('#music-fade-out-output'),
    musicStart: $('#music-start'), musicEnd: $('#music-end'),
    musicDucking: $('#music-ducking'), musicDuckingOutput: $('#music-ducking-output'),
    soundToggle: $('#sound-toggle'), play: $('#play-button'), progress: $('#preview-progress'),
    currentTime: $('#current-time'), totalTime: $('#total-time'), exportButtons: [$('#export-top'), $('#export-main')],
    exportHint: $('#export-hint'), exportResolution: $('#export-resolution'), exportFps: $('#export-fps'),
    exportBitrate: $('#export-bitrate'), cancelExport: $('#cancel-export'),
    exportQualityWarning: $('#export-quality-warning'),
    status: $('#status-message'), saveLabel: $('#save-label'), editState: $('#edit-state'),
    saveCloud: $('#save-cloud-project'), projectList: $('#project-list'), cloudProjectLink: $('#cloud-project-link')
  };

  const BUILT_IN_TEMPLATES = [
    { id: 'birthday', category: 'studio', name: 'Birthday Edit', tag: 'MẪU 01 · 9:16', description: 'Một lời chúc, vài khoảnh khắc đáng nhớ.', visual: 'visual-birthday', art: 'art-1', scenes: [
      ['A LITTLE CELEBRATION', 'Ngày đặc biệt\ncủa bạn', 'Bắt đầu bằng một khoảnh khắc thật đẹp.', 3],
      ['MAKE A WISH', 'Ước điều\nbạn muốn', 'Điều tuyệt vời đang ở phía trước.', 3],
      ['HERE’S TO YOU', 'Happy Birthday', 'Chúc bạn một tuổi mới thật rực rỡ.', 4]
    ] },
    { id: 'travel', category: 'studio', name: 'Travel Diary', tag: 'MẪU 02 · 9:16', description: 'Gom chuyến đi thành một đoạn phim.', visual: 'visual-travel', art: 'art-2', scenes: [
      ['POSTCARD FROM', 'Một nơi\nđể nhớ', 'Chuyến đi bắt đầu từ đây.', 3],
      ['SLOW MOMENTS', 'Đi thật xa', 'Và giữ lại những điều nhỏ bé.', 4],
      ['UNTIL NEXT TIME', 'Hẹn gặp lại', 'Một hành trình, thật nhiều kỷ niệm.', 3]
    ] },
    { id: 'memory', category: 'studio', name: 'Memory Recap', tag: 'MẪU 03 · 1:1', description: 'Những tấm hình thành một câu chuyện.', visual: 'visual-memory', art: 'art-3', scenes: [
      ['LITTLE MOMENTS', 'Có những ngày\nmuốn nhớ mãi', 'Một nụ cười cũng đủ làm nên kỷ niệm.', 3],
      ['TOGETHER', 'Ở bên nhau', 'Thời gian trôi, khoảnh khắc còn lại.', 4],
      ['THE GOOD TIMES', 'Điều đẹp đẽ\nluôn ở đây', 'Lưu lại để một ngày cùng xem.', 3]
    ] },
    { id: 'lien-quan', category: 'game', name: 'Liên Quân Highlight', tag: 'LIÊN QUÂN · 9:16', description: 'Intro neon, khoe tướng và highlight combat.', visual: 'visual-lienquan', art: 'art-game', scenes: [
      ['NEON ARENA · INTRO', 'TÊN / TAG\nCỦA BẠN', 'Thay bằng tên game hoặc câu intro ngắn.', 3],
      ['HERO SHOWCASE', 'CHỌN TƯỚNG\nYÊU THÍCH', 'Thay cảnh này bằng video giới thiệu tướng.', 4],
      ['COMBAT HIGHLIGHT', 'PENTA KILL?\nĐẾN LƯỢT BẠN', 'Thay bằng video combat hoặc pha xử lý.', 4],
      ['END CARD · GG', 'GG WP', 'Tên người chơi · Tướng yêu thích · Mùa giải', 3]
    ] }
  ];
  const TEMPLATE_CACHE_KEY = 'kuon-video-templates-v1';
  const normalizeScene = (scene) => Array.isArray(scene)
    ? [String(scene[0] || ''), String(scene[1] || ''), String(scene[2] || ''), Number(scene[3]) || 3]
    : [String(scene?.kicker || ''), String(scene?.title || ''), String(scene?.caption || ''), Number(scene?.duration) || 3];
  const normalizeTemplate = (template) => ({
    id: String(template?.id || ''), name: String(template?.name || 'Khuôn video'),
    tag: String(template?.tag || ''), description: String(template?.description || ''),
    category: template?.category === 'game' ? 'game' : 'studio',
    visual: /^[a-z0-9-]+$/i.test(template?.visual || '') ? template.visual : 'visual-birthday',
    art: /^[a-z0-9-]+$/i.test(template?.art || '') ? template.art : 'art-1',
    scenes: Array.isArray(template?.scenes) ? template.scenes.slice(0, 12).map(normalizeScene) : []
  });
  const templateSnapshot = (template) => normalizeTemplate(template);
  function readTemplateCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(TEMPLATE_CACHE_KEY) || 'null');
      return Array.isArray(cached) ? cached.map(normalizeTemplate).filter((item) => item.id && item.scenes.length) : null;
    } catch { return null; }
  }
  function writeTemplateCache(items) {
    try { localStorage.setItem(TEMPLATE_CACHE_KEY, JSON.stringify(items.map(templateSnapshot))); } catch { /* cache is optional */ }
  }
  let templates = readTemplateCache() || BUILT_IN_TEMPLATES.map(normalizeTemplate);

  let project = null;
  let activeSceneId = null;
  let audioFile = null;
  let audioPendingUpload = false;
  let audioUrl = '';
  let previewAudio = null;
  let previewAudioEnabled = false;
  let previewAudioContext = null;
  let previewMusicElement = null;
  let previewMusicSource = null;
  let previewMusicGain = null;
  const previewMusicAudioNodes = new WeakMap();
  let activePreviewVideo = null;
  let activePreviewVideoSource = null;
  let activePreviewVideoGain = null;
  const previewVideoAudioNodes = new WeakMap();
  let previewTransitionSurface = null;
  let previewOutgoingFrame = null;
  let lastRenderedPreviewSceneId = null;
  const PROJECT_KEY = 'kuon-video-project-v1';
  const LOCAL_MEDIA_DB = 'kuon-video-studio-media';
  const LOCAL_MEDIA_STORE = 'media';
  let cloudClient = null;
  let supabaseConfig = null;
  let currentUser = null;
  let cloudProjectId = null;
  let cloudSaveTimer = 0;
  let cloudSaveInProgress = false;
  let cloudSaveQueued = false;
  const cloudRevisionCache = new Map();
  let mediaUrls = new Map();
  let textMeasurementContext = null;
  let playing = false;
  let playStarted = 0;
  let raf = 0;
  let previewRaf = 0;
  let previewSceneStartedAt = 0;
  let previewElapsed = 0;
  let sceneTimer = 0;
  let exportBusy = false;
  let exportAbortController = null;
  let exportCancellationMessage = '';
  let exportCancellationIsError = false;
  const HISTORY_LIMIT = 50;
  const undoStack = [];
  const redoStack = [];
  const ownedMediaUrls = new Set();
  let historyGroup = null;

  const uid = () => `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const formatTime = (seconds) => {
    const safe = Math.max(0, Math.floor(seconds || 0));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  };
  const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
  const MAX_PROJECT_MEDIA_BYTES = 500 * 1024 * 1024;
  const MAX_CLOUD_REVISIONS = 10;
  const MAX_MEDIA_PIXELS = 50_000_000;
  const MAX_PREPARED_IMAGE_EDGE = 1280;
  const DEFAULT_MUSIC_VOLUME = 1;
  const DEFAULT_VIDEO_VOLUME = 0.8;
  const MEDIA_OVERLAY_OPACITY = 0.66;
  let localMediaDbPromise = null;
  let localMediaError = '';
  let localAudioSaved = false;
  let localAudioKey = '';
  const MEDIA_TYPES = {
    image: {
      jpg: ['image/jpeg'], jpeg: ['image/jpeg'], png: ['image/png'], webp: ['image/webp'], gif: ['image/gif']
    },
    video: {
      mp4: ['video/mp4'], webm: ['video/webm'], mov: ['video/quicktime', 'video/mp4']
    },
    audio: {
      mp3: ['audio/mpeg'], m4a: ['audio/mp4', 'audio/x-m4a'], wav: ['audio/wav', 'audio/x-wav'],
      ogg: ['audio/ogg', 'application/ogg'], webm: ['audio/webm']
    }
  };
  const activeScene = () => project?.scenes.find((scene) => scene.id === activeSceneId) || null;
  const totalDuration = () => project?.scenes.reduce((sum, scene) => sum + Number(scene.duration), 0) || 0;
  const normalizeVolume = (value, fallback) => {
    if (value === null || value === undefined || value === '') return fallback;
    const volume = Number(value);
    return Number.isFinite(volume) ? Math.min(2, Math.max(0, volume)) : fallback;
  };
  function outputDimensions(format, resolution = 720) {
    const high = Number(resolution) === 1080;
    if (format === 'landscape') return high ? [1920, 1080] : [1280, 720];
    if (format === 'square') return high ? [1080, 1080] : [900, 900];
    return high ? [1080, 1920] : [720, 1280];
  }
  function updateOutputQualityWarning() {
    if (!project || !elements.exportQualityWarning) return;
    const resolution = Number(elements.exportResolution.value) === 1080 ? 1080 : 720;
    const [outputWidth, outputHeight] = outputDimensions(project.format, resolution);
    const lowResolution = exportQuality.findLowResolutionScenes(project.scenes, outputWidth, outputHeight);
    if (!lowResolution.length) {
      elements.exportQualityWarning.hidden = true;
      elements.exportQualityWarning.textContent = '';
      return;
    }

    const sources = lowResolution.slice(0, 3).map(({ index, width, height }) =>
      `Cảnh ${index + 1} (${width}×${height})`);
    if (lowResolution.length > sources.length) sources.push(`và ${lowResolution.length - sources.length} cảnh khác`);
    const [lowerWidth, lowerHeight] = outputDimensions(project.format, 720);
    const allFit720 = lowResolution.every(({ scene, width, height }) =>
      exportQuality.coverScale(width, height, lowerWidth, lowerHeight, scene.mediaScale) <= 1.01);
    const recommendation = resolution === 1080
      ? allFit720
        ? 'Nên chọn 720p để tránh phóng lớn nguồn.'
        : 'Chọn 720p có thể giảm phóng lớn; dùng nguồn lớn hơn để đạt độ nét tốt hơn.'
      : 'Nguồn vẫn thấp hơn đầu ra 720p; hãy dùng media có độ phân giải cao hơn.';
    elements.exportQualityWarning.textContent =
      `${sources.join(', ')} thấp hơn đầu ra ${outputWidth}×${outputHeight}, hình có thể kém nét. ${recommendation}`;
    elements.exportQualityWarning.hidden = false;
  }
  function updateExportEstimate() {
    if (!project || exportBusy) return;
    const bitrate = Number(elements.exportBitrate.value);
    const fps = Number(elements.exportFps.value);
    const resolution = Number(elements.exportResolution.value) === 1080 ? 1080 : 720;
    const [width, height] = outputDimensions(project.format, resolution);
    const duration = totalDuration();
    const estimatedBytes = exportQuality.estimateOutputBytes(bitrate, duration);
    const estimateMb = estimatedBytes / 1_000_000;
    const warnings = [];
    if (exportQuality.isHighExportLoad(width, height, fps, bitrate)) {
      warnings.push('Cấu hình này khá nặng; giảm độ phân giải, FPS hoặc bitrate nếu máy bị chậm.');
    }
    if (exportQuality.shouldWarnAboutOutputMemory(estimatedBytes)) {
      warnings.push('Tệp dự kiến lớn; trình duyệt giữ các phần video trong bộ nhớ cho tới khi xuất xong.');
    }
    elements.exportHint.textContent =
      `Ước tính phần video khoảng ${estimateMb.toFixed(1)} MB cho ${duration.toFixed(1)} giây (chưa gồm âm thanh/container). ${warnings.join(' ')}`.trim();
  }
  const setStatus = (message, error = false) => {
    elements.status.textContent = message;
    elements.status.classList.toggle('error', error);
  };
  const toggleExport = (enabled) => elements.exportButtons.forEach((button) => { button.disabled = !enabled || exportBusy; });

  function openLocalMediaDb() {
    if (!window.indexedDB) return Promise.reject(new Error('Trình duyệt này không hỗ trợ IndexedDB.'));
    if (!localMediaDbPromise) {
      localMediaDbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(LOCAL_MEDIA_DB, 1);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains(LOCAL_MEDIA_STORE)) {
            request.result.createObjectStore(LOCAL_MEDIA_STORE, { keyPath: 'key' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Không thể mở IndexedDB.'));
      });
    }
    return localMediaDbPromise;
  }

  async function storeLocalMedia(key, file) {
    const database = await openLocalMediaDb();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_MEDIA_STORE, 'readwrite');
      transaction.objectStore(LOCAL_MEDIA_STORE).put({
        key, blob: file, fileName: file.name, type: file.type || '', updatedAt: Date.now()
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Không thể lưu media trong IndexedDB.'));
      transaction.onabort = () => reject(transaction.error || new Error('Đã hủy lưu media trong IndexedDB.'));
    });
  }

  async function readLocalMedia(key) {
    const database = await openLocalMediaDb();
    return new Promise((resolve, reject) => {
      const request = database.transaction(LOCAL_MEDIA_STORE, 'readonly').objectStore(LOCAL_MEDIA_STORE).get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Không thể đọc media từ IndexedDB.'));
    });
  }

  async function removeLocalMedia(key) {
    const database = await openLocalMediaDb();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_MEDIA_STORE, 'readwrite');
      transaction.objectStore(LOCAL_MEDIA_STORE).delete(key);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Không thể xóa media khỏi IndexedDB.'));
      transaction.onabort = () => reject(transaction.error || new Error('Đã hủy xóa media khỏi IndexedDB.'));
    });
  }

  async function pruneLocalMedia(keepKeys) {
    const database = await openLocalMediaDb();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(LOCAL_MEDIA_STORE, 'readwrite');
      const store = transaction.objectStore(LOCAL_MEDIA_STORE);
      const request = store.getAll();
      request.onsuccess = () => request.result.forEach((item) => {
        if (!keepKeys.has(item.key)) store.delete(item.key);
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('Không thể dọn media cũ trong IndexedDB.'));
      transaction.onabort = () => reject(transaction.error || new Error('Đã hủy dọn media cũ trong IndexedDB.'));
    });
  }

  function hasMediaSignature(kind, extension, bytes) {
    const asciiAt = (offset, text) => [...text].every((char, index) => bytes[offset + index] === char.charCodeAt(0));
    if (kind === 'image') {
      if (extension === 'jpg' || extension === 'jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (extension === 'png') return bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
      if (extension === 'webp') return asciiAt(0, 'RIFF') && asciiAt(8, 'WEBP');
      if (extension === 'gif') return asciiAt(0, 'GIF87a') || asciiAt(0, 'GIF89a');
      return false;
    }
    if (kind === 'video') {
      if (extension === 'webm') return bytes.length >= 4 && [0x1a, 0x45, 0xdf, 0xa3].every((byte, index) => bytes[index] === byte);
      return (extension === 'mp4' || extension === 'mov') && asciiAt(4, 'ftyp');
    }
    if (kind === 'audio') {
      if (extension === 'mp3') return asciiAt(0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
      if (extension === 'wav') return asciiAt(0, 'RIFF') && asciiAt(8, 'WAVE');
      if (extension === 'ogg') return asciiAt(0, 'OggS');
      if (extension === 'webm') return bytes.length >= 4 && [0x1a, 0x45, 0xdf, 0xa3].every((byte, index) => bytes[index] === byte);
      return extension === 'm4a' && asciiAt(4, 'ftyp');
    }
    return false;
  }

  async function inspectMediaFile(file, kind) {
    if (!file || file.size <= 0) throw new Error('Tệp trống hoặc không đọc được.');
    if (file.size > MAX_MEDIA_BYTES) throw new Error('Tệp vượt quá giới hạn 100 MB.');
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedTypes = MEDIA_TYPES[kind]?.[extension];
    if (!allowedTypes) throw new Error('Định dạng tệp này chưa được hỗ trợ.');
    const mimeType = (file.type || '').toLowerCase();
    if (mimeType && mimeType !== 'application/octet-stream' && !allowedTypes.includes(mimeType)) {
      throw new Error('Phần mở rộng và loại MIME của tệp không khớp.');
    }
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!hasMediaSignature(kind, extension, header)) throw new Error('Nội dung tệp không khớp với định dạng được chọn.');

    const url = URL.createObjectURL(file);
    const media = kind === 'image' ? new Image() : document.createElement(kind);
    try {
      if (kind !== 'image') {
        media.preload = 'metadata';
        media.muted = true;
        media.playsInline = true;
      }
      await new Promise((resolve, reject) => {
        const eventName = kind === 'image' ? 'load' : 'loadedmetadata';
        const timer = setTimeout(() => finish(reject, new Error('Không đọc được metadata của tệp.')), 15_000);
        const finish = (callback, value) => {
          clearTimeout(timer);
          media.onload = null;
          media.onloadedmetadata = null;
          media.onerror = null;
          callback(value);
        };
        media[`on${eventName}`] = () => finish(resolve);
        media.onerror = () => finish(reject, new Error('Tệp bị lỗi hoặc trình duyệt không hỗ trợ codec này.'));
        media.src = url;
        if (kind !== 'image') media.load();
      });
      const width = kind === 'image' ? media.naturalWidth : media.videoWidth;
      const height = kind === 'image' ? media.naturalHeight : media.videoHeight;
      if (kind !== 'audio' && (!width || !height || width * height > MAX_MEDIA_PIXELS)) {
        throw new Error('Kích thước hình/video không hợp lệ hoặc quá lớn để xử lý an toàn.');
      }
      if (kind !== 'image' && (!Number.isFinite(media.duration) || media.duration <= 0)) {
        throw new Error('Tệp không có thời lượng metadata hợp lệ.');
      }
      return { width, height, duration: kind === 'image' ? null : media.duration };
    } finally {
      if (kind !== 'image') {
        media.pause();
        media.removeAttribute('src');
        media.load();
      }
      URL.revokeObjectURL(url);
    }
  }

  function captureEditorState() {
    if (!project) return null;
    return {
      project: {
        ...project,
        audioSettings: { ...project.audioSettings },
        scenes: project.scenes.map((scene) => ({
          ...scene,
          transition: transitions.normalizeTransition(scene.transition)
        }))
      },
      activeSceneId,
      mediaUrls: new Map(mediaUrls)
    };
  }

  function updateHistoryButtons() {
    elements.undo.disabled = !project || undoStack.length === 0;
    elements.redo.disabled = !project || redoStack.length === 0;
    elements.duplicateScene.disabled = !project || project.scenes.length >= 12;
    elements.addScene.disabled = !project || project.scenes.length >= 12;
    elements.deleteScene.disabled = !project || project.scenes.length <= 1;
  }

  function pruneMediaUrls() {
    const retained = new Set(mediaUrls.values());
    [...undoStack, ...redoStack].forEach((state) => state.mediaUrls.forEach((url) => retained.add(url)));
    for (const url of ownedMediaUrls) {
      if (!retained.has(url)) {
        URL.revokeObjectURL(url);
        ownedMediaUrls.delete(url);
      }
    }
  }

  function recordUndo(group = '') {
    if (!project) return;
    const now = Date.now();
    if (group && historyGroup?.key === group && now - historyGroup.time < 800) {
      historyGroup.time = now;
      redoStack.length = 0;
      updateHistoryButtons();
      return;
    }
    const state = captureEditorState();
    if (state) undoStack.push(state);
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    historyGroup = group ? { key: group, time: now } : null;
    pruneMediaUrls();
    updateHistoryButtons();
  }

  function restoreEditorState(state) {
    if (!state) return;
    project = {
      ...state.project,
      audioSettings: { ...state.project.audioSettings },
      scenes: state.project.scenes.map((scene) => ({
        ...scene,
        transition: transitions.normalizeTransition(scene.transition)
      }))
    };
    activeSceneId = state.activeSceneId;
    mediaUrls = new Map(state.mediaUrls);
    stopPlayback();
    if (exportBusy) {
      setStatus('Hãy hủy hoặc chờ xuất video xong trước khi mở dự án khác.', true);
      return false;
    }
    renderAll();
    pruneMediaUrls();
    updateHistoryButtons();
  }

  function undoEdit() {
    if (!undoStack.length || !project || exportBusy) return;
    redoStack.push(captureEditorState());
    historyGroup = null;
    restoreEditorState(undoStack.pop());
    elements.editState.textContent = 'Đã hoàn tác';
    setStatus('Đã hoàn tác thay đổi gần nhất.');
  }

  function redoEdit() {
    if (!redoStack.length || !project || exportBusy) return;
    undoStack.push(captureEditorState());
    historyGroup = null;
    restoreEditorState(redoStack.pop());
    elements.editState.textContent = 'Đã làm lại';
    setStatus('Đã làm lại thay đổi.');
  }

  async function loadPublishedTemplates() {
    const config = window.VIDEO_STUDIO_SUPABASE;
    if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
      setStatus('Đang dùng thư viện đã lưu trên thiết bị.');
      return;
    }
    supabaseConfig = config;
    try {
      cloudClient = window.VIDEO_STUDIO_SUPABASE_CLIENT || window.supabase.createClient(config.url, config.publishableKey);
      window.VIDEO_STUDIO_SUPABASE_CLIENT = cloudClient;
    } catch (error) {
      console.warn('Không khởi tạo được Supabase.', error.message);
      setStatus('Không kết nối được thư viện trực tuyến. Đang dùng bản trên thiết bị.');
      return;
    }
    try {
      const { data: sessionData } = await cloudClient.auth.getSession();
      currentUser = sessionData?.session?.user || null;
      if (currentUser) {
        elements.cloudProjectLink.textContent = currentUser.email || 'Tài khoản đã đăng nhập';
        elements.cloudProjectLink.href = 'account.html';
        await loadCloudProjects();
      }
    } catch (error) {
      console.warn('Không kiểm tra được phiên Supabase.', error.message);
    }
    let data;
    try {
      const result = await cloudClient
        .from('templates')
        .select('id, name, tag, description, category, visual, art, scenes')
        .eq('is_published', true)
        .order('created_at', { ascending: true });
      if (result.error) throw result.error;
      data = result.data;
    } catch (error) {
      console.warn('Không tải được khuôn từ Supabase.', error.message);
      setStatus('Không kết nối được thư viện trực tuyến. Đang dùng bản đã lưu trên thiết bị.');
      return;
    }
    templates = (data || []).map(normalizeTemplate).filter((template) => template.id && template.scenes.length);
    writeTemplateCache(templates);
    renderTemplateCards();
    setStatus(templates.length ? 'Thư viện khuôn đã được đồng bộ.' : 'Chưa có khuôn nào được xuất bản.');
  }

  async function uploadStorageFile(path, file, index, total) {
    const { data: sessionData, error: sessionError } = await cloudClient.auth.getSession();
    if (sessionError) throw sessionError;
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken || !supabaseConfig?.url || !supabaseConfig?.publishableKey) {
      throw new Error('Phiên đăng nhập Supabase đã hết hạn. Hãy đăng nhập lại rồi thử lưu.');
    }
    const encodedPath = path.split('/').map((part) => encodeURIComponent(part)).join('/');
    const endpoint = `${supabaseConfig.url.replace(/\/$/, '')}/storage/v1/object/project-media/${encodedPath}`;
    await new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('POST', endpoint);
      request.setRequestHeader('apikey', supabaseConfig.publishableKey);
      request.setRequestHeader('Authorization', `Bearer ${accessToken}`);
      request.setRequestHeader('x-upsert', 'true');
      request.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      request.upload.onprogress = (event) => {
        if (!event.lengthComputable) return;
        const percent = Math.floor(event.loaded / event.total * 100);
        setStatus(`Đang tải tệp ${index}/${total}: ${file.name} (${percent}%).`);
      };
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) {
          resolve();
          return;
        }
        let message = request.responseText || `HTTP ${request.status}`;
        try {
          const response = JSON.parse(request.responseText);
          message = response.message || response.error || message;
        } catch { /* retain the response text */ }
        reject(new Error(`Không tải được ${file.name}: ${message}`));
      };
      request.onerror = () => reject(new Error(`Mất kết nối khi tải ${file.name} lên Supabase.`));
      request.onabort = () => reject(new Error(`Đã hủy tải ${file.name} lên Supabase.`));
      request.send(file);
    });
  }

  function getCloudMediaPaths(record) {
    const paths = new Set();
    if (record?.audio_path) paths.add(record.audio_path);
    (Array.isArray(record?.scenes) ? record.scenes : []).forEach((scene) => {
      if (scene.mediaPath) paths.add(scene.mediaPath);
    });
    return paths;
  }

  function projectRecordSnapshot(record) {
    return {
      name: record.name,
      template_id: record.template_id,
      template_snapshot: record.template_snapshot || null,
      format: record.format,
      scenes: record.scenes || [],
      audio_path: record.audio_path || null,
      audio_size_bytes: Number(record.audio_size_bytes) || 0,
      audio_settings: audioMixer.normalizeAudioSettings(record.audio_settings),
      music_volume: normalizeVolume(record.music_volume, DEFAULT_MUSIC_VOLUME),
      video_volume: normalizeVolume(record.video_volume, DEFAULT_VIDEO_VOLUME)
    };
  }

  function isMissingProjectRevisionsTable(error) {
    const message = error?.message || '';
    return /could not find the table .*project_revisions.*schema cache|relation .*project_revisions.*does not exist|project_revisions.*does not exist/i.test(message);
  }

  async function uploadProjectMedia(projectId, previous, previousRevisions = []) {
    if (!cloudClient || !currentUser) return [];
    const uploads = [];
    project.scenes.forEach((scene) => {
      if (!scene.pendingFile) return;
      const extension = scene.pendingFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
      const path = `${currentUser.id}/${projectId}/${scene.id}-${crypto.randomUUID()}.${extension}`;
      uploads.push({ file: scene.pendingFile, path, apply: () => { scene.mediaPath = path; scene.mediaSizeBytes = scene.pendingFile.size; } });
    });
    if (audioPendingUpload && audioFile) {
      const extension = audioFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'audio';
      const path = `${currentUser.id}/${projectId}/audio-${crypto.randomUUID()}.${extension}`;
      uploads.push({ file: audioFile, path, apply: () => { project.audioPath = path; project.audioSizeBytes = audioFile.size; } });
    }
    const storedMedia = new Map();
    const addRecordSizes = (record) => {
      if (!record) return;
      if (record.audio_path) storedMedia.set(record.audio_path, Number(record.audio_size_bytes) || MAX_MEDIA_BYTES);
      (Array.isArray(record.scenes) ? record.scenes : []).forEach((scene) => {
        if (scene.mediaPath) storedMedia.set(scene.mediaPath, Number(scene.mediaSizeBytes) || MAX_MEDIA_BYTES);
      });
    };
    addRecordSizes(previous);
    previousRevisions.forEach((revision) => addRecordSizes(revision.snapshot));
    const storedBytes = [...storedMedia.values()].reduce((sum, bytes) => sum + bytes, 0);
    const incomingBytes = uploads.reduce((sum, upload) => sum + upload.file.size, 0);
    if (storedBytes + incomingBytes > MAX_PROJECT_MEDIA_BYTES) {
      throw new Error(`Media đang dùng, các phiên bản và tệp mới vượt quá giới hạn ${MAX_PROJECT_MEDIA_BYTES / 1024 / 1024} MB của dự án.`);
    }
    const uploaded = [];
    try {
      for (let index = 0; index < uploads.length; index++) {
        const upload = uploads[index];
        uploaded.push(upload);
        await uploadStorageFile(upload.path, upload.file, index + 1, uploads.length);
        upload.apply();
      }
      return uploaded;
    } catch (error) {
      if (uploaded.length) {
        const { error: cleanupError } = await cloudClient.storage.from('project-media').remove(uploaded.map((item) => item.path));
        if (cleanupError) {
          throw new Error(`${error.message || 'Không thể tải media lên.'} Không thể dọn tệp tải lên dở dang: ${cleanupError.message}`);
        }
      }
      throw error;
    }
  }

  async function saveCloudProject(isAuto = false) {
    if (!project) return;
    if (!currentUser || !cloudClient) {
      if (!isAuto) window.location.assign('account.html');
      return;
    }
    if (cloudSaveInProgress) {
      if (isAuto) cloudSaveQueued = true;
      return;
    }
    cloudSaveInProgress = true;
    elements.saveCloud.disabled = true;
    setStatus(isAuto ? 'Đang tự động lưu dự án lên tài khoản…' : 'Đang lưu dự án lên tài khoản…');
    try {
      cloudProjectId ||= crypto.randomUUID();
      const { data: previous, error: previousError } = await cloudClient
        .from('projects').select('*').eq('id', cloudProjectId).maybeSingle();
      if (previousError) throw previousError;
      const previousPaths = getCloudMediaPaths(previous);
      const { data: previousRevisions, error: revisionsError } = await cloudClient.from('project_revisions')
        .select('snapshot').eq('project_id', cloudProjectId).eq('user_id', currentUser.id)
        .order('created_at', { ascending: false }).limit(MAX_CLOUD_REVISIONS);
      if (revisionsError && !isMissingProjectRevisionsTable(revisionsError)) throw revisionsError;
      const mediaPathsBeforeSave = new Set(previousPaths);
      (previousRevisions || []).forEach((revision) => getCloudMediaPaths(revision.snapshot).forEach((path) => mediaPathsBeforeSave.add(path)));
      const priorSceneMedia = new Map(project.scenes.map((scene) => [scene.id, {
        mediaPath: scene.mediaPath || '',
        mediaSizeBytes: Number(scene.mediaSizeBytes) || 0
      }]));
      const priorAudio = {
        path: project.audioPath || previous?.audio_path || '',
        size: project.audioPath
          ? Number(project.audioSizeBytes) || 0
          : previous?.audio_path ? Number(previous.audio_size_bytes) || MAX_MEDIA_BYTES : Number(project.audioSizeBytes) || 0
      };
      const uploaded = await uploadProjectMedia(cloudProjectId, previous, previousRevisions || []);
      const scenes = project.scenes.map((scene) => {
        const crop = mediaCrop.normalizeCropSettings(scene);
        return {
          id: scene.id, kicker: scene.kicker, title: scene.title, caption: scene.caption, duration: scene.duration,
          fileName: scene.fileName || '', mediaPath: scene.mediaPath || '', mediaSizeBytes: Number(scene.mediaSizeBytes) || 0,
          mediaWidth: Number(scene.mediaWidth) || 0, mediaHeight: Number(scene.mediaHeight) || 0,
          mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
          transition: transitions.normalizeTransition(scene.transition),
          sourceAudioGain: audioMixer.normalizeSceneGain(scene.sourceAudioGain),
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
        };
      });
      const record = {
        id: cloudProjectId,
        user_id: currentUser.id,
        name: project.name,
        template_id: project.templateId,
        template_snapshot: templateSnapshot(project.templateSnapshot),
        format: project.format,
        scenes,
        audio_path: project.audioPath || null,
        audio_size_bytes: Number(project.audioSizeBytes) || 0,
        audio_settings: audioMixer.normalizeAudioSettings(project.audioSettings),
        music_volume: normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME),
        video_volume: normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME)
      };
      const { error } = await cloudClient.from('projects').upsert(record);
      let snapshotSaved = true;
      let audioSettingsSaved = true;
      let saveError = error;
      if (error && /template_snapshot|audio_size_bytes|audio_settings|music_volume|video_volume/i.test(error.message || '')) {
        const compatibleRecord = { ...record };
        delete compatibleRecord.template_snapshot;
        delete compatibleRecord.audio_size_bytes;
        delete compatibleRecord.audio_settings;
        delete compatibleRecord.music_volume;
        delete compatibleRecord.video_volume;
        const retry = await cloudClient.from('projects').upsert(compatibleRecord);
        saveError = retry.error;
        if (!saveError) {
          snapshotSaved = false;
          audioSettingsSaved = false;
        }
      }
      if (saveError) {
        if (uploaded.length) {
          const { error: cleanupError } = await cloudClient.storage.from('project-media').remove(uploaded.map((item) => item.path));
          if (cleanupError) saveError = new Error(`${saveError.message || 'Không thể lưu dự án.'} Không thể dọn media đã tải lên: ${cleanupError.message}`);
        }
        project.scenes.forEach((scene) => {
          const prior = priorSceneMedia.get(scene.id);
          scene.mediaPath = prior?.mediaPath || '';
          scene.mediaSizeBytes = prior?.mediaSizeBytes || 0;
        });
        project.audioPath = priorAudio.path;
        project.audioSizeBytes = priorAudio.size;
        throw saveError;
      }
      project.scenes.forEach((scene) => { delete scene.pendingFile; });
      audioPendingUpload = false;
      let revisionWarning = '';
      if (previous && JSON.stringify(projectRecordSnapshot(previous)) !== JSON.stringify(projectRecordSnapshot(record))) {
        const { error: revisionError } = await cloudClient.from('project_revisions').insert({
          project_id: cloudProjectId,
          user_id: currentUser.id,
          snapshot: projectRecordSnapshot(previous)
        });
        if (revisionError) {
          revisionWarning = `Không tạo được bản lịch sử. Hãy chạy supabase/projects.sql. ${revisionError.message}`;
        } else {
          const { data: revisions, error: revisionsError } = await cloudClient
            .from('project_revisions').select('id').eq('project_id', cloudProjectId)
            .order('created_at', { ascending: false }).range(MAX_CLOUD_REVISIONS, 1000);
          if (revisionsError) {
            revisionWarning = `Không thể giới hạn số bản lịch sử. ${revisionsError.message}`;
          } else if (revisions?.length) {
            const { error: pruneError } = await cloudClient.from('project_revisions').delete()
              .in('id', revisions.map((revision) => revision.id));
            if (pruneError) revisionWarning = `Không thể dọn bản lịch sử cũ. ${pruneError.message}`;
          }
        }
      }
      if (!revisionWarning) {
        const { data: revisions, error: revisionsError } = await cloudClient
          .from('project_revisions').select('snapshot').eq('project_id', cloudProjectId)
          .order('created_at', { ascending: false }).limit(MAX_CLOUD_REVISIONS);
        if (revisionsError) {
          revisionWarning = `Không thể kiểm tra tham chiếu media trong lịch sử. ${revisionsError.message}`;
        } else {
          const referenced = getCloudMediaPaths(record);
          revisions.forEach((revision) => getCloudMediaPaths(revision.snapshot).forEach((path) => referenced.add(path)));
          const orphaned = [...mediaPathsBeforeSave].filter((path) => !referenced.has(path));
          if (orphaned.length) {
            const { error: removeError } = await cloudClient.storage.from('project-media').remove(orphaned);
            if (removeError) revisionWarning = `Dự án đã lưu nhưng không dọn được media không còn dùng. ${removeError.message}`;
          }
        }
      }
      elements.saveLabel.textContent = 'Đã lưu dự án trực tuyến';
      elements.saveCloud.textContent = 'Đã lưu';
      const saveMessage = snapshotSaved
        ? 'Dự án đã được lưu trên tài khoản.'
        : `Dự án đã lưu.${audioSettingsSaved ? ' Chạy supabase/projects.sql để lưu kèm khuôn và giới hạn dung lượng.' : ' Cài đặt mixer chưa được đồng bộ; hãy chạy lại supabase/projects.sql.'}`;
      setStatus(revisionWarning ? `${saveMessage} ${revisionWarning}` : saveMessage, Boolean(revisionWarning));
      await loadCloudProjects();
      setTimeout(() => { elements.saveCloud.textContent = 'Lưu dự án'; }, 1200);
    } catch (error) {
      console.error(error);
      setStatus(`Không lưu được dự án trực tuyến. ${error.message || 'Hãy thử lại.'}`, true);
    } finally {
      cloudSaveInProgress = false;
      elements.saveCloud.disabled = false;
      if (cloudSaveQueued) {
        cloudSaveQueued = false;
        cloudSaveTimer = setTimeout(() => saveCloudProject(true), 0);
      }
    }
  }

  async function loadCloudProjects() {
    if (!cloudClient || !currentUser) return;
    elements.projectList.textContent = 'Đang tải dự án…';
    const { data, error } = await cloudClient
      .from('projects')
      .select('id, name, updated_at')
      .eq('user_id', currentUser.id)
      .order('updated_at', { ascending: false });
    if (error) {
      elements.projectList.replaceChildren(Object.assign(document.createElement('span'), {
        className: 'project-empty',
        textContent: `Chưa thể tải dự án. Hãy chạy supabase/projects.sql. ${error.message}`
      }));
      return;
    }
    if (!data?.length) {
      elements.projectList.replaceChildren(Object.assign(document.createElement('span'), {
        className: 'project-empty',
        textContent: 'Chưa có dự án trực tuyến.'
      }));
      return;
    }
    elements.projectList.replaceChildren(...data.map((item) => {
      const date = new Date(item.updated_at);
      const updated = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('vi-VN');
      const card = document.createElement('article');
      card.className = 'cloud-project-card';
      const open = document.createElement('button');
      open.className = 'project-item';
      open.type = 'button';
      open.dataset.projectOpen = item.id;
      open.append(Object.assign(document.createElement('strong'), { textContent: item.name }));
      open.append(Object.assign(document.createElement('small'), { textContent: `Cập nhật ${updated}` }));
      const historyButton = document.createElement('button');
      historyButton.className = 'project-history-toggle';
      historyButton.type = 'button';
      historyButton.dataset.historyProject = item.id;
      historyButton.textContent = 'Lịch sử';
      const history = document.createElement('div');
      history.className = 'project-history-list';
      history.hidden = true;
      history.dataset.projectHistory = item.id;
      card.append(open, historyButton, history);
      return card;
    }));
  }

  async function showProjectHistory(projectId, trigger) {
    const historyPanel = elements.projectList.querySelector(`[data-project-history="${CSS.escape(projectId)}"]`);
    if (!historyPanel) return;
    if (!historyPanel.hidden) {
      historyPanel.hidden = true;
      trigger?.setAttribute('aria-expanded', 'false');
      return;
    }
    trigger?.setAttribute('aria-expanded', 'true');
    historyPanel.hidden = false;
    historyPanel.textContent = 'Đang tải lịch sử…';
    const { data, error } = await cloudClient.from('project_revisions')
      .select('id, snapshot, created_at')
      .eq('project_id', projectId)
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(MAX_CLOUD_REVISIONS);
    if (error) {
      historyPanel.textContent = `Không tải được lịch sử. Hãy chạy supabase/projects.sql. ${error.message}`;
      setStatus(`Không tải được lịch sử phiên bản. ${error.message}`, true);
      return;
    }
    historyPanel.replaceChildren();
    if (!data?.length) {
      historyPanel.textContent = 'Chưa có phiên bản cũ.';
      return;
    }
    data.forEach((revision) => {
      cloudRevisionCache.set(revision.id, { projectId, snapshot: revision.snapshot });
      const row = document.createElement('div');
      row.className = 'project-history-row';
      const date = new Date(revision.created_at);
      const label = Number.isNaN(date.getTime()) ? 'Phiên bản đã lưu' : date.toLocaleString('vi-VN');
      const description = document.createElement('span');
      description.textContent = label;
      const restore = document.createElement('button');
      restore.className = 'project-history-restore';
      restore.type = 'button';
      restore.dataset.restoreRevision = revision.id;
      restore.textContent = 'Khôi phục';
      row.append(description, restore);
      historyPanel.append(row);
    });
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
  }

  async function restoreCloudRevision(revisionId) {
    const revision = cloudRevisionCache.get(revisionId);
    if (!revision || !cloudClient || !currentUser) return;
    const snapshot = revision.snapshot;
    if (!snapshot || !Array.isArray(snapshot.scenes)) {
      setStatus('Bản lịch sử này không có dữ liệu cảnh hợp lệ.', true);
      return;
    }
    if (!window.confirm(`Khôi phục phiên bản này? Trạng thái hiện tại sẽ được giữ lại thành một phiên bản mới.`)) return;
    const { data: current, error: currentError } = await cloudClient.from('projects')
      .select('*').eq('id', revision.projectId).eq('user_id', currentUser.id).maybeSingle();
    if (currentError || !current) {
      setStatus(`Không đọc được dự án hiện tại để tạo điểm khôi phục. ${currentError?.message || ''}`, true);
      return;
    }
    const { error: revisionError } = await cloudClient.from('project_revisions').insert({
      project_id: revision.projectId,
      user_id: currentUser.id,
      snapshot: projectRecordSnapshot(current)
    });
    if (revisionError) {
      setStatus(`Không thể bảo vệ phiên bản hiện tại trước khi khôi phục. ${revisionError.message}`, true);
      return;
    }
    const restored = {
      id: revision.projectId,
      user_id: currentUser.id,
      ...projectRecordSnapshot(snapshot)
    };
    const { error: updateError } = await cloudClient.from('projects').upsert(restored);
    if (updateError) {
      setStatus(`Đã tạo điểm khôi phục nhưng không thể áp dụng phiên bản. ${updateError.message}`, true);
      return;
    }
    let historyWarning = '';
    const { data: oldRevisions, error: historyError } = await cloudClient.from('project_revisions')
      .select('id').eq('project_id', revision.projectId)
      .order('created_at', { ascending: false }).range(MAX_CLOUD_REVISIONS, 1000);
    if (historyError) {
      historyWarning = `Không thể giới hạn số bản lịch sử. ${historyError.message}`;
    } else if (oldRevisions?.length) {
      const { error: pruneError } = await cloudClient.from('project_revisions')
        .delete().in('id', oldRevisions.map((item) => item.id));
      if (pruneError) historyWarning = `Không thể dọn bản lịch sử cũ. ${pruneError.message}`;
    }
    cloudProjectId = revision.projectId;
    await loadCloudProjects();
    await openCloudProject(revision.projectId);
    setStatus(historyWarning
      ? `Đã khôi phục phiên bản. Trạng thái trước đó được giữ lại. ${historyWarning}`
      : 'Đã khôi phục phiên bản. Trạng thái trước đó được giữ lại.', Boolean(historyWarning));
  }

  async function openCloudProject(id) {
    if (!cloudClient || !currentUser) return;
    const { data, error } = await cloudClient
      .from('projects')
      .select('*')
      .eq('id', id)
      .eq('user_id', currentUser.id)
      .single();
    if (error) {
      setStatus('Không mở được dự án đã lưu.', true);
      return;
    }
    cloudProjectId = data.id;
    const saved = {
      templateId: data.template_id,
      name: data.name,
      templateSnapshot: data.template_snapshot || null,
      format: data.format,
      scenes: Array.isArray(data.scenes) ? data.scenes : [],
      audioSettings: data.audio_settings || {
        musicGain: normalizeVolume(data.music_volume, DEFAULT_MUSIC_VOLUME)
      },
      audioPath: data.audio_path || '',
      audioSizeBytes: Number(data.audio_size_bytes) || 0,
      musicVolume: normalizeVolume(data.music_volume, DEFAULT_MUSIC_VOLUME),
      videoVolume: normalizeVolume(data.video_volume, DEFAULT_VIDEO_VOLUME)
    };
    if (!openTemplate(saved.templateId, saved, saved.templateSnapshot)) return;
    project.name = data.name;
    project.audioPath = data.audio_path || '';
    project.audioSizeBytes = Number(data.audio_size_bytes) || 0;
    audioPendingUpload = false;
    for (const scene of project.scenes) {
      const savedScene = saved.scenes.find((item) => item.id === scene.id);
      if (savedScene?.mediaPath) {
        scene.mediaPath = savedScene.mediaPath;
        const { data: signed, error: signedError } = await cloudClient.storage.from('project-media').createSignedUrl(savedScene.mediaPath, 3600);
        if (signedError) {
          setStatus(`Không tải được media của cảnh "${scene.title}". ${signedError.message}`, true);
        } else if (signed?.signedUrl) {
          scene.fileName = savedScene.fileName || savedScene.mediaPath.split('/').pop();
          scene.mediaSizeBytes = Number(savedScene.mediaSizeBytes) || 0;
          scene.mediaMissing = false;
          mediaUrls.set(scene.id, signed.signedUrl);
        }
      }
    }
    if (data.audio_path) {
      const { data: signed, error: signedError } = await cloudClient.storage.from('project-media').createSignedUrl(data.audio_path, 3600);
      if (signedError) {
        setStatus(`Không tải được nhạc nền đã lưu. ${signedError.message}`, true);
      } else if (signed?.signedUrl) {
        audioFile = null;
        disconnectPreviewMusic();
        previewAudio?.pause();
        audioUrl = signed.signedUrl;
        previewAudio = createMusicPreview(audioUrl);
        elements.audioName.textContent = 'Nhạc nền đã lưu';
      }
    }
    renderAll();
  }

  function saveProject() {
    if (!project) return;
    const metadata = {
      templateId: project.templateId,
      name: project.name,
      templateSnapshot: templateSnapshot(project.templateSnapshot),
      format: project.format,
      audioSettings: audioMixer.normalizeAudioSettings(project.audioSettings),
      audioFileName: audioFile?.name || '',
      audioSizeBytes: audioFile?.size || project.audioSizeBytes || 0,
      musicVolume: normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME),
      videoVolume: normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME),
      localAudioSaved,
      localAudioKey,
      localMediaSceneIds: project.scenes.filter((scene) => scene.localMediaSaved).map((scene) => scene.id),
      scenes: project.scenes.map((scene) => {
        const crop = mediaCrop.normalizeCropSettings(scene);
        return {
          id: scene.id, kicker: scene.kicker, title: scene.title, caption: scene.caption, duration: scene.duration,
          fileName: scene.fileName || '', mediaSizeBytes: Number(scene.mediaSizeBytes) || 0,
          mediaWidth: Number(scene.mediaWidth) || 0, mediaHeight: Number(scene.mediaHeight) || 0,
          mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
          transition: transitions.normalizeTransition(scene.transition),
          sourceAudioGain: audioMixer.normalizeSceneGain(scene.sourceAudioGain),
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
          localMediaSaved: Boolean(scene.localMediaSaved), localMediaKey: scene.localMediaKey || ''
        };
      })
    };
    let savedLocally = true;
    try {
      localStorage.setItem(PROJECT_KEY, JSON.stringify(metadata));
      elements.saveLabel.textContent = localMediaError ? 'Media chưa lưu được trên thiết bị' : 'Dự án lưu trên thiết bị';
      elements.editState.textContent = 'Đã lưu';
    } catch {
      savedLocally = false;
      elements.saveLabel.textContent = 'Không lưu được nội dung';
      elements.editState.textContent = 'Chưa lưu';
    }
    if (currentUser && cloudClient) {
      clearTimeout(cloudSaveTimer);
      cloudSaveTimer = setTimeout(() => saveCloudProject(true), 900);
    }
    return savedLocally;
  }

  async function restoreLocalProjectMedia(saved) {
    const savedSceneIds = new Set(saved.localMediaSceneIds || []);
    const savedSceneKeys = new Map((saved.scenes || []).map((scene) => [scene.id, scene.localMediaKey || `scene:${scene.id}`]));
    const keepKeys = new Set([...savedSceneIds].map((id) => savedSceneKeys.get(id) || `scene:${id}`));
    const audioKey = saved.localAudioKey || 'audio';
    if (saved.localAudioSaved) keepKeys.add(audioKey);
    const warnings = [];
    try {
      await pruneLocalMedia(keepKeys);
      for (const scene of project?.scenes || []) {
        if (!savedSceneIds.has(scene.id)) continue;
        try {
          const localMediaKey = savedSceneKeys.get(scene.id) || `scene:${scene.id}`;
          const record = await readLocalMedia(localMediaKey);
          if (!record?.blob) throw new Error('Không tìm thấy Blob đã lưu.');
          const file = new File([record.blob], record.fileName || scene.fileName || 'media', { type: record.type || record.blob.type });
          const kind = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'image' : 'video';
          const dimensions = await inspectMediaFile(file, kind);
          const url = URL.createObjectURL(file);
          ownedMediaUrls.add(url);
          mediaUrls.set(scene.id, url);
          scene.fileName = file.name;
          scene.mediaSizeBytes = file.size;
          scene.mediaWidth = dimensions.width;
          scene.mediaHeight = dimensions.height;
          if (Number.isFinite(dimensions.duration)) {
            scene.videoDuration = dimensions.duration;
            const trim = videoTrim.normalize(scene, dimensions.duration);
            scene.trimStart = trim.start;
            scene.trimEnd = trim.end;
          }
          scene.pendingFile = file;
          scene.localMediaSaved = true;
          scene.localMediaKey = localMediaKey;
          scene.mediaMissing = false;
        } catch (error) {
          scene.localMediaSaved = false;
          scene.localMediaKey = '';
          scene.mediaMissing = true;
          warnings.push(`Cảnh "${scene.title}": ${error.message}`);
        }
      }
      if (saved.localAudioSaved) {
        try {
          const record = await readLocalMedia(audioKey);
          if (!record?.blob) throw new Error('Không tìm thấy tệp nhạc đã lưu.');
          const file = new File([record.blob], record.fileName || saved.audioFileName || 'audio', { type: record.type || record.blob.type });
          const audioMetadata = await inspectMediaFile(file, 'audio');
          audioFile = file;
          audioPendingUpload = true;
          localAudioSaved = true;
          localAudioKey = audioKey;
          project.audioSizeBytes = file.size;
          project.audioSettings = audioMixer.normalizeAudioSettings({
            ...project.audioSettings,
            musicDuration: audioMetadata.duration
          }, audioMetadata.duration);
          disconnectPreviewMusic();
          previewAudio?.pause();
          audioUrl = URL.createObjectURL(file);
          previewAudio = createMusicPreview(audioUrl);
          elements.audioName.textContent = file.name;
        } catch (error) {
          localAudioSaved = false;
          localAudioKey = '';
          warnings.push(`Nhạc nền: ${error.message}`);
        }
      }
      localMediaError = warnings.join(' ');
      renderAll();
      setStatus(warnings.length
        ? `Một số media chưa khôi phục được. ${localMediaError}`
        : 'Đã khôi phục media từ bộ nhớ cục bộ.', warnings.length > 0);
    } catch (error) {
      localMediaError = error.message || 'Không thể khôi phục media cục bộ.';
      saveProject();
      setStatus(`Không thể khôi phục media đã lưu. ${localMediaError}`, true);
    }
  }

  function renderTemplateCards() {
    const studioTemplates = templates.filter((template) => template.category !== 'game');
    elements.templateGrid.innerHTML = studioTemplates.length ? studioTemplates.map((template) => `
      <button class="template-card" type="button" data-template="${escapeHtml(template.id)}" aria-label="Dùng khuôn ${escapeHtml(template.name)}">
        <span class="template-visual ${escapeHtml(template.visual)}" aria-hidden="true"><i class="visual-shape shape-a"></i><i class="visual-shape shape-b"></i><i class="visual-shape shape-c"></i></span>
        <span class="template-arrow" aria-hidden="true">↗</span>
        <span class="template-info"><span class="template-tag">${escapeHtml(template.tag)}</span><h3>${escapeHtml(template.name)}</h3><p>${escapeHtml(template.description)}</p></span>
      </button>`).join('') : '<p class="template-empty">Chưa có khuôn nào được xuất bản.</p>';
    elements.templateGrid.onclick = (event) => {
      const card = event.target.closest('[data-template]');
      if (card) openTemplate(card.dataset.template);
    };
    const gameGrid = $('#game-template-grid');
    if (gameGrid) {
      const gameTemplates = templates.filter((item) => item.category === 'game');
      gameGrid.innerHTML = gameTemplates.length ? gameTemplates.map((game) => `<button class="template-card game-feature-card" type="button" data-template="${escapeHtml(game.id)}" aria-label="Dùng khuôn ${escapeHtml(game.name)}">
        <span class="template-visual ${escapeHtml(game.visual)}" aria-hidden="true"><i class="visual-shape shape-a"></i><i class="visual-shape shape-b"></i><i class="visual-shape shape-c"></i></span>
        <span class="template-arrow" aria-hidden="true">↗</span>
        <span class="template-info"><span class="template-tag">${escapeHtml(game.tag)}</span><h3>${escapeHtml(game.name)}</h3><p>${escapeHtml(game.description)}</p></span>
      </button>`).join('') : '<p class="template-empty">Chưa có khuôn game nào được xuất bản.</p>';
      gameGrid.onclick = (event) => {
        const card = event.target.closest('[data-template]');
        if (card) openTemplate(card.dataset.template);
      };
    }
  }

  function openTemplate(id, saved = null, snapshot = null) {
    const currentTemplate = templates.find((item) => item.id === id);
    let template = normalizeTemplate(snapshot || saved?.templateSnapshot || currentTemplate || {
      id, name: saved?.name || 'Dự án đã lưu', category: id === 'lien-quan' ? 'game' : 'studio',
      visual: id === 'lien-quan' ? 'visual-lienquan' : 'visual-birthday', art: id === 'lien-quan' ? 'art-game' : 'art-1',
      scenes: saved?.scenes || []
    });
    if (!template.id) return false;
    if (!template.scenes.length && saved?.scenes?.length) template = normalizeTemplate({ ...template, scenes: saved.scenes });
    if (!template.scenes.length) template.scenes = normalizeTemplate(BUILT_IN_TEMPLATES.find((item) => item.id === id) || BUILT_IN_TEMPLATES[0]).scenes;
    stopPlayback();
    stopAudioPreview();
    releaseMediaUrls();
    if (audioUrl.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
    disconnectPreviewMusic();
    previewAudio?.pause();
    audioFile = null;
    audioPendingUpload = false;
    localAudioSaved = false;
    localAudioKey = '';
    audioUrl = '';
    previewAudio = null;
    elements.audioName.textContent = 'Thêm tệp âm thanh';
    if (previewAudioEnabled && !project?.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName))) {
      stopAudioPreview();
    }
    const ratioLabel = String(template.tag || '').match(/(?:9:16|1:1|16:9)/)?.[0];
    const templateFormat = ratioLabel === '1:1' ? 'square' : ratioLabel === '16:9' ? 'landscape' : id === 'memory' ? 'square' : 'portrait';
    const savedAudioSettings = saved?.audioSettings || saved?.audio_settings || { musicGain: saved?.musicVolume };
    const audioSettings = audioMixer.normalizeAudioSettings(savedAudioSettings);
    project = {
      templateId: id, name: saved?.name || template.name, category: template.category,
      templateSnapshot: templateSnapshot(template), format: saved?.format || templateFormat,
      audioPath: saved?.audioPath || saved?.audio_path || '',
      audioSizeBytes: Number(saved?.audioSizeBytes) || 0,
      audioSettings,
      musicVolume: normalizeVolume(saved?.musicVolume, audioSettings.musicGain),
      videoVolume: normalizeVolume(saved?.videoVolume, DEFAULT_VIDEO_VOLUME),
      scenes: template.scenes.map(([kicker, title, caption, duration], index) => {
      const prior = saved?.scenes?.[index];
      const crop = mediaCrop.normalizeCropSettings(prior);
      return {
        id: prior?.id || uid(), kicker: prior?.kicker ?? kicker, title: prior?.title ?? title, caption: prior?.caption ?? caption,
        duration: Number(prior?.duration || duration), fileName: prior?.fileName || '', mediaPath: prior?.mediaPath || '',
        mediaSizeBytes: Number(prior?.mediaSizeBytes) || 0, mediaWidth: Number(prior?.mediaWidth) || 0,
        mediaHeight: Number(prior?.mediaHeight) || 0, videoDuration: Number(prior?.videoDuration) || 0,
        trimStart: Number(prior?.trimStart) || 0, trimEnd: Number(prior?.trimEnd) || 0,
        mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
        transition: transitions.normalizeTransition(prior?.transition),
        sourceAudioGain: audioMixer.normalizeSceneGain(prior?.sourceAudioGain ?? saved?.videoVolume),
        mediaMissing: Boolean(prior?.fileName)
      };
    }) };
    elements.editor.dataset.category = template.category || 'studio';
    if (saved?.scenes?.length > template.scenes.length) saved.scenes.slice(template.scenes.length, 12).forEach((scene) => {
      const crop = mediaCrop.normalizeCropSettings(scene);
      project.scenes.push({
        ...scene, mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
        transition: transitions.normalizeTransition(scene.transition),
        sourceAudioGain: audioMixer.normalizeSceneGain(scene.sourceAudioGain),
        videoDuration: Number(scene.videoDuration) || 0,
        trimStart: Number(scene.trimStart) || 0, trimEnd: Number(scene.trimEnd) || 0,
        kicker: 'A MOMENT TO KEEP', mediaMissing: Boolean(scene.fileName)
      });
    });
    activeSceneId = project.scenes[0].id;
    elements.library.classList.add('is-hidden');
    elements.editor.classList.remove('is-hidden');
    elements.editorTitle.textContent = `${template.name} — chỉnh sửa khuôn`;
    elements.previewArt.className = `preview-art ${template.art}`;
    elements.format.value = project.format;
    elements.previewFrame.classList.remove('ratio-square', 'ratio-landscape');
    elements.previewFrame.classList.add(`ratio-${project.format}`);
    toggleExport(true);
    setStatus('Khuôn đã sẵn sàng. Thêm media để cá nhân hóa video của bạn.');
    renderAll();
    elements.editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  function goBack() {
    if (exportBusy) {
      setStatus('Hãy hủy hoặc chờ xuất video xong trước khi rời trình dựng.', true);
      return;
    }
    stopPlayback();
    stopAudioPreview();
    releaseMediaUrls();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = '';
    audioFile = null;
    localAudioKey = '';
    disconnectPreviewMusic();
    previewAudio?.pause();
    previewAudio = null;
    project = null;
    elements.play.disabled = true;
    elements.editor.classList.add('is-hidden');
    elements.library.classList.remove('is-hidden');
    elements.mediaInput.value = '';
    elements.audioInput.value = '';
    elements.audioName.textContent = 'Thêm tệp âm thanh';
    elements.library.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderAll() {
    if (!project) return;
    if (lastRenderedPreviewSceneId && lastRenderedPreviewSceneId !== activeSceneId) {
      try {
        capturePreviewOutgoingFrame();
      } catch (error) {
        setStatus(`Không thể lưu khung hình cảnh trước cho hiệu ứng hoà tan. ${error.message}`, true);
      }
    }
    elements.play.disabled = false;
    renderScenes();
    renderActiveScene();
    lastRenderedPreviewSceneId = activeSceneId;
    renderAudioControls();
    elements.format.value = project.format;
    elements.previewFrame.classList.remove('ratio-portrait', 'ratio-square', 'ratio-landscape');
    elements.previewFrame.classList.add(`ratio-${project.format}`);
    const total = totalDuration();
    elements.durationTotal.textContent = formatTime(total);
    elements.totalTime.textContent = formatTime(total);
    elements.sceneCount.textContent = String(project.scenes.length);
    updateOutputQualityWarning();
    updateExportEstimate();
    const savedLocally = saveProject();
    elements.previewCounter.textContent = `${String(project.scenes.findIndex((scene) => scene.id === activeSceneId) + 1).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`;
    updateHistoryButtons();
    return savedLocally;
  }

  function renderScenes() {
    elements.sceneList.innerHTML = project.scenes.map((scene, index) => {
      const url = mediaUrls.get(scene.id);
      const thumb = url && scene.fileName && /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName) ? `style="background-image:url('${url}')"` : '';
      return `<button class="scene-item ${scene.id === activeSceneId ? 'active' : ''}" type="button" draggable="true" data-scene="${escapeHtml(scene.id)}" aria-pressed="${scene.id === activeSceneId}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" title="Kéo để sắp xếp · Alt + ↑/↓ để di chuyển">
        <span class="scene-thumb ${thumb ? 'has-media' : ''}" ${thumb}></span><span class="scene-description"><strong>${escapeHtml(scene.title.replace(/\n/g, ' ')) || `Cảnh ${index + 1}`}</strong><small>Cảnh ${String(index + 1).padStart(2, '0')}</small></span><span class="scene-duration"><span aria-hidden="true">⠿</span> ${scene.duration}s</span></button>`;
    }).join('');
    elements.sceneList.onclick = (event) => {
      const button = event.target.closest('[data-scene]');
      if (!button || exportBusy) return;
      activeSceneId = button.dataset.scene;
      renderAll();
    };
    updateHistoryButtons();
  }

  function recordSceneMediaDimensions(scene, url, width, height, duration = null) {
    if (!project?.scenes.includes(scene) || mediaUrls.get(scene.id) !== url ||
      !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
    const validDuration = Number.isFinite(duration) && duration > 0;
    const changed = scene.mediaWidth !== width || scene.mediaHeight !== height ||
      (validDuration && scene.videoDuration !== duration);
    if (!changed) return;
    scene.mediaWidth = width;
    scene.mediaHeight = height;
    if (validDuration) {
      scene.videoDuration = duration;
      const trim = videoTrim.normalize(scene, duration);
      if (trim) {
        scene.trimStart = trim.start;
        scene.trimEnd = trim.end;
      }
    }
    updateOutputQualityWarning();
    saveProject();
  }

  function applyPreviewCrop(scene) {
    const crop = mediaCrop.normalizeCropSettings(scene);
    const hasMedia = Boolean(mediaUrls.get(scene.id) && scene.fileName && !scene.mediaMissing);
    elements.mediaLayer.style.backgroundPosition = `${crop.x}% ${crop.y}%`;
    elements.mediaLayer.style.transformOrigin = `${crop.x}% ${crop.y}%`;
    elements.mediaLayer.style.transform = hasMedia ? `scale(${crop.scale})` : '';
    elements.mediaLayer.style.setProperty('--media-position-x', `${crop.x}%`);
    elements.mediaLayer.style.setProperty('--media-position-y', `${crop.y}%`);
    if (elements.mediaLayer.firstElementChild) {
      elements.mediaLayer.firstElementChild.style.objectPosition = `${crop.x}% ${crop.y}%`;
    }
  }

  function renderTransitionControls(scene) {
    const config = transitions.normalizeTransition(scene.transition);
    elements.transitionType.value = config.type;
    const directions = config.type === 'zoom'
      ? [['in', 'Thu phóng vào'], ['out', 'Thu phóng ra']]
      : ['slide', 'whip', 'glitch'].includes(config.type)
        ? [['left', 'Từ trái'], ['right', 'Từ phải'], ['up', 'Từ trên'], ['down', 'Từ dưới']]
        : [];
    elements.transitionDirectionField.hidden = !directions.length;
    elements.transitionDirection.replaceChildren(...directions.map(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      return option;
    }));
    if (directions.length) elements.transitionDirection.value = config.direction;
    elements.transitionDuration.value = String(Math.round(config.duration * 1000));
    elements.transitionDurationOutput.textContent = `${Math.round(config.duration * 1000)} ms`;
    elements.transitionEasing.value = config.easing;
    elements.transitionIntensity.value = String(Math.round(config.intensity * 100));
    elements.transitionIntensityOutput.textContent = `${Math.round(config.intensity * 100)}%`;
  }

  function renderAudioControls() {
    if (!project) return;
    project.audioSettings = audioMixer.normalizeAudioSettings(project.audioSettings);
    const settings = project.audioSettings;
    elements.audioMixerSettings.hidden = !audioUrl;
    elements.musicGain.value = String(Math.round(settings.musicGain * 100));
    elements.musicGainOutput.textContent = `${Math.round(settings.musicGain * 100)}%`;
    elements.masterGain.value = String(Math.round(settings.masterGain * 100));
    elements.masterGainOutput.textContent = `${Math.round(settings.masterGain * 100)}%`;
    elements.musicFadeIn.value = String(Math.round(settings.fadeIn * 1000));
    elements.musicFadeInOutput.textContent = `${settings.fadeIn.toFixed(1)} giây`;
    elements.musicFadeOut.value = String(Math.round(settings.fadeOut * 1000));
    elements.musicFadeOutOutput.textContent = `${settings.fadeOut.toFixed(1)} giây`;
    elements.musicDucking.value = String(Math.round(settings.ducking * 100));
    elements.musicDuckingOutput.textContent = `${Math.round(settings.ducking * 100)}%`;
    const duration = settings.musicDuration || Number(previewAudio?.duration) || 0;
    elements.musicStart.max = String(duration);
    elements.musicEnd.max = String(duration);
    elements.musicStart.value = settings.musicStart.toFixed(1);
    elements.musicEnd.value = settings.musicEnd.toFixed(1);
  }

  function applyPreviewMusicSettings() {
    if (!previewAudio || !project) return;
    const settings = audioMixer.normalizeAudioSettings(project.audioSettings, Number(previewAudio.duration));
    const end = settings.musicEnd || settings.musicDuration || Number(previewAudio.duration);
    const segmentDuration = Math.max(0, end - settings.musicStart);
    const position = Math.max(0, previewAudio.currentTime - settings.musicStart);
    const scene = activeScene();
    const isVideoScene = Boolean(scene && mediaUrls.has(scene.id) && !scene.mediaMissing &&
      /\.(mp4|webm|mov)$/i.test(scene.fileName));
    const duckFactor = isVideoScene ? 1 - settings.ducking : 1;
    const gain = audioMixer.musicEnvelope(settings, position, segmentDuration, duckFactor);
    if (previewMusicGain) previewMusicGain.gain.value = Math.max(0, gain);
    else previewAudio.volume = Math.min(1, Math.max(0, gain));
  }

  function attachMusicPreview(audio) {
    audio.loop = false;
    audio.addEventListener('loadedmetadata', () => {
      if (audio !== previewAudio || !project || !Number.isFinite(audio.duration)) return;
      project.audioSettings = audioMixer.normalizeAudioSettings({
        ...project.audioSettings,
        musicDuration: audio.duration,
        musicEnd: project.audioSettings.musicEnd || audio.duration
      }, audio.duration);
      renderAudioControls();
      applyPreviewMusicSettings();
      saveProject();
    });
    audio.addEventListener('timeupdate', () => {
      if (audio !== previewAudio || !project) return;
      const settings = audioMixer.normalizeAudioSettings(project.audioSettings, Number(audio.duration));
      const end = settings.musicEnd || settings.musicDuration || Number(audio.duration);
      if (end > settings.musicStart && audio.currentTime >= end) {
        audio.currentTime = settings.musicStart;
      }
      applyPreviewMusicSettings();
    });
    audio.addEventListener('ended', () => {
      if (audio !== previewAudio || !project || elements.soundToggle.getAttribute('aria-pressed') !== 'true') return;
      audio.currentTime = project.audioSettings.musicStart;
      audio.play().catch(() => setStatus('Không thể lặp lại đoạn nhạc xem trước.', true));
    });
  }

  function createMusicPreview(url) {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.crossOrigin = 'anonymous';
    attachMusicPreview(audio);
    audio.src = url;
    audio.load();
    return audio;
  }

  function updateTransition(field) {
    if (exportBusy) return;
    const scene = activeScene();
    if (!scene) return;
    recordUndo(`transition:${field}`);
    const current = transitions.normalizeTransition(scene.transition);
    const values = {
      type: elements.transitionType.value,
      direction: elements.transitionDirection.value,
      duration: Number(elements.transitionDuration.value) / 1000,
      easing: elements.transitionEasing.value,
      intensity: Number(elements.transitionIntensity.value) / 100
    };
    if (field !== 'type') values.type = current.type;
    else if (values.type !== current.type) values.intensity = values.type === 'fade' ? 1 : 0.5;
    scene.transition = transitions.normalizeTransition({ ...current, ...values });
    renderTransitionControls(scene);
    saveProject();
  }

  function updateSceneAudioGain() {
    if (exportBusy) return;
    const scene = activeScene();
    if (!scene) return;
    recordUndo('scene-audio-gain');
    scene.sourceAudioGain = audioMixer.normalizeSceneGain(Number(elements.sceneAudioGain.value) / 100);
    elements.sceneAudioGainOutput.textContent = `${Math.round(scene.sourceAudioGain * 100)}%`;
    updateVolumeControls();
    saveProject();
  }

  function updateAudioSetting(field) {
    if (exportBusy || !project) return;
    recordUndo(`audio:${field}`);
    const inputs = {
      musicGain: elements.musicGain, masterGain: elements.masterGain,
      fadeIn: elements.musicFadeIn, fadeOut: elements.musicFadeOut,
      ducking: elements.musicDucking, musicStart: elements.musicStart, musicEnd: elements.musicEnd
    };
    const value = Number(inputs[field].value);
    const scaledFields = {
      musicGain: value / 100,
      masterGain: value / 100,
      fadeIn: value / 1000,
      fadeOut: value / 1000,
      ducking: value / 100
    };
    project.audioSettings = audioMixer.normalizeAudioSettings({
      ...project.audioSettings,
      [field]: Object.prototype.hasOwnProperty.call(scaledFields, field) ? scaledFields[field] : value
    }, Number(previewAudio?.duration) || project.audioSettings.musicDuration);
    renderAudioControls();
    updateVolumeControls();
    saveProject();
  }

  function disconnectActivePreviewVideo() {
    if (activePreviewVideo) {
      activePreviewVideo.pause();
      activePreviewVideo.muted = true;
    }
    activePreviewVideoSource?.disconnect();
    activePreviewVideoGain?.disconnect();
    activePreviewVideo = null;
    activePreviewVideoSource = null;
    activePreviewVideoGain = null;
  }

  function disconnectPreviewMusic() {
    previewMusicSource?.disconnect();
    previewMusicGain?.disconnect();
    previewMusicElement = null;
    previewMusicSource = null;
    previewMusicGain = null;
  }

  function connectPreviewMusic() {
    if (!previewAudioContext || !previewAudio || !audioUrl) return;
    if (previewMusicElement === previewAudio) return;
    disconnectPreviewMusic();
    let nodes = previewMusicAudioNodes.get(previewAudio);
    if (!nodes) {
      nodes = { source: previewAudioContext.createMediaElementSource(previewAudio), gain: null };
      previewMusicAudioNodes.set(previewAudio, nodes);
    }
    if (!nodes.gain) nodes.gain = previewAudioContext.createGain();
    nodes.gain.gain.value = audioMixer.normalizeAudioSettings(project?.audioSettings).musicGain;
    nodes.source.connect(nodes.gain).connect(previewAudioContext.destination);
    previewAudio.volume = 1;
    previewMusicElement = previewAudio;
    previewMusicSource = nodes.source;
    previewMusicGain = nodes.gain;
    applyPreviewMusicSettings();
  }

  function connectPreviewVideo(video, scene) {
    if (!previewAudioEnabled || !previewAudioContext || !video) return false;
    if (activePreviewVideo === video) return true;
    disconnectActivePreviewVideo();
    try {
      let nodes = previewVideoAudioNodes.get(video);
      if (!nodes) {
        nodes = { source: previewAudioContext.createMediaElementSource(video), gain: null };
        previewVideoAudioNodes.set(video, nodes);
      }
      if (!nodes.gain) nodes.gain = previewAudioContext.createGain();
      activePreviewVideoSource = nodes.source;
      activePreviewVideoGain = nodes.gain;
      activePreviewVideoGain.gain.value =
        audioMixer.normalizeSceneGain(scene?.sourceAudioGain) * audioMixer.normalizeAudioSettings(project?.audioSettings).masterGain;
      activePreviewVideoSource.connect(activePreviewVideoGain).connect(previewAudioContext.destination);
      activePreviewVideo = video;
      video.muted = false;
      return true;
    } catch (error) {
      activePreviewVideo = null;
      activePreviewVideoSource = null;
      activePreviewVideoGain = null;
      video.muted = true;
      setStatus(`Không thể nghe âm thanh video trong bản phối thử. ${error.message}`, true);
      return false;
    }
  }

  function stopAudioPreview() {
    previewAudioEnabled = false;
    previewAudio?.pause();
    disconnectPreviewMusic();
    disconnectActivePreviewVideo();
    elements.soundToggle.setAttribute('aria-pressed', 'false');
  }

  function updateVolumeControls() {
    if (!project) return;
    if (previewMusicGain) applyPreviewMusicSettings();
    if (activePreviewVideoGain) {
      activePreviewVideoGain.gain.value =
        audioMixer.normalizeSceneGain(activeScene()?.sourceAudioGain) * audioMixer.normalizeAudioSettings(project.audioSettings).masterGain;
    }
  }

  function loopTrimmedVideo(video, scene) {
    const trim = videoTrim.normalize(scene, video.duration || scene.videoDuration);
    if (videoTrim.shouldLoop(video.currentTime, trim)) {
      video.currentTime = trim.start;
      if (video.paused) video.play().catch(() => {});
    }
  }

  function renderVideoTrimControls(scene, isVideo) {
    elements.videoTrimControls.hidden = !isVideo;
    const trim = videoTrim.normalize(scene);
    if (!trim) {
      elements.videoTrimStart.value = '0';
      elements.videoTrimEnd.value = '0.1';
      return;
    }
    elements.videoTrimStart.max = String(trim.duration);
    elements.videoTrimEnd.max = String(trim.duration);
    elements.videoTrimStart.value = String(Number(trim.start.toFixed(2)));
    elements.videoTrimEnd.value = String(Number(trim.end.toFixed(2)));
  }

  function renderActiveScene() {
    const scene = activeScene();
    if (!scene) return;
    const index = project.scenes.indexOf(scene);
    const crop = mediaCrop.normalizeCropSettings(scene);
    const url = mediaUrls.get(scene.id);
    const hasMedia = Boolean(url && scene.fileName && !scene.mediaMissing);
    elements.title.value = scene.title;
    elements.caption.value = scene.caption;
    elements.duration.value = scene.duration;
    elements.mediaPositionX.value = String(crop.x);
    elements.mediaPositionXOutput.textContent = `${crop.x}%`;
    elements.mediaPositionY.value = String(crop.y);
    elements.mediaPositionYOutput.textContent = `${crop.y}%`;
    elements.mediaScale.value = String(Math.round(crop.scale * 100));
    elements.mediaScaleOutput.textContent = `${Math.round(crop.scale * 100)}%`;
    elements.mediaCropControls.hidden = !hasMedia;
    const hasVideoMedia = hasMedia && /\.(mp4|webm|mov)$/i.test(scene.fileName);
    elements.sceneAudioControls.hidden = !hasVideoMedia;
    scene.sourceAudioGain = audioMixer.normalizeSceneGain(scene.sourceAudioGain);
    elements.sceneAudioGain.value = String(Math.round(scene.sourceAudioGain * 100));
    elements.sceneAudioGainOutput.textContent = `${Math.round(scene.sourceAudioGain * 100)}%`;
    renderTransitionControls(scene);
    const isVideo = hasMedia && /\.(mp4|webm|mov)$/i.test(scene.fileName);
    renderVideoTrimControls(scene, isVideo);
    updateVolumeControls();
    elements.durationOutput.textContent = `${scene.duration} giây`;
    elements.inspectorTitle.textContent = `Cảnh ${String(index + 1).padStart(2, '0')}`;
    elements.previewLabel.textContent = `CẢNH ${String(index + 1).padStart(2, '0')} · XEM TRƯỚC`;
    elements.previewArt.classList.toggle('game-intro-beat', project.category === 'game' && index === 0);
    elements.previewArt.classList.toggle('game-combat-beat', project.category === 'game' && index === 2);
    elements.previewArt.style.opacity = '';
    elements.previewArt.style.transform = '';
    elements.previewArt.style.filter = '';
    elements.previewCounter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`;
    disconnectActivePreviewVideo();
    elements.mediaLayer.replaceChildren();
    elements.mediaLayer.classList.remove('visible');
    elements.mediaLayer.style.backgroundImage = 'none';
    if (hasMedia) {
      if (/\.(png|jpe?g|webp|gif)$/i.test(scene.fileName)) {
        const image = document.createElement('img');
        image.src = url;
        image.alt = '';
        image.draggable = false;
        image.className = 'local-preview-image';
        image.addEventListener('load', () =>
          recordSceneMediaDimensions(scene, url, image.naturalWidth, image.naturalHeight), { once: true });
        elements.mediaLayer.append(image);
        elements.mediaLayer.classList.add('visible');
      } else {
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.loop = false;
        video.playsInline = true;
        video.autoplay = true;
        video.className = 'local-preview-video';
        video.addEventListener('loadedmetadata', () => {
          recordSceneMediaDimensions(scene, url, video.videoWidth, video.videoHeight, video.duration);
          const currentTrim = videoTrim.normalize(scene, video.duration);
          if (scene === activeScene()) renderVideoTrimControls(scene, true);
          if (currentTrim && (video.currentTime < currentTrim.start || video.currentTime >= currentTrim.end)) {
            video.currentTime = currentTrim.start;
          }
        }, { once: true });
        video.addEventListener('timeupdate', () => loopTrimmedVideo(video, scene));
        video.addEventListener('ended', () => loopTrimmedVideo(video, scene));
        elements.mediaLayer.append(video);
        elements.mediaLayer.classList.add('visible');
        video.play().then(() => {
          if (previewAudioEnabled) connectPreviewVideo(video, scene);
        }).catch((error) => {
          if (previewAudioEnabled) setStatus(`Không thể phát âm thanh của cảnh này. ${error.message}`, true);
        });
      }
      elements.mediaStatus.textContent = `Đang dùng: ${scene.fileName}`;
      elements.removeMedia.classList.remove('is-hidden');
    } else {
      elements.mediaStatus.textContent = 'Đang dùng hình minh họa của khuôn.';
      elements.removeMedia.classList.add('is-hidden');
      if (scene.mediaMissing) elements.mediaStatus.textContent = `Cần chọn lại: ${scene.fileName}`;
    }
    applyPreviewCrop(scene);
    updatePreviewRenderVariables(scene);
    previewSceneStartedAt = performance.now();
    previewElapsed = 0;
    renderPreviewFrame();
    startPreviewRenderLoop();
  }

  function clearPreviewOutgoingFrame() {
    if (previewOutgoingFrame) {
      previewOutgoingFrame.width = 0;
      previewOutgoingFrame.height = 0;
      previewOutgoingFrame = null;
    }
  }

  function capturePreviewOutgoingFrame() {
    const incoming = activeScene();
    const source = elements.previewCanvas;
    if (transitions.normalizeTransition(incoming?.transition).type !== 'cross-dissolve'
      || !source.width || !source.height) {
      clearPreviewOutgoingFrame();
      return;
    }
    if (!previewOutgoingFrame) {
      previewOutgoingFrame = document.createElement('canvas');
    }
    if (previewOutgoingFrame.width !== source.width || previewOutgoingFrame.height !== source.height) {
      previewOutgoingFrame.width = source.width;
      previewOutgoingFrame.height = source.height;
    }
    const context = previewOutgoingFrame.getContext('2d');
    if (!context) {
      clearPreviewOutgoingFrame();
      throw new Error('Không khởi tạo được khung hình cảnh trước cho hiệu ứng hoà tan.');
    }
    context.clearRect(0, 0, source.width, source.height);
    context.drawImage(source, 0, 0);
  }

  function currentPreviewElapsed() {
    return playing
      ? previewElapsed
      : Math.max(0, (performance.now() - previewSceneStartedAt) / 1000);
  }

  function renderPreviewFrame(elapsed = currentPreviewElapsed()) {
    if (!project) return;
    const scene = activeScene();
    if (!scene) return;
    const [width, height] = outputDimensions(project.format);
    if (elements.previewCanvas.width !== width || elements.previewCanvas.height !== height) {
      elements.previewCanvas.width = width;
      elements.previewCanvas.height = height;
    }
    const context = elements.previewCanvas.getContext('2d');
    if (!context) {
      setStatus('Không thể khởi tạo khung xem trước trên trình duyệt này.', true);
      return;
    }
    const video = elements.mediaLayer.querySelector('video');
    const image = elements.mediaLayer.querySelector('img');
    const prepared = video?.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
      ? { video }
      : image?.complete && image.naturalWidth
        ? { image }
        : null;
    try {
      const type = transitions.normalizeTransition(scene.transition).type;
      let surface = null;
      if (type === 'cross-dissolve') {
        if (!previewTransitionSurface) {
          const canvas = document.createElement('canvas');
          const surfaceContext = canvas.getContext('2d');
          if (!surfaceContext) throw new Error('Không khởi tạo được vùng dựng hiệu ứng chuyển cảnh.');
          previewTransitionSurface = { canvas, context: surfaceContext };
        }
        if (previewTransitionSurface.canvas.width !== width || previewTransitionSurface.canvas.height !== height) {
          previewTransitionSurface.canvas.width = width;
          previewTransitionSurface.canvas.height = height;
        }
        previewTransitionSurface.outgoingFrame = previewOutgoingFrame;
        surface = previewTransitionSurface;
      } else if (!['none', 'cut', 'fade'].includes(type)) {
        if (!previewTransitionSurface) {
          const canvas = document.createElement('canvas');
          const surfaceContext = canvas.getContext('2d');
          if (!surfaceContext) throw new Error('Không khởi tạo được vùng dựng hiệu ứng chuyển cảnh.');
          previewTransitionSurface = { canvas, context: surfaceContext };
        }
        if (previewTransitionSurface.canvas.width !== width || previewTransitionSurface.canvas.height !== height) {
          previewTransitionSurface.canvas.width = width;
          previewTransitionSurface.canvas.height = height;
        }
        surface = previewTransitionSurface;
      }
      drawScene(context, scene, width, height, elapsed, prepared, surface);
    } catch (error) {
      setStatus(`Không thể dựng khung xem trước. ${error.message}`, true);
    }
  }

  function startPreviewRenderLoop() {
    if (!project || playing || exportBusy || previewRaf) return;
    const frame = () => {
      previewRaf = 0;
      if (!project || playing || exportBusy) return;
      previewElapsed = Math.max(0, (performance.now() - previewSceneStartedAt) / 1000);
      renderPreviewFrame(previewElapsed);
      previewRaf = requestAnimationFrame(frame);
    };
    previewRaf = requestAnimationFrame(frame);
  }

  function stopPreviewRenderLoop() {
    cancelAnimationFrame(previewRaf);
    previewRaf = 0;
  }

  function updatePreviewRenderVariables(scene = activeScene()) {
    if (!scene || !project) return;
    const [width, height] = outputDimensions(project.format);
    const displayWidth = elements.previewArt.clientWidth;
    const displayHeight = elements.previewArt.clientHeight;
    if (!displayWidth || !displayHeight) return;
    const scaleX = displayWidth / width;
    const scaleY = displayHeight / height;
    const game = project.category === 'game';
    const layout = textLayout.layoutSceneText(getTextMeasurementContext(), scene, width, height, game);
    const style = elements.previewArt.style;
    const applyLayout = (name, block) => {
      style.setProperty(`--scene-${name}-size`, `${block.fontSize * scaleX}px`);
      style.setProperty(`--scene-${name}-top`, `${(block.baselineY - block.fontSize * .8) * scaleY}px`);
      style.setProperty(`--scene-${name}-spacing`, `${block.letterSpacing * scaleX}px`);
    };
    elements.previewKicker.textContent = layout.kicker.lines.map((line) => line.text).join('\n');
    elements.previewTitle.textContent = layout.title.lines.map((line) => line.text).join('\n');
    elements.previewCaption.textContent = layout.caption.lines.map((line) => line.text).join('\n');
    applyLayout('kicker', layout.kicker);
    applyLayout('title', layout.title);
    applyLayout('caption', layout.caption);
    style.setProperty('--scene-title-leading', `${layout.title.lineHeight * scaleY}px`);
    style.setProperty('--scene-caption-leading', `${layout.caption.lineHeight * scaleY}px`);
    style.setProperty('--scene-kicker-color', game ? '#83eeff' : '#ffd9c9');
    style.setProperty('--scene-title-color', game ? '#f0fbff' : '#fff7f4');
    style.setProperty('--scene-caption-color', game ? '#bad9ff' : '#e8dce8');
    style.setProperty('--scene-counter-right', `${width * .08 * scaleX}px`);
    style.setProperty('--scene-counter-bottom', `${height * .045 * scaleY}px`);
    style.setProperty('--scene-counter-size', `${Math.round(width * .023 * scaleX)}px`);
  }

  function getTextMeasurementContext() {
    if (!textMeasurementContext) {
      textMeasurementContext = document.createElement('canvas').getContext('2d');
      if (!textMeasurementContext) throw new Error('Không tạo được vùng đo bố cục chữ.');
    }
    return textMeasurementContext;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function addScene() {
    if (!project || exportBusy || project.scenes.length >= 12) return;
    stopPlayback();
    const index = project.scenes.length + 1;
    const scene = {
      id: uid(), kicker: 'A MOMENT TO KEEP', title: `Khoảnh khắc\n${String(index).padStart(2, '0')}`,
      caption: 'Thêm lời nhắn của bạn tại đây.', duration: 3, fileName: '',
      mediaPositionX: 50, mediaPositionY: 50, mediaScale: 1,
      transition: transitions.normalizeTransition(), sourceAudioGain: 0.8,
      videoDuration: 0, trimStart: 0, trimEnd: 0
    };
    recordUndo();
    project.scenes.push(scene);
    activeSceneId = scene.id;
    renderAll();
    setStatus('Đã thêm cảnh mới.');
  }

  function duplicateScene() {
    if (!project || exportBusy || project.scenes.length >= 12) return;
    const index = project.scenes.findIndex((scene) => scene.id === activeSceneId);
    if (index < 0) return;
    recordUndo();
    const source = project.scenes[index];
    const duplicate = sceneManager.clone(source, uid());
    project.scenes.splice(index + 1, 0, duplicate);
    const mediaUrl = mediaUrls.get(source.id);
    if (mediaUrl) mediaUrls.set(duplicate.id, mediaUrl);
    if (duplicate.pendingFile) {
      const duplicateFile = duplicate.pendingFile;
      duplicate.localMediaKey = `scene:${duplicate.id}:${crypto.randomUUID()}`;
      storeLocalMedia(duplicate.localMediaKey, duplicateFile).then(() => {
        if (!project?.scenes.includes(duplicate) || duplicate.pendingFile !== duplicateFile) {
          removeLocalMedia(duplicate.localMediaKey).catch((error) => console.warn('Không thể dọn media của cảnh đã bỏ.', error.message));
          return;
        }
        duplicate.localMediaSaved = true;
        saveProject();
      }).catch((error) => {
        localMediaError = error.message || 'Không thể lưu media của cảnh đã nhân bản.';
        duplicate.localMediaKey = '';
        saveProject();
        setStatus(`Cảnh đã nhân bản nhưng media chưa được lưu cục bộ. ${localMediaError}`, true);
      });
    }
    activeSceneId = duplicate.id;
    renderAll();
    setStatus('Đã nhân bản cảnh cùng nội dung và media.');
  }

  function reorderScene(sourceId, targetId) {
    if (exportBusy) return;
    const reordered = sceneManager.reorder(project?.scenes, sourceId, targetId);
    if (!reordered) return;
    recordUndo();
    project.scenes = reordered;
    activeSceneId = sourceId;
    renderAll();
    setStatus('Đã sắp xếp lại thứ tự cảnh.');
  }

  function moveSceneBy(id, direction) {
    if (exportBusy) return;
    const reordered = sceneManager.moveBy(project?.scenes, id, direction);
    if (!reordered) return;
    recordUndo();
    project.scenes = reordered;
    activeSceneId = id;
    renderAll();
    setStatus('Đã sắp xếp lại thứ tự cảnh.');
  }

  function deleteScene() {
    if (!project || exportBusy || project.scenes.length <= 1) return;
    stopPlayback();
    const index = project.scenes.findIndex((scene) => scene.id === activeSceneId);
    recordUndo();
    const [removed] = project.scenes.splice(index, 1);
    mediaUrls.delete(removed.id);
    activeSceneId = project.scenes[Math.max(0, index - 1)].id;
    renderAll();
    pruneMediaUrls();
    setStatus('Đã xóa cảnh.');
  }

  async function setSceneMedia(file) {
    if (exportBusy) {
      setStatus('Hãy hủy hoặc chờ xuất video xong trước khi thay media.', true);
      return;
    }
    const scene = activeScene();
    if (!file || !scene || !project) return;
    const projectAtSelection = project;
    const kind = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'image' : 'video';
    const localMediaKey = `scene:${scene.id}:${crypto.randomUUID()}`;
    let stored = false;
    let applied = false;
    let mediaUrl = '';
    elements.mediaInput.disabled = true;
    setStatus('Đang kiểm tra định dạng và metadata của media…');
    try {
      const dimensions = await inspectMediaFile(file, kind);
      if (project !== projectAtSelection || !project.scenes.includes(scene)) return;
      await storeLocalMedia(localMediaKey, file);
      stored = true;
      if (project !== projectAtSelection || !project.scenes.includes(scene)) return;
      mediaUrl = URL.createObjectURL(file);
      recordUndo();
      ownedMediaUrls.add(mediaUrl);
      mediaUrls.set(scene.id, mediaUrl);
      scene.fileName = file.name;
      scene.pendingFile = file;
      scene.localMediaSaved = true;
      scene.localMediaKey = localMediaKey;
      scene.mediaSizeBytes = file.size;
      scene.mediaWidth = dimensions.width;
      scene.mediaHeight = dimensions.height;
      scene.videoDuration = kind === 'video' ? dimensions.duration : 0;
      scene.trimStart = 0;
      scene.trimEnd = kind === 'video' ? dimensions.duration : 0;
      scene.mediaPositionX = 50;
      scene.mediaPositionY = 50;
      scene.mediaScale = 1;
      scene.mediaMissing = false;
      applied = true;
      localMediaError = '';
      stopPlayback();
      const savedLocally = renderAll();
      pruneMediaUrls();
      setStatus(savedLocally
        ? 'Media đã được xác thực và lưu trên thiết bị.'
        : 'Media đang dùng trong phiên này nhưng metadata dự án không lưu được. Thay đổi này có thể mất khi tải lại trang.', !savedLocally);
    } catch (error) {
      setStatus(error.message || 'Không thể đọc tệp media này.', true);
    } finally {
      if (stored && !applied) {
        removeLocalMedia(localMediaKey).catch((error) => console.warn('Không thể dọn media chưa được thêm vào dự án.', error.message));
      }
      if (mediaUrl && !applied) URL.revokeObjectURL(mediaUrl);
      elements.mediaInput.disabled = false;
      elements.mediaInput.value = '';
    }
  }

  function removeSceneMedia() {
    if (exportBusy) return;
    const scene = activeScene();
    if (!scene) return;
    recordUndo();
    mediaUrls.delete(scene.id);
    scene.fileName = '';
    scene.mediaPath = '';
    scene.mediaSizeBytes = 0;
    scene.mediaWidth = 0;
    scene.mediaHeight = 0;
    scene.videoDuration = 0;
    scene.trimStart = 0;
    scene.trimEnd = 0;
    scene.mediaPositionX = 50;
    scene.mediaPositionY = 50;
    scene.mediaScale = 1;
    scene.localMediaSaved = false;
    scene.localMediaKey = '';
    delete scene.pendingFile;
    scene.mediaMissing = false;
    renderAll();
    pruneMediaUrls();
    setStatus('Đã bỏ media; cảnh dùng lại hình minh họa của khuôn.');
  }

  function releaseMediaUrls() {
    stopPreviewRenderLoop();
    clearPreviewOutgoingFrame();
    lastRenderedPreviewSceneId = null;
    ownedMediaUrls.forEach((url) => URL.revokeObjectURL(url));
    ownedMediaUrls.clear();
    mediaUrls = new Map();
    undoStack.length = 0;
    redoStack.length = 0;
    historyGroup = null;
    updateHistoryButtons();
  }

  function setFormat() {
    if (!project || exportBusy) return;
    recordUndo();
    project.format = elements.format.value;
    renderAll();
  }

  function updateField(field) {
    if (exportBusy) return;
    const scene = activeScene();
    if (!scene) return;
    recordUndo(`field:${field}`);
    if (field === 'title') scene.title = elements.title.value;
    if (field === 'caption') scene.caption = elements.caption.value;
    if (field === 'duration') scene.duration = Number(elements.duration.value);
    renderAll();
  }

  function updateMediaCrop(field) {
    const scene = activeScene();
    if (!scene || !scene.fileName || scene.mediaMissing) return;
    if (exportBusy) {
      const crop = mediaCrop.normalizeCropSettings(scene);
      elements[field].value = String(field === 'mediaScale' ? Math.round(crop.scale * 100) : crop[field === 'mediaPositionX' ? 'x' : 'y']);
      return;
    }
    recordUndo(`field:${field}`);
    const value = Number(elements[field].value);
    scene[field] = field === 'mediaScale' ? value / 100 : value;
    const crop = mediaCrop.normalizeCropSettings(scene);
    elements.mediaPositionXOutput.textContent = `${crop.x}%`;
    elements.mediaPositionYOutput.textContent = `${crop.y}%`;
    elements.mediaScaleOutput.textContent = `${Math.round(crop.scale * 100)}%`;
    applyPreviewCrop(scene);
    updateOutputQualityWarning();
    saveProject();
  }

  function updateVideoTrim(field) {
    const scene = activeScene();
    if (!scene || !scene.fileName || !/\.(mp4|webm|mov)$/i.test(scene.fileName)) return;
    const trim = videoTrim.normalize(scene);
    if (!trim) return;
    if (exportBusy) {
      elements.videoTrimStart.value = String(trim.start);
      elements.videoTrimEnd.value = String(trim.end);
      return;
    }
    recordUndo(`field:${field}`);
    const updated = videoTrim.update(scene, field, elements[field === 'trimStart' ? 'videoTrimStart' : 'videoTrimEnd'].value);
    if (!updated) return;
    scene.trimStart = updated.start;
    scene.trimEnd = updated.end;
    elements.videoTrimStart.value = String(Number(updated.start.toFixed(2)));
    elements.videoTrimEnd.value = String(Number(updated.end.toFixed(2)));
    const video = elements.mediaLayer.querySelector('video');
    if (video && (video.currentTime < updated.start || video.currentTime >= updated.end)) {
      video.currentTime = updated.start;
    }
    saveProject();
    setStatus(`Đã chọn đoạn video nguồn từ ${updated.start.toFixed(1)} đến ${updated.end.toFixed(1)} giây.`);
  }

  function stopPlayback() {
    stopPreviewRenderLoop();
    playing = false;
    clearTimeout(sceneTimer);
    cancelAnimationFrame(raf);
    elements.play.textContent = '▶';
    elements.play.setAttribute('aria-label', 'Phát xem trước');
    elements.progress.style.width = '0%';
    elements.currentTime.textContent = '00:00';
    elements.previewArt.style.opacity = '';
    elements.previewArt.style.transform = '';
    elements.previewArt.style.filter = '';
    previewSceneStartedAt = performance.now() - previewElapsed * 1000;
    startPreviewRenderLoop();
  }

  function playTimeline() {
    if (!project) return;
    if (playing) { stopPlayback(); return; }
    playing = true;
    stopPreviewRenderLoop();
    elements.play.textContent = 'Ⅱ';
    elements.play.setAttribute('aria-label', 'Tạm dừng xem trước');
    playStarted = performance.now();
    previewElapsed = 0;
    let index = project.scenes.findIndex((scene) => scene.id === activeSceneId);
    if (index < 0) index = 0;
    let elapsedBefore = project.scenes.slice(0, index).reduce((sum, scene) => sum + scene.duration, 0);
    const frame = (now) => {
      if (!playing) return;
      const elapsed = (now - playStarted) / 1000;
      const absolute = elapsedBefore + elapsed;
      if (absolute >= totalDuration()) { stopPlayback(); activeSceneId = project.scenes[0].id; renderAll(); return; }
      elements.currentTime.textContent = formatTime(absolute);
      elements.progress.style.width = `${(absolute / totalDuration()) * 100}%`;
      const nextIndex = project.scenes.findIndex((scene) => absolute < project.scenes.slice(0, project.scenes.indexOf(scene) + 1).reduce((sum, item) => sum + item.duration, 0));
      if (nextIndex >= 0 && project.scenes[nextIndex].id !== activeSceneId) {
        activeSceneId = project.scenes[nextIndex].id;
        renderAll();
      }
      const sceneStart = project.scenes.slice(0, nextIndex).reduce((sum, scene) => sum + scene.duration, 0);
      previewElapsed = Math.max(0, absolute - sceneStart);
      renderPreviewFrame(previewElapsed);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  function supportedMimeType() {
    if (!window.MediaRecorder) return '';
    return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type)) || '';
  }

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r); ctx.closePath();
  }

  function drawCover(ctx, image, width, height, alpha = 1, cropSettings = {}) {
    const iw = image.videoWidth || image.naturalWidth || image.width, ih = image.videoHeight || image.naturalHeight || image.height;
    if (!iw || !ih) return;
    const crop = mediaCrop.coverCrop(iw, ih, width, height, cropSettings);
    if (!crop) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    ctx.restore();
  }

  function cubicBezierValue(x, x1, y1, x2, y2) {
    const component = (t, first, second) =>
      3 * (1 - t) ** 2 * t * first + 3 * (1 - t) * t ** 2 * second + t ** 3;
    let low = 0, high = 1;
    for (let iteration = 0; iteration < 16; iteration++) {
      const middle = (low + high) / 2;
      if (component(middle, x1, x2) < x) low = middle;
      else high = middle;
    }
    return component((low + high) / 2, y1, y2);
  }

  function gameAnimationState(sceneIndex, elapsed) {
    const state = { scale: 1, rotation: 0, opacity: 1, shadowBlur: 54, orbitOne: -31, orbitTwo: 34 };
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    if (sceneIndex === 0) {
      const cycleDuration = reducedMotion ? 12 : 2.1;
      const orbitDuration = reducedMotion ? 12 : 9;
      const cycle = (elapsed % cycleDuration) / cycleDuration;
      const orbit = (elapsed % orbitDuration) / orbitDuration;
      state.orbitOne = -31 + orbit * 360;
      state.orbitTwo = 34 + orbit * 295;
      const half = cycle <= .5 ? cycle * 2 : (cycle - .5) * 2;
      const eased = cubicBezierValue(half, .2, .72, .25, 1);
      if (cycle <= .5) {
        state.scale = .9 + eased * .18;
        state.rotation = -7 + eased * 12;
        state.shadowBlur = 18 + eased * 18;
      } else {
        state.scale = 1.08 - eased * .18;
        state.rotation = 5 - eased * 12;
        state.shadowBlur = 36 - eased * 18;
      }
    } else if (sceneIndex === 2) {
      const cycleDuration = reducedMotion ? 12 : 1.35;
      const cycle = (elapsed % cycleDuration) / cycleDuration;
      const easeInOut = (value) => cubicBezierValue(value, .42, 0, .58, 1);
      state.scale = cycle <= .42
        ? .93 + easeInOut(cycle / .42) * .2
        : 1.13 - easeInOut((cycle - .42) / .58) * .2;
      if (cycle >= .42 && cycle < .48) {
        state.opacity = 1 - easeInOut((cycle - .42) / .06) * .35;
      } else if (cycle >= .48 && cycle < .54) {
        state.opacity = .65 + easeInOut((cycle - .48) / .06) * .35;
      }
    }
    return state;
  }

  function drawGameOrbits(ctx, width, height, state) {
    ctx.save();
    ctx.translate(width / 2, height * .37);
    ctx.lineWidth = Math.max(2, width * .004);
    ctx.shadowColor = '#20bfff';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = 'rgba(80,224,255,.82)';
    ctx.beginPath();
    ctx.ellipse(0, 0, width * .39, height * .2, state.orbitOne * Math.PI / 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(133,93,255,.5)';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * .28, height * .38, state.orbitTwo * Math.PI / 180, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function renderSceneContents(ctx, scene, width, height, elapsed, prepared = null) {
    const template = project.templateSnapshot || templates.find((item) => item.id === project.templateId);
    const game = template?.category === 'game';
    const sceneIndex = project.scenes.indexOf(scene);
    const gameState = game ? gameAnimationState(sceneIndex, elapsed) : null;
    const gradients = game ? ['#070b20', '#0e1338', '#050713'] : {
      'visual-birthday': ['#39283f', '#201c34', '#12111c'],
      'visual-travel': ['#59776a', '#263f46', '#171723'],
      'visual-memory': ['#745358', '#423146', '#171520']
    }[template?.visual] || ['#39283f', '#201c34', '#12111c'];
    const background = ctx.createLinearGradient(0, 0, width * .8, height);
    background.addColorStop(0, gradients[0]); background.addColorStop(.58, gradients[1]); background.addColorStop(1, gradients[2]);
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * .65, height * .3, 2, width * .65, height * .3, width * .68);
    glow.addColorStop(0, game ? 'rgba(25,180,255,.44)' : template?.visual === 'visual-travel' ? 'rgba(244,206,158,.35)' : 'rgba(255,152,166,.36)'); glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);

    const source = prepared?.video || prepared?.image;
    if (source) drawCover(ctx, source, width, height, MEDIA_OVERLAY_OPACITY, scene);

    if (game) drawGameOrbits(ctx, width, height, gameState);
    const pulse = game
      ? sceneIndex === 0 || sceneIndex === 2 ? gameState.scale : 1 + Math.sin(elapsed * 4.2) * .035
      : 1 + Math.sin(elapsed * 1.5) * .018;
    ctx.save();
    ctx.translate(width / 2, height * .37);
    ctx.rotate((gameState?.rotation || 0) * Math.PI / 180);
    ctx.scale(pulse, pulse);
    if (gameState) ctx.globalAlpha = gameState.opacity;
    ctx.beginPath(); ctx.arc(0, 0, width * .2, 0, Math.PI * 2);
    const orb = ctx.createRadialGradient(-width * .06, -width * .07, width * .01, 0, 0, width * .21);
    orb.addColorStop(0, game ? '#d9fcff' : '#ffe8cf'); orb.addColorStop(.42, game ? '#37c3ff' : project.templateId === 'travel' ? '#f2b88e' : '#f394a0'); orb.addColorStop(1, game ? 'rgba(89,74,255,0)' : 'rgba(198,133,184,0)');
    ctx.fillStyle = orb; ctx.shadowColor = game ? '#20bfff' : '#f49bb0'; ctx.shadowBlur = game ? gameState.shadowBlur : 35; ctx.fill();
    ctx.restore();

    ctx.save();
    const layout = textLayout.layoutSceneText(ctx, scene, width, height, game);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(10,8,16,.6)'; ctx.shadowBlur = 16;
    ctx.fillStyle = game ? '#83eeff' : '#ffd9c9';
    if (game) { ctx.shadowColor = '#26beff'; ctx.shadowBlur = 18; }
    textLayout.drawText(ctx, layout.kicker);
    ctx.fillStyle = game ? '#f0fbff' : '#fff7f4';
    if (game) { ctx.shadowColor = '#337aff'; ctx.shadowBlur = 25; }
    textLayout.drawText(ctx, layout.title);
    ctx.fillStyle = game ? '#bad9ff' : '#e8dce8';
    textLayout.drawText(ctx, layout.caption);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `${Math.round(width * .023)}px "DM Sans", sans-serif`;
    const index = project.scenes.indexOf(scene) + 1;
    ctx.fillText(`${String(index).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`, width - width * .08, height - height * .045);
  }

  function drawScene(ctx, scene, width, height, elapsed, prepared = null, transitionSurface = null) {
    const config = transitions.normalizeTransition(scene.transition);
    const state = transitions.evaluateTransition(config, elapsed, scene.duration, width, height);
    const sceneIndex = project.scenes.indexOf(scene);
    const nextScene = project.scenes[sceneIndex + 1];
    if (state.phase === 'out'
      && transitions.normalizeTransition(nextScene?.transition).type === 'cross-dissolve') {
      renderSceneContents(ctx, scene, width, height, elapsed, prepared);
      return;
    }
    if (config.type === 'cross-dissolve') {
      if (state.phase !== 'in') {
        renderSceneContents(ctx, scene, width, height, elapsed, prepared);
        return;
      }
      if (!transitionSurface?.context) {
        throw new Error('Không khởi tạo được vùng dựng hiệu ứng hoà tan.');
      }
      transitionSurface.context.clearRect(0, 0, width, height);
      renderSceneContents(transitionSurface.context, scene, width, height, elapsed, prepared);
      const outgoing = transitionSurface.outgoingFrame
        || (transitionSurface.hasOutgoingFrame ? transitionSurface.outgoingCanvas : null);
      transitions.drawCrossDissolve(
        ctx, outgoing, transitionSurface.canvas, width, height, state.alpha
      );
      return;
    }
    if (['none', 'cut', 'fade'].includes(config.type)) {
      renderSceneContents(ctx, scene, width, height, elapsed, prepared);
      if (config.type === 'fade' && state.alpha < 1) {
        ctx.fillStyle = `rgba(16,14,24,${1 - state.alpha})`;
        ctx.fillRect(0, 0, width, height);
      }
      return;
    }

    if (!transitionSurface?.context) throw new Error('Không khởi tạo được vùng dựng hiệu ứng chuyển cảnh.');
    transitionSurface.context.clearRect(0, 0, width, height);
    renderSceneContents(transitionSurface.context, scene, width, height, elapsed, prepared);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#100e18';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.filter = state.blur ? `blur(${state.blur}px)` : 'none';
    ctx.translate(width / 2 + state.translateX, height / 2 + state.translateY);
    ctx.rotate(state.rotation);
    ctx.scale(state.scale, state.scale);
    ctx.drawImage(transitionSurface.canvas, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  function waitForMediaEvent(media, successEvent, timeoutMs, timeoutMessage, signal, start) {
    return new Promise((resolve, reject) => {
      const finish = (callback, value) => {
        clearTimeout(timer);
        media.removeEventListener(successEvent, onSuccess);
        media.removeEventListener('error', onError);
        signal?.removeEventListener('abort', onAbort);
        callback(value);
      };
      const onSuccess = () => finish(resolve);
      const onError = () => finish(reject, new Error('Không giải mã được media.'));
      const onAbort = () => finish(reject, new Error('Đã hủy xuất video.'));
      const timer = setTimeout(() => finish(reject, new Error(timeoutMessage)), timeoutMs);
      media.addEventListener(successEvent, onSuccess, { once: true });
      media.addEventListener('error', onError, { once: true });
      signal?.addEventListener('abort', onAbort, { once: true });
      if (signal?.aborted) { onAbort(); return; }
      start();
    });
  }

  function connectSourceVideoAudio(video, scene, index, audioContext, masterGain) {
    if (!audioContext || !masterGain || audioMixer.normalizeSceneGain(scene.sourceAudioGain) <= 0) {
      return { warnings: [], release: null };
    }
    try {
      const audioSource = audioContext.createMediaElementSource(video);
      const gain = audioContext.createGain();
      gain.gain.value = audioMixer.normalizeSceneGain(scene.sourceAudioGain);
      audioSource.connect(gain).connect(masterGain);
      video.muted = false;
      let released = false;
      return {
        warnings: [],
        release: () => {
          if (released) return;
          released = true;
          audioSource.disconnect();
          gain.disconnect();
          video.muted = true;
        }
      };
    } catch (error) {
      video.muted = true;
      return {
        warnings: [`Cảnh ${index + 1}: không thể trộn âm thanh gốc (${error.message}).`],
        release: null
      };
    }
  }

  async function prepareSceneMedia(scene, index, audioContext, masterGain, signal) {
    const url = mediaUrls.get(scene.id);
    if (!url || scene.mediaMissing) return { media: null, warnings: [] };
    let video = null, image = null;
    try {
      if (/\.(mp4|webm|mov)$/i.test(scene.fileName)) {
        video = document.createElement('video');
        video.preload = 'auto';
        video.playsInline = true;
        video.loop = false;
        video.muted = true;
        video.crossOrigin = 'anonymous';
        await waitForMediaEvent(video, 'loadedmetadata', 20_000, 'Thời gian chờ metadata video đã hết.', signal, () => {
          video.src = url;
          video.load();
        });
        if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) {
          throw new Error('Video thiếu metadata hợp lệ.');
        }
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          await waitForMediaEvent(video, 'loadeddata', 20_000, 'Thời gian chờ giải mã khung hình video đã hết.', signal, () => {
            video.load();
          });
        }
        scene.mediaWidth = video.videoWidth;
        scene.mediaHeight = video.videoHeight;
        scene.videoDuration = video.duration;
        const trim = videoTrim.normalize(scene, video.duration);
        scene.trimStart = trim.start;
        scene.trimEnd = trim.end;
        video.addEventListener('timeupdate', () => loopTrimmedVideo(video, scene));
        video.addEventListener('ended', () => loopTrimmedVideo(video, scene));
        if (trim.start > 0) {
          await waitForMediaEvent(video, 'seeked', 10_000, 'Thời gian chờ tua video đã hết.', signal, () => {
            video.currentTime = trim.start;
          });
        }
        updateOutputQualityWarning();
        const audio = connectSourceVideoAudio(video, scene, index, audioContext, masterGain);
        return { media: { video, releaseAudio: audio.release }, warnings: audio.warnings };
      }

      image = new Image();
      image.decoding = 'async';
      await waitForMediaEvent(image, 'load', 20_000, 'Thời gian chờ tải ảnh đã hết.', signal, () => {
        image.src = url;
      });
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > MAX_MEDIA_PIXELS) {
        throw new Error('Ảnh thiếu kích thước hợp lệ hoặc quá lớn.');
      }
      scene.mediaWidth = image.naturalWidth;
      scene.mediaHeight = image.naturalHeight;
      updateOutputQualityWarning();
      if (/\.gif$/i.test(scene.fileName)) return { media: { image }, warnings: [] };
      const scale = Math.min(1, MAX_PREPARED_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
      const bitmap = document.createElement('canvas');
      bitmap.width = Math.max(1, Math.round(image.naturalWidth * scale));
      bitmap.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const bitmapContext = bitmap.getContext('2d');
      if (!bitmapContext) throw new Error('Không tạo được vùng xử lý ảnh.');
      bitmapContext.drawImage(image, 0, 0, bitmap.width, bitmap.height);
      image.removeAttribute('src');
      return { media: { image: bitmap }, warnings: [] };
    } catch (error) {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      if (image) image.removeAttribute('src');
      throw new Error(`Cảnh ${index + 1} "${scene.title}": không thể giải mã media đã chọn (${error.message}).`);
    }
  }

  function releasePreparedScene(media) {
    if (media?.video) {
      media.releaseAudio?.();
      media.video.pause();
      media.video.removeAttribute('src');
      media.video.load();
    }
    if (media?.image) {
      media.image.width = 0;
      media.image.height = 0;
    }
  }

  async function preflightExportContent(ctx, width, height, transitionSurface, signal) {
    let firstSceneMedia = null;
    try {
      for (let index = 0; index < project.scenes.length; index++) {
        const scene = project.scenes[index];
        let preparedMedia = null;
        try {
          const prepared = await prepareSceneMedia(scene, index, null, null, signal);
          preparedMedia = prepared.media;
          if (preparedMedia?.video) {
            await withAbort(preparedMedia.video.play(), signal);
            if (preparedMedia.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
              throw new Error('Video không giải mã được khung hình đầu tiên.');
            }
            preparedMedia.video.pause();
          }
          drawScene(ctx, scene, width, height, 0, preparedMedia, transitionSurface);
          if (index === 0) {
            firstSceneMedia = preparedMedia;
            preparedMedia = null;
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (message.startsWith(`Cảnh ${index + 1} "${scene.title}"`)) throw error;
          throw new Error(`Cảnh ${index + 1} "${scene.title}": không thể dựng nội dung trước khi xuất (${message}).`);
        } finally {
          releasePreparedScene(preparedMedia);
        }
      }
      return firstSceneMedia;
    } catch (error) {
      releasePreparedScene(firstSceneMedia);
      throw error;
    }
  }

  function withAbort(promise, signal) {
    if (!signal) return promise;
    if (signal.aborted) return Promise.reject(new Error('Đã hủy xuất video.'));
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        signal.removeEventListener('abort', onAbort);
        reject(new Error('Đã hủy xuất video.'));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      promise.then(
        (value) => { signal.removeEventListener('abort', onAbort); resolve(value); },
        (error) => { signal.removeEventListener('abort', onAbort); reject(error); }
      );
    });
  }

  function waitUntil(deadline, signal) {
    return new Promise((resolve, reject) => {
      let timer = 0;
      const cleanup = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        cleanup();
        reject(new Error('Đã hủy xuất video.'));
      };
      const checkDeadline = () => {
        if (signal.aborted) {
          onAbort();
          return;
        }
        const remaining = deadline - performance.now();
        if (remaining <= 0) {
          cleanup();
          resolve();
          return;
        }
        timer = setTimeout(checkDeadline, Math.ceil(remaining));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      checkDeadline();
    });
  }

  function waitForRecorderStop(stopEvent, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('MediaRecorder không dừng trong thời gian chờ.')), timeoutMs);
      stopEvent.then(
        () => { clearTimeout(timer); resolve(); },
        (error) => { clearTimeout(timer); reject(error); }
      );
    });
  }

  async function inspectRecordedVideo(url, signal) {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    try {
      await waitForMediaEvent(
        video,
        'loadeddata',
        10_000,
        'Không giải mã được khung hình đầu tiên của video đã xuất.',
        signal,
        () => {
          video.src = url;
          video.load();
        }
      );
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) {
        throw new Error('Video không có khung hình giải mã được.');
      }
      const lastSeekableRange = video.seekable.length - 1;
      const duration = Number.isFinite(video.duration)
        ? video.duration
        : lastSeekableRange >= 0 ? video.seekable.end(lastSeekableRange) : 0;
      return { duration: Number.isFinite(duration) && duration > 0 ? duration : 0 };
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error(`Không thể xác thực video đã xuất bằng bộ giải mã của trình duyệt: ${error.message}`);
    } finally {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  }

  async function exportVideo() {
    if (!project || exportBusy) return;
    const mimeType = supportedMimeType();
    if (!mimeType) { setStatus('Trình duyệt này chưa hỗ trợ xuất WebM bằng MediaRecorder. Hãy thử Chrome hoặc Edge mới.', true); return; }
    const unavailableMedia = exportQuality.findUnavailableMediaScenes(project.scenes, new Set(mediaUrls.keys()));
    if (unavailableMedia.length) {
      const sceneLabels = unavailableMedia.map(({ index, scene }) => `Cảnh ${index + 1} "${scene.title}"`);
      setStatus(`Không thể xuất vì media đã chọn chưa sẵn sàng: ${sceneLabels.join(', ')}. Hãy khôi phục hoặc chọn lại media trước khi xuất.`, true);
      return;
    }
    const highResolution = elements.exportResolution.value === '1080';
    const fps = Number(elements.exportFps.value);
    const bitrate = Number(elements.exportBitrate.value);
    const canvas = document.createElement('canvas');
    const ratio = outputDimensions(project.format, highResolution ? 1080 : 720);
    canvas.width = ratio[0]; canvas.height = ratio[1];
    const ctx = canvas.getContext('2d');
    if (!ctx) { setStatus('Không khởi tạo được vùng dựng video trên trình duyệt này.', true); return; }
    if (typeof canvas.captureStream !== 'function') {
      setStatus('Trình duyệt này không hỗ trợ ghi luồng Canvas. Hãy thử Chrome hoặc Edge mới.', true);
      return;
    }
    let stream;
    try {
      stream = canvas.captureStream(fps);
    } catch (error) {
      setStatus(`Không thể khởi tạo luồng ghi video. ${error.message}`, true);
      return;
    }
    let audioContext = null, audioDestination = null, audioElement = null, preparedMedia = null, recorder = null;
    let recorderStopped = null, recorderCompletion = null, recorderVideoBitrate = 0;
    let recorderStarted = false, recorderDidStop = false, recorderFailure = null;
    let recorderStartedAt = 0, recorderStoppedAt = 0, downloadUrl = '';
    let masterGain = null, musicDuckingGain = null, musicFadeGain = null, musicSettingsForExport = null;
    let musicLoopHandler = null, musicEndedHandler = null, transitionSurface = null;
    const warnings = [];
    const controller = new AbortController();
    exportAbortController = controller;
    exportCancellationMessage = '';
    exportCancellationIsError = false;
    const hasSourceVideo = project.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName));
    stopPreviewRenderLoop();
    exportBusy = true; toggleExport(true);
    elements.back.disabled = true;
    elements.format.disabled = true;
    elements.cancelExport.hidden = false;
    elements.exportResolution.disabled = true;
    elements.exportFps.disabled = true;
    elements.exportBitrate.disabled = true;
    [
      elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale,
      elements.transitionType, elements.transitionDirection, elements.transitionDuration,
      elements.transitionEasing, elements.transitionIntensity, elements.sceneAudioGain,
      elements.musicGain, elements.masterGain, elements.musicFadeIn, elements.musicFadeOut,
      elements.musicStart, elements.musicEnd, elements.musicDucking,
      elements.videoTrimStart, elements.videoTrimEnd
    ].forEach((input) => { input.disabled = true; });
    elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">◌</span> Đang xuất…'; });
    elements.exportHint.textContent = `Đang dựng WebM ${ratio[0]}×${ratio[1]} · ${fps} FPS. Giữ trang mở và ở nền trước.`;
    setStatus('Đang dựng các cảnh và mã hóa tệp WebM…');
    const originalId = activeSceneId;
    const frameInterval = 1000 / fps;
    let renderedFrameIntervals = 0;
    let renderedFrameSpanMs = 0;
    let missedFrameDeadlines = 0;
    let nextPerformanceUpdate = performance.now() + 1000;
    try {
      await withAbort(document.fonts?.ready || Promise.resolve(), controller.signal);
      if (project.scenes.some((scene) => !['none', 'fade'].includes(transitions.normalizeTransition(scene.transition).type))) {
        const surfaceCanvas = document.createElement('canvas');
        surfaceCanvas.width = canvas.width;
        surfaceCanvas.height = canvas.height;
        const surfaceContext = surfaceCanvas.getContext('2d');
        if (!surfaceContext) throw new Error('Không khởi tạo được vùng dựng hiệu ứng chuyển cảnh.');
        transitionSurface = { canvas: surfaceCanvas, context: surfaceContext };
        if (project.scenes.some((scene) => transitions.normalizeTransition(scene.transition).type === 'cross-dissolve')) {
          const outgoingCanvas = document.createElement('canvas');
          outgoingCanvas.width = canvas.width;
          outgoingCanvas.height = canvas.height;
          const outgoingContext = outgoingCanvas.getContext('2d');
          if (!outgoingContext) throw new Error('Không khởi tạo được khung hình cảnh trước cho hiệu ứng hoà tan.');
          transitionSurface.outgoingCanvas = outgoingCanvas;
          transitionSurface.outgoingContext = outgoingContext;
        }
      }
      preparedMedia = await preflightExportContent(ctx, canvas.width, canvas.height, transitionSurface, controller.signal);
      if (project.scenes.length) {
        drawScene(ctx, project.scenes[0], canvas.width, canvas.height, 0, preparedMedia, transitionSurface);
      }
      if (audioUrl || hasSourceVideo) {
        if (typeof AudioContext === 'undefined') {
          throw new Error('Trình duyệt này không hỗ trợ trộn âm thanh. Hãy thử Chrome hoặc Edge mới.');
        }
        audioContext = new AudioContext();
        audioDestination = audioContext.createMediaStreamDestination();
        audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
        masterGain = audioContext.createGain();
        const compressor = audioContext.createDynamicsCompressor();
        const audioSettings = audioMixer.normalizeAudioSettings(project.audioSettings);
        masterGain.gain.value = audioSettings.masterGain;
        compressor.threshold.value = -6;
        compressor.knee.value = 3;
        compressor.ratio.value = 12;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.25;
        masterGain.connect(compressor);
        compressor.connect(audioDestination);
        compressor.connect(audioContext.destination);
        if (audioUrl) {
          audioElement = new Audio();
          audioElement.crossOrigin = 'anonymous';
          audioElement.preload = 'auto';
          await waitForMediaEvent(audioElement, 'loadedmetadata', 20_000, 'Thời gian chờ metadata nhạc nền đã hết.', controller.signal, () => {
            audioElement.src = audioUrl;
            audioElement.load();
          });
          const settings = audioMixer.normalizeAudioSettings(audioSettings, audioElement.duration);
          musicSettingsForExport = settings;
          const musicStart = settings.musicStart;
          const musicEnd = settings.musicEnd || settings.musicDuration || audioElement.duration;
          if (!(musicEnd > musicStart)) throw new Error('Khoảng cắt nhạc nền không hợp lệ.');
          audioElement.currentTime = musicStart;
          musicLoopHandler = () => {
            if (audioElement.currentTime >= musicEnd) {
              const segmentDuration = musicEnd - musicStart;
              audioElement.currentTime = musicStart + ((audioElement.currentTime - musicStart) % segmentDuration);
            }
          };
          audioElement.addEventListener('timeupdate', musicLoopHandler);
          musicEndedHandler = () => {
            if (controller.signal.aborted) return;
            audioElement.currentTime = musicStart;
            audioElement.play().catch((error) => warnings.push(`Không thể lặp nhạc nền: ${error.message}`));
          };
          audioElement.addEventListener('ended', musicEndedHandler);
          const source = audioContext.createMediaElementSource(audioElement);
          const musicGain = audioContext.createGain();
          musicDuckingGain = audioContext.createGain();
          musicFadeGain = audioContext.createGain();
          musicGain.gain.value = settings.musicGain;
          musicDuckingGain.gain.value = 1;
          source.connect(musicGain).connect(musicDuckingGain).connect(musicFadeGain).connect(masterGain);
        }
        await withAbort(audioContext.resume(), controller.signal);
      }
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorderStopped = new Promise((resolve) => {
        recorder.addEventListener('stop', () => {
          recorderDidStop = true;
          recorderStoppedAt = performance.now();
          resolve();
        }, { once: true });
      });
      recorderCompletion = new Promise((resolve, reject) => {
        recorder.addEventListener('error', () => {
          recorderFailure = new Error('Lỗi trong khi mã hóa video.');
          controller.abort();
          reject(recorderFailure);
        }, { once: true });
        recorderStopped.then(resolve);
      });
      // The export loop races this promise and reports its rejection from the catch block.
      recorderCompletion.catch(() => {});
      recorder.start(250);
      recorderStarted = true;
      recorderStartedAt = performance.now();
      recorderVideoBitrate = Number(recorder.videoBitsPerSecond);
      if (!Number.isFinite(recorderVideoBitrate) || recorderVideoBitrate <= 0) recorderVideoBitrate = 0;
      let elapsedAll = 0;
      for (let sceneIndex = 0; sceneIndex < project.scenes.length && !controller.signal.aborted; sceneIndex++) {
        const scene = project.scenes[sceneIndex];
        const prepared = sceneIndex === 0 && preparedMedia
          ? { media: preparedMedia, warnings: [] }
          : await Promise.race([
            prepareSceneMedia(scene, sceneIndex, audioContext, masterGain, controller.signal),
            recorderCompletion
          ]);
        preparedMedia = prepared.media;
        warnings.push(...prepared.warnings);
        const media = preparedMedia;
        const sceneVideo = media?.video;
        if (sceneIndex === 0 && sceneVideo && audioContext && masterGain) {
          const audio = connectSourceVideoAudio(sceneVideo, scene, sceneIndex, audioContext, masterGain);
          media.releaseAudio = audio.release;
          warnings.push(...audio.warnings);
        }
        if (musicDuckingGain && audioContext) {
          const hasAudibleVideo = Boolean(sceneVideo && audioMixer.normalizeSceneGain(scene.sourceAudioGain) > 0);
          const ducking = audioMixer.normalizeAudioSettings(project.audioSettings).ducking;
          musicDuckingGain.gain.setTargetAtTime(hasAudibleVideo ? 1 - ducking : 1, audioContext.currentTime, 0.05);
        }
        const isFirstScene = sceneIndex === 0;
        const isLastScene = sceneIndex === project.scenes.length - 1;
        if (audioElement && musicFadeGain && audioContext && (isFirstScene || isLastScene)) {
          const audioNow = audioContext.currentTime;
          if (isFirstScene) {
            const lastDuration = Number(project.scenes[project.scenes.length - 1].duration);
            const fadeOut = Math.min(musicSettingsForExport.fadeOut, lastDuration / 2);
            let fadeIn = Math.min(musicSettingsForExport.fadeIn, Math.max(0, totalDuration() - fadeOut));
            if (isLastScene) fadeIn = Math.min(fadeIn, Number(scene.duration) - fadeOut);
            musicFadeGain.gain.cancelScheduledValues(audioNow);
            musicFadeGain.gain.setValueAtTime(0, audioNow);
            if (fadeIn > 0) musicFadeGain.gain.linearRampToValueAtTime(1, audioNow + fadeIn);
            else musicFadeGain.gain.setValueAtTime(1, audioNow);
            if (isLastScene && fadeOut > 0) {
              const fadeOutStart = audioNow + Math.max(fadeIn, Number(scene.duration) - fadeOut);
              musicFadeGain.gain.setValueAtTime(1, fadeOutStart);
              musicFadeGain.gain.linearRampToValueAtTime(0, audioNow + Number(scene.duration));
            }
          } else {
            const fadeOut = Math.min(musicSettingsForExport.fadeOut, Number(scene.duration) / 2);
            if (fadeOut > 0) {
              const fadeOutStart = audioNow + Number(scene.duration) - fadeOut;
              musicFadeGain.gain.setValueAtTime(1, fadeOutStart);
              musicFadeGain.gain.linearRampToValueAtTime(0, audioNow + Number(scene.duration));
            }
          }
        }
        if (sceneIndex === 0 && audioElement) {
          await Promise.race([withAbort(audioElement.play(), controller.signal), recorderCompletion]);
        }
        if (sceneVideo) {
          const trim = videoTrim.normalize(scene, sceneVideo.duration);
          sceneVideo.currentTime = trim?.start || 0;
          try {
            await Promise.race([withAbort(sceneVideo.play(), controller.signal), recorderCompletion]);
          } catch (error) {
            if (controller.signal.aborted) throw error;
            throw new Error(`Cảnh ${sceneIndex + 1} "${scene.title}": không thể phát video nguồn (${error.message}).`);
          }
        }
        const sceneStart = performance.now();
        let frameDeadline = sceneStart;
        let previousFrameAt = null;
        while (!controller.signal.aborted && performance.now() - sceneStart < scene.duration * 1000) {
          await Promise.race([waitUntil(frameDeadline, controller.signal), recorderCompletion]);
          const frameAt = performance.now();
          const elapsed = (frameAt - sceneStart) / 1000;
          if (elapsed >= scene.duration) break;
          drawScene(ctx, scene, canvas.width, canvas.height, elapsed, preparedMedia, transitionSurface);
          const frameFinishedAt = performance.now();
          if (previousFrameAt !== null) {
            renderedFrameIntervals++;
            renderedFrameSpanMs += frameFinishedAt - previousFrameAt;
          }
          previousFrameAt = frameFinishedAt;
          const overall = elapsedAll + elapsed;
          elements.progress.style.width = `${Math.min(100, overall / totalDuration() * 100)}%`;
          elements.currentTime.textContent = formatTime(overall);
          frameDeadline += frameInterval;
          if (frameFinishedAt > frameDeadline) {
            const missed = Math.ceil((frameFinishedAt - frameDeadline) / frameInterval);
            missedFrameDeadlines += missed;
            frameDeadline += missed * frameInterval;
          }
          if (frameFinishedAt >= nextPerformanceUpdate) {
            const measuredFps = exportQuality.estimateRenderFps(renderedFrameIntervals, renderedFrameSpanMs);
            const shortfall = exportQuality.isBelowTargetFps(measuredFps, fps);
            elements.exportHint.textContent = `Đang dựng ${ratio[0]}×${ratio[1]} · vẽ khoảng ${measuredFps.toFixed(0)}/${fps} FPS${shortfall ? ` · đã trễ ${missedFrameDeadlines} mốc khung hình` : ''}.`;
            nextPerformanceUpdate = frameFinishedAt + 1000;
          }
        }
        const nextScene = project.scenes[sceneIndex + 1];
        if (transitionSurface?.outgoingContext) {
          if (nextScene && transitions.normalizeTransition(nextScene.transition).type === 'cross-dissolve') {
            drawScene(ctx, scene, canvas.width, canvas.height, scene.duration, preparedMedia, transitionSurface);
            transitionSurface.outgoingContext.clearRect(0, 0, canvas.width, canvas.height);
            transitionSurface.outgoingContext.drawImage(canvas, 0, 0);
            transitionSurface.hasOutgoingFrame = true;
          } else {
            transitionSurface.hasOutgoingFrame = false;
          }
        }
        releasePreparedScene(preparedMedia);
        preparedMedia = null;
        elapsedAll += scene.duration;
      }
      if (recorder.state !== 'inactive') recorder.stop();
      await waitForRecorderStop(recorderStopped, 5000);
      await recorderCompletion;
      if (controller.signal.aborted) {
        setStatus('Đã hủy xuất video.');
        elements.exportHint.textContent = 'Quá trình xuất đã được hủy; không tạo tệp.';
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) throw new Error('Tệp video được tạo nhưng không có dữ liệu.');
      downloadUrl = URL.createObjectURL(blob);
      const { duration: outputDuration } = await inspectRecordedVideo(downloadUrl, controller.signal);
      if (controller.signal.aborted && !recorderFailure) {
        URL.revokeObjectURL(downloadUrl);
        downloadUrl = '';
        const cancellationMessage = exportCancellationMessage || 'Đã hủy xuất video.';
        setStatus(cancellationMessage, exportCancellationIsError);
        elements.exportHint.textContent = `${cancellationMessage} Không tạo tệp.`;
        return;
      }
      const link = document.createElement('a');
      link.href = downloadUrl; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}.webm`;
      document.body.append(link); link.click(); link.remove();
      const handedOffUrl = downloadUrl;
      setTimeout(() => URL.revokeObjectURL(handedOffUrl), 60_000);
      downloadUrl = '';
      const warningText = warnings.length ? ` Cần lưu ý: ${warnings.join(' ')}` : '';
      const measuredFps = exportQuality.estimateRenderFps(renderedFrameIntervals, renderedFrameSpanMs);
      const recordedDuration = recorderStoppedAt > recorderStartedAt
        ? (recorderStoppedAt - recorderStartedAt) / 1000
        : 0;
      const bitrateDuration = outputDuration || recordedDuration || totalDuration();
      const averageBitrate = exportQuality.estimateAverageBitrate(blob.size, bitrateDuration);
      const estimatedBytes = exportQuality.estimateOutputBytes(bitrate, totalDuration());
      const fpsShortfall = exportQuality.isBelowTargetFps(measuredFps, fps);
      const fpsSummary = ` FPS mục tiêu ${fps}; tốc độ vẽ Canvas ước tính ${measuredFps.toFixed(1)} FPS; FPS mã hóa WebM chưa được đo trực tiếp.`;
      const bitrateMethod = outputDuration
        ? 'đo theo metadata WebM'
        : recordedDuration ? 'đo theo thời gian ghi' : 'ước tính theo thời lượng timeline';
      const recorderBitrateSummary = recorderVideoBitrate
        ? `MediaRecorder báo bitrate video ${(recorderVideoBitrate / 1_000_000).toFixed(1)} Mbps`
        : 'MediaRecorder không cung cấp bitrate video';
      const bitrateSummary = ` Bitrate trung bình toàn tệp ${bitrateMethod}: ${(averageBitrate / 1_000_000).toFixed(1)} Mbps; ${recorderBitrateSummary} (mục tiêu ${(bitrate / 1_000_000).toFixed(1)} Mbps). Kích thước ước tính cho phần video ${(estimatedBytes / 1_000_000).toFixed(1)} MB.`;
      const bitrateWarning = recorderVideoBitrate > 0 && recorderVideoBitrate < bitrate * 0.8
        ? ' Trình duyệt cấu hình bitrate video thấp hơn đáng kể so với mức đã chọn.'
        : '';
      const fpsWarning = fpsShortfall
        ? ` Thiết bị không duy trì được tốc độ đã chọn; đã trễ ${missedFrameDeadlines} mốc khung hình. Cân nhắc giảm FPS hoặc độ phân giải.`
        : '';
      setStatus(`Đã xuất ${link.download} (${(blob.size / 1_000_000).toFixed(1)} MB) dưới dạng WebM.${bitrateSummary}${fpsSummary}${bitrateWarning}${fpsWarning}${warningText}`, warnings.length > 0 || fpsShortfall || Boolean(bitrateWarning));
      elements.exportHint.textContent = `Hoàn tất: ${(blob.size / 1_000_000).toFixed(1)} MB; bitrate trung bình toàn tệp ${(averageBitrate / 1_000_000).toFixed(1)} Mbps; mục tiêu ${fps} FPS, vẽ Canvas ${measuredFps.toFixed(1)} FPS; FPS mã hóa chưa đo trực tiếp.`;
      elements.progress.style.width = '100%'; elements.currentTime.textContent = formatTime(totalDuration());
    } catch (error) {
      let cleanupIssue = '';
      if (recorderStarted && recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (stopError) {
          cleanupIssue = `Không thể dừng MediaRecorder: ${stopError.message}`;
        }
      }
      const recorderStopTimedOut = error.message?.includes('MediaRecorder không dừng trong thời gian chờ.');
      if (recorderStarted && recorderStopped && !recorderDidStop && !recorderStopTimedOut) {
        try {
          await waitForRecorderStop(recorderStopped, 5000);
        } catch (stopError) {
          cleanupIssue = [cleanupIssue, stopError.message].filter(Boolean).join(' ');
        }
      } else if (recorderStopTimedOut) {
        cleanupIssue = error.message;
      }
      if (recorderStarted && recorderCompletion && (recorderDidStop || recorderFailure)) {
        await recorderCompletion.catch((completionError) => {
          if (!controller.signal.aborted) error = completionError;
        });
      }
      if (recorderFailure) error = recorderFailure;
      if (controller.signal.aborted && !recorderFailure) {
        const cancellationMessage = cleanupIssue
          ? `${exportCancellationMessage || 'Đã hủy xuất video.'} ${cleanupIssue}`
          : exportCancellationMessage || 'Đã hủy xuất video.';
        setStatus(cancellationMessage, exportCancellationIsError || Boolean(cleanupIssue));
        elements.exportHint.textContent = cleanupIssue
          ? `${cancellationMessage} Không tạo tệp hoàn chỉnh.`
          : 'Quá trình xuất đã được hủy; không tạo tệp.';
      } else {
        const message = [error.message || 'Không xuất được video. Hãy thử giảm thời lượng hoặc tệp nguồn.', cleanupIssue].filter(Boolean).join(' ');
        setStatus(message, true);
        elements.exportHint.textContent = message;
      }
    } finally {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      exportAbortController = null;
      exportCancellationMessage = '';
      exportCancellationIsError = false;
      if (audioElement) {
        if (musicLoopHandler) audioElement.removeEventListener('timeupdate', musicLoopHandler);
        if (musicEndedHandler) audioElement.removeEventListener('ended', musicEndedHandler);
        audioElement.pause();
        audioElement.src = '';
      }
      if (transitionSurface) {
        transitionSurface.canvas.width = 0;
        transitionSurface.canvas.height = 0;
        if (transitionSurface.outgoingCanvas) {
          transitionSurface.outgoingCanvas.width = 0;
          transitionSurface.outgoingCanvas.height = 0;
        }
      }
      releasePreparedScene(preparedMedia);
      if (audioContext) await audioContext.close().catch(() => {});
      stream.getTracks().forEach((track) => track.stop());
      activeSceneId = originalId; renderAll();
      exportBusy = false; elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">↧</span> Xuất video'; });
      startPreviewRenderLoop();
      elements.back.disabled = false;
      elements.format.disabled = false;
      elements.cancelExport.hidden = true;
      elements.cancelExport.disabled = false;
      elements.exportResolution.disabled = false;
      elements.exportFps.disabled = false;
      elements.exportBitrate.disabled = false;
      [
        elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale,
        elements.transitionType, elements.transitionDirection, elements.transitionDuration,
        elements.transitionEasing, elements.transitionIntensity, elements.sceneAudioGain,
        elements.musicGain, elements.masterGain, elements.musicFadeIn, elements.musicFadeOut,
        elements.musicStart, elements.musicEnd, elements.musicDucking,
        elements.videoTrimStart, elements.videoTrimEnd
      ].forEach((input) => { input.disabled = false; });
      toggleExport(true);
    }
  }

  function cancelExport(message = 'Đang hủy xuất video…', error = false) {
    exportCancellationMessage = message === 'Đang hủy xuất video…' ? 'Đã hủy xuất video.' : message;
    exportCancellationIsError = error;
    exportAbortController?.abort();
    elements.cancelExport.disabled = true;
    setStatus(message, error);
  }

  async function toggleAudioPreview() {
    const enabled = elements.soundToggle.getAttribute('aria-pressed') !== 'true';
    const video = elements.mediaLayer.querySelector('video');
    const hasVideoInProject = project?.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName));
    if (!enabled) {
      previewAudioEnabled = false;
      previewAudio?.pause();
      if (previewAudio) previewAudio.currentTime = project?.audioSettings?.musicStart || 0;
      disconnectActivePreviewVideo();
      if (video) {
        video.muted = true;
        video.play().catch(() => {});
      }
      elements.soundToggle.setAttribute('aria-pressed', 'false');
      setStatus('Đã tắt nghe thử bản phối âm thanh.');
      return;
    }
    if (!audioUrl && !video && !hasVideoInProject) {
      elements.audioInput.click();
      return;
    }
    if (typeof AudioContext === 'undefined') {
      setStatus('Trình duyệt này không hỗ trợ phát bản phối âm thanh.', true);
      return;
    }
    try {
      previewAudioContext ||= new AudioContext();
      await previewAudioContext.resume();
      previewAudioEnabled = true;
      connectPreviewMusic();
      if (previewAudio && audioUrl) {
        previewAudio.currentTime = project.audioSettings.musicStart;
        await previewAudio.play();
      }
      if (video) {
        if (!connectPreviewVideo(video, activeScene())) throw new Error('Không thể kết nối âm thanh video.');
        await video.play();
      }
      elements.soundToggle.setAttribute('aria-pressed', 'true');
      setStatus('Đang nghe thử bản phối gồm nhạc nền và âm thanh video.');
    } catch (error) {
      previewAudioEnabled = false;
      previewAudio?.pause();
      disconnectActivePreviewVideo();
      if (video) {
        video.muted = true;
        video.play().catch(() => {});
      }
      elements.soundToggle.setAttribute('aria-pressed', 'false');
      setStatus(`Không phát được bản phối âm thanh. ${error.message}`, true);
    }
  }

  async function handleAudio(file) {
    if (exportBusy) {
      setStatus('Hãy hủy hoặc chờ xuất video xong trước khi thay nhạc.', true);
      return;
    }
    if (!file) {
      const previousLocalAudioKey = localAudioKey || 'audio';
      disconnectPreviewMusic();
      previewAudio?.pause();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioFile = null;
      audioPendingUpload = false;
      localAudioSaved = false;
      localAudioKey = '';
      audioUrl = '';
      previewAudio = null;
      elements.audioName.textContent = 'Thêm tệp âm thanh';
      if (project) {
        project.audioPath = '';
        project.audioSizeBytes = 0;
        project.audioSettings = audioMixer.normalizeAudioSettings({
          ...project.audioSettings, musicStart: 0, musicEnd: 0, musicDuration: 0
        });
        saveProject();
      }
      renderAudioControls();
      setStatus('Đã gỡ nhạc nền.');
      removeLocalMedia(previousLocalAudioKey).catch((error) => {
        localMediaError = error.message || 'Không thể xóa nhạc nền cũ khỏi IndexedDB.';
        saveProject();
        setStatus(`Đã gỡ nhạc nền khỏi dự án nhưng không xóa được Blob cũ. ${localMediaError}`, true);
      });
      return;
    }
    const projectAtSelection = project;
    const localAudioKeyForFile = `audio:${crypto.randomUUID()}`;
    let stored = false;
    let applied = false;
    let nextUrl = '';
    let previewWarning = '';
    elements.audioInput.disabled = true;
    setStatus('Đang kiểm tra định dạng và metadata của âm thanh…');
    try {
      const audioMetadata = await inspectMediaFile(file, 'audio');
      if (project !== projectAtSelection) return;
      await storeLocalMedia(localAudioKeyForFile, file);
      stored = true;
      if (project !== projectAtSelection) return;
      nextUrl = URL.createObjectURL(file);
      disconnectPreviewMusic();
      previewAudio?.pause();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioFile = file;
      audioPendingUpload = true;
      localAudioSaved = true;
      localAudioKey = localAudioKeyForFile;
      audioUrl = nextUrl;
      previewAudio = createMusicPreview(audioUrl);
      if (previewAudioEnabled) {
        try {
          connectPreviewMusic();
          previewAudio.currentTime = project.audioSettings.musicStart;
          previewAudio.play().catch((error) => setStatus(`Không phát được nhạc nền. ${error.message}`, true));
        } catch (error) {
          setStatus(`Không thể phát thử nhạc nền. ${error.message}`, true);
        }
      }
      elements.audioName.textContent = audioFile.name;
      if (project) project.audioPath = '';
      if (project) {
        project.audioSizeBytes = file.size;
        project.audioSettings = audioMixer.normalizeAudioSettings({
          ...project.audioSettings,
          musicStart: 0,
          musicEnd: audioMetadata.duration,
          musicDuration: audioMetadata.duration
        }, audioMetadata.duration);
      }
      applied = true;
      localMediaError = '';
      const savedLocally = project ? saveProject() : true;
      renderAudioControls();
      setStatus(savedLocally
        ? 'Nhạc nền đã được xác thực và lưu trên thiết bị.'
        : 'Nhạc nền đang dùng trong phiên này nhưng metadata dự án không lưu được. Thay đổi này có thể mất khi tải lại trang.', !savedLocally);
      if (previewWarning) setStatus(previewWarning, true);
    } catch (error) {
      setStatus(error.message || 'Không thể đọc tệp âm thanh này.', true);
    } finally {
      if (stored && !applied) {
        removeLocalMedia(localAudioKeyForFile).catch((error) => console.warn('Không thể dọn nhạc nền chưa được thêm vào dự án.', error.message));
      }
      if (nextUrl && !applied) URL.revokeObjectURL(nextUrl);
      elements.audioInput.disabled = false;
      elements.audioInput.value = '';
    }
  }

  elements.inspectorTitle = $('#inspector-title');
  elements.templateGrid.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') event.target.closest('[data-template]')?.click();
  });
  elements.back.addEventListener('click', goBack);
  elements.addScene.addEventListener('click', addScene);
  elements.deleteScene.addEventListener('click', deleteScene);
  elements.undo.addEventListener('click', undoEdit);
  elements.redo.addEventListener('click', redoEdit);
  elements.duplicateScene.addEventListener('click', duplicateScene);
  elements.sceneList.addEventListener('keydown', (event) => {
    if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const item = event.target.closest('[data-scene]');
    if (!item) return;
    event.preventDefault();
    moveSceneBy(item.dataset.scene, event.key === 'ArrowUp' ? -1 : 1);
    elements.sceneList.querySelector(`[data-scene="${CSS.escape(item.dataset.scene)}"]`)?.focus();
  });
  let draggedSceneId = '';
  elements.sceneList.addEventListener('dragstart', (event) => {
    const item = event.target.closest('[data-scene]');
    if (!item) return;
    draggedSceneId = item.dataset.scene;
    item.classList.add('dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedSceneId);
    }
  });
  elements.sceneList.addEventListener('dragover', (event) => {
    const item = event.target.closest('[data-scene]');
    if (!item) return;
    event.preventDefault();
    elements.sceneList.querySelectorAll('.drag-over').forEach((card) => card.classList.remove('drag-over'));
    if (item.dataset.scene !== draggedSceneId) item.classList.add('drag-over');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  });
  elements.sceneList.addEventListener('drop', (event) => {
    const item = event.target.closest('[data-scene]');
    event.preventDefault();
    const sourceId = event.dataTransfer?.getData('text/plain') || draggedSceneId;
    reorderScene(sourceId, item?.dataset.scene || null);
    draggedSceneId = '';
  });
  elements.sceneList.addEventListener('dragend', () => {
    draggedSceneId = '';
    elements.sceneList.querySelectorAll('.dragging, .drag-over').forEach((card) => card.classList.remove('dragging', 'drag-over'));
  });
  document.addEventListener('keydown', (event) => {
    if (!project || !(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    if (key === 'y' || (key === 'z' && event.shiftKey)) redoEdit();
    else undoEdit();
  });
  elements.title.addEventListener('input', () => updateField('title'));
  elements.caption.addEventListener('input', () => updateField('caption'));
  elements.duration.addEventListener('input', () => updateField('duration'));
  elements.videoTrimStart.addEventListener('change', () => updateVideoTrim('trimStart'));
  elements.videoTrimEnd.addEventListener('change', () => updateVideoTrim('trimEnd'));
  elements.mediaPositionX.addEventListener('input', () => updateMediaCrop('mediaPositionX'));
  elements.mediaPositionY.addEventListener('input', () => updateMediaCrop('mediaPositionY'));
  elements.mediaScale.addEventListener('input', () => updateMediaCrop('mediaScale'));
  elements.transitionType.addEventListener('change', () => updateTransition('type'));
  elements.transitionDirection.addEventListener('change', () => updateTransition('direction'));
  elements.transitionDuration.addEventListener('input', () => updateTransition('duration'));
  elements.transitionEasing.addEventListener('change', () => updateTransition('easing'));
  elements.transitionIntensity.addEventListener('input', () => updateTransition('intensity'));
  elements.sceneAudioGain.addEventListener('input', updateSceneAudioGain);
  elements.musicGain.addEventListener('input', () => updateAudioSetting('musicGain'));
  elements.masterGain.addEventListener('input', () => updateAudioSetting('masterGain'));
  elements.musicFadeIn.addEventListener('input', () => updateAudioSetting('fadeIn'));
  elements.musicFadeOut.addEventListener('input', () => updateAudioSetting('fadeOut'));
  elements.musicDucking.addEventListener('input', () => updateAudioSetting('ducking'));
  elements.musicStart.addEventListener('change', () => updateAudioSetting('musicStart'));
  elements.musicEnd.addEventListener('change', () => updateAudioSetting('musicEnd'));
  elements.mediaInput.addEventListener('change', () => setSceneMedia(elements.mediaInput.files?.[0]));
  elements.removeMedia.addEventListener('click', removeSceneMedia);
  elements.audioInput.addEventListener('change', () => handleAudio(elements.audioInput.files?.[0]));
  elements.clearAudio.addEventListener('click', () => { elements.audioInput.value = ''; handleAudio(null); });
  elements.soundToggle.addEventListener('click', toggleAudioPreview);
  elements.format.addEventListener('change', setFormat);
  elements.exportResolution.addEventListener('change', () => {
    updateOutputQualityWarning();
    updateExportEstimate();
  });
  elements.exportFps.addEventListener('change', updateExportEstimate);
  elements.exportBitrate.addEventListener('change', updateExportEstimate);
  elements.play.addEventListener('click', playTimeline);
  elements.exportButtons.forEach((button) => button.addEventListener('click', exportVideo));
  elements.cancelExport.addEventListener('click', () => cancelExport());
  window.addEventListener('resize', () => updatePreviewRenderVariables());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && exportBusy) {
      cancelExport('Tab chuyển sang nền; đang hủy xuất để tránh lỗi. Hãy giữ tab ở trạng thái nền trước khi xuất lại.', true);
    }
  });
  elements.saveCloud.addEventListener('click', () => saveCloudProject(false));
  elements.projectList.addEventListener('click', (event) => {
    const openButton = event.target.closest('[data-project-open]');
    if (openButton) {
      openCloudProject(openButton.dataset.projectOpen);
      return;
    }
    const historyButton = event.target.closest('[data-history-project]');
    if (historyButton) {
      showProjectHistory(historyButton.dataset.historyProject, historyButton);
      return;
    }
    const restoreButton = event.target.closest('[data-restore-revision]');
    if (restoreButton) restoreCloudRevision(restoreButton.dataset.restoreRevision);
  });
  const mediaStyle = document.createElement('style');
  mediaStyle.textContent = `
    .media-layer { background-position: center; transition: opacity .3s, transform .08s ease-out; }
    .media-layer.visible { opacity: 1; mix-blend-mode: normal; }
    .media-crop-controls:not([hidden]) { display: grid; gap: 14px; padding-top: 8px; }
    .local-preview-image, .local-preview-video {
      display: block; width: 100%; height: 100%; object-fit: cover;
      object-position: var(--media-position-x, 50%) var(--media-position-y, 50%);
      opacity: ${MEDIA_OVERLAY_OPACITY};
    }
    .preview-copy { inset: 0; top: 0; left: 0; right: 0; }
    .preview-copy span {
      position: absolute; top: var(--scene-kicker-top); left: 0; right: 0; margin: 0;
      font: 600 var(--scene-kicker-size) 'DM Sans', sans-serif; line-height: 1;
      letter-spacing: var(--scene-kicker-spacing); white-space: pre;
      color: var(--scene-kicker-color); transform: none;
    }
    .preview-copy strong {
      position: absolute; top: var(--scene-title-top); left: 9%; right: 9%;
      font: 600 var(--scene-title-size)/var(--scene-title-leading) 'Space Grotesk', sans-serif;
      letter-spacing: var(--scene-title-spacing); white-space: pre; color: var(--scene-title-color);
    }
    .preview-copy small {
      position: absolute; top: var(--scene-caption-top); left: 11%; right: 11%; margin: 0;
      font: 400 var(--scene-caption-size)/var(--scene-caption-leading) 'DM Sans', sans-serif;
      letter-spacing: var(--scene-caption-spacing); white-space: pre;
      color: var(--scene-caption-color); display: block;
    }
    .preview-counter { right: var(--scene-counter-right); bottom: var(--scene-counter-bottom); font-size: var(--scene-counter-size); }
  `;
  document.head.append(mediaStyle);
  renderTemplateCards();
  document.fonts?.ready.then(() => {
    if (project) updatePreviewRenderVariables();
  });
  try {
    const saved = JSON.parse(localStorage.getItem(PROJECT_KEY) || 'null');
    if (saved?.templateId && openTemplate(saved.templateId, saved, saved.templateSnapshot)) {
      restoreLocalProjectMedia(saved);
    }
  } catch { localStorage.removeItem(PROJECT_KEY); }
  loadPublishedTemplates().catch((error) => {
    console.warn('Không tải được dữ liệu Supabase.', error.message);
    setStatus('Không kết nối được dịch vụ trực tuyến. Đang dùng dữ liệu trên thiết bị.');
  });
})();
