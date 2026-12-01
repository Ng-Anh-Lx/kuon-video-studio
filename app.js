(() => {
  'use strict';

  const sceneManager = window.VideoStudioSceneManager;
  if (!sceneManager) throw new Error('Không tải được mô-đun quản lý cảnh.');
  const exportQuality = window.VideoStudioExportQuality;
  if (!exportQuality) throw new Error('Không tải được mô-đun theo dõi chất lượng xuất.');
  const mediaCrop = window.VideoStudioMediaCrop;
  if (!mediaCrop) throw new Error('Không tải được mô-đun căn chỉnh media.');
  const transitions = window.VideoStudioTransitions;
  if (!transitions) throw new Error('Không tải được mô-đun chuyển cảnh.');
  const videoTrim = window.VideoStudioVideoTrim;
  if (!videoTrim) throw new Error('Không tải được mô-đun cắt video.');
  const textLayout = window.VideoStudioTextLayout;
  if (!textLayout) throw new Error('Không tải được mô-đun bố cục chữ.');
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    library: $('#library'), editor: $('#editor'), templateGrid: $('#template-grid'),
    back: $('#back-to-library'), editorTitle: $('#editor-title'), sceneList: $('#scene-list'),
    sceneCount: $('#scene-count'), addScene: $('#add-scene'), deleteScene: $('#delete-scene'),
    undo: $('#undo-action'), redo: $('#redo-action'), duplicateScene: $('#duplicate-scene'),
    title: $('#scene-title'), caption: $('#scene-caption'), duration: $('#scene-duration'),
    durationOutput: $('#duration-output'), durationTotal: $('#duration-total'),
    transition: $('#scene-transition'),
    previewFrame: $('#preview-frame'), previewArt: $('#preview-art'), previewCanvas: $('#preview-canvas'), mediaLayer: $('#media-layer'),
    previewTitle: $('#preview-title'), previewCaption: $('#preview-caption'),
    previewKicker: $('#preview-kicker'), previewLabel: $('#preview-scene-label'),
    previewCounter: $('#preview-counter'), format: $('#format-select'),
    mediaInput: $('#media-input'), mediaStatus: $('#media-status'), removeMedia: $('#remove-media'),
    mediaCropControls: $('#media-crop-controls'), mediaPositionX: $('#media-position-x'),
    mediaPositionXOutput: $('#media-position-x-output'), mediaPositionY: $('#media-position-y'),
    mediaPositionYOutput: $('#media-position-y-output'), mediaScale: $('#media-scale'),
    mediaScaleOutput: $('#media-scale-output'),
    videoTrimControls: $('#video-trim-controls'), videoTrimStart: $('#video-trim-start'),
    videoTrimEnd: $('#video-trim-end'), musicVolume: $('#music-volume'),
    musicVolumeOutput: $('#music-volume-output'), videoVolume: $('#video-volume'),
    videoVolumeOutput: $('#video-volume-output'),
    audioInput: $('#audio-input'), audioName: $('#audio-name'), clearAudio: $('#clear-audio'),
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
  let previewTransitionPreviousFrame = null;
  let transitionLayerCanvas = null;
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
      project: { ...project, scenes: project.scenes.map((scene) => ({ ...scene })) },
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
    project = { ...state.project, scenes: state.project.scenes.map((scene) => ({ ...scene })) };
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
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
          transition: transitions.normalizeTransition(scene.transition)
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
        music_volume: normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME),
        video_volume: normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME)
      };
      const { error } = await cloudClient.from('projects').upsert(record);
      let snapshotSaved = true;
      let saveError = error;
      if (error && /template_snapshot|audio_size_bytes|music_volume|video_volume/i.test(error.message || '')) {
        const compatibleRecord = { ...record };
        delete compatibleRecord.template_snapshot;
        delete compatibleRecord.audio_size_bytes;
        delete compatibleRecord.music_volume;
        delete compatibleRecord.video_volume;
        const retry = await cloudClient.from('projects').upsert(compatibleRecord);
        saveError = retry.error;
        if (!saveError) snapshotSaved = false;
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
      const saveMessage = snapshotSaved ? 'Dự án đã được lưu trên tài khoản.' : 'Dự án đã lưu. Chạy supabase/projects.sql để lưu bản phối âm thanh cùng các tính năng dữ liệu mới.';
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
      musicVolume: normalizeVolume(data.music_volume, DEFAULT_MUSIC_VOLUME),
      videoVolume: normalizeVolume(data.video_volume, DEFAULT_VIDEO_VOLUME),
      scenes: Array.isArray(data.scenes) ? data.scenes : []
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
        previewAudio = new Audio(audioUrl);
        previewAudio.loop = true;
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
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
          transition: transitions.normalizeTransition(scene.transition),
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
          await inspectMediaFile(file, 'audio');
          audioFile = file;
          audioPendingUpload = true;
          localAudioSaved = true;
          localAudioKey = audioKey;
          project.audioSizeBytes = file.size;
          disconnectPreviewMusic();
          previewAudio?.pause();
          audioUrl = URL.createObjectURL(file);
          previewAudio = new Audio(audioUrl);
          previewAudio.loop = true;
          previewAudio.preload = 'metadata';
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
    project = { templateId: id, name: saved?.name || template.name, category: template.category, templateSnapshot: templateSnapshot(template), format: saved?.format || templateFormat, audioSizeBytes: Number(saved?.audioSizeBytes) || 0, musicVolume: normalizeVolume(saved?.musicVolume, DEFAULT_MUSIC_VOLUME), videoVolume: normalizeVolume(saved?.videoVolume, DEFAULT_VIDEO_VOLUME), scenes: template.scenes.map(([kicker, title, caption, duration], index) => {
      const prior = saved?.scenes?.[index];
      const crop = mediaCrop.normalizeCropSettings(prior);
      return {
        id: prior?.id || uid(), kicker: prior?.kicker ?? kicker, title: prior?.title ?? title, caption: prior?.caption ?? caption,
        duration: Number(prior?.duration || duration), fileName: prior?.fileName || '', mediaPath: prior?.mediaPath || '',
        mediaSizeBytes: Number(prior?.mediaSizeBytes) || 0, mediaWidth: Number(prior?.mediaWidth) || 0,
        mediaHeight: Number(prior?.mediaHeight) || 0, videoDuration: Number(prior?.videoDuration) || 0,
        trimStart: Number(prior?.trimStart) || 0, trimEnd: Number(prior?.trimEnd) || 0,
        transition: transitions.normalizeTransition(prior?.transition),
        mediaPositionX: crop.x, mediaPositionY: crop.y,
        mediaScale: crop.scale, mediaMissing: Boolean(prior?.fileName)
      };
    }) };
    elements.editor.dataset.category = template.category || 'studio';
    if (saved?.scenes?.length > template.scenes.length) saved.scenes.slice(template.scenes.length, 12).forEach((scene) => {
      const crop = mediaCrop.normalizeCropSettings(scene);
      project.scenes.push({
        ...scene, mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
        videoDuration: Number(scene.videoDuration) || 0,
        trimStart: Number(scene.trimStart) || 0, trimEnd: Number(scene.trimEnd) || 0,
        transition: transitions.normalizeTransition(scene.transition),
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
    elements.play.disabled = false;
    renderScenes();
    renderActiveScene();
    elements.format.value = project.format;
    elements.previewFrame.classList.remove('ratio-portrait', 'ratio-square', 'ratio-landscape');
    elements.previewFrame.classList.add(`ratio-${project.format}`);
    const total = totalDuration();
    elements.durationTotal.textContent = formatTime(total);
    elements.totalTime.textContent = formatTime(total);
    elements.sceneCount.textContent = String(project.scenes.length);
    updateOutputQualityWarning();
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
      previewTransitionPreviousFrame = null;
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
    nodes.gain.gain.value = normalizeVolume(project?.musicVolume, DEFAULT_MUSIC_VOLUME);
    nodes.source.connect(nodes.gain).connect(previewAudioContext.destination);
    previewMusicElement = previewAudio;
    previewMusicSource = nodes.source;
    previewMusicGain = nodes.gain;
  }

  function connectPreviewVideo(video) {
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
      activePreviewVideoGain.gain.value = normalizeVolume(project?.videoVolume, DEFAULT_VIDEO_VOLUME);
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
    const musicVolume = normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME);
    const videoVolume = normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME);
    elements.musicVolume.value = String(Math.round(musicVolume * 100));
    elements.musicVolumeOutput.textContent = `${Math.round(musicVolume * 100)}%`;
    elements.videoVolume.value = String(Math.round(videoVolume * 100));
    elements.videoVolumeOutput.textContent = `${Math.round(videoVolume * 100)}%`;
    if (previewMusicGain) previewMusicGain.gain.value = musicVolume;
    if (activePreviewVideoGain) activePreviewVideoGain.gain.value = videoVolume;
  }

  function updateProjectVolume(field, input, output) {
    if (!project) return;
    if (exportBusy) {
      updateVolumeControls();
      return;
    }
    const volume = normalizeVolume(Number(input.value) / 100, field === 'musicVolume' ? DEFAULT_MUSIC_VOLUME : DEFAULT_VIDEO_VOLUME);
    project[field] = volume;
    output.textContent = `${Math.round(volume * 100)}%`;
    if (field === 'musicVolume' && previewMusicGain) previewMusicGain.gain.value = volume;
    if (field === 'videoVolume' && activePreviewVideoGain) activePreviewVideoGain.gain.value = volume;
    saveProject();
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
    elements.transition.value = transitions.normalizeTransition(scene.transition);
    scene.transition = elements.transition.value;
    elements.mediaPositionX.value = String(crop.x);
    elements.mediaPositionXOutput.textContent = `${crop.x}%`;
    elements.mediaPositionY.value = String(crop.y);
    elements.mediaPositionYOutput.textContent = `${crop.y}%`;
    elements.mediaScale.value = String(Math.round(crop.scale * 100));
    elements.mediaScaleOutput.textContent = `${Math.round(crop.scale * 100)}%`;
    elements.mediaCropControls.hidden = !hasMedia;
    const isVideo = hasMedia && /\.(mp4|webm|mov)$/i.test(scene.fileName);
    renderVideoTrimControls(scene, isVideo);
    updateVolumeControls();
    elements.durationOutput.textContent = `${scene.duration} giây`;
    elements.inspectorTitle.textContent = `Cảnh ${String(index + 1).padStart(2, '0')}`;
    elements.previewLabel.textContent = `CẢNH ${String(index + 1).padStart(2, '0')} · XEM TRƯỚC`;
    elements.previewArt.classList.toggle('game-intro-beat', project.category === 'game' && index === 0);
    elements.previewArt.classList.toggle('game-combat-beat', project.category === 'game' && index === 2);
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
          if (previewAudioEnabled) connectPreviewVideo(video);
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
      const sceneIndex = project.scenes.indexOf(scene);
      const nextScene = project.scenes[sceneIndex + 1];
      if (playing) {
        drawTimelineScene(
          context, scene, width, height, elapsed, prepared,
          previewTransitionPreviousFrame, transitions.normalizeTransition(nextScene?.transition), sceneIndex === project.scenes.length - 1
        );
        if (elapsed >= transitions.TRANSITION_DURATION) previewTransitionPreviousFrame = null;
      } else {
        drawScene(context, scene, width, height, elapsed, prepared);
      }
    } catch (error) {
      setStatus(`Không thể dựng khung xem trước. ${error.message}`, true);
    }
  }

  function capturePreviewTransitionFrame() {
    const source = elements.previewCanvas;
    if (!source.width || !source.height) return;
    if (!previewTransitionPreviousFrame) previewTransitionPreviousFrame = document.createElement('canvas');
    if (previewTransitionPreviousFrame.width !== source.width || previewTransitionPreviousFrame.height !== source.height) {
      previewTransitionPreviousFrame.width = source.width;
      previewTransitionPreviousFrame.height = source.height;
    }
    const context = previewTransitionPreviousFrame.getContext('2d');
    if (context) context.drawImage(source, 0, 0);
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
      transition: transitions.DEFAULT_TRANSITION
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
    if (field === 'transition') scene.transition = transitions.normalizeTransition(elements.transition.value);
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
    previewSceneStartedAt = performance.now() - previewElapsed * 1000;
    startPreviewRenderLoop();
  }

  function playTimeline() {
    if (!project) return;
    if (playing) { stopPlayback(); return; }
    playing = true;
    previewTransitionPreviousFrame = null;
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
      if (absolute >= totalDuration()) { stopPlayback(); previewTransitionPreviousFrame = null; activeSceneId = project.scenes[0].id; renderAll(); return; }
      elements.currentTime.textContent = formatTime(absolute);
      elements.progress.style.width = `${(absolute / totalDuration()) * 100}%`;
      const nextIndex = project.scenes.findIndex((scene) => absolute < project.scenes.slice(0, project.scenes.indexOf(scene) + 1).reduce((sum, item) => sum + item.duration, 0));
      if (nextIndex >= 0 && project.scenes[nextIndex].id !== activeSceneId) {
        capturePreviewTransitionFrame();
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

  function drawScene(ctx, scene, width, height, elapsed, prepared = null, fade = 1) {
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
    if (source) { try { drawCover(ctx, source, width, height, MEDIA_OVERLAY_OPACITY, scene); } catch { /* use the generated scene background */ } }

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
    if (fade < 1) { ctx.fillStyle = game ? `rgba(184,244,255,${(1 - fade) * .72})` : `rgba(16,14,24,${1 - fade})`; ctx.fillRect(0, 0, width, height); }
  }

  function drawTimelineScene(ctx, scene, width, height, elapsed, prepared, previousFrame, nextTransition, isLastScene) {
    const transitionIn = transitions.normalizeTransition(scene.transition);
    const fade = transitions.sceneOpacity(elapsed, scene.duration, nextTransition, isLastScene, transitionIn);
    const inTransition = !['fade', 'cut'].includes(transitionIn) && elapsed < transitions.TRANSITION_DURATION;
    if (!inTransition) {
      drawScene(ctx, scene, width, height, elapsed, prepared, fade);
      return;
    }

    if (!transitionLayerCanvas) transitionLayerCanvas = document.createElement('canvas');
    if (transitionLayerCanvas.width !== width || transitionLayerCanvas.height !== height) {
      transitionLayerCanvas.width = width;
      transitionLayerCanvas.height = height;
    }
    const layerContext = transitionLayerCanvas.getContext('2d');
    if (!layerContext) throw new Error('Không tạo được lớp dựng chuyển cảnh.');
    drawScene(layerContext, scene, width, height, elapsed, prepared);

    ctx.save();
    if (previousFrame) ctx.drawImage(previousFrame, 0, 0, width, height);
    else {
      ctx.fillStyle = '#100e18';
      ctx.fillRect(0, 0, width, height);
    }
    const state = transitions.frameState(transitionIn, elapsed, width);
    if (transitionIn === 'glitch') {
      const bands = 12;
      const bandHeight = height / bands;
      for (let band = 0; band < bands; band++) {
        const y = Math.floor(band * bandHeight);
        const sliceHeight = Math.ceil(bandHeight);
        const offset = Math.sin((band + 3) * (Math.floor(state.progress * 20) + 1)) * state.glitchIntensity;
        ctx.globalAlpha = Math.min(1, .35 + state.progress * 1.3);
        ctx.drawImage(transitionLayerCanvas, 0, y, width, sliceHeight, offset, y, width, sliceHeight);
        if (band % 4 === 0 && state.progress < .85) {
          ctx.fillStyle = band % 2 ? 'rgba(32,224,255,.32)' : 'rgba(255,57,166,.28)';
          ctx.fillRect(Math.max(0, offset), y, width * .18, Math.max(2, sliceHeight * .35));
        }
      }
    } else {
      ctx.globalAlpha = state.opacity;
      if (transitionIn === 'zoom') {
        ctx.translate(width / 2, height / 2);
        ctx.scale(state.scale, state.scale);
        ctx.drawImage(transitionLayerCanvas, -width / 2, -height / 2, width, height);
      } else {
        ctx.drawImage(transitionLayerCanvas, state.translateX, 0, width, height);
      }
    }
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

  async function prepareSceneMedia(scene, index, audioContext, audioDestination, signal) {
    const url = mediaUrls.get(scene.id);
    if (!url || scene.mediaMissing) return { media: null, warnings: [] };
    let video = null, image = null;
    try {
      if (/\.(mp4|webm|mov)$/i.test(scene.fileName)) {
        video = document.createElement('video');
        video.preload = 'metadata';
        video.playsInline = true;
        video.loop = false;
        video.muted = true;
        await waitForMediaEvent(video, 'loadedmetadata', 20_000, 'Thời gian chờ metadata video đã hết.', signal, () => {
          video.src = url;
          video.load();
        });
        if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) {
          throw new Error('Video thiếu metadata hợp lệ.');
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
        const warnings = [];
        if (audioContext && audioDestination) {
          try {
            const audioSource = audioContext.createMediaElementSource(video);
            const gain = audioContext.createGain();
            gain.gain.value = normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME);
            audioSource.connect(gain).connect(audioDestination);
            video.muted = false;
          } catch (error) {
            video.muted = true;
            warnings.push(`Cảnh ${index + 1}: không thể trộn âm thanh gốc (${error.message}).`);
          }
        }
        return { media: { video }, warnings };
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
      return {
        media: null,
        warnings: [`Cảnh ${index + 1}: không thể dùng media đã chọn (${error.message}).`]
      };
    }
  }

  function releasePreparedScene(media) {
    if (media?.video) {
      media.video.pause();
      media.video.removeAttribute('src');
      media.video.load();
    }
    if (media?.image) {
      media.image.width = 0;
      media.image.height = 0;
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

  async function exportVideo() {
    if (!project || exportBusy) return;
    const mimeType = supportedMimeType();
    if (!mimeType) { setStatus('Trình duyệt này chưa hỗ trợ xuất WebM bằng MediaRecorder. Hãy thử Chrome hoặc Edge mới.', true); return; }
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
    const transitionPreviousFrame = document.createElement('canvas');
    transitionPreviousFrame.width = canvas.width;
    transitionPreviousFrame.height = canvas.height;
    let stream;
    try {
      stream = canvas.captureStream(fps);
    } catch (error) {
      setStatus(`Không thể khởi tạo luồng ghi video. ${error.message}`, true);
      return;
    }
    let audioContext = null, audioDestination = null, audioElement = null, audioGain = null, preparedMedia = null, recorder = null;
    const warnings = [];
    const controller = new AbortController();
    exportAbortController = controller;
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
    [elements.transition, elements.videoTrimStart, elements.videoTrimEnd, elements.musicVolume, elements.videoVolume,
      elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale].forEach((input) => { input.disabled = true; });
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
      if (audioUrl || hasSourceVideo) {
        if (typeof AudioContext === 'undefined') {
          throw new Error('Trình duyệt này không hỗ trợ trộn âm thanh. Hãy thử Chrome hoặc Edge mới.');
        }
        audioContext = new AudioContext();
        audioDestination = audioContext.createMediaStreamDestination();
        audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
        if (audioUrl) {
          audioElement = new Audio(audioUrl);
          audioElement.loop = true;
          const source = audioContext.createMediaElementSource(audioElement);
          audioGain = audioContext.createGain();
          audioGain.gain.value = normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME);
          source.connect(audioGain);
          audioGain.connect(audioDestination);
          audioGain.connect(audioContext.destination);
        }
        await audioContext.resume();
        if (audioElement) await withAbort(audioElement.play(), controller.signal);
      }
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const completed = new Promise((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Lỗi trong khi mã hóa video.'));
        recorder.onstop = resolve;
      });
      recorder.start(250);
      let elapsedAll = 0;
      for (let sceneIndex = 0; sceneIndex < project.scenes.length && !controller.signal.aborted; sceneIndex++) {
        const scene = project.scenes[sceneIndex];
        const prepared = await prepareSceneMedia(scene, sceneIndex, audioContext, audioDestination, controller.signal);
        preparedMedia = prepared.media;
        warnings.push(...prepared.warnings);
        const media = preparedMedia;
        const sceneVideo = media?.video;
        if (sceneVideo) {
          const trim = videoTrim.normalize(scene, sceneVideo.duration);
          sceneVideo.currentTime = trim?.start || 0;
          try {
            await withAbort(sceneVideo.play(), controller.signal);
          } catch (error) {
            if (!controller.signal.aborted) warnings.push(`Cảnh ${sceneIndex + 1}: không thể phát video (${error.message}).`);
            releasePreparedScene(preparedMedia);
            preparedMedia = null;
          }
        }
        const sceneStart = performance.now();
        let frameDeadline = sceneStart;
        let previousFrameAt = null;
        while (!controller.signal.aborted && performance.now() - sceneStart < scene.duration * 1000) {
          await waitUntil(frameDeadline, controller.signal);
          const frameAt = performance.now();
          const elapsed = (frameAt - sceneStart) / 1000;
          if (elapsed >= scene.duration) break;
          const nextScene = project.scenes[sceneIndex + 1];
          await drawTimelineScene(
            ctx, scene, canvas.width, canvas.height, elapsed, preparedMedia,
            sceneIndex > 0 ? transitionPreviousFrame : null,
            transitions.normalizeTransition(nextScene?.transition), sceneIndex === project.scenes.length - 1
          );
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
        const transitionContext = transitionPreviousFrame.getContext('2d');
        if (transitionContext) transitionContext.drawImage(canvas, 0, 0);
        releasePreparedScene(preparedMedia);
        preparedMedia = null;
        elapsedAll += scene.duration;
      }
      if (recorder.state !== 'inactive') recorder.stop();
      await completed;
      if (controller.signal.aborted) {
        setStatus('Đã hủy xuất video.');
        elements.exportHint.textContent = 'Quá trình xuất đã được hủy; không tạo tệp.';
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) throw new Error('Tệp video được tạo nhưng không có dữ liệu.');
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}.webm`;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
      const warningText = warnings.length ? ` Cần lưu ý: ${warnings.join(' ')}` : '';
      const measuredFps = exportQuality.estimateRenderFps(renderedFrameIntervals, renderedFrameSpanMs);
      const fpsShortfall = exportQuality.isBelowTargetFps(measuredFps, fps);
      const fpsSummary = ` Tốc độ vẽ ước tính ${measuredFps.toFixed(1)} FPS (mục tiêu ${fps} FPS).`;
      const fpsWarning = fpsShortfall
        ? ` Thiết bị không duy trì được tốc độ đã chọn; đã trễ ${missedFrameDeadlines} mốc khung hình. Cân nhắc giảm FPS hoặc độ phân giải.`
        : '';
      setStatus(`Đã xuất ${link.download} (${(blob.size / 1024 / 1024).toFixed(1)} MB) dưới dạng WebM.${fpsSummary}${fpsWarning}${warningText}`, warnings.length > 0 || fpsShortfall);
      elements.exportHint.textContent = `Hoàn tất. Đã tải WebM; tốc độ vẽ ước tính ${measuredFps.toFixed(1)} FPS trên mục tiêu ${fps} FPS.`;
      elements.progress.style.width = '100%'; elements.currentTime.textContent = formatTime(totalDuration());
    } catch (error) {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      if (controller.signal.aborted) {
        setStatus('Đã hủy xuất video.');
        elements.exportHint.textContent = 'Quá trình xuất đã được hủy; không tạo tệp.';
      } else {
        setStatus(error.message || 'Không xuất được video. Hãy thử giảm thời lượng hoặc tệp nguồn.', true);
      }
    } finally {
      exportAbortController = null;
      if (audioElement) { audioElement.pause(); audioElement.src = ''; }
      if (audioContext) await audioContext.close().catch(() => {});
      stream.getTracks().forEach((track) => track.stop());
      releasePreparedScene(preparedMedia);
      transitionLayerCanvas = null;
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
      [elements.transition, elements.videoTrimStart, elements.videoTrimEnd, elements.musicVolume, elements.videoVolume,
        elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale].forEach((input) => { input.disabled = false; });
      toggleExport(true);
    }
  }

  function cancelExport() {
    exportAbortController?.abort();
    elements.cancelExport.disabled = true;
    setStatus('Đang hủy xuất video…');
  }

  async function toggleAudioPreview() {
    const enabled = elements.soundToggle.getAttribute('aria-pressed') !== 'true';
    const video = elements.mediaLayer.querySelector('video');
    const hasVideoInProject = project?.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName));
    if (!enabled) {
      previewAudioEnabled = false;
      previewAudio?.pause();
      if (previewAudio) previewAudio.currentTime = 0;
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
      if (previewAudio && audioUrl) await previewAudio.play();
      if (video) {
        if (!connectPreviewVideo(video)) throw new Error('Không thể kết nối âm thanh video.');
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
        saveProject();
      }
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
      await inspectMediaFile(file, 'audio');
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
      previewAudio = new Audio(audioUrl);
      previewAudio.loop = true;
      previewAudio.preload = 'metadata';
      if (previewAudioEnabled) {
        try {
          connectPreviewMusic();
          previewAudio.play().catch((error) => setStatus(`Không phát được nhạc nền. ${error.message}`, true));
        } catch (error) {
          previewWarning = `Không thể phát thử nhạc nền. ${error.message}`;
        }
      }
      elements.audioName.textContent = audioFile.name;
      if (project) project.audioPath = '';
      if (project) project.audioSizeBytes = file.size;
      applied = true;
      localMediaError = '';
      const savedLocally = project ? saveProject() : true;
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
  elements.transition.addEventListener('change', () => updateField('transition'));
  elements.videoTrimStart.addEventListener('change', () => updateVideoTrim('trimStart'));
  elements.videoTrimEnd.addEventListener('change', () => updateVideoTrim('trimEnd'));
  elements.musicVolume.addEventListener('input', () => updateProjectVolume('musicVolume', elements.musicVolume, elements.musicVolumeOutput));
  elements.videoVolume.addEventListener('input', () => updateProjectVolume('videoVolume', elements.videoVolume, elements.videoVolumeOutput));
  elements.mediaPositionX.addEventListener('input', () => updateMediaCrop('mediaPositionX'));
  elements.mediaPositionY.addEventListener('input', () => updateMediaCrop('mediaPositionY'));
  elements.mediaScale.addEventListener('input', () => updateMediaCrop('mediaScale'));
  elements.mediaInput.addEventListener('change', () => setSceneMedia(elements.mediaInput.files?.[0]));
  elements.removeMedia.addEventListener('click', removeSceneMedia);
  elements.audioInput.addEventListener('change', () => handleAudio(elements.audioInput.files?.[0]));
  elements.clearAudio.addEventListener('click', () => { elements.audioInput.value = ''; handleAudio(null); });
  elements.soundToggle.addEventListener('click', toggleAudioPreview);
  elements.format.addEventListener('change', setFormat);
  elements.exportResolution.addEventListener('change', updateOutputQualityWarning);
  elements.play.addEventListener('click', playTimeline);
  elements.exportButtons.forEach((button) => button.addEventListener('click', exportVideo));
  elements.cancelExport.addEventListener('click', cancelExport);
  window.addEventListener('resize', () => updatePreviewRenderVariables());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && exportBusy) {
      setStatus('Đang hủy vì trang chuyển sang nền; thao tác này giúp tránh tệp xuất bị lỗi.', true);
      cancelExport();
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
