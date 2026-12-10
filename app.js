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
  const audioTrackTools = window.VideoStudioAudioTrack;
  if (!audioTrackTools) throw new Error('Không tải được mô-đun điều khiển âm thanh theo track.');
  const sceneEffects = window.VideoStudioSceneEffects;
  if (!sceneEffects) throw new Error('Không tải được mô-đun hiệu ứng cảnh.');
  const audioWaveform = window.VideoStudioAudioWaveform;
  if (!audioWaveform) throw new Error('Không tải được mô-đun sóng âm thanh.');
  const mp4Export = window.VideoStudioMp4Export;
  if (!mp4Export) throw new Error('Không tải được mô-đun xuất MP4.');
  const mediaLayerTools = window.VideoStudioMediaLayers;
  if (!mediaLayerTools) throw new Error('Không tải được mô-đun lớp media.');
  const timelineScheduler = window.VideoStudioTimelineScheduler;
  if (!timelineScheduler) throw new Error('Không tải được timeline scheduler.');
  const projectTimelineTools = window.VideoStudioProjectTimeline;
  if (!projectTimelineTools) throw new Error('Không tải được mô-đun timeline dự án.');
  const subtitleTools = window.VideoStudioSubtitleCues;
  if (!subtitleTools) throw new Error('Không tải được mô-đun phụ đề.');
  const audioBeats = window.VideoStudioAudioBeats;
  if (!audioBeats) throw new Error('Không tải được mô-đun phân tích nhịp.');
  const localTranscriber = window.VideoStudioLocalTranscriber;
  if (!localTranscriber) throw new Error('Không tải được mô-đun chép lời cục bộ.');
  const $ = (selector) => document.querySelector(selector);
  // Danh sách mẫu đặt tại đây để dễ bổ sung hoặc đổi đường dẫn.
  const BIRTHDAY_LINKS_KEY = 'kuon-video-studio:birthday-links:v1';
  const BIRTHDAY_RECIPIENT_ROLE_SLUGS = Object.freeze({
    'ông': 'ong', 'bà': 'ba', 'bố': 'bo', 'mẹ': 'me',
    'anh trai': 'anh-trai', 'chị gái': 'chi-gai',
    'em trai': 'em-trai', 'em gái': 'em-gai', 'người yêu': 'nguoi-yeu'
  });
  const BIRTHDAY_TEMPLATE_PATHS = Object.freeze({
    classic: 'birthday/index.html',
    'pass-galaxy': 'birthday/pass-galaxy/index.html'
  });
  const BIRTHDAY_DEFAULT_PIN = '2406';
  const BIRTHDAY_IMAGE_STORAGE_PREFIX = 'kuon-video-studio:birthday-image:v1:';
  const BUILT_IN_BIRTHDAY_LINKS = [
    {
      name: 'Thư & dải ngân hà',
      description: 'Hai cảnh: mở thư trái tim pastel và gửi lời ước trong vũ trụ galaxy.',
      url: './birthday/index.html'
    },
    {
      name: 'Mật mã & Ngân hà xoay',
      description: 'Mở khóa bằng PIN, xem mưa chữ chúc mừng và khám phá các thẻ ảnh trong ngân hà.',
      url: './birthday/pass-galaxy/index.html'
    }
  ];
  let birthdayReturnView = 'library';
  let birthdayUploadedImage = '';
  let birthdayImageId = '';
  let birthdayImagePending = false;
  let birthdayImageLoadToken = 0;
  const MAX_PROJECT_SCENE_DURATION_SECONDS = 30;
  const elements = {
    library: $('#library'), editor: $('#editor'), templateGrid: $('#template-grid'),
    birthdayDirectory: $('#birthday-directory'), birthdayGrid: $('#birthday-grid'),
    birthdayNav: $('#birthday-nav'), birthdayBack: $('#birthday-back'), birthdayFeedback: $('#birthday-feedback'),
    birthdayBuilderForm: $('#birthday-builder-form'), birthdayRecipientSelect: $('#birthday-recipient-select'),
    birthdayRecipientCustom: $('#birthday-recipient-custom'), birthdayCustomField: $('#birthday-custom-field'),
    birthdayTemplateSelect: $('#birthday-template-select'), birthdayGalaxyFields: $('#birthday-galaxy-fields'),
    birthdayImageUrl: $('#birthday-image-url'), birthdayImageFile: $('#birthday-image-file'),
    birthdayImageStatus: $('#birthday-image-status'), birthdayPin: $('#birthday-pin'),
    birthdayBaseUrl: $('#birthday-base-url'), birthdayBaseNotice: $('#birthday-base-notice'),
    birthdayGenerated: $('#birthday-generated'), birthdayGeneratedUrl: $('#birthday-generated-url'),
    birthdayGeneratedCopy: $('#birthday-generated-copy'), birthdayBuilderStatus: $('#birthday-builder-status'),
    birthdayDeleteAll: $('#birthday-delete-all'),
    footer: $('.footer'),
    back: $('#back-to-library'), editorTitle: $('#editor-title'), sceneList: $('#scene-list'),
    sceneCount: $('#scene-count'), addScene: $('#add-scene'), deleteScene: $('#delete-scene'),
    undo: $('#undo-action'), redo: $('#redo-action'), duplicateScene: $('#duplicate-scene'),
    title: $('#scene-title'), caption: $('#scene-caption'), duration: $('#scene-duration'),
    durationOutput: $('#duration-output'), durationTotal: $('#duration-total'),
    transition: $('#scene-transition-type'), transitionType: $('#scene-transition-type'),
    transitionDirection: $('#scene-transition-direction'),
    transitionDirectionField: $('#transition-direction-field'), transitionDuration: $('#scene-transition-duration'),
    transitionDurationOutput: $('#scene-transition-duration-output'), transitionEasing: $('#scene-transition-easing'),
    transitionIntensity: $('#scene-transition-intensity'), transitionIntensityOutput: $('#scene-transition-intensity-output'),
    transitionHelp: $('#transition-help'),
    sceneAudioControls: $('#scene-audio-controls'), sceneAudioGain: $('#scene-audio-gain'),
    sceneAudioGainOutput: $('#scene-audio-gain-output'), sourceAudioAutomation: $('#source-audio-track-automation'),
    audioMixerSettings: $('#audio-mixer-settings'), musicGain: $('#music-gain'),
    musicGainOutput: $('#music-gain-output'), masterGain: $('#master-gain'),
    masterGainOutput: $('#master-gain-output'), musicFadeIn: $('#music-fade-in'),
    musicFadeInOutput: $('#music-fade-in-output'), musicFadeOut: $('#music-fade-out'),
    musicFadeOutOutput: $('#music-fade-out-output'), musicStart: $('#music-start'),
    musicEnd: $('#music-end'), musicDucking: $('#music-ducking'),
    musicDuckingOutput: $('#music-ducking-output'), musicDuckingMode: $('#music-ducking-mode'),
    normalizeMusic: $('#normalize-music'), normalizeTarget: $('#normalize-target'),
    normalizeStatus: $('#normalize-status'), addBeatMarker: $('#add-beat-marker'),
    beatMarkerList: $('#beat-marker-list'),
    musicKeyframeAdd: $('#music-keyframe-add'), musicKeyframeList: $('#music-keyframe-list'),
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
    imageMotion: $('#image-motion'), beatMotionEffect: $('#beat-motion-effect'), colorFilter: $('#color-filter'),
    mediaBrightness: $('#media-brightness'), mediaBrightnessOutput: $('#media-brightness-output'),
    colorTemperature: $('#color-temperature'), colorTemperatureOutput: $('#color-temperature-output'),
    colorTint: $('#color-tint'), colorTintOutput: $('#color-tint-output'),
    colorExposure: $('#color-exposure'), colorExposureOutput: $('#color-exposure-output'),
    colorContrast: $('#color-contrast'), colorContrastOutput: $('#color-contrast-output'),
    colorHighlights: $('#color-highlights'), colorHighlightsOutput: $('#color-highlights-output'),
    colorShadows: $('#color-shadows'), colorShadowsOutput: $('#color-shadows-output'),
    keyframePanel: $('#keyframe-panel'), keyframeAdd: $('#keyframe-add'),
    keyframeList: $('#scene-keyframe-list'), resetKeyframes: $('#reset-keyframes'),
    videoTrimControls: $('#video-trim-controls'), videoTrimStart: $('#video-trim-start'),
    videoTrimEnd: $('#video-trim-end'), musicVolume: $('#music-gain'),
    clipSpeed: $('#clip-speed'), mediaLayerInput: $('#media-layer-input'),
    mediaLayerList: $('#media-layer-list'), mediaLayerCount: $('#media-layer-count'),
    projectTimelineInput: $('#project-track-input'), projectTimelineList: $('#project-track-list'),
    projectTimelineCount: $('#project-track-count'), projectTimelineTarget: $('#project-track-target'),
    addVisualTimelineTrack: $('#project-track-add-visual'), addAudioTimelineTrack: $('#project-track-add-audio'),
    musicVolumeOutput: $('#music-gain-output'), videoVolume: $('#scene-audio-gain'),
    videoVolumeOutput: $('#scene-audio-gain-output'),
    audioInput: $('#audio-input'), audioName: $('#audio-name'), clearAudio: $('#clear-audio'),
    waveformPanel: $('#waveform-panel'), waveformCanvas: $('#audio-waveform'),
    waveformDuration: $('#waveform-duration'), waveformStatus: $('#waveform-status'),
    detectBeats: $('#detect-beats'), syncToBeats: $('#sync-to-beats'), beatCount: $('#beat-count'),
    autoSubtitles: $('#auto-subtitles'), subtitleLanguage: $('#subtitle-language'),
    addSubtitle: $('#add-subtitle'), clearSubtitles: $('#clear-subtitles'),
    subtitleList: $('#subtitle-list'), subtitleCount: $('#subtitle-count'), subtitleStatus: $('#subtitle-status'),
    communityTemplateName: $('#community-template-name'), publishCommunityTemplate: $('#publish-community-template'),
    communityTemplateRights: $('#community-template-rights'),
    timelineScroll: $('#timeline-scroll'), timelineRuler: $('#timeline-ruler'),
    timelineTrack: $('#timeline-track'), timelineSummary: $('#timeline-summary'),
    previewTimingStatus: $('#preview-timing-status'),
    timelineVisualTrack: $('#timeline-visual-track'), timelineAudioTrack: $('#timeline-audio-track'),
    timelineVisualLabel: $('#timeline-visual-label'), timelineAudioLabel: $('#timeline-audio-label'),
    soundToggle: $('#sound-toggle'), play: $('#play-button'), progress: $('#preview-progress'),
    currentTime: $('#current-time'), totalTime: $('#total-time'), exportButtons: [$('#export-top'), $('#export-main')],
    exportHint: $('#export-hint'), exportFormat: $('#export-format'), exportResolution: $('#export-resolution'), exportFps: $('#export-fps'),
    exportBitrate: $('#export-bitrate'), exportBitrateLabel: $('#export-bitrate-label'),
    exportMp4ModeWrap: $('#export-mp4-mode-wrap'), exportMp4Mode: $('#export-mp4-mode'),
    exportRateControlWrap: $('#export-rate-control-wrap'), exportRateControl: $('#export-rate-control'),
    exportCrfWrap: $('#export-crf-wrap'), exportCrf: $('#export-crf'),
    exportPresetWrap: $('#export-preset-wrap'), exportPreset: $('#export-preset'),
    cancelExport: $('#cancel-export'),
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
  const normalizeScene = (scene) => {
    const source = Array.isArray(scene)
      ? { kicker: scene[0], title: scene[1], caption: scene[2], duration: scene[3] }
      : scene || {};
    return {
      kicker: String(source.kicker || ''),
      title: String(source.title || ''),
      caption: String(source.caption || ''),
      duration: Math.min(8, Math.max(2, Number(source.duration) || 3)),
      transition: transitions.normalizeTransition(source.transition),
      keyframes: sceneEffects.normalizeKeyframes(source.keyframes),
      imageMotion: sceneEffects.normalizeImageMotion(source.imageMotion),
      motionEffect: sceneEffects.normalizeBeatMotionEffect(source.motionEffect),
      colorFilter: sceneEffects.normalizeColorFilter(source.colorFilter),
      brightness: Math.min(1.5, Math.max(0.5, Number(source.brightness) || 1)),
      colorGrade: sceneEffects.normalizeColorGrade(source.colorGrade)
    };
  };
  const normalizeTemplate = (template) => ({
    id: String(template?.id || ''), name: String(template?.name || 'Khuôn video'),
    tag: String(template?.tag || ''), description: String(template?.description || ''),
    authorName: String(template?.author_name || template?.authorName || '').slice(0, 60),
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
  let previewAudioCompressor = null;
  let previewMusicElement = null;
  let previewMusicSource = null;
  let previewMusicGain = null;
  let audioPeaks = [];
  let audioDuration = 0;
  let waveformGeneration = 0;
  let waveformAbortController = null;
  const trackWaveformPeaks = new Map();
  const trackWaveformJobs = new Map();
  const trackWaveformQueue = [];
  let trackWaveformWorkerBusy = false;
  let draggedTimelineSceneId = '';
  const previewMusicAudioNodes = new WeakMap();
  let activePreviewVideo = null;
  let activePreviewVideoSource = null;
  let activePreviewVideoGain = null;
  let activePreviewLayerAudio = [];
  let activePreviewAudioMeters = [];
  const previewVideoAudioNodes = new WeakMap();
  const previewLayerAudioNodes = new WeakMap();
  let previewTransitionPreviousFrame = null;
  let previewTransitionOutgoing = null;
  let previewTransitionSurface = null;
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
  let layerMediaUrls = new Map();
  let previewLayerElements = new Map();
  let selectedTimelineClipId = '';
  let textMeasurementContext = null;
  let playing = false;
  let playStarted = 0;
  let raf = 0;
  let previewRaf = 0;
  let previewSceneStartedAt = 0;
  let previewElapsed = 0;
  let previewTimingDriftMs = 0;
  let previewMissedFrames = 0;
  let previewLastFrameAt = 0;
  let sceneTimer = 0;
  let exportBusy = false;
  let exportAbortController = null;
  let exportCancellationMessage = '';
  let exportCancellationIsError = false;
  let subtitleAbortController = null;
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
  const formatTimelineTime = (seconds) => {
    const tenths = Math.round(Math.max(0, Number(seconds) || 0) * 10);
    const wholeSeconds = Math.floor(tenths / 10);
    const fraction = tenths % 10;
    return `${formatTime(wholeSeconds)}${fraction ? `.${fraction}` : ''}`;
  };
  const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
  const MAX_PROJECT_MEDIA_BYTES = 500 * 1024 * 1024;
  const MAX_CLOUD_REVISIONS = 10;
  const MAX_MEDIA_PIXELS = 50_000_000;
  const DEFAULT_MUSIC_VOLUME = 1;
  const DEFAULT_VIDEO_VOLUME = 0.8;
  const MEDIA_OVERLAY_OPACITY = 0.66;
  const TIMELINE_PIXELS_PER_SECOND = 48;
  const MAX_WAVEFORM_SOURCE_BYTES = 100 * 1024 * 1024;
  const MAX_WAVEFORM_DECODE_BYTES = 128 * 1024 * 1024;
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
  const totalDuration = () => timelineScheduler.totalDuration(project?.scenes || []);
  const normalizeVolume = (value, fallback) => {
    if (value === null || value === undefined || value === '') return fallback;
    const volume = Number(value);
    return Number.isFinite(volume) ? Math.min(2, Math.max(0, volume)) : fallback;
  };
  function outputDimensions(format, resolution = 720) {
    const high = Number(resolution) === 1080;
    if (format === 'landscape') return high ? [1920, 1080] : [1280, 720];
    if (format === 'square') return high ? [1080, 1080] : [720, 720];
    return high ? [1080, 1920] : [720, 1280];
  }
  function preparedImageDimensions(width, height) {
    const deviceMemory = Number(navigator.deviceMemory) || 0;
    const [targetWidth, targetHeight] = outputDimensions(
      project?.format,
      Number(elements.exportResolution?.value) === 1080 ? 1080 : 720
    );
    return exportQuality.preparedImageDimensions(width, height, targetWidth, targetHeight, deviceMemory);
  }
  function updateOutputQualityWarning() {
    if (!project || !elements.exportQualityWarning) return;
    const resolution = Number(elements.exportResolution.value) === 1080 ? 1080 : 720;
    const [outputWidth, outputHeight] = outputDimensions(project.format, resolution);
    const qualityScenes = project.scenes.map((scene) => {
      const sourceWidth = Number(scene.mediaWidth) || 0;
      const sourceHeight = Number(scene.mediaHeight) || 0;
      const prepared = /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || '')
        ? preparedImageDimensions(sourceWidth, sourceHeight)
        : { width: sourceWidth, height: sourceHeight };
      return {
        ...scene,
        mediaWidth: prepared.width,
        mediaHeight: prepared.height,
        mediaScale: sceneEffects.maximumMediaScale(
          scene, /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || '')
        )
      };
    });
    const lowResolution = exportQuality.findLowResolutionScenes(qualityScenes, outputWidth, outputHeight);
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
  function updateMp4Controls() {
    const isMp4 = elements.exportFormat.value === 'mp4';
    const qualityMode = elements.exportMp4Mode.value === 'quality';
    elements.exportMp4ModeWrap.hidden = !isMp4;
    elements.exportRateControlWrap.hidden = !isMp4 || qualityMode;
    elements.exportCrfWrap.hidden = !isMp4 || !qualityMode;
    elements.exportPresetWrap.hidden = !isMp4;
    elements.exportBitrateLabel.textContent = isMp4 && qualityMode ? 'Bitrate WebM tạm' :
      isMp4 ? 'Bitrate MP4 đích' : 'Bitrate';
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
        subtitles: subtitleTools.normalizeList(project.subtitles),
        beatMarkers: [...(project.beatMarkers || [])],
        timelineTracks: (project.timelineTracks || []).map((track) => ({ ...track })),
        timelineClips: (project.timelineClips || []).map((clip) => ({ ...clip })),
        scenes: project.scenes.map((scene) => ({
          ...scene,
          mediaLayers: (scene.mediaLayers || []).map((layer) => ({ ...layer }))
        }))
      },
      activeSceneId,
      mediaUrls: new Map(mediaUrls),
      layerMediaUrls: new Map(layerMediaUrls)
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
    const retained = new Set([...mediaUrls.values(), ...layerMediaUrls.values()]);
    [...undoStack, ...redoStack].forEach((state) => {
      state.mediaUrls.forEach((url) => retained.add(url));
      state.layerMediaUrls?.forEach((url) => retained.add(url));
    });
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
      subtitles: subtitleTools.normalizeList(state.project.subtitles),
      beatMarkers: [...(state.project.beatMarkers || [])],
      timelineTracks: (state.project.timelineTracks || []).map((track) => ({ ...track })),
      timelineClips: (state.project.timelineClips || []).map((clip) => ({ ...clip })),
      scenes: state.project.scenes.map((scene) => ({
        ...scene,
        mediaLayers: (scene.mediaLayers || []).map((layer) => ({ ...layer }))
      }))
    };
    activeSceneId = state.activeSceneId;
    mediaUrls = new Map(state.mediaUrls);
    layerMediaUrls = new Map(state.layerMediaUrls || []);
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
        renderCommunityPublishControls();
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
    (Array.isArray(record?.timeline_clips) ? record.timeline_clips : []).forEach((clip) => {
      if (clip.mediaPath) paths.add(clip.mediaPath);
    });
    (Array.isArray(record?.scenes) ? record.scenes : []).forEach((scene) => {
      if (scene.mediaPath) paths.add(scene.mediaPath);
      (Array.isArray(scene.mediaLayers) ? scene.mediaLayers : []).forEach((layer) => {
        if (layer.mediaPath) paths.add(layer.mediaPath);
      });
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
      timeline_tracks: Array.isArray(record.timeline_tracks) ? record.timeline_tracks : [],
      timeline_clips: Array.isArray(record.timeline_clips) ? record.timeline_clips : [],
      beat_markers: Array.isArray(record.beat_markers) ? record.beat_markers : [],
      subtitles: Array.isArray(record.subtitles) ? record.subtitles : [],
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
      if (scene.pendingFile) {
        const extension = scene.pendingFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
        const path = `${currentUser.id}/${projectId}/${scene.id}-${crypto.randomUUID()}.${extension}`;
        uploads.push({ file: scene.pendingFile, path, apply: () => { scene.mediaPath = path; scene.mediaSizeBytes = scene.pendingFile.size; } });
      }
      (scene.mediaLayers || []).forEach((source) => {
        if (!source.pendingFile) return;
        const layerExtension = source.pendingFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
        const layerPath = `${currentUser.id}/${projectId}/${scene.id}-layer-${source.id}-${crypto.randomUUID()}.${layerExtension}`;
        uploads.push({
          file: source.pendingFile,
          path: layerPath,
          apply: () => {
            source.mediaPath = layerPath;
            source.mediaSizeBytes = source.pendingFile.size;
          }
        });
      });
    });
    (project.timelineClips || []).forEach((clip) => {
      if (!clip.pendingFile) return;
      const extension = clip.pendingFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
      const path = `${currentUser.id}/${projectId}/timeline-${clip.id}-${crypto.randomUUID()}.${extension}`;
      uploads.push({
        file: clip.pendingFile,
        path,
        apply: () => {
          clip.mediaPath = path;
          clip.mediaSizeBytes = clip.pendingFile.size;
        }
      });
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
        (Array.isArray(scene.mediaLayers) ? scene.mediaLayers : []).forEach((layer) => {
          if (layer.mediaPath) storedMedia.set(layer.mediaPath, Number(layer.mediaSizeBytes) || MAX_MEDIA_BYTES);
        });
      });
      (Array.isArray(record.timeline_clips) ? record.timeline_clips : []).forEach((clip) => {
        if (clip.mediaPath) storedMedia.set(clip.mediaPath, Number(clip.mediaSizeBytes) || MAX_MEDIA_BYTES);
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
        mediaSizeBytes: Number(scene.mediaSizeBytes) || 0,
        mediaLayers: (scene.mediaLayers || []).map((layer) => ({
          id: layer.id, mediaPath: layer.mediaPath || '', mediaSizeBytes: Number(layer.mediaSizeBytes) || 0
        }))
      }]));
      const priorAudio = {
        path: project.audioPath || previous?.audio_path || '',
        size: project.audioPath
          ? Number(project.audioSizeBytes) || 0
          : previous?.audio_path ? Number(previous.audio_size_bytes) || MAX_MEDIA_BYTES : Number(project.audioSizeBytes) || 0
      };
      const priorTimelineClips = (project.timelineClips || []).map((clip) => ({
        id: clip.id, mediaPath: clip.mediaPath || '', mediaSizeBytes: Number(clip.mediaSizeBytes) || 0
      }));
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
          sourceAudioFadeIn: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeIn) || 0)),
          sourceAudioFadeOut: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeOut) || 0)),
          sourceAudioVolumeKeyframes: audioTrackTools.normalizeTrack({
            volumeKeyframes: scene.sourceAudioVolumeKeyframes
          }, scene.duration).volumeKeyframes,
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
          playbackSpeed: Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1)),
          mediaLayers: mediaLayerTools.normalizeList(scene.mediaLayers).map((layer) => {
            const source = (scene.mediaLayers || []).find((item) => item.id === layer.id);
            return {
              id: layer.id, type: layer.type, fileName: layer.fileName,
              mediaPath: source?.mediaPath || '', mediaSizeBytes: Number(source?.mediaSizeBytes) || 0,
              videoDuration: layer.videoDuration, start: layer.start, end: layer.end,
              trimStart: layer.trimStart, trimEnd: layer.trimEnd, speed: layer.speed,
              volume: layer.volume, fadeIn: layer.fadeIn, fadeOut: layer.fadeOut,
              volumeKeyframes: layer.volumeKeyframes, opacity: layer.opacity,
              positionX: layer.positionX, positionY: layer.positionY, scale: layer.scale
            };
          }),
          keyframes: sceneEffects.normalizeKeyframes(scene.keyframes),
          imageMotion: sceneEffects.normalizeImageMotion(scene.imageMotion),
          motionEffect: sceneEffects.normalizeBeatMotionEffect(scene.motionEffect),
          colorFilter: sceneEffects.normalizeColorFilter(scene.colorFilter),
          brightness: Math.min(1.5, Math.max(0.5, Number(scene.brightness) || 1)),
          colorGrade: sceneEffects.normalizeColorGrade(scene.colorGrade)
        };
      });
      const timelineTracks = projectTimelineTools.normalizeTracks(project.timelineTracks);
      const timelineClips = projectTimelineTools.normalizeList(
        project.timelineClips, totalDuration(), timelineTracks
      ).map((clip) => ({
        ...clip,
        pendingFile: undefined,
        mediaMissing: undefined,
        localMediaSaved: undefined,
        localMediaKey: undefined
      }));
      const record = {
        id: cloudProjectId,
        user_id: currentUser.id,
        name: project.name,
        template_id: project.templateId,
        template_snapshot: templateSnapshot(project.templateSnapshot),
        format: project.format,
        scenes,
        timeline_tracks: timelineTracks,
        timeline_clips: timelineClips,
        audio_path: project.audioPath || null,
        audio_size_bytes: Number(project.audioSizeBytes) || 0,
        audio_settings: audioMixer.normalizeAudioSettings(project.audioSettings),
        music_volume: normalizeVolume(project.musicVolume, DEFAULT_MUSIC_VOLUME),
        video_volume: normalizeVolume(project.videoVolume, DEFAULT_VIDEO_VOLUME),
        subtitles: subtitleTools.normalizeList(project.subtitles),
        beat_markers: (project.beatMarkers || []).slice(0, 1000)
      };
      const { error } = await cloudClient.from('projects').upsert(record);
      let snapshotSaved = true;
      let audioSettingsSaved = true;
      let beatMarkersSaved = true;
      let timelineClipsSaved = true;
      let timelineTracksSaved = true;
      let timelineMediaCleanupWarning = '';
      let saveError = error;
      if (error && /template_snapshot|audio_size_bytes|music_volume|video_volume|subtitles|beat_markers|timeline_clips|timeline_tracks/i.test(error.message || '')) {
        const compatibleRecord = { ...record };
        delete compatibleRecord.template_snapshot;
        delete compatibleRecord.audio_size_bytes;
        delete compatibleRecord.audio_settings;
        delete compatibleRecord.music_volume;
        delete compatibleRecord.video_volume;
        delete compatibleRecord.subtitles;
        delete compatibleRecord.beat_markers;
        delete compatibleRecord.timeline_clips;
        delete compatibleRecord.timeline_tracks;
        const retry = await cloudClient.from('projects').upsert(compatibleRecord);
        saveError = retry.error;
        if (!saveError) {
          snapshotSaved = false;
          audioSettingsSaved = false;
          beatMarkersSaved = false;
          timelineClipsSaved = false;
          timelineTracksSaved = false;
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
          (scene.mediaLayers || []).forEach((layer) => {
            const previousLayer = prior?.mediaLayers.find((item) => item.id === layer.id);
            layer.mediaPath = previousLayer?.mediaPath || '';
            layer.mediaSizeBytes = previousLayer?.mediaSizeBytes || 0;
          });
        });
        project.audioPath = priorAudio.path;
        project.audioSizeBytes = priorAudio.size;
        (project.timelineClips || []).forEach((clip) => {
          const prior = priorTimelineClips.find((item) => item.id === clip.id);
          clip.mediaPath = prior?.mediaPath || '';
          clip.mediaSizeBytes = prior?.mediaSizeBytes || 0;
        });
        throw saveError;
      }
      if (!timelineClipsSaved) {
        const timelineUploadPaths = uploaded
          .filter((upload) => (project.timelineClips || []).some((clip) => clip.pendingFile === upload.file))
          .map((upload) => upload.path);
        if (timelineUploadPaths.length) {
          const { error: cleanupError } = await cloudClient.storage.from('project-media').remove(timelineUploadPaths);
          if (cleanupError) {
            timelineMediaCleanupWarning = ` Không thể dọn media track chưa được lưu trực tuyến: ${cleanupError.message}`;
          }
          (project.timelineClips || []).forEach((clip) => {
            const prior = priorTimelineClips.find((item) => item.id === clip.id);
            if (timelineUploadPaths.includes(clip.mediaPath)) clip.mediaPath = prior?.mediaPath || '';
          });
        }
      }
      project.scenes.forEach((scene) => {
        delete scene.pendingFile;
        (scene.mediaLayers || []).forEach((layer) => { delete layer.pendingFile; });
      });
      if (timelineClipsSaved) (project.timelineClips || []).forEach((clip) => { delete clip.pendingFile; });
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
      const beatWarning = beatMarkersSaved ? '' : ' Điểm nhấn nhạc chưa được đồng bộ; hãy chạy lại supabase/projects.sql.';
      const timelineWarning = timelineClipsSaved ? '' : ' Clip timeline chưa được đồng bộ; hãy chạy lại supabase/projects.sql.';
      const tracksWarning = timelineTracksSaved ? '' : ' Track tùy chỉnh chưa được đồng bộ; hãy chạy lại supabase/projects.sql.';
      setStatus(`${saveMessage}${beatWarning}${timelineWarning}${tracksWarning}${timelineMediaCleanupWarning}${revisionWarning ? ` ${revisionWarning}` : ''}`, Boolean(revisionWarning) || Boolean(timelineMediaCleanupWarning) || !beatMarkersSaved || !timelineClipsSaved || !timelineTracksSaved);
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
      timelineTracks: projectTimelineTools.normalizeTracks(data.timeline_tracks),
      timelineClips: projectTimelineTools.normalizeList(
        data.timeline_clips, Infinity, data.timeline_tracks
      ),
      audioSettings: data.audio_settings || {
        musicGain: normalizeVolume(data.music_volume, DEFAULT_MUSIC_VOLUME)
      },
      audioPath: data.audio_path || '',
      audioSizeBytes: Number(data.audio_size_bytes) || 0,
      musicVolume: normalizeVolume(data.music_volume, DEFAULT_MUSIC_VOLUME),
      videoVolume: normalizeVolume(data.video_volume, DEFAULT_VIDEO_VOLUME),
      subtitles: Array.isArray(data.subtitles) ? data.subtitles : [],
      beatMarkers: Array.isArray(data.beat_markers)
        ? data.beat_markers.map(Number).filter(Number.isFinite).slice(0, 1000)
        : [],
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
      for (const layer of scene.mediaLayers || []) {
        const savedLayer = savedScene?.mediaLayers?.find((item) => item.id === layer.id);
        if (!savedLayer?.mediaPath) continue;
        layer.mediaPath = savedLayer.mediaPath;
        const { data: signed, error: signedError } = await cloudClient.storage.from('project-media').createSignedUrl(savedLayer.mediaPath, 3600);
        if (signedError) {
          setStatus(`Không tải được lớp "${layer.fileName}". ${signedError.message}`, true);
        } else if (signed?.signedUrl) {
          layer.fileName = savedLayer.fileName || layer.fileName || savedLayer.mediaPath.split('/').pop();
          layer.mediaSizeBytes = Number(savedLayer.mediaSizeBytes) || 0;
          layerMediaUrls.set(layer.id, signed.signedUrl);
          layer.mediaMissing = false;
        }
      }
    }
    for (const clip of project.timelineClips || []) {
      const savedClip = saved.timelineClips.find((item) => item.id === clip.id);
      if (!savedClip?.mediaPath) continue;
      clip.mediaPath = savedClip.mediaPath;
      const { data: signed, error: signedError } = await cloudClient.storage.from('project-media').createSignedUrl(savedClip.mediaPath, 3600);
      if (signedError) {
        clip.mediaMissing = true;
        setStatus(`Không tải được track "${clip.fileName}". ${signedError.message}`, true);
      } else if (signed?.signedUrl) {
        clip.fileName = savedClip.fileName || clip.fileName || savedClip.mediaPath.split('/').pop();
        clip.mediaSizeBytes = Number(savedClip.mediaSizeBytes) || 0;
        clip.mediaMissing = false;
        layerMediaUrls.set(clip.id, signed.signedUrl);
      }
    }
    if (data.audio_path) {
      const { data: signed, error: signedError } = await cloudClient.storage.from('project-media').createSignedUrl(data.audio_path, 3600);
      if (signedError) {
        setStatus(`Không tải được nhạc nền đã lưu. ${signedError.message}`, true);
      } else if (signed?.signedUrl) {
        audioFile = null;
        clearAudioWaveform();
        disconnectPreviewMusic();
        previewAudio?.pause();
        audioUrl = signed.signedUrl;
        previewAudio = createPreviewAudio(audioUrl);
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
      subtitles: subtitleTools.normalizeList(project.subtitles),
      beatMarkers: (project.beatMarkers || []).slice(0, 1000),
      timelineTracks: projectTimelineTools.normalizeTracks(project.timelineTracks),
      timelineClips: projectTimelineTools.normalizeList(
        project.timelineClips, totalDuration(), project.timelineTracks
      ).map((clip) => ({
        ...clip,
        localMediaSaved: Boolean(clip.localMediaSaved),
        localMediaKey: clip.localMediaKey || ''
      })),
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
          sourceAudioFadeIn: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeIn) || 0)),
          sourceAudioFadeOut: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeOut) || 0)),
          sourceAudioVolumeKeyframes: audioTrackTools.normalizeTrack({
            volumeKeyframes: scene.sourceAudioVolumeKeyframes
          }, scene.duration).volumeKeyframes,
          videoDuration: Number(scene.videoDuration) || 0,
          trimStart: Number(scene.trimStart) || 0,
          trimEnd: Number(scene.trimEnd) || 0,
          playbackSpeed: Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1)),
          mediaLayers: (scene.mediaLayers || []).map((layer) => ({
            ...mediaLayerTools.normalize(layer),
            localMediaSaved: Boolean(layer.localMediaSaved),
            localMediaKey: layer.localMediaKey || ''
          })),
          transition: transitions.normalizeTransition(scene.transition),
          keyframes: sceneEffects.normalizeKeyframes(scene.keyframes),
          imageMotion: sceneEffects.normalizeImageMotion(scene.imageMotion),
          motionEffect: sceneEffects.normalizeBeatMotionEffect(scene.motionEffect),
          colorFilter: sceneEffects.normalizeColorFilter(scene.colorFilter),
          brightness: Math.min(1.5, Math.max(0.5, Number(scene.brightness) || 1)),
          colorGrade: sceneEffects.normalizeColorGrade(scene.colorGrade),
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
    (saved.scenes || []).forEach((scene) => (scene.mediaLayers || []).forEach((layer) => {
      if (layer.localMediaSaved && layer.localMediaKey) keepKeys.add(layer.localMediaKey);
    }));
    (saved.timelineClips || []).forEach((clip) => {
      if (clip.localMediaSaved && clip.localMediaKey) keepKeys.add(clip.localMediaKey);
    });
    const audioKey = saved.localAudioKey || 'audio';
    if (saved.localAudioSaved) keepKeys.add(audioKey);
    const warnings = [];
    try {
      await pruneLocalMedia(keepKeys);
      for (const scene of project?.scenes || []) {
        if (savedSceneIds.has(scene.id)) {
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
        for (const layer of scene.mediaLayers || []) {
          if (!layer.localMediaSaved || !layer.localMediaKey) continue;
          try {
            const record = await readLocalMedia(layer.localMediaKey);
            if (!record?.blob) throw new Error('Không tìm thấy Blob đã lưu.');
            const file = new File([record.blob], record.fileName || layer.fileName || 'media', { type: record.type || record.blob.type });
            await inspectMediaFile(file, layer.type === 'audio' ? 'audio' : layer.type);
            const url = URL.createObjectURL(file);
            ownedMediaUrls.add(url);
            layerMediaUrls.set(layer.id, url);
            layer.fileName = file.name;
            layer.mediaSizeBytes = file.size;
            layer.pendingFile = file;
            layer.mediaMissing = false;
          } catch (error) {
            layer.mediaMissing = true;
            warnings.push(`Lớp "${layer.fileName}": ${error.message}`);
          }
        }
      }
      for (const clip of project?.timelineClips || []) {
        if (!clip.localMediaSaved || !clip.localMediaKey) continue;
        try {
          const record = await readLocalMedia(clip.localMediaKey);
          if (!record?.blob) throw new Error('Không tìm thấy Blob đã lưu.');
          const file = new File([record.blob], record.fileName || clip.fileName || 'media', { type: record.type || record.blob.type });
          const dimensions = await inspectMediaFile(file, clip.type);
          const url = URL.createObjectURL(file);
          ownedMediaUrls.add(url);
          layerMediaUrls.set(clip.id, url);
          clip.fileName = file.name;
          clip.mediaSizeBytes = file.size;
          clip.videoDuration = dimensions.duration || clip.videoDuration;
          clip.pendingFile = file;
          clip.mediaMissing = false;
        } catch (error) {
          clip.mediaMissing = true;
          warnings.push(`Track "${clip.fileName}": ${error.message}`);
        }
      }
      if (saved.localAudioSaved) {
        try {
          const record = await readLocalMedia(audioKey);
          if (!record?.blob) throw new Error('Không tìm thấy tệp nhạc đã lưu.');
          const file = new File([record.blob], record.fileName || saved.audioFileName || 'audio', { type: record.type || record.blob.type });
          const dimensions = await inspectMediaFile(file, 'audio');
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
          clearAudioWaveform();
          previewAudio = createPreviewAudio(audioUrl, dimensions.duration);
          elements.audioName.textContent = file.name;
          generateAudioWaveform();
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
        <span class="template-info"><span class="template-tag">${escapeHtml(template.tag)}</span><h3>${escapeHtml(template.name)}</h3><p>${escapeHtml(template.description)}${template.authorName ? ` · Chia sẻ bởi ${escapeHtml(template.authorName)}` : ''}</p></span>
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
        <span class="template-info"><span class="template-tag">${escapeHtml(game.tag)}</span><h3>${escapeHtml(game.name)}</h3><p>${escapeHtml(game.description)}${game.authorName ? ` · Chia sẻ bởi ${escapeHtml(game.authorName)}` : ''}</p></span>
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
    subtitleAbortController?.abort();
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
    clearAudioWaveform();
    elements.audioName.textContent = 'Thêm tệp âm thanh';
    elements.communityTemplateRights.checked = false;
    localAudioSaved = Boolean(saved?.localAudioSaved);
    localAudioKey = localAudioSaved ? saved?.localAudioKey || 'audio' : '';
    if (previewAudioEnabled && !project?.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName))) {
      stopAudioPreview();
    }
    const ratioLabel = String(template.tag || '').match(/(?:9:16|1:1|16:9)/)?.[0];
    const templateFormat = ratioLabel === '1:1' ? 'square' : ratioLabel === '16:9' ? 'landscape' : id === 'memory' ? 'square' : 'portrait';
    project = { templateId: id, name: saved?.name || template.name, category: template.category, templateSnapshot: templateSnapshot(template), format: saved?.format || templateFormat, audioSizeBytes: Number(saved?.audioSizeBytes) || 0, musicVolume: normalizeVolume(saved?.musicVolume, DEFAULT_MUSIC_VOLUME), videoVolume: normalizeVolume(saved?.videoVolume, DEFAULT_VIDEO_VOLUME), subtitles: subtitleTools.normalizeList(saved?.subtitles), beatMarkers: Array.isArray(saved?.beatMarkers) ? saved.beatMarkers.map(Number).filter(Number.isFinite).slice(0, 1000) : [], timelineClips: [], scenes: template.scenes.map((templateScene, index) => {
      const base = normalizeScene(templateScene);
      const prior = saved?.scenes?.[index];
      const crop = mediaCrop.normalizeCropSettings(prior);
      return {
        id: prior?.id || uid(), kicker: prior?.kicker ?? base.kicker, title: prior?.title ?? base.title, caption: prior?.caption ?? base.caption,
        duration: Math.min(
          MAX_PROJECT_SCENE_DURATION_SECONDS,
          Math.max(2, Number(prior?.duration) || base.duration)
        ),
        fileName: prior?.fileName || '', mediaPath: prior?.mediaPath || '',
        mediaSizeBytes: Number(prior?.mediaSizeBytes) || 0, mediaWidth: Number(prior?.mediaWidth) || 0,
        mediaHeight: Number(prior?.mediaHeight) || 0, videoDuration: Number(prior?.videoDuration) || 0,
        trimStart: Number(prior?.trimStart) || 0, trimEnd: Number(prior?.trimEnd) || 0,
        playbackSpeed: Math.min(4, Math.max(0.25, Number(prior?.playbackSpeed) || 1)),
        sourceAudioGain: audioMixer.normalizeSceneGain(prior?.sourceAudioGain),
        sourceAudioFadeIn: Math.min(30, Math.max(0, Number(prior?.sourceAudioFadeIn) || 0)),
        sourceAudioFadeOut: Math.min(30, Math.max(0, Number(prior?.sourceAudioFadeOut) || 0)),
        sourceAudioVolumeKeyframes: audioTrackTools.normalizeTrack({
          volumeKeyframes: prior?.sourceAudioVolumeKeyframes
        }, Number(prior?.duration) || base.duration).volumeKeyframes,
        mediaLayers: mediaLayerTools.normalizeList(prior?.mediaLayers).map((layer) => ({
          ...layer,
          mediaMissing: Boolean(layer.fileName)
        })),
        transition: transitions.normalizeTransition(prior?.transition || base.transition),
        mediaPositionX: crop.x, mediaPositionY: crop.y,
        mediaScale: crop.scale, mediaMissing: Boolean(prior?.fileName),
        localMediaSaved: Boolean(prior?.localMediaSaved),
        localMediaKey: prior?.localMediaKey || '',
        keyframes: sceneEffects.normalizeKeyframes(prior?.keyframes || base.keyframes),
        imageMotion: sceneEffects.normalizeImageMotion(prior?.imageMotion || base.imageMotion),
        motionEffect: sceneEffects.normalizeBeatMotionEffect(prior?.motionEffect || base.motionEffect),
        colorFilter: sceneEffects.normalizeColorFilter(prior?.colorFilter || base.colorFilter),
        brightness: Math.min(1.5, Math.max(0.5, Number(prior?.brightness ?? base.brightness) || 1)),
        colorGrade: sceneEffects.normalizeColorGrade(prior?.colorGrade ?? base.colorGrade)
      };
    }) };
    elements.editor.dataset.category = template.category || 'studio';
    elements.communityTemplateName.value = project.name || '';
    if (saved?.scenes?.length > template.scenes.length) saved.scenes.slice(template.scenes.length, 12).forEach((scene) => {
      const crop = mediaCrop.normalizeCropSettings(scene);
      project.scenes.push({
        ...scene,
        duration: Math.min(
          MAX_PROJECT_SCENE_DURATION_SECONDS,
          Math.max(2, Number(scene.duration) || 3)
        ),
        mediaPositionX: crop.x, mediaPositionY: crop.y, mediaScale: crop.scale,
        transition: transitions.normalizeTransition(scene.transition),
        sourceAudioGain: audioMixer.normalizeSceneGain(scene.sourceAudioGain),
        sourceAudioFadeIn: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeIn) || 0)),
        sourceAudioFadeOut: Math.min(30, Math.max(0, Number(scene.sourceAudioFadeOut) || 0)),
        sourceAudioVolumeKeyframes: audioTrackTools.normalizeTrack({
          volumeKeyframes: scene.sourceAudioVolumeKeyframes
        }, Number(scene.duration) || 3).volumeKeyframes,
        videoDuration: Number(scene.videoDuration) || 0,
        trimStart: Number(scene.trimStart) || 0, trimEnd: Number(scene.trimEnd) || 0,
        playbackSpeed: Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1)),
        mediaLayers: mediaLayerTools.normalizeList(scene.mediaLayers).map((layer) => ({
          ...layer,
          mediaMissing: Boolean(layer.fileName)
        })),
        transition: transitions.normalizeTransition(scene.transition),
        keyframes: sceneEffects.normalizeKeyframes(scene.keyframes),
        imageMotion: sceneEffects.normalizeImageMotion(scene.imageMotion),
        motionEffect: sceneEffects.normalizeBeatMotionEffect(scene.motionEffect),
        colorFilter: sceneEffects.normalizeColorFilter(scene.colorFilter),
        brightness: Math.min(1.5, Math.max(0.5, Number(scene.brightness) || 1)),
        colorGrade: sceneEffects.normalizeColorGrade(scene.colorGrade),
        kicker: 'A MOMENT TO KEEP', mediaMissing: Boolean(scene.fileName)
      });
    });
    project.timelineTracks = projectTimelineTools.normalizeTracks(saved?.timelineTracks);
    project.timelineClips = projectTimelineTools.normalizeList(
      saved?.timelineClips, totalDuration(), project.timelineTracks
    );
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
    clearAudioWaveform();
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

  function isLocalHttpHostname(hostname) {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true;
    if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) return true;
    const octets = host.split('.').map(Number);
    if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
    return octets[0] === 0 || octets[0] === 10 || octets[0] === 127
      || (octets[0] === 169 && octets[1] === 254)
      || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
      || (octets[0] === 192 && octets[1] === 168);
  }

  function isPublicBirthdayBaseUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
      const url = new URL(rawUrl.trim());
      return ['http:', 'https:'].includes(url.protocol)
        && !url.username && !url.password
        && !url.search && !url.hash
        && !isLocalHttpHostname(url.hostname)
        && !/\/birthday\/(?:index\.html|pass-galaxy\/index\.html)\/?$/i.test(url.pathname);
    } catch {
      return false;
    }
  }

  function isValidBirthdayShareUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
    try {
      const url = new URL(rawUrl, window.location.href);
      if (url.username || url.password) return false;
      const allowedPaths = new Set([
        new URL(BIRTHDAY_TEMPLATE_PATHS.classic, window.location.href).pathname,
        new URL(BIRTHDAY_TEMPLATE_PATHS['pass-galaxy'], window.location.href).pathname
      ]);
      if (window.location.protocol === 'file:') {
        if (url.protocol !== 'file:' || url.hostname || !allowedPaths.has(url.pathname)) return false;
      } else {
        if (!['http:', 'https:'].includes(url.protocol) || !allowedPaths.has(url.pathname)) return false;
        if (isLocalHttpHostname(url.hostname)
          && (!isLocalHttpHostname(new URL(window.location.href).hostname) || url.origin !== window.location.origin)) return false;
      }
      return Boolean(url.searchParams.get('to')?.trim()) && url.searchParams.get('view') === '1';
    } catch {
      return false;
    }
  }

  function readBirthdayLinks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(BIRTHDAY_LINKS_KEY) || '[]');
      if (!Array.isArray(parsed)) {
        localStorage.setItem(BIRTHDAY_LINKS_KEY, '[]');
        return [];
      }
      const now = Date.now();
      let changed = false;
      const live = parsed
        .filter((item) => item && typeof item === 'object')
        .map((item) => {
          const name = String(item.name || '').trim().slice(0, 80);
          const description = String(item.description || '').trim().slice(0, 200);
          const url = String(item.url || '').trim();
          if (!name || !description || !isValidBirthdayShareUrl(url)) return null;

          try {
            const shareUrl = new URL(url, window.location.href);
            const urlExp = shareUrl.searchParams.get('exp');
            let expiresAt = null;
            const hasStoredExpiresAt = Object.prototype.hasOwnProperty.call(item, 'expiresAt');

            if (hasStoredExpiresAt) {
              const storedExp = Number(item.expiresAt);
              if (Number.isSafeInteger(storedExp) && storedExp > 0) expiresAt = storedExp;
            }
            if (expiresAt === null && urlExp !== null && /^\d+$/.test(urlExp)) {
              const parsedExp = Number(urlExp);
              if (Number.isSafeInteger(parsedExp) && parsedExp > 0) expiresAt = parsedExp;
            }
            if (expiresAt === null) {
              if (hasStoredExpiresAt) return null;
              expiresAt = now + 24 * 60 * 60 * 1000;
            }
            if (expiresAt <= now) return null;

            shareUrl.searchParams.set('exp', String(expiresAt));
            const normalizedUrl = shareUrl.href;
            const normalized = { name, description, url: normalizedUrl, expiresAt };
            if (JSON.stringify(normalized) !== JSON.stringify(item)) changed = true;
            return normalized;
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .slice(0, 100);
      changed = changed || live.length !== parsed.length;
      if (changed) {
        const persisted = live.map(({ name, description, url, expiresAt }) =>
          ({ name, description, url, expiresAt }));
        localStorage.setItem(BIRTHDAY_LINKS_KEY, JSON.stringify(persisted));
      }
      return live;
    } catch (error) {
      if (elements.birthdayFeedback) {
        elements.birthdayFeedback.classList.add('is-error');
        elements.birthdayFeedback.textContent =
          `Không thể đọc hoặc lưu danh sách link: ${error instanceof Error ? error.message : 'Lỗi lưu trữ trên thiết bị.'}`;
      }
      return [];
    }
  }

  function formatBirthdayRemaining(expiresAt) {
    const remaining = Math.max(0, Number(expiresAt) - Date.now());
    const totalMinutes = Math.ceil(remaining / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours > 0) return `Còn ${hours} giờ ${minutes} phút`;
    return `Còn ${minutes} phút`;
  }

  function renderBirthdayLinks() {
    const links = [...BUILT_IN_BIRTHDAY_LINKS, ...readBirthdayLinks()];
    elements.birthdayGrid.innerHTML = links.map((item, index) => `
      <article class="birthday-card">
        <span class="birthday-card-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
        <div class="birthday-card-art" aria-hidden="true">
          <span class="birthday-cake"><i></i><i></i><i></i></span>
          <span class="birthday-sparkle sparkle-one">✦</span>
          <span class="birthday-sparkle sparkle-two">✦</span>
        </div>
        <div class="birthday-card-copy">
          <h2>${escapeHtml(item.name)}</h2>
          <p>${escapeHtml(item.description)}</p>
          <span class="birthday-url">${escapeHtml(item.url)}</span>
          ${item.expiresAt ? `<span class="birthday-expiry" data-birthday-expiry="${Number(item.expiresAt)}" role="timer" aria-live="off">${escapeHtml(formatBirthdayRemaining(item.expiresAt))}</span>` : ''}
          <div class="birthday-actions">
            <a class="birthday-open" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Mở trang <span aria-hidden="true">↗</span></a>
            <button class="birthday-copy" type="button" data-birthday-url="${escapeHtml(item.url)}">Sao chép link</button>
            ${item.expiresAt ? `<button class="birthday-delete" type="button" data-birthday-delete="${escapeHtml(item.url)}" aria-label="Xóa liên kết sinh nhật dành cho ${escapeHtml(item.name)}">Xóa</button>` : ''}
          </div>
        </div>
      </article>
    `).join('');
    const savedCount = links.length - BUILT_IN_BIRTHDAY_LINKS.length;
    elements.birthdayDeleteAll.disabled = savedCount === 0;
    elements.birthdayDeleteAll.setAttribute(
      'aria-label',
      savedCount === 0 ? 'Không có link đã tạo để xóa' : 'Xóa tất cả link đã tạo'
    );
  }

  function isLocalBirthdayOrigin() {
    return window.location.protocol === 'file:' || isLocalHttpHostname(window.location.hostname);
  }

  function updateBirthdayBaseNotice() {
    const hasBaseUrl = Boolean(elements.birthdayBaseUrl.value.trim());
    const isLocal = isLocalBirthdayOrigin();
    const templatePath = BIRTHDAY_TEMPLATE_PATHS[elements.birthdayTemplateSelect.value] || BIRTHDAY_TEMPLATE_PATHS.classic;
    elements.birthdayBaseNotice.classList.toggle('is-warning', isLocal && !hasBaseUrl);
    if (isLocal && !hasBaseUrl) {
      elements.birthdayBaseNotice.textContent =
        'Bạn đang mở trang trên máy này; link mặc định chỉ sử dụng được tại đây. Nhập Base URL công khai để chia sẻ.';
    } else if (hasBaseUrl) {
      elements.birthdayBaseNotice.textContent =
        `Link sẽ trỏ đến /${templatePath} bên dưới địa chỉ triển khai này.`;
    } else {
      elements.birthdayBaseNotice.textContent =
        `Để trống để tự dùng địa chỉ trang và đường dẫn /${templatePath}.`;
    }
  }

  function updateBirthdayTemplateFields() {
    elements.birthdayGalaxyFields.hidden = elements.birthdayTemplateSelect.value !== 'pass-galaxy';
    updateBirthdayBaseNotice();
  }

  function setBirthdayBuilderStatus(message, isError = false) {
    elements.birthdayBuilderStatus.textContent = message;
    elements.birthdayBuilderStatus.classList.toggle('is-error', isError);
  }

  function setBirthdayImageStatus(message, isError = false) {
    elements.birthdayImageStatus.textContent = message;
    elements.birthdayImageStatus.classList.toggle('is-error', isError);
  }

  function getBirthdayImageValue() {
    if (birthdayUploadedImage) return birthdayUploadedImage;
    const rawImageUrl = elements.birthdayImageUrl.value.trim();
    if (!rawImageUrl) return '';
    try {
      const url = new URL(rawImageUrl);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function storeBirthdayImage(imageValue) {
    if (birthdayImageId && localStorage.getItem(`${BIRTHDAY_IMAGE_STORAGE_PREFIX}${birthdayImageId}`) === imageValue) {
      return birthdayImageId;
    }
    const key = `${BIRTHDAY_IMAGE_STORAGE_PREFIX}`;
    const randomBytes = new Uint8Array(5);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(randomBytes);
    else randomBytes.forEach((_, index) => { randomBytes[index] = Math.floor(Math.random() * 256); });
    let id = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    while (localStorage.getItem(`${key}${id}`) !== null) {
      randomBytes.forEach((_, index) => { randomBytes[index] = Math.floor(Math.random() * 256); });
      id = Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    localStorage.setItem(`${key}${id}`, imageValue);
    birthdayImageId = id;
    return id;
  }

  async function compressBirthdayImage(file) {
    if (!/^image\/(?:jpeg|png|webp|gif)$/i.test(file.type)) {
      throw new Error('Hãy chọn ảnh JPG, PNG, WebP hoặc GIF.');
    }
    if (file.size > 20 * 1024 * 1024) throw new Error('Ảnh tải lên cần nhỏ hơn 20 MB.');

    let source;
    let releaseSource = () => {};
    if (typeof createImageBitmap === 'function') {
      source = await createImageBitmap(file);
      releaseSource = () => source.close?.();
    } else {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      try {
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error('Không đọc được tệp ảnh này.'));
          image.src = objectUrl;
        });
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
      }
      source = image;
      releaseSource = () => URL.revokeObjectURL(objectUrl);
    }

    try {
      const sourceWidth = source.width || source.naturalWidth;
      const sourceHeight = source.height || source.naturalHeight;
      if (!sourceWidth || !sourceHeight) throw new Error('Ảnh không có kích thước hợp lệ.');
      const maxSourceDimension = Math.max(sourceWidth, sourceHeight);
      const qualities = [.78, .68, .59, .52, .46];
      let compressedBlob = null;
      for (let attempt = 0; attempt < qualities.length; attempt += 1) {
        const scale = Math.min(1, 900 / maxSourceDimension) * Math.pow(.86, attempt);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sourceWidth * scale));
        canvas.height = Math.max(1, Math.round(sourceHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        context.fillStyle = '#17152d';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        compressedBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', qualities[attempt]));
        if (!compressedBlob || compressedBlob.type !== 'image/webp') {
          compressedBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', qualities[attempt]));
        }
        if (compressedBlob && compressedBlob.size <= 220 * 1024) break;
      }
      if (!compressedBlob || compressedBlob.size > 300 * 1024) {
        throw new Error('Ảnh vẫn còn quá nặng sau khi tối ưu. Hãy dùng ảnh nhỏ hơn hoặc dán liên kết ảnh công khai.');
      }
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không thể đóng gói ảnh vào liên kết.'));
        reader.readAsDataURL(compressedBlob);
      });
    } finally {
      releaseSource();
    }
  }

  function getBirthdayShareUrl(name, baseUrl, role, template, imageId, pin) {
    const templatePath = BIRTHDAY_TEMPLATE_PATHS[template] || BIRTHDAY_TEMPLATE_PATHS.classic;
    let url;
    if (baseUrl) {
      if (!isPublicBirthdayBaseUrl(baseUrl)) return null;
      const base = new URL(baseUrl.trim());
      const basePath = base.pathname.replace(/\/+$/, '');
      url = new URL(`${basePath}/${templatePath}`, base.origin);
    } else {
      url = new URL(templatePath, new URL('.', window.location.href));
    }
    url.searchParams.set('to', name);
    url.searchParams.set('view', '1');
    url.searchParams.set('exp', String(Date.now() + 24 * 60 * 60 * 1000));
    if (role) url.searchParams.set('role', role);
    if (template === 'pass-galaxy') {
      url.searchParams.set('pin', pin || BIRTHDAY_DEFAULT_PIN);
      if (imageId) url.searchParams.set('g', imageId);
    }
    return url;
  }

  function createBirthdayShareLink(event) {
    event.preventDefault();
    const template = elements.birthdayTemplateSelect.value;
    const isCustom = elements.birthdayRecipientSelect.value === 'custom';
    const name = isCustom
      ? elements.birthdayRecipientCustom.value.trim()
      : elements.birthdayRecipientSelect.value;
    const role = isCustom ? '' : BIRTHDAY_RECIPIENT_ROLE_SLUGS[name.trim().toLocaleLowerCase('vi')] || '';
    if (!name) {
      setBirthdayBuilderStatus('Hãy nhập tên hoặc cách xưng hô riêng.', true);
      elements.birthdayRecipientCustom.focus();
      return;
    }

    if (template === 'pass-galaxy' && birthdayImagePending) {
      setBirthdayBuilderStatus('Đợi ảnh tải lên tối ưu xong rồi tạo liên kết nhé.', true);
      return;
    }

    const pin = elements.birthdayPin.value.trim();
    if (template === 'pass-galaxy' && pin && !/^\d{4,6}$/.test(pin)) {
      setBirthdayBuilderStatus('Mã PIN cần gồm 4–6 chữ số.', true);
      elements.birthdayPin.focus();
      return;
    }

    const image = template === 'pass-galaxy' ? getBirthdayImageValue() : '';
    if (image === null) {
      setBirthdayBuilderStatus('Liên kết ảnh cần là địa chỉ HTTP(S) công khai hợp lệ.', true);
      elements.birthdayImageUrl.setAttribute('aria-invalid', 'true');
      elements.birthdayImageUrl.focus();
      return;
    }
    elements.birthdayImageUrl.removeAttribute('aria-invalid');

    const baseUrl = elements.birthdayBaseUrl.value.trim();
    if (baseUrl && !isPublicBirthdayBaseUrl(baseUrl)) {
      setBirthdayBuilderStatus(
        'Base URL chưa hợp lệ. Hãy nhập địa chỉ HTTP(S) công khai, không kèm thông tin đăng nhập, tham số hoặc trang sinh nhật.',
        true
      );
      elements.birthdayBaseUrl.setAttribute('aria-invalid', 'true');
      elements.birthdayBaseUrl.focus();
      return;
    }

    let imageId = '';
    if (template === 'pass-galaxy' && image) {
      try {
        imageId = storeBirthdayImage(image);
      } catch (error) {
        setBirthdayBuilderStatus(
          `Không thể lưu ảnh vào trình duyệt: ${error instanceof Error ? error.message : String(error)}`,
          true
        );
        return;
      }
    }

    const url = getBirthdayShareUrl(name, baseUrl, role, template, imageId, pin);
    if (!url) {
      setBirthdayBuilderStatus(
        'Base URL chưa hợp lệ. Hãy nhập địa chỉ HTTP(S) công khai, không kèm thông tin đăng nhập, tham số hoặc trang sinh nhật.',
        true
      );
      elements.birthdayBaseUrl.setAttribute('aria-invalid', 'true');
      elements.birthdayBaseUrl.focus();
      return;
    }

    elements.birthdayBaseUrl.removeAttribute('aria-invalid');
    elements.birthdayGeneratedUrl.href = url.href;
    elements.birthdayGeneratedUrl.textContent = url.href;
    elements.birthdayGenerated.hidden = false;

    try {
      let entries = readBirthdayLinks();
      const expiresAt = Number(url.searchParams.get('exp'));
      entries.unshift({
        name,
        description: template === 'pass-galaxy'
          ? `Mẫu Mật mã & Ngân hà xoay dành cho ${name}`
          : `Lời chúc sinh nhật dành cho ${name}`,
        url: url.href,
        expiresAt
      });
      localStorage.setItem(BIRTHDAY_LINKS_KEY, JSON.stringify(entries.slice(0, 100)));
      renderBirthdayLinks();
      setBirthdayBuilderStatus(isLocalBirthdayOrigin() && !baseUrl
        ? 'Đã tạo và lưu link cục bộ; liên kết chỉ mở được trên máy này.'
        : 'Đã tạo và lưu link mới. Mở hoặc sao chép liên kết để gửi thiệp.');
    } catch (error) {
      setBirthdayBuilderStatus(
        `Đã tạo link nhưng không thể lưu: ${error instanceof Error ? error.message : String(error)}`,
        true
      );
    }
  }

  function showBirthdayDirectory() {
    birthdayReturnView = elements.editor.classList.contains('is-hidden') ? 'library' : 'editor';
    renderBirthdayLinks();
    document.querySelectorAll('main > .page-section').forEach((section) => section.classList.add('is-hidden'));
    elements.birthdayDirectory.classList.remove('is-hidden');
    elements.birthdayNav.setAttribute('aria-expanded', 'true');
    elements.birthdayNav.setAttribute('aria-current', 'page');
    elements.exportButtons.forEach((button) => button.disabled = true);
    if (elements.footer) elements.footer.classList.add('is-hidden');
    elements.birthdayDirectory.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function hideBirthdayDirectory() {
    elements.birthdayDirectory.classList.add('is-hidden');
    elements.birthdayNav.setAttribute('aria-expanded', 'false');
    elements.birthdayNav.removeAttribute('aria-current');
    if (elements.footer) elements.footer.classList.remove('is-hidden');
    elements.birthdayFeedback.textContent = '';

    if (birthdayReturnView === 'editor') {
      elements.editor.classList.remove('is-hidden');
      elements.library.classList.add('is-hidden');
      document.querySelector('.game-library')?.classList.add('is-hidden');
      elements.editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      toggleExport(true);
    } else {
      elements.library.classList.remove('is-hidden');
      document.querySelector('.game-library')?.classList.remove('is-hidden');
      elements.library.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function copyBirthdayLink(url, button, status = elements.birthdayFeedback) {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      } else {
        const input = document.createElement('textarea');
        input.value = url;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        try {
          input.select();
          copied = document.execCommand('copy');
        } finally {
          input.remove();
        }
      }
    } catch (error) {
      status.classList.add('is-error');
      status.textContent =
        `Không thể sao chép liên kết: ${error instanceof Error ? error.message : String(error)}`;
      return;
    }

    if (copied) {
      const original = button.textContent;
      button.textContent = 'Đã sao chép';
      status.classList.remove('is-error');
      status.textContent = 'Đã sao chép liên kết vào bộ nhớ tạm.';
      window.setTimeout(() => { button.textContent = original; }, 1800);
    } else {
      status.textContent = 'Không thể sao chép liên kết. Hãy sao chép địa chỉ trong thẻ thủ công.';
      status.classList.add('is-error');
    }
  }

  function renderAll() {
    if (!project) return;
    elements.play.disabled = false;
    renderScenes();
    renderActiveScene();
    renderTimeline();
    renderProjectTimelineControls();
    renderSubtitleControls();
    renderAudioControls();
    renderCommunityPublishControls();
    updateAudioToolControls();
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

  function timelineStartForScene(sceneId) {
    return timelineScheduler.sceneStart(project?.scenes || [], sceneId);
  }

  function updateTimelinePlayhead(seconds) {
    const left = `${Math.max(0, Number(seconds) || 0) * TIMELINE_PIXELS_PER_SECOND}px`;
    elements.timelineScroll.querySelectorAll('.timeline-playhead').forEach((playhead) => {
      playhead.style.left = left;
    });
  }

  function updateTimelineMeasurements() {
    if (!project) return;
    const total = totalDuration();
    elements.timelineSummary.textContent = `${formatTimelineTime(total)} · ${project.scenes.length} cảnh`;
    elements.timelineRuler.style.width = `${Math.max(1, total * TIMELINE_PIXELS_PER_SECOND)}px`;
    const rulerTicks = [];
    for (let second = 0; second <= total; second += 5) {
      rulerTicks.push(`<span class="timeline-tick" style="left:${second * TIMELINE_PIXELS_PER_SECOND}px">${formatTime(second)}</span>`);
    }
    if (total % 5 > 0) {
      rulerTicks.push(`<span class="timeline-tick timeline-tick-end" style="left:${total * TIMELINE_PIXELS_PER_SECOND}px">${formatTimelineTime(total)}</span>`);
    }
    const beatMarks = (project.beatMarkers || []).filter((marker) => marker >= 0 && marker <= total)
      .map((marker) => `<span class="timeline-beat-marker" style="left:${marker * TIMELINE_PIXELS_PER_SECOND}px" title="Điểm nhấn tại ${formatTimelineTime(marker)}"></span>`);
    elements.timelineRuler.innerHTML = `${rulerTicks.join('')}${beatMarks.join('')}`;
    let start = 0;
    for (const scene of project.scenes) {
      const clip = elements.timelineTrack.querySelector(`[data-timeline-scene="${CSS.escape(scene.id)}"]`);
      if (clip) {
        clip.querySelector('.timeline-start').textContent = formatTimelineTime(start);
        clip.querySelector('.timeline-duration-label').textContent = `${scene.duration}s`;
      }
      start += Number(scene.duration) || 0;
    }
  }

  function renderTimeline() {
    if (!project) return;
    updateTimelineMeasurements();
    let start = 0;
    const clips = project.scenes.map((scene, index) => {
      const width = Math.max(96, (Number(scene.duration) || 3) * TIMELINE_PIXELS_PER_SECOND);
      const clip = `<div class="timeline-clip ${scene.id === activeSceneId ? 'active' : ''}" role="listitem" draggable="true" data-timeline-scene="${escapeHtml(scene.id)}" style="width:${width}px;flex-basis:${width}px">
        <button class="timeline-clip-select" type="button" data-timeline-select="${escapeHtml(scene.id)}" aria-pressed="${scene.id === activeSceneId}">
          <strong>${String(index + 1).padStart(2, '0')} · ${escapeHtml(scene.title.replace(/\n/g, ' ')) || `Cảnh ${index + 1}`}</strong>
          <span class="timeline-start">${formatTimelineTime(start)}</span>
        </button>
        <input class="timeline-duration-slider" type="range" min="2" max="${MAX_PROJECT_SCENE_DURATION_SECONDS}" step="0.1" value="${Number(scene.duration) || 3}" data-timeline-duration="${escapeHtml(scene.id)}" aria-label="Thời lượng cảnh ${index + 1}">
        <span class="timeline-duration-label">${scene.duration}s</span>
      </div>`;
      start += Number(scene.duration) || 0;
      return clip;
    });
    elements.timelineTrack.innerHTML = `${clips.join('')}<span class="timeline-playhead" aria-hidden="true"></span>`;
    renderTimelineMediaTracks(totalDuration());
    updateTimelinePlayhead(timelineStartForScene(activeSceneId) + (playing ? previewElapsed : 0));
  }

  function renderTimelineMediaTracks(total) {
    const lanes = mediaLayerTools.buildTimelineLanes(project.scenes);
    const projectLanes = projectTimelineTools.buildTimelineLanes(
      project.timelineClips, total, project.timelineTracks
    );
    lanes.visual.push(...projectLanes.visual.map((row) => ({
      ...row,
      clips: row.clips.map((clip) => ({
        ...clip, projectTimeline: true, trackName: row.name,
        trackHidden: row.hidden, trackLocked: row.locked, trackMuted: row.muted, trackSolo: row.solo
      }))
    })));
    lanes.audio.push(...projectLanes.audio.map((row) => ({
      ...row,
      clips: row.clips.map((clip) => ({
        ...clip, projectTimeline: true, trackName: row.name,
        trackHidden: row.hidden, trackLocked: row.locked, trackMuted: row.muted, trackSolo: row.solo
      }))
    })));
    if (audioUrl || project.audioPath) {
      lanes.audio.unshift([{
        sceneId: activeSceneId || project.scenes[0]?.id || '',
        sceneIndex: 0,
        layerId: 'project-music',
        type: 'music',
        fileName: audioFile?.name || elements.audioName.textContent || 'Nhạc nền',
        start: 0,
        end: total
      }]);
    }
    renderMediaTimelineLane(elements.timelineVisualTrack, elements.timelineVisualLabel, lanes.visual, total, 'visual');
    renderMediaTimelineLane(elements.timelineAudioTrack, elements.timelineAudioLabel, lanes.audio, total, 'audio');
  }

  function renderMediaTimelineLane(container, label, rows, total, laneType) {
    const rowHeight = 42;
    const timeWidth = Math.max(1, total * TIMELINE_PIXELS_PER_SECOND);
    const visibleRows = rows.length ? rows : [[]];
    container.style.width = `${timeWidth}px`;
    container.style.height = `${visibleRows.length * rowHeight}px`;
    label.style.height = container.style.height;
    container.innerHTML = visibleRows.map((row, rowIndex) => {
      const rowClips = Array.isArray(row) ? row : row.clips;
      const rowName = Array.isArray(row) ? '' : row.name;
      const clips = rowClips.map((clip) => {
        const typeLabel = clip.type === 'audio' ? 'Âm thanh' : clip.type === 'image' ? 'Ảnh' : 'Video';
        const fileName = clip.fileName || `${typeLabel} lớp`;
        const laneLabel = laneType === 'audio' ? 'Âm thanh' : typeLabel;
        const sceneLabel = clip.projectTimeline
          ? clip.trackName || 'Track toàn dự án'
          : `Cảnh ${clip.sceneIndex + 1}`;
        const classNames = [
          'timeline-layer-clip',
          `timeline-media-clip-${clip.type}`,
          laneType === 'audio' && clip.type === 'video' ? 'timeline-media-clip-audio-source' : '',
          clip.projectTimeline && (clip.hidden || clip.trackHidden) ? 'is-track-hidden' : '',
          clip.projectTimeline && (clip.locked || clip.trackLocked) ? 'is-locked' : '',
          clip.projectTimeline && (clip.muted || clip.trackMuted) ? 'is-muted' : '',
          clip.projectTimeline && (clip.solo || clip.trackSolo) ? 'is-solo' : ''
        ].filter(Boolean).join(' ');
        const left = clip.start * TIMELINE_PIXELS_PER_SECOND;
        const width = Math.max(1, (clip.end - clip.start) * TIMELINE_PIXELS_PER_SECOND);
        const timeLabel = `${formatTimelineTime(clip.start)}–${formatTimelineTime(clip.end)}`;
        const target = clip.projectTimeline
          ? `data-timeline-project-clip="${escapeHtml(clip.id)}"`
          : `data-timeline-layer-select="${escapeHtml(clip.layerId)}" data-timeline-scene="${escapeHtml(clip.sceneId)}" data-timeline-inspector-tab="${laneType === 'audio' ? 'audio' : 'media'}"`;
        return `<button class="${classNames}" type="button" ${target} style="left:${left}px;width:${width}px" title="${escapeHtml(`${fileName} · ${sceneLabel} · ${timeLabel}`)}" aria-label="${escapeHtml(`${laneLabel}: ${fileName}, ${sceneLabel}, ${timeLabel}`)}">
          <span class="timeline-media-clip-type">${laneType === 'audio' ? '♫' : typeLabel}</span>
          <strong>${escapeHtml(fileName)}</strong>
        </button>`;
      }).join('');
      const empty = rowClips.length ? '' : `<span class="timeline-empty-lane">${escapeHtml(rowName || (laneType === 'audio' ? 'Thêm lớp âm thanh trong tab Media hoặc nhạc nền trong tab Âm thanh' : 'Thêm lớp trong tab Media'))}</span>`;
      const trackId = Array.isArray(row) ? '' : ` data-timeline-track-row="${escapeHtml(row.trackId)}"`;
      return `<div class="timeline-media-row" data-timeline-media-row="${rowIndex}"${trackId} aria-label="${escapeHtml(rowName || (laneType === 'audio' ? 'Track âm thanh' : 'Track hình/video'))}">${clips}${empty}</div>`;
    }).join('') + '<span class="timeline-playhead" aria-hidden="true"></span>';
  }

  function renderSubtitleControls() {
    if (!project) return;
    project.subtitles = subtitleTools.normalizeList(project.subtitles);
    elements.subtitleCount.textContent = `${project.subtitles.length} dòng`;
    elements.clearSubtitles.disabled = project.subtitles.length === 0 || exportBusy;
    elements.addSubtitle.disabled = exportBusy;
    elements.subtitleList.innerHTML = project.subtitles.map((cue) => `
      <div class="subtitle-row" data-subtitle-row="${escapeHtml(cue.id)}">
        <label class="sr-only" for="subtitle-start-${escapeHtml(cue.id)}">Thời điểm bắt đầu</label>
        <input id="subtitle-start-${escapeHtml(cue.id)}" type="number" min="0" step="0.1" value="${cue.start.toFixed(1)}" data-subtitle-field="start" data-subtitle-id="${escapeHtml(cue.id)}" aria-label="Thời điểm bắt đầu">
        <label class="sr-only" for="subtitle-end-${escapeHtml(cue.id)}">Thời điểm kết thúc</label>
        <input id="subtitle-end-${escapeHtml(cue.id)}" type="number" min="0.1" step="0.1" value="${cue.end.toFixed(1)}" data-subtitle-field="end" data-subtitle-id="${escapeHtml(cue.id)}" aria-label="Thời điểm kết thúc">
        <label class="sr-only" for="subtitle-text-${escapeHtml(cue.id)}">Nội dung phụ đề</label>
        <input id="subtitle-text-${escapeHtml(cue.id)}" type="text" maxlength="240" value="${escapeHtml(cue.text)}" data-subtitle-field="text" data-subtitle-id="${escapeHtml(cue.id)}" aria-label="Nội dung phụ đề">
        <button class="text-button compact" type="button" data-subtitle-remove="${escapeHtml(cue.id)}" aria-label="Xóa dòng phụ đề">Xóa</button>
      </div>`).join('');
  }

  function updateAudioToolControls() {
    const hasAudio = Boolean(audioUrl);
    elements.autoSubtitles.disabled = !hasAudio && !subtitleAbortController;
    elements.autoSubtitles.textContent = subtitleAbortController ? 'Hủy chép lời' : 'Chép lời bằng mô hình cục bộ';
    elements.detectBeats.disabled = !hasAudio || beatAnalysisBusy;
    elements.detectBeats.textContent = beatAnalysisBusy ? 'Đang phân tích…' : 'Phân tích điểm nhấn';
    elements.syncToBeats.disabled = !(project?.beatMarkers?.length >= 2) || exportBusy;
    elements.beatCount.textContent = project?.beatMarkers?.length
      ? `${project.beatBpm ? `${project.beatBpm} BPM · ` : ''}${project.beatMarkers.length} mốc nhịp`
      : 'Chưa phân tích';
    elements.addBeatMarker.disabled = !project || exportBusy;
    renderBeatMarkerList();
  }

  function renderBeatMarkerList() {
    if (!elements.beatMarkerList) return;
    const markers = (project?.beatMarkers || []).slice(0, 1000);
    elements.beatMarkerList.innerHTML = markers.map((marker, index) => `
      <div class="beat-marker-row">
        <label class="sr-only" for="beat-marker-${index}">Thời điểm điểm nhấn ${index + 1}</label>
        <input id="beat-marker-${index}" type="number" min="0" max="${totalDuration().toFixed(1)}" step="0.01" value="${Number(marker).toFixed(2)}" data-beat-marker-index="${index}" aria-label="Thời điểm điểm nhấn ${index + 1}">
        <button class="text-button compact" type="button" data-beat-marker-remove="${index}" aria-label="Xóa điểm nhấn ${index + 1}">Xóa</button>
      </div>`).join('');
  }

  function addBeatMarkerAtPlayhead() {
    if (!project || exportBusy || (project.beatMarkers || []).length >= 1000) return;
    const marker = Math.min(totalDuration(), Math.max(0,
      timelineStartForScene(activeSceneId) + (playing ? previewElapsed : 0)));
    if ((project.beatMarkers || []).some((time) => Math.abs(time - marker) < 0.02)) {
      setStatus('Đã có điểm nhấn gần vị trí playhead.', true);
      return;
    }
    recordUndo('beat-marker:add');
    project.beatMarkers = [...(project.beatMarkers || []), marker].sort((a, b) => a - b);
    renderTimeline();
    renderBeatMarkerList();
    updateAudioToolControls();
    saveProject();
  }

  function updateBeatMarker(event) {
    const input = event.target.closest('[data-beat-marker-index]');
    if (!input || !project || exportBusy) return;
    const index = Number(input.dataset.beatMarkerIndex);
    const marker = Number(input.value);
    if (!Number.isInteger(index) || !Number.isFinite(marker)) {
      setStatus('Thời điểm điểm nhấn phải là số hợp lệ.', true);
      renderBeatMarkerList();
      return;
    }
    recordUndo('beat-marker:edit');
    project.beatMarkers[index] = Math.min(totalDuration(), Math.max(0, marker));
    project.beatMarkers.sort((a, b) => a - b);
    renderTimeline();
    renderBeatMarkerList();
    saveProject();
  }

  function removeBeatMarker(event) {
    const button = event.target.closest('[data-beat-marker-remove]');
    if (!button || !project || exportBusy) return;
    const index = Number(button.dataset.beatMarkerRemove);
    if (!Number.isInteger(index) || index < 0 || index >= project.beatMarkers.length) return;
    recordUndo('beat-marker:remove');
    project.beatMarkers.splice(index, 1);
    renderTimeline();
    renderBeatMarkerList();
    updateAudioToolControls();
    saveProject();
  }

  function updateSubtitleCue(event) {
    const input = event.target.closest('[data-subtitle-field]');
    if (!input || !project || exportBusy) return;
    const cue = project.subtitles.find((item) => item.id === input.dataset.subtitleId);
    if (!cue) return;
    recordUndo(`subtitle:${cue.id}`);
    const field = input.dataset.subtitleField;
    cue[field] = field === 'text' ? input.value : Math.max(0, Number(input.value) || 0);
    project.subtitles = subtitleTools.normalizeList(project.subtitles);
    if (event.type === 'change') renderSubtitleControls();
    renderPreviewFrame();
    saveProject();
  }

  function addSubtitleCue() {
    if (!project || exportBusy) return;
    recordUndo();
    const playhead = playing ? previewElapsed : 0;
    const start = Math.min(Math.max(0, totalDuration() - 2), timelineStartForScene(activeSceneId) + playhead);
    project.subtitles = subtitleTools.normalizeList([
      ...(project.subtitles || []),
      { id: uid(), start, end: Math.min(totalDuration(), start + 2), text: 'Nhập lời thoại' }
    ]);
    renderSubtitleControls();
    renderPreviewFrame();
    saveProject();
  }

  function removeSubtitleCue(id) {
    if (!project || exportBusy) return;
    recordUndo();
    project.subtitles = project.subtitles.filter((cue) => cue.id !== id);
    renderSubtitleControls();
    renderPreviewFrame();
    saveProject();
  }

  function setSubtitleStatus(message, error = false) {
    elements.subtitleStatus.textContent = message;
    elements.subtitleStatus.classList.toggle('error', error);
  }

  async function generateSubtitles() {
    if (subtitleAbortController) {
      subtitleAbortController.abort();
      return;
    }
    if (!project || !audioUrl || exportBusy) {
      setSubtitleStatus('Thêm nhạc hoặc tệp lời thoại trước khi tạo phụ đề.', true);
      return;
    }
    if (project.subtitles?.length && !window.confirm('Thay thế toàn bộ phụ đề hiện tại bằng kết quả chép lời mới?')) return;
    const controller = new AbortController();
    subtitleAbortController = controller;
    updateAudioToolControls();
    setSubtitleStatus('Đang chuẩn bị âm thanh cục bộ cho Whisper…');
    try {
      let file = audioFile;
      if (!file) {
        const response = await fetch(audioUrl, { signal: controller.signal });
        if (!response.ok) throw new Error(`Không thể đọc nhạc nền (${response.status}).`);
        const blob = await response.blob();
        file = new File([blob], 'nhac-nen', { type: blob.type || 'audio/mpeg' });
      }
      const segments = await localTranscriber.transcribeFile(file, elements.subtitleLanguage.value, {
        signal: controller.signal,
        onProgress: ({ stage, progress, file: modelFile }) => {
          if (controller.signal.aborted) return;
          const suffix = Number.isFinite(progress) ? ` ${Math.round(progress * 100)}%` : '';
          setSubtitleStatus(`${stage === 'model' ? 'Đang tải mô hình Whisper' : 'Đang chép lời cục bộ'}${modelFile ? ` · ${modelFile}` : ''}${suffix}…`);
        }
      });
      if (!segments.length) {
        setSubtitleStatus('Không tìm thấy lời thoại rõ ràng. Bạn vẫn có thể thêm phụ đề thủ công.');
        return;
      }
      recordUndo();
      project.subtitles = subtitleTools.normalizeList(segments.map((segment) => ({
        id: uid(),
        start: Math.min(segment.start, totalDuration()),
        end: Math.min(segment.end, totalDuration()),
        text: segment.text
      })).filter((cue) => cue.end > cue.start));
      renderAll();
      setSubtitleStatus(`Đã tạo ${project.subtitles.length} dòng phụ đề bằng Whisper tiny chạy trên thiết bị.`);
    } catch (error) {
      if (controller.signal.aborted) {
        setSubtitleStatus('Đã hủy tạo phụ đề.');
      } else {
        setSubtitleStatus(`Không tạo được phụ đề. ${error.message}`, true);
      }
    } finally {
      if (subtitleAbortController === controller) subtitleAbortController = null;
      updateAudioToolControls();
    }
  }

  let beatAnalysisBusy = false;

  async function analyzeAudioBeats() {
    if (!audioUrl || beatAnalysisBusy || exportBusy) return;
    beatAnalysisBusy = true;
    updateAudioToolControls();
    setStatus('Đang phân tích onset, BPM và lưới nhịp cục bộ…');
    let context = null;
    try {
      const response = audioFile ? null : await fetch(audioUrl);
      if (response && !response.ok) throw new Error(`Không thể đọc nhạc nền (${response.status}).`);
      const blob = audioFile || await response.blob();
      context = new AudioContext();
      const buffer = await context.decodeAudioData(await blob.arrayBuffer());
      if (buffer.duration > 30 * 60) throw new Error('Phân tích nhịp hỗ trợ nhạc nền tối đa 30 phút.');
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
      const analysis = audioBeats.analyze(channels, buffer.sampleRate);
      const markers = analysis.markers.slice(0, 1000);
      if (!project) return;
      recordUndo();
      project.beatMarkers = markers;
      project.beatBpm = analysis.bpm;
      project.beatDownbeat = analysis.downbeat;
      project.beatConfidence = analysis.confidence;
      project.beatGrid = analysis.beatGrid.slice(0, 1000);
      renderTimeline();
      updateAudioToolControls();
      saveProject();
      if (!markers.length) {
        setStatus('Không phát hiện nhịp đủ rõ; hãy thử tệp âm thanh khác.');
      } else if (!analysis.tempoStable && analysis.tempoRange.length === 2) {
        const [minimum, maximum] = analysis.tempoRange.map(Math.round);
        setStatus(`Nhịp thay đổi khoảng ${minimum}–${maximum} BPM; dùng các onset marker thay vì một beat grid cố định. Có ${markers.length} mốc để chỉnh thủ công.`);
      } else if (analysis.tempoAlternatives.length) {
        const alternatives = [analysis.bpm, ...analysis.tempoAlternatives].sort((a, b) => a - b);
        setStatus(`BPM ước lượng ${analysis.bpm}; có thể có nhầm lẫn half-time/double-time (${alternatives.join(' / ')} BPM). Kiểm tra và chỉnh ${markers.length} mốc nhịp nếu cần.`);
      } else {
        setStatus(`Đã dựng beat grid khoảng ${analysis.bpm || '?'} BPM${analysis.confidence ? ` (độ tin cậy ${Math.round(analysis.confidence * 100)}%)` : ''}. Đã có ${markers.length} mốc nhịp; có thể chỉnh thủ công.`);
      }
    } catch (error) {
      setStatus(`Không phân tích được nhạc nền. ${error.message}`, true);
    } finally {
      if (context) await context.close();
      beatAnalysisBusy = false;
      updateAudioToolControls();
    }
  }

  function syncSceneDurationsToBeats() {
    if (!project || exportBusy) return;
    const durations = audioBeats.snapDurationsToBeats(project.scenes, project.beatMarkers);
    if (!durations) {
      setStatus('Cần ít nhất hai điểm nhấn để đồng bộ cảnh.', true);
      return;
    }
    recordUndo();
    project.scenes.forEach((scene, index) => { scene.duration = durations[index]; });
    renderAll();
    setStatus('Đã căn thời lượng cảnh theo các điểm nhấn âm thanh.');
  }

  function renderCommunityPublishControls() {
    if (!project) return;
    elements.publishCommunityTemplate.disabled = exportBusy || !currentUser || !cloudClient;
    elements.publishCommunityTemplate.textContent = currentUser
      ? 'Xuất bản công khai'
      : 'Đăng nhập để xuất bản';
    if (!elements.communityTemplateName.value) elements.communityTemplateName.value = project.name || '';
  }

  async function publishCommunityTemplate() {
    if (!project || exportBusy) return;
    if (!currentUser || !cloudClient) {
      window.location.assign('account.html');
      return;
    }
    const name = elements.communityTemplateName.value.trim();
    if (!name || name.length > 70) {
      setStatus('Tên khuôn phải có từ 1 đến 70 ký tự.', true);
      elements.communityTemplateName.focus();
      return;
    }
    if (!elements.communityTemplateRights.checked) {
      setStatus('Hãy xác nhận bạn có quyền chia sẻ nội dung khuôn này.', true);
      elements.communityTemplateRights.focus();
      return;
    }
    const snapshot = normalizeTemplate(project.templateSnapshot || templates.find((item) => item.id === project.templateId));
    const scenes = project.scenes.map((scene) => ({
      kicker: String(scene.kicker || '').slice(0, 70),
      title: String(scene.title || '').slice(0, 70),
      caption: String(scene.caption || '').slice(0, 140),
      duration: Math.min(8, Math.max(2, Number(scene.duration) || 3)),
      transition: transitions.normalizeTransition(scene.transition),
      keyframes: sceneEffects.normalizeKeyframes(scene.keyframes),
      imageMotion: sceneEffects.normalizeImageMotion(scene.imageMotion),
      motionEffect: sceneEffects.normalizeBeatMotionEffect(scene.motionEffect),
      colorFilter: sceneEffects.normalizeColorFilter(scene.colorFilter),
      brightness: Math.min(1.5, Math.max(0.5, Number(scene.brightness) || 1)),
      colorGrade: sceneEffects.normalizeColorGrade(scene.colorGrade)
    }));
    if (!scenes.length || scenes.length > 12) {
      setStatus('Khuôn cộng đồng cần có từ 1 đến 12 cảnh.', true);
      return;
    }
    elements.publishCommunityTemplate.disabled = true;
    setStatus('Đang xuất bản khuôn công khai…');
    try {
      const authorName = String(currentUser.user_metadata?.full_name || 'Thành viên cộng đồng').slice(0, 60);
      const description = `Khuôn do ${authorName} chia sẻ. Chỉ gồm cấu trúc cảnh, chữ và hiệu ứng; không bao gồm media riêng.`;
      const { data, error } = await cloudClient.from('templates').insert({
        id: `community-${currentUser.id.slice(0, 8)}-${crypto.randomUUID()}`,
        name,
        tag: `CỘNG ĐỒNG · ${project.format === 'square' ? '1:1' : project.format === 'landscape' ? '16:9' : '9:16'}`,
        description,
        category: project.category === 'game' ? 'game' : 'studio',
        visual: snapshot.visual,
        art: snapshot.art,
        scenes,
        is_published: true,
        owner_id: currentUser.id,
        author_name: authorName
      }).select('id, name, tag, description, category, visual, art, scenes').single();
      if (error) throw error;
      const published = normalizeTemplate(data);
      templates = [...templates, published];
      writeTemplateCache(templates);
      renderTemplateCards();
      setStatus(`Đã xuất bản khuôn "${published.name}" công khai cho cộng đồng.`);
    } catch (error) {
      setStatus(`Không xuất bản được khuôn. Hãy kiểm tra migration supabase/stage-three.sql và quyền Supabase. ${error.message}`, true);
    } finally {
      renderCommunityPublishControls();
    }
  }

  function renderScenes() {
    elements.sceneList.innerHTML = project.scenes.map((scene, index) => {
      const url = mediaUrls.get(scene.id);
      const thumb = url && scene.fileName && /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName) ? `style="background-image:url('${url}')"` : '';
      return `<button class="scene-item ${scene.id === activeSceneId ? 'active' : ''}" type="button" draggable="true" data-scene="${escapeHtml(scene.id)}" aria-pressed="${scene.id === activeSceneId}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown" title="Kéo để sắp xếp · Alt + ↑/↓ để di chuyển">
        <span class="scene-thumb ${thumb ? 'has-media' : ''}" ${thumb}></span><span class="scene-description"><strong>${escapeHtml(scene.title.replace(/\n/g, ' ')) || `Cảnh ${index + 1}`}</strong><small>Cảnh ${String(index + 1).padStart(2, '0')}</small></span><span class="scene-duration"><span aria-hidden="true">⠿</span> <span class="scene-duration-value">${scene.duration}s</span></span></button>`;
    }).join('');
    elements.sceneList.onclick = (event) => {
      const button = event.target.closest('[data-scene]');
      if (!button || exportBusy) return;
      const selectedScene = project.scenes.find((scene) => scene.id === button.dataset.scene);
      previewTransitionPreviousFrame = previewBackgroundForScene(selectedScene);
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

  const TRANSITION_HELP_TEXT = Object.freeze({
    none: 'Không có hoạt ảnh chuyển cảnh ở đầu hoặc cuối cảnh.',
    fade: 'Mờ dần ở cả đầu và cuối cảnh.',
    cut: 'Cắt thẳng sang cảnh kế tiếp, không có hoạt ảnh.',
    'cross-dissolve': 'Hòa hai hình ảnh bằng alpha. Khi cảnh trước/cảnh sau có video, khung hình cuối tĩnh của cảnh trước vẫn có thể được dùng trong bước chuyển để tránh nhấp nháy.',
    zoom: 'Thu phóng ở cả đầu và cuối cảnh.',
    slide: 'Trượt ở cả đầu và cuối cảnh.',
    whip: 'Whip ở cả đầu và cuối cảnh.',
    blur: 'Làm mờ ở cả đầu và cuối cảnh.',
    glitch: 'Glitch ở cả đầu và cuối cảnh.'
  });

  function renderTransitionControls(scene) {
    const config = transitions.normalizeTransition(scene.transition);
    elements.transitionType.value = config.type;
    const helpText = TRANSITION_HELP_TEXT[config.type];
    if (elements.transitionHelp.textContent !== helpText) elements.transitionHelp.textContent = helpText;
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
    elements.musicDuckingMode.value = settings.duckingMode;
    const duration = settings.musicDuration || Number(previewAudio?.duration) || 0;
    elements.musicStart.max = String(duration);
    elements.musicEnd.max = String(duration);
    elements.musicStart.value = settings.musicStart.toFixed(1);
    elements.musicEnd.value = settings.musicEnd.toFixed(1);
    renderMusicVolumeKeyframes(settings);
    elements.normalizeMusic.disabled = !audioUrl || exportBusy;
    if (settings.loudnessGain !== 1) {
      elements.normalizeStatus.textContent = `Đang áp dụng gain loudness ${settings.loudnessGain.toFixed(2)}×.`;
    }

    renderMusicVolumeKeyframes(settings);
    elements.addBeatMarker.disabled = !project || exportBusy;
    renderBeatMarkerList();
  }

  function renderMusicVolumeKeyframes(settings = project?.audioSettings) {
    if (!elements.musicKeyframeList) return;
    const frames = settings?.volumeKeyframes || [];
    elements.musicKeyframeAdd.disabled = !project || exportBusy || frames.length >= audioTrackTools.MAX_KEYFRAMES;
    elements.musicKeyframeList.innerHTML = frames.map((frame, index) => `
      <div class="track-volume-keyframe">
        <label>Thời điểm (giây)<input type="number" min="0" max="${totalDuration().toFixed(1)}" step="0.1" value="${frame.time.toFixed(1)}" data-audio-track-field="time" data-audio-track-index="${index}" data-audio-track-scope="music" data-audio-track-id="music"></label>
        <label>Âm lượng %<input type="number" min="0" max="200" step="1" value="${Math.round(frame.gain * 100)}" data-audio-track-field="gain" data-audio-track-index="${index}" data-audio-track-scope="music" data-audio-track-id="music"></label>
        <button class="text-button compact" type="button" data-audio-keyframe-remove="${index}" data-audio-track-id="music" data-audio-track-scope="music" aria-label="Xóa keyframe nhạc">×</button>
      </div>`).join('');
  }

  function readAudioRms(analyser, mode = 'rms') {
    if (!analyser) return 0;
    if (mode === 'voice-band') {
      const bins = new Float32Array(analyser.frequencyBinCount);
      analyser.getFloatFrequencyData(bins);
      return audioTrackTools.spectralBandRms(
        bins,
        analyser.context.sampleRate,
        analyser.fftSize,
        250,
        4000
      );
    }
    const samples = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(samples);
    let squares = 0;
    samples.forEach((sample) => { squares += sample * sample; });
    return Math.sqrt(squares / samples.length);
  }

  function hasSoloTimelineAudio() {
    return projectTimelineTools.hasSoloAudio(
      project?.timelineClips, totalDuration(), project?.timelineTracks
    );
  }

  function isProjectTimelineClipVisible(clip) {
    return projectTimelineTools.isClipVisible(clip, project?.timelineTracks);
  }

  function orderProjectTimelineClips(clips) {
    const trackOrder = new Map((project?.timelineTracks || []).map((track, index) => [track.id, index]));
    return (clips || []).map((clip, index) => ({ clip, index }))
      .sort((left, right) =>
        (trackOrder.get(left.clip.trackId) ?? Number.MAX_SAFE_INTEGER) -
          (trackOrder.get(right.clip.trackId) ?? Number.MAX_SAFE_INTEGER) ||
        left.index - right.index
      )
      .map(({ clip }) => clip);
  }

  function applyPreviewMusicSettings() {
    if (!previewAudio || !project) return;
    const settings = audioMixer.normalizeAudioSettings(project.audioSettings, Number(previewAudio.duration));
    const end = settings.musicEnd || settings.musicDuration || Number(previewAudio.duration);
    const segmentDuration = Math.max(0, end - settings.musicStart);
    const scene = activeScene();
    const position = playing && scene
      ? timelineStartForScene(scene.id) + previewElapsed
      : 0;
    const rmsValues = activePreviewAudioMeters
      .filter((meter) => meter.element && !meter.element.paused && !meter.element.muted)
      .map((meter) => readAudioRms(meter.analyser, settings.duckingMode) * Math.max(0, meter.gain?.gain.value ?? 1));
    const rms = rmsValues.length
      ? Math.sqrt(rmsValues.reduce((sum, value) => sum + value * value, 0) / rmsValues.length)
      : 0;
    const duckFactor = audioTrackTools.rmsDuckFactor(rms, settings.ducking);
    const gain = hasSoloTimelineAudio()
      ? 0
      : audioMixer.musicEnvelope(settings, position, totalDuration(), duckFactor);
    if (previewMusicGain && previewAudioContext) {
      previewMusicGain.gain.setTargetAtTime(Math.max(0, gain), previewAudioContext.currentTime, 0.06);
    }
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
    project.videoVolume = scene.sourceAudioGain;
    elements.sceneAudioGainOutput.textContent = `${Math.round(scene.sourceAudioGain * 100)}%`;
    renderSourceAudioAutomation(scene);
    updateVolumeControls();
    saveProject();
  }

  function updateAudioSetting(field) {
    if (exportBusy || !project) return;
    recordUndo(`audio:${field}`);
    const inputs = {
      musicGain: elements.musicGain, masterGain: elements.masterGain,
      fadeIn: elements.musicFadeIn, fadeOut: elements.musicFadeOut,
      ducking: elements.musicDucking, duckingMode: elements.musicDuckingMode,
      musicStart: elements.musicStart, musicEnd: elements.musicEnd
    };
    const value = field === 'duckingMode' ? inputs[field].value : Number(inputs[field].value);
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
    if (field === 'musicGain') project.musicVolume = project.audioSettings.musicGain;
    renderAudioControls();
    updateVolumeControls();
    saveProject();
  }

  async function normalizeMusicLoudness() {
    if (!audioUrl || !project || exportBusy) return;
    elements.normalizeMusic.disabled = true;
    elements.normalizeStatus.textContent = 'Đang đo loudness và true peak trên thiết bị…';
    let context = null;
    try {
      let bytes;
      if (audioFile) {
        if (audioFile.size > MAX_WAVEFORM_SOURCE_BYTES) throw new Error('Tệp vượt giới hạn phân tích 100 MiB.');
        bytes = await audioFile.arrayBuffer();
      } else {
        const response = await fetch(audioUrl, { credentials: 'omit' });
        if (!response.ok) throw new Error(`Tải nhạc thất bại (HTTP ${response.status}).`);
        bytes = await response.arrayBuffer();
        if (bytes.byteLength > MAX_WAVEFORM_SOURCE_BYTES) throw new Error('Tệp vượt giới hạn phân tích 100 MiB.');
      }
      context = new (window.AudioContext || window.webkitAudioContext)();
      const buffer = await context.decodeAudioData(bytes);
      const decodedBytes = buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
      if (decodedBytes > MAX_WAVEFORM_DECODE_BYTES) throw new Error('Tệp vượt giới hạn giải mã 128 MiB.');
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
      const measurement = audioTrackTools.measureEbuR128(channels, buffer.sampleRate);
      if (!Number.isFinite(measurement.integratedLufs)) {
        elements.normalizeStatus.textContent = 'Không thể chuẩn hóa tệp im lặng hoặc quá ngắn.';
        return;
      }
      const target = Math.min(-10, Math.max(-36, Number(elements.normalizeTarget.value) || -14));
      const gain = audioTrackTools.normalizationGain(measurement, target, -1);
      recordUndo('audio:loudness');
      project.audioSettings = audioMixer.normalizeAudioSettings({
        ...project.audioSettings,
        loudnessGain: gain
      }, Number(previewAudio?.duration) || project.audioSettings.musicDuration);
      renderAudioControls();
      applyPreviewMusicSettings();
      saveProject();
      const peakLimited = gain < Math.pow(10, (target - measurement.integratedLufs) / 20) - 1e-6;
      elements.normalizeStatus.textContent =
        `Đo được ${measurement.integratedLufs.toFixed(1)} LUFS · true peak ${measurement.truePeakDbtp.toFixed(1)} dBTP · gain ${gain.toFixed(2)}×${peakLimited ? ' (giới hạn ở -1 dBTP)' : ''}.`;
    } catch (error) {
      elements.normalizeStatus.textContent = `Không thể chuẩn hóa loudness. ${error.message}`;
      setStatus(`Không thể chuẩn hóa loudness. ${error.message}`, true);
    } finally {
      if (context && context.state !== 'closed') await context.close();
      elements.normalizeMusic.disabled = !audioUrl || exportBusy;
    }
  }

  function disconnectActivePreviewVideo() {
    if (activePreviewVideo) {
      activePreviewVideo.pause();
      activePreviewVideo.muted = true;
    }
    activePreviewVideoSource?.disconnect();
    activePreviewVideoGain?.disconnect();
    activePreviewAudioMeters = activePreviewAudioMeters.filter((meter) => meter.element !== activePreviewVideo);
    activePreviewVideo = null;
    activePreviewVideoSource = null;
    activePreviewVideoGain = null;
  }

  function clearPreviewLayerElements() {
    disconnectPreviewLayerAudio();
    previewLayerElements.forEach((element) => {
      if (element instanceof HTMLMediaElement) {
        element.pause();
        element.removeAttribute('src');
        element.load();
        element.remove();
      }
    });
    previewLayerElements = new Map();
  }

  function disconnectPreviewLayerAudio() {
    activePreviewLayerAudio.forEach(({ element, source, gain }) => {
      source.disconnect();
      gain.disconnect();
      element.muted = true;
    });
    const disconnected = new Set(activePreviewLayerAudio.map((item) => item.element));
    activePreviewAudioMeters = activePreviewAudioMeters.filter((meter) => !disconnected.has(meter.element));
    activePreviewLayerAudio = [];
  }

  function disconnectPreviewMusic() {
    previewMusicSource?.disconnect();
    previewMusicGain?.disconnect();
    previewMusicElement = null;
    previewMusicSource = null;
    previewMusicGain = null;
  }

  function previewAudioOutput() {
    if (!previewAudioContext) throw new Error('Bản phối xem trước chưa được khởi tạo.');
    if (!previewAudioCompressor) {
      previewAudioCompressor = previewAudioContext.createDynamicsCompressor();
      previewAudioCompressor.threshold.value = -1;
      previewAudioCompressor.knee.value = 0;
      previewAudioCompressor.ratio.value = 20;
      previewAudioCompressor.attack.value = 0.003;
      previewAudioCompressor.release.value = 0.25;
      previewAudioCompressor.connect(previewAudioContext.destination);
    }
    return previewAudioCompressor;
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
    nodes.source.connect(nodes.gain).connect(previewAudioOutput());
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
        nodes = { source: previewAudioContext.createMediaElementSource(video), gain: null, analyser: null };
        previewVideoAudioNodes.set(video, nodes);
      }
      if (!nodes.gain) nodes.gain = previewAudioContext.createGain();
      if (!nodes.analyser) {
        nodes.analyser = previewAudioContext.createAnalyser();
        nodes.analyser.fftSize = 1024;
      }
      nodes.source.connect(nodes.analyser);
      activePreviewVideoSource = nodes.source;
      activePreviewVideoGain = nodes.gain;
      activePreviewVideoGain.gain.value =
        audioMixer.normalizeSceneGain(scene?.sourceAudioGain) *
        audioMixer.normalizeAudioSettings(project?.audioSettings).masterGain *
        (hasSoloTimelineAudio() ? 0 : 1);
      activePreviewVideoSource.connect(activePreviewVideoGain).connect(previewAudioOutput());
      activePreviewVideo = video;
      activePreviewAudioMeters.push({ element: video, analyser: nodes.analyser, gain: nodes.gain });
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

  function connectPreviewLayerAudio(element, layer) {
    if (!previewAudioEnabled || !previewAudioContext || !element) return false;
    if (activePreviewLayerAudio.some((item) => item.element === element)) return true;
    try {
      let nodes = previewLayerAudioNodes.get(element);
      if (!nodes) {
        nodes = {
          source: previewAudioContext.createMediaElementSource(element),
          gain: previewAudioContext.createGain(),
          analyser: previewAudioContext.createAnalyser()
        };
        nodes.analyser.fftSize = 1024;
        previewLayerAudioNodes.set(element, nodes);
      }
      nodes.source.connect(nodes.analyser);
      const settings = audioMixer.normalizeAudioSettings(project?.audioSettings);
      const projectClip = project?.timelineClips?.find((clip) => clip.id === layer.id);
      const audioAllowed = projectClip
        ? projectTimelineTools.isAudioAudible(projectClip, hasSoloTimelineAudio(), project?.timelineTracks)
        : !hasSoloTimelineAudio();
      nodes.gain.gain.value = audioAllowed
        ? mediaLayerTools.normalize(layer).volume * settings.masterGain
        : 0;
      nodes.source.connect(nodes.gain).connect(previewAudioOutput());
      element.muted = false;
      activePreviewLayerAudio.push({ element, source: nodes.source, gain: nodes.gain, layerId: layer.id });
      activePreviewAudioMeters.push({ element, analyser: nodes.analyser, gain: nodes.gain });
      return true;
    } catch (error) {
      element.muted = true;
      setStatus(`Không thể nghe lớp âm thanh "${layer.fileName}". ${error.message}`, true);
      return false;
    }
  }

  function stopAudioPreview() {
    previewAudioEnabled = false;
    previewAudio?.pause();
    disconnectPreviewMusic();
    disconnectActivePreviewVideo();
    disconnectPreviewLayerAudio();
    elements.soundToggle.setAttribute('aria-pressed', 'false');
  }

  function updateVolumeControls() {
    if (!project) return;
    const settings = audioMixer.normalizeAudioSettings(project.audioSettings);
    if (previewMusicGain) applyPreviewMusicSettings();
    if (activePreviewVideoGain) {
      activePreviewVideoGain.gain.value =
        (hasSoloTimelineAudio() ? 0 :
          audioMixer.normalizeSceneGain(activeScene()?.sourceAudioGain)) * settings.masterGain;
    }
    activePreviewLayerAudio.forEach((item) => {
      const layer = activeScene()?.mediaLayers?.find((candidate) => candidate.id === item.layerId) ||
        project?.timelineClips?.find((candidate) => candidate.id === item.layerId);
      if (layer) {
        const projectClip = project?.timelineClips?.find((clip) => clip.id === item.layerId);
        const audioAllowed = projectClip
          ? projectTimelineTools.isAudioAudible(projectClip, hasSoloTimelineAudio(), project?.timelineTracks)
          : !hasSoloTimelineAudio();
        item.gain.gain.value = audioAllowed
          ? mediaLayerTools.normalize(layer).volume * settings.masterGain
          : 0;
      }
    });
  }

  function updatePreviewAudioTrackGains(absoluteTime) {
    if (!previewAudioContext) return;
    const master = audioMixer.normalizeAudioSettings(project?.audioSettings).masterGain;
    const scene = activeScene();
    const soloMode = hasSoloTimelineAudio();
    if (activePreviewVideoGain && scene) {
      const local = absoluteTime - timelineStartForScene(scene.id);
      const track = {
        volume: scene.sourceAudioGain,
        fadeIn: scene.sourceAudioFadeIn || 0,
        fadeOut: scene.sourceAudioFadeOut || 0,
        volumeKeyframes: scene.sourceAudioVolumeKeyframes || []
      };
      activePreviewVideoGain.gain.setTargetAtTime(
        audioTrackTools.gainAt(track, local, scene.duration) * master * (soloMode ? 0 : 1),
        previewAudioContext.currentTime,
        0.025
      );
    }
    activePreviewLayerAudio.forEach((item) => {
      const clip = project?.timelineClips?.find((candidate) => candidate.id === item.layerId);
      if (clip) {
        const duration = Math.max(0, clip.end - clip.start);
        const local = absoluteTime - clip.start;
        const gain = local >= 0 && local < duration &&
          projectTimelineTools.isAudioAudible(clip, soloMode, project?.timelineTracks)
          ? audioTrackTools.gainAt(clip, local, duration) * master
          : 0;
        item.gain.gain.setTargetAtTime(gain, previewAudioContext.currentTime, 0.025);
        return;
      }
      const scene = activeScene();
      const layer = scene?.mediaLayers?.find((candidate) => candidate.id === item.layerId);
      if (!layer) return;
      const start = timelineStartForScene(scene.id) + Math.max(0, Number(layer.start) || 0);
      const end = timelineStartForScene(scene.id) +
        (layer.end > 0 ? Math.min(scene.duration, layer.end) : scene.duration);
      const duration = Math.max(0, end - start);
      const local = absoluteTime - start;
      const gain = local >= 0 && local < duration && !soloMode
        ? audioTrackTools.gainAt(layer, local, duration) * master
        : 0;
      item.gain.gain.setTargetAtTime(gain, previewAudioContext.currentTime, 0.025);
    });
  }

  function loopTrimmedVideo(video, scene) {
    const trim = videoTrim.normalize(scene, video.duration || scene.videoDuration);
    if (videoTrim.shouldLoop(video.currentTime, trim)) {
      video.currentTime = trim.start;
      if (video.paused) video.play().catch(() => {});
    }
  }

  function loopTrimmedLayer(video, layer) {
    const trim = videoTrim.normalize(layer, video.duration || layer.videoDuration);
    if (videoTrim.shouldLoop(video.currentTime, trim)) {
      video.currentTime = trim.start;
      if (video.paused) video.play().catch(() => {});
    }
  }

  function syncTimelineMediaLayer(
    element, layer, sceneStart, sceneDuration, absoluteElapsed, forceMuted = false, driftTolerance = 0.25
  ) {
    if (!(element instanceof HTMLMediaElement) || !element.duration) return false;
    const state = mediaLayerTools.timelineStateAt(
      layer, sceneStart, sceneDuration, absoluteElapsed, element.duration
    );
    if (!state.active) {
      if (!element.paused) element.pause();
      element.muted = true;
      return false;
    }

    element.muted = forceMuted || Number(layer.volume) <= 0;
    const desired = state.contentTime;
    if (Math.abs(element.currentTime - desired) > driftTolerance) {
      try { element.currentTime = Math.max(0, desired); } catch (_) {}
    }
    if (element.paused) element.play().catch(() => {});
    return true;
  }

  function syncSceneSourceVideo(video, scene, elapsed) {
    if (!(video instanceof HTMLVideoElement) || !video.duration) return false;
    const target = timelineScheduler.sceneSourceTimeAt(scene, elapsed, video.duration);
    if (Math.abs(video.currentTime - target) > 0.25) {
      try { video.currentTime = target; } catch (_) {}
    }
    if (video.paused) video.play().catch(() => {});
    return true;
  }

  async function syncSceneSourceVideoForExport(video, scene, elapsed, signal) {
    if (!(video instanceof HTMLVideoElement) || !video.duration) return false;
    if (video.seeking) {
      await waitForMediaEvent(
        video, 'seeked', 10_000, 'Thời gian chờ đồng bộ video nguồn đã hết.', signal, () => {}
      );
    }
    const target = timelineScheduler.sceneSourceTimeAt(scene, elapsed, video.duration);
    if (Math.abs(video.currentTime - target) > 0.25) {
      await waitForMediaEvent(
        video,
        'seeked',
        10_000,
        'Thời gian chờ tua video nguồn theo timeline đã hết.',
        signal,
        () => { video.currentTime = target; }
      );
    }
    if (video.paused) await withAbort(video.play(), signal);
    await waitForVideoFrame(video, signal);
    return true;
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
    elements.clipSpeed.value = String(Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1)));
  }

  function renderTrackAudioTools(track, scope, id, duration, showWaveform = true) {
    if (track.type === 'image') return '';
    const keyframes = audioTrackTools.normalizeTrack(track, duration).volumeKeyframes;
    return `<div class="track-audio-tools">
      ${showWaveform ? `<canvas class="track-audio-waveform" data-track-waveform="${escapeHtml(id)}" aria-label="Dạng sóng âm thanh ${escapeHtml(track.fileName || '')}"></canvas><small class="track-audio-waveform-status" data-track-waveform-status="${escapeHtml(id)}">Đang chờ dạng sóng.</small>` : ''}
      <div class="track-audio-automation">
        <div class="track-audio-fades">
          <label>Fade-in (giây)<input type="number" min="0" max="${Math.min(30, duration).toFixed(1)}" step="0.1" value="${track.fadeIn || 0}" data-audio-track-field="fadeIn" data-audio-track-scope="${scope}" data-audio-track-id="${escapeHtml(id)}"></label>
          <label>Fade-out (giây)<input type="number" min="0" max="${Math.min(30, duration).toFixed(1)}" step="0.1" value="${track.fadeOut || 0}" data-audio-track-field="fadeOut" data-audio-track-scope="${scope}" data-audio-track-id="${escapeHtml(id)}"></label>
        </div>
        <div class="field-label-row"><span class="field-label">Keyframe âm lượng</span><button class="text-button compact" type="button" data-audio-keyframe-add="${escapeHtml(id)}" data-audio-track-scope="${scope}">Thêm tại playhead</button></div>
        <div class="track-volume-keyframes">${keyframes.map((frame, index) => `<div class="track-volume-keyframe">
          <label>Thời điểm<input type="number" min="0" max="${duration.toFixed(1)}" step="0.1" value="${frame.time.toFixed(1)}" data-audio-track-field="time" data-audio-track-index="${index}" data-audio-track-scope="${scope}" data-audio-track-id="${escapeHtml(id)}"></label>
          <label>Âm lượng %<input type="number" min="0" max="200" step="1" value="${Math.round(frame.gain * 100)}" data-audio-track-field="gain" data-audio-track-index="${index}" data-audio-track-scope="${scope}" data-audio-track-id="${escapeHtml(id)}"></label>
          <button class="text-button compact" type="button" data-audio-keyframe-remove="${index}" data-audio-track-id="${escapeHtml(id)}" data-audio-track-scope="${scope}" aria-label="Xóa keyframe">×</button>
        </div>`).join('')}</div>
      </div>
    </div>`;
  }

  function drawTrackWaveform(canvas, peaks) {
    if (!canvas?.isConnected || !peaks?.length) return;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(ratio, ratio);
    const slot = width / peaks.length;
    peaks.forEach((peak, index) => {
      const bar = Math.max(2, peak * height * 0.9);
      context.fillStyle = '#8de4c2';
      context.fillRect(index * slot, (height - bar) / 2, Math.max(1, slot * 0.62), bar);
    });
  }

  function renderTrackWaveformForId(id, message) {
    document.querySelectorAll('[data-track-waveform]').forEach((canvas) => {
      if (canvas.dataset.trackWaveform !== id) return;
      const peaks = trackWaveformPeaks.get(id);
      if (peaks) drawTrackWaveform(canvas, peaks);
      const status = canvas.closest('.media-layer-item, .project-track-clip')
        ?.querySelector('[data-track-waveform-status]');
      if (status && message) status.textContent = message;
    });
  }

  async function processTrackWaveformQueue() {
    if (trackWaveformWorkerBusy) return;
    trackWaveformWorkerBusy = true;
    while (trackWaveformQueue.length) {
      const item = trackWaveformQueue.shift();
      const { id, url } = item;
      let context;
      try {
        const response = await fetch(url, { credentials: 'omit' });
        if (!response.ok) throw new Error(`Tải media thất bại (HTTP ${response.status}).`);
        const bytes = await response.arrayBuffer();
        if (bytes.byteLength > MAX_WAVEFORM_SOURCE_BYTES) throw new Error('Tệp vượt giới hạn 100 MiB.');
        context = new (window.AudioContext || window.webkitAudioContext)();
        const decoded = await context.decodeAudioData(bytes);
        const size = decoded.duration * decoded.sampleRate * decoded.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
        if (size > MAX_WAVEFORM_DECODE_BYTES) throw new Error('Tệp vượt giới hạn giải mã 128 MiB.');
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
        trackWaveformPeaks.set(id, audioWaveform.buildPeaks(channels, 120));
        renderTrackWaveformForId(id, 'Dạng sóng đã sẵn sàng.');
      } catch (error) {
        renderTrackWaveformForId(id, `Không tạo được dạng sóng: ${error.message}`);
      } finally {
        if (context && context.state !== 'closed') {
          try {
            await context.close();
          } catch (error) {
            renderTrackWaveformForId(id, `Không thể giải phóng bộ giải mã. ${error.message}`);
          }
        }
        trackWaveformJobs.delete(id);
      }
    }
    trackWaveformWorkerBusy = false;
  }

  function loadTrackWaveform(id, canvas) {
    const url = layerMediaUrls.get(id) || mediaUrls.get(id);
    if (!url || !canvas?.isConnected) return;
    if (trackWaveformPeaks.has(id)) {
      drawTrackWaveform(canvas, trackWaveformPeaks.get(id));
      const status = canvas.closest('.media-layer-item, .project-track-clip')
        ?.querySelector('[data-track-waveform-status]');
      if (status) status.textContent = 'Dạng sóng đã sẵn sàng.';
      return;
    }
    if (trackWaveformJobs.has(id)) return;
    const status = canvas.closest('.media-layer-item, .project-track-clip')
      ?.querySelector('[data-track-waveform-status]');
    if (status) status.textContent = 'Đang chờ phân tích cục bộ…';
    const job = { id, url };
    trackWaveformJobs.set(id, job);
    trackWaveformQueue.push(job);
    processTrackWaveformQueue();
  }

  function renderTrackWaveforms(container) {
    container.querySelectorAll('[data-track-waveform]').forEach((canvas) => {
      loadTrackWaveform(canvas.dataset.trackWaveform, canvas);
    });
  }

  function renderMediaLayerControls(scene) {
    const layers = mediaLayerTools.normalizeList(scene.mediaLayers);
    elements.mediaLayerCount.textContent = `${layers.length}/${mediaLayerTools.MAX_LAYERS}`;
    elements.mediaLayerInput.disabled = exportBusy || layers.length >= mediaLayerTools.MAX_LAYERS;
    elements.mediaLayerList.innerHTML = layers.map((layer) => {
      const label = layer.type === 'audio' ? 'Âm thanh' : layer.type === 'image' ? 'Ảnh' : 'Video';
      return `<article class="media-layer-item" data-media-layer="${escapeHtml(layer.id)}">
        <header><strong>${escapeHtml(layer.fileName || 'Lớp media')}</strong><span>${label}</span><button class="text-button compact media-layer-remove" type="button" data-layer-remove="${escapeHtml(layer.id)}" aria-label="Xóa lớp ${escapeHtml(layer.fileName || '')}">Xóa</button></header>
        <div class="audio-trim-fields"><label class="field"><span>Bắt đầu (giây)</span><input type="number" min="0" max="${scene.duration}" step="0.1" value="${layer.start}" data-layer-property="start" data-layer-id="${escapeHtml(layer.id)}"></label><label class="field"><span>Kết thúc (giây)</span><input type="number" min="0" max="${scene.duration}" step="0.1" value="${layer.end || scene.duration}" data-layer-property="end" data-layer-id="${escapeHtml(layer.id)}"></label></div>
        ${layer.type !== 'audio' ? `<label class="field"><span>Độ mờ lớp</span><input type="range" min="0" max="100" step="1" value="${Math.round(layer.opacity * 100)}" data-layer-property="opacity" data-layer-id="${escapeHtml(layer.id)}" aria-label="Độ mờ ${escapeHtml(layer.fileName)}"><output>${Math.round(layer.opacity * 100)}%</output></label>` : ''}
        ${layer.type === 'video' ? `<label class="field"><span>Tốc độ clip</span><select data-layer-property="speed" data-layer-id="${escapeHtml(layer.id)}" aria-label="Tốc độ ${escapeHtml(layer.fileName)}">${[.25, .5, .75, 1, 1.25, 1.5, 2, 4].map((speed) => `<option value="${speed}" ${layer.speed === speed ? 'selected' : ''}>${String(speed).replace('.', ',')}×</option>`).join('')}</select></label>` : ''}
        ${layer.type !== 'image' ? `<label class="field"><span>Âm lượng</span><input type="range" min="0" max="200" step="1" value="${Math.round(layer.volume * 100)}" data-layer-property="volume" data-layer-id="${escapeHtml(layer.id)}" aria-label="Âm lượng ${escapeHtml(layer.fileName)}"><output>${Math.round(layer.volume * 100)}%</output></label>${renderTrackAudioTools(layer, 'scene', layer.id, Math.max(0.1, layer.end - layer.start || scene.duration))}` : ''}
      </article>`;
    }).join('');
    renderTrackWaveforms(elements.mediaLayerList);
  }

  function renderProjectTimelineControls() {
    const tracks = projectTimelineTools.normalizeTracks(project.timelineTracks);
    const clips = projectTimelineTools.normalizeList(project.timelineClips, totalDuration(), tracks);
    elements.projectTimelineCount.textContent =
      `${clips.length}/${projectTimelineTools.MAX_CLIPS} clip · ${tracks.length}/${projectTimelineTools.MAX_TRACKS} track`;
    elements.projectTimelineInput.disabled = exportBusy || clips.length >= projectTimelineTools.MAX_CLIPS;
    const selectedTarget = elements.projectTimelineTarget.value;
    elements.projectTimelineTarget.innerHTML = tracks.map((track) =>
      `<option value="${escapeHtml(track.id)}" ${track.locked ? 'disabled' : ''}>${escapeHtml(track.name)} · ${track.kind === 'audio' ? 'âm thanh' : 'hình/video'}</option>`
    ).join('');
    if (tracks.some((track) => track.id === selectedTarget && !track.locked)) {
      elements.projectTimelineTarget.value = selectedTarget;
    }
    elements.addVisualTimelineTrack.disabled = exportBusy || tracks.length >= projectTimelineTools.MAX_TRACKS;
    elements.addAudioTimelineTrack.disabled = exportBusy || tracks.length >= projectTimelineTools.MAX_TRACKS;
    elements.projectTimelineList.innerHTML = tracks.map((track) => {
      const trackClips = clips.filter((clip) => clip.trackId === track.id);
      const trackLocked = track.locked || exportBusy;
      const hasVideo = trackClips.some((clip) => clip.type === 'video');
      const canSolo = track.kind === 'audio' || hasVideo;
      const hasReplacement = tracks.some((item) =>
        item.id !== track.id && item.kind === track.kind && !item.locked
      );
      const canDelete = hasReplacement &&
        !track.locked && !trackClips.some((clip) => clip.locked) && !exportBusy;
      const trackClasses = [
        track.locked ? 'is-locked' : '',
        track.hidden ? 'is-track-hidden' : '',
        track.muted ? 'is-muted' : '',
        track.solo ? 'is-solo' : ''
      ].filter(Boolean).join(' ');
      const clipCards = trackClips.map((clip) => {
        const label = clip.type === 'audio' ? 'Âm thanh' : clip.type === 'image' ? 'Ảnh' : 'Video';
        const stateClasses = [
          clip.id === selectedTimelineClipId ? 'is-selected' : '',
          clip.locked || track.locked ? 'is-locked' : '',
          clip.hidden || track.hidden ? 'is-track-hidden' : '',
          clip.muted || track.muted ? 'is-muted' : '',
          clip.solo || track.solo ? 'is-solo' : ''
        ].filter(Boolean).join(' ');
        const disabled = clip.locked || trackLocked;
        const trackOptions = tracks.filter((item) =>
          item.kind === (clip.type === 'audio' ? 'audio' : 'visual')
        );
        return `<article class="project-track-clip ${stateClasses}" data-project-track-clip="${escapeHtml(clip.id)}">
          <div class="project-track-clip-heading">
            <strong>${escapeHtml(clip.fileName || 'Clip độc lập')}</strong><span>${label}</span>
            <div class="project-track-clip-actions">
              <button class="text-button compact" type="button" data-project-track-toggle="locked" data-project-track-id="${escapeHtml(clip.id)}" aria-pressed="${clip.locked}" ${trackLocked ? 'disabled' : ''}>${clip.locked ? 'Mở khóa clip' : 'Khóa clip'}</button>
              ${clip.type !== 'audio' ? `<button class="text-button compact" type="button" data-project-track-toggle="hidden" data-project-track-id="${escapeHtml(clip.id)}" aria-pressed="${clip.hidden}" ${disabled ? 'disabled' : ''}>${clip.hidden ? 'Hiện clip' : 'Ẩn clip'}</button>` : ''}
              ${clip.type !== 'image' ? `<button class="text-button compact" type="button" data-project-track-toggle="muted" data-project-track-id="${escapeHtml(clip.id)}" aria-pressed="${clip.muted}" ${disabled ? 'disabled' : ''}>${clip.muted ? 'Bật tiếng clip' : 'Tắt tiếng clip'}</button><button class="text-button compact" type="button" data-project-track-toggle="solo" data-project-track-id="${escapeHtml(clip.id)}" aria-pressed="${clip.solo}" title="Solo clip này và tắt các nguồn âm thanh khác trong dự án" ${disabled ? 'disabled' : ''}>${clip.solo ? 'Bỏ solo clip' : 'Solo clip'}</button>` : ''}
              <button class="text-button compact" type="button" data-project-track-remove="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}>Xóa</button>
            </div>
          </div>
          <div class="project-track-clip-fields">
            <label>Track<select data-project-track-field="trackId" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}>${trackOptions.map((option) => `<option value="${escapeHtml(option.id)}" ${option.id === track.id ? 'selected' : ''} ${option.locked ? 'disabled' : ''}>${escapeHtml(option.name)}</option>`).join('')}</select></label>
            <label>Bắt đầu (giây)<input type="number" min="0" max="${totalDuration().toFixed(1)}" step="0.1" value="${clip.start.toFixed(1)}" data-project-track-field="start" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}></label>
            <label>Kết thúc (giây)<input type="number" min="0.1" max="${totalDuration().toFixed(1)}" step="0.1" value="${clip.end.toFixed(1)}" data-project-track-field="end" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}></label>
            ${clip.type !== 'image' ? `<label>Âm lượng<input type="number" min="0" max="200" step="5" value="${Math.round(clip.volume * 100)}" data-project-track-field="volume" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}></label>` : ''}
            ${clip.type !== 'audio' ? `<label>Độ mờ<input type="number" min="0" max="100" step="5" value="${Math.round(clip.opacity * 100)}" data-project-track-field="opacity" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}></label>` : ''}
            ${clip.type === 'video' ? `<label>Tốc độ<select data-project-track-field="speed" data-project-track-id="${escapeHtml(clip.id)}" ${disabled ? 'disabled' : ''}>${[.25, .5, .75, 1, 1.25, 1.5, 2, 4].map((speed) => `<option value="${speed}" ${clip.speed === speed ? 'selected' : ''}>${String(speed).replace('.', ',')}×</option>`).join('')}</select></label>` : ''}
          </div>
          ${renderTrackAudioTools(clip, 'project', clip.id, Math.max(0.1, clip.end - clip.start))}
        </article>`;
      }).join('');
      return `<section class="project-track-group ${trackClasses}" data-project-timeline-track="${escapeHtml(track.id)}">
        <div class="project-track-group-heading">
          <input class="project-track-name" type="text" maxlength="60" value="${escapeHtml(track.name)}" aria-label="Tên track" data-project-timeline-track-field="name" data-project-timeline-track-id="${escapeHtml(track.id)}" ${trackLocked ? 'disabled' : ''}>
          <span>${track.kind === 'audio' ? 'Âm thanh' : 'Hình / video'} · ${trackClips.length} clip</span>
          <div class="project-track-group-controls">
            <button class="text-button compact" type="button" data-project-track-control="locked" data-project-timeline-track-id="${escapeHtml(track.id)}" aria-pressed="${track.locked}" ${exportBusy ? 'disabled' : ''}>${track.locked ? 'Mở khóa track' : 'Khóa track'}</button>
            ${track.kind === 'visual' ? `<button class="text-button compact" type="button" data-project-track-control="hidden" data-project-timeline-track-id="${escapeHtml(track.id)}" aria-pressed="${track.hidden}" ${trackLocked ? 'disabled' : ''}>${track.hidden ? 'Hiện track' : 'Ẩn track'}</button>` : ''}
            ${track.kind === 'audio' || hasVideo ? `<button class="text-button compact" type="button" data-project-track-control="muted" data-project-timeline-track-id="${escapeHtml(track.id)}" aria-pressed="${track.muted}" ${trackLocked ? 'disabled' : ''}>${track.muted ? 'Bật tiếng track' : 'Tắt tiếng track'}</button>` : ''}
            ${canSolo ? `<button class="text-button compact" type="button" data-project-track-control="solo" data-project-timeline-track-id="${escapeHtml(track.id)}" aria-pressed="${track.solo}" ${trackLocked ? 'disabled' : ''}>${track.solo ? 'Bỏ solo track' : 'Solo track'}</button>` : ''}
            <button class="text-button compact" type="button" data-project-track-delete="${escapeHtml(track.id)}" ${canDelete ? '' : 'disabled'} title="${canDelete ? 'Xóa track và chuyển clip sang track mặc định cùng loại' : 'Cần giữ lại một track mỗi loại và mở khóa clip trước khi xóa'}">Xóa track</button>
          </div>
        </div>
        <div class="project-track-group-clips">${clipCards || '<span class="hint">Chưa có clip trong track này.</span>'}</div>
      </section>`;
    }).join('');
    tracks.filter((track) => track.locked).forEach((track) => {
      elements.projectTimelineList.querySelectorAll(
        `[data-project-track-clip]`
      ).forEach((card) => {
        const clip = clips.find((item) => item.id === card.dataset.projectTrackClip);
        if (clip?.trackId !== track.id) return;
        card.querySelectorAll('input, select, [data-audio-keyframe-add], [data-audio-keyframe-remove]')
          .forEach((control) => { control.disabled = true; });
      });
    });
    renderTrackWaveforms(elements.projectTimelineList);
  }

  function updateMediaLayerControl(event) {
    const input = event.target.closest('[data-layer-property]');
    if (!input || exportBusy) return;
    const scene = activeScene();
    const layer = scene?.mediaLayers?.find((item) => item.id === input.dataset.layerId);
    if (!layer) return;
    const property = input.dataset.layerProperty;
    const value = Number(input.value);
    recordUndo(`layer:${layer.id}:${property}`);
    if (property === 'start' || property === 'end') {
      const normalized = mediaLayerTools.normalize({
        ...layer,
        [property]: value
      });
      layer[property] = normalized[property];
      if (property === 'start' && layer.end > 0 && layer.start >= layer.end) {
        layer.end = Math.min(scene.duration, layer.start + 0.1);
      }
      if (property === 'end' && layer.start > 0 && layer.end <= layer.start) {
        layer.start = Math.max(0, layer.end - 0.1);
      }
    } else {
      layer[property] = property === 'volume' || property === 'opacity' ? value / 100 : value;
    }
    const output = input.parentElement.querySelector('output');
    if (output) output.textContent = `${Math.round(value)}${property === 'speed' ? '×' : '%'}`;
    const element = previewLayerElements.get(layer.id);
    if (property === 'speed' && element instanceof HTMLVideoElement) element.playbackRate = layer.speed;
    const activeAudio = activePreviewLayerAudio.find((item) => item.element === element);
    if (activeAudio && previewAudioContext) {
      const gain = mediaLayerTools.normalize(layer).volume *
        audioMixer.normalizeAudioSettings(project.audioSettings).masterGain;
      activeAudio.gain.gain.setTargetAtTime(gain, previewAudioContext.currentTime, 0.02);
    }
    renderPreviewFrame();
    saveProject();
  }

  function getAudioTrack(scope, id) {
    if (scope === 'music') return project?.audioSettings;
    if (scope === 'project') return project?.timelineClips?.find((item) => item.id === id);
    if (scope === 'source') return project?.scenes?.find((item) => item.id === id);
    return activeScene()?.mediaLayers?.find((item) => item.id === id);
  }

  function renderAudioTrackEditors() {
    if (activeScene()) {
      renderMediaLayerControls(activeScene());
      renderSourceAudioAutomation(activeScene());
    }
    renderProjectTimelineControls();
  }

  function renderSourceAudioAutomation(scene) {
    const track = {
      id: scene.id, type: 'audio', fileName: 'Âm thanh video nguồn',
      volume: scene.sourceAudioGain,
      fadeIn: scene.sourceAudioFadeIn || 0,
      fadeOut: scene.sourceAudioFadeOut || 0,
      volumeKeyframes: scene.sourceAudioVolumeKeyframes || []
    };
    elements.sourceAudioAutomation.innerHTML = renderTrackAudioTools(
      track, 'source', scene.id, Math.max(0.1, Number(scene.duration) || 0.1)
    );
    renderTrackWaveforms(elements.sourceAudioAutomation);
  }

  function updateAudioTrackControl(event) {
    const input = event.target.closest('[data-audio-track-field]');
    if (!input || exportBusy) return;
    const scope = input.dataset.audioTrackScope;
    const track = getAudioTrack(scope, input.dataset.audioTrackId);
    if (!track) return;
    if (scope === 'project' && track.locked) {
      renderProjectTimelineControls();
      return;
    }
    const duration = scope === 'music' ? totalDuration()
      : scope === 'project'
      ? track.end - track.start
      : scope === 'source' ? Number(track.duration) || 0.1
        : (track.end > 0 ? track.end : activeScene().duration) - track.start;
    const automation = scope === 'source' ? {
      ...track,
      fadeIn: track.sourceAudioFadeIn || 0,
      fadeOut: track.sourceAudioFadeOut || 0,
      volumeKeyframes: track.sourceAudioVolumeKeyframes || []
    } : track;
    const field = input.dataset.audioTrackField;
    const value = Number(input.value);
    if (!Number.isFinite(value)) {
      setStatus('Thông số âm thanh phải là số hợp lệ.', true);
      if (scope === 'music') renderAudioControls();
      else renderAudioTrackEditors();
      return;
    }
    recordUndo(`audio-track:${track.id}:${field}`);
    if (field === 'fadeIn' || field === 'fadeOut') {
      const property = scope === 'source' ? `sourceAudio${field[0].toUpperCase()}${field.slice(1)}` : field;
      track[property] = Math.min(30, Math.max(0, value));
    } else {
      const frames = audioTrackTools.normalizeTrack(automation, duration).volumeKeyframes;
      const index = Number(input.dataset.audioTrackIndex);
      if (!Number.isInteger(index) || !frames[index]) return;
      if (field === 'time') frames[index].time = Math.min(duration, Math.max(0, value));
      else if (field === 'gain') frames[index].gain = Math.min(2, Math.max(0, value / 100));
      const normalized = audioTrackTools.normalizeTrack({ ...automation, volumeKeyframes: frames }, duration).volumeKeyframes;
      if (scope === 'source') track.sourceAudioVolumeKeyframes = normalized;
      else track.volumeKeyframes = normalized;
    }
    if (scope === 'music') {
      project.audioSettings = audioMixer.normalizeAudioSettings(project.audioSettings, duration);
      renderAudioControls();
      applyPreviewMusicSettings();
    } else {
      renderAudioTrackEditors();
    }
    saveProject();
  }

  function editAudioTrackKeyframe(event) {
    const addButton = event.target.closest('[data-audio-keyframe-add]');
    const removeButton = event.target.closest('[data-audio-keyframe-remove]');
    if ((!addButton && !removeButton) || exportBusy) return;
    const button = addButton || removeButton;
    const scope = button.dataset.audioTrackScope;
    const track = getAudioTrack(scope, button.dataset.audioTrackId || button.dataset.audioKeyframeAdd);
    if (!track) return;
    if (scope === 'project' && track.locked) {
      renderProjectTimelineControls();
      return;
    }
    const duration = scope === 'music' ? totalDuration()
      : scope === 'project'
      ? track.end - track.start
      : scope === 'source' ? Number(track.duration) || 0.1
        : (track.end > 0 ? track.end : activeScene().duration) - track.start;
    const automation = scope === 'source' ? {
      ...track,
      fadeIn: track.sourceAudioFadeIn || 0,
      fadeOut: track.sourceAudioFadeOut || 0,
      volumeKeyframes: track.sourceAudioVolumeKeyframes || []
    } : track;
    const settings = audioTrackTools.normalizeTrack(automation, duration);
    if (addButton) {
      if (settings.volumeKeyframes.length >= audioTrackTools.MAX_KEYFRAMES) {
        setStatus(`Mỗi track hỗ trợ tối đa ${audioTrackTools.MAX_KEYFRAMES} keyframe âm lượng.`, true);
        return;
      }
      recordUndo(`audio-track:${track.id || scope}:keyframes`);
      const projectTime = timelineStartForScene(activeSceneId) + (playing ? previewElapsed : 0);
      const localTime = scope === 'music' ? projectTime
        : scope === 'project'
        ? projectTime - track.start
        : scope === 'source' ? projectTime - timelineStartForScene(activeSceneId)
          : projectTime - timelineStartForScene(activeSceneId) - track.start;
      settings.volumeKeyframes.push({
        time: Math.min(duration, Math.max(0, localTime)),
        gain: audioTrackTools.keyframeGainAt(settings.volumeKeyframes, Math.min(duration, Math.max(0, localTime)))
      });
    } else {
      recordUndo(`audio-track:${track.id || scope}:keyframes`);
      settings.volumeKeyframes.splice(Number(removeButton.dataset.audioKeyframeRemove), 1);
    }
    const normalized = audioTrackTools.normalizeTrack({ ...automation, volumeKeyframes: settings.volumeKeyframes }, duration).volumeKeyframes;
    if (scope === 'source') track.sourceAudioVolumeKeyframes = normalized;
    else track.volumeKeyframes = normalized;
    if (scope === 'music') {
      project.audioSettings = audioMixer.normalizeAudioSettings(project.audioSettings, duration);
      renderAudioControls();
      applyPreviewMusicSettings();
    } else {
      renderAudioTrackEditors();
    }
    saveProject();
  }

  function removeMediaLayer(layerId) {
    const scene = activeScene();
    const layer = scene?.mediaLayers?.find((item) => item.id === layerId);
    if (!layer || exportBusy) return;
    recordUndo();
    scene.mediaLayers = scene.mediaLayers.filter((item) => item.id !== layerId);
    const element = previewLayerElements.get(layerId);
    if (element && (element instanceof HTMLMediaElement)) {
      element.pause();
      element.removeAttribute('src');
      element.load();
    }
    layerMediaUrls.delete(layerId);
    renderAll();
    pruneMediaUrls();
    setStatus(`Đã xóa lớp "${layer.fileName}".`);
  }

  async function addProjectTimelineClips(files) {
    const projectAtSelection = project;
    if (!projectAtSelection || !files?.length || exportBusy) return;
    const capacity = projectTimelineTools.MAX_CLIPS - (project.timelineClips?.length || 0);
    if (capacity <= 0) {
      setStatus(`Timeline hỗ trợ tối đa ${projectTimelineTools.MAX_CLIPS} clip.`, true);
      return;
    }
    let added = 0;
    const errors = [];
    for (const file of Array.from(files).slice(0, capacity)) {
      const kind = file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg)$/i.test(file.name)
        ? 'audio'
        : file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'image' : 'video';
      const trackKind = kind === 'audio' ? 'audio' : 'visual';
      const requestedTrack = project.timelineTracks.find((track) =>
        track.id === elements.projectTimelineTarget.value && track.kind === trackKind && !track.locked
      );
      const targetTrack = requestedTrack || project.timelineTracks.find((track) =>
        track.kind === trackKind && !track.locked
      );
      if (!targetTrack) {
        errors.push(`${file.name}: không có track ${trackKind === 'audio' ? 'âm thanh' : 'hình/video'} đang mở khóa.`);
        continue;
      }
      const id = uid();
      const localMediaKey = `timeline:${id}`;
      let stored = false;
      let url = '';
      try {
        const dimensions = await inspectMediaFile(file, kind);
        if (project !== projectAtSelection) return;
        await storeLocalMedia(localMediaKey, file);
        stored = true;
        if (project !== projectAtSelection) {
          await removeLocalMedia(localMediaKey);
          return;
        }
        const total = totalDuration();
        const start = Math.min(timelineStartForScene(activeSceneId), Math.max(0, total - 0.1));
        const defaultDuration = kind === 'image' ? 3 : dimensions.duration;
        const end = Math.min(total, start + defaultDuration);
        if (!(end > start)) throw new Error('Không còn khoảng thời gian trống trong dự án.');
        url = URL.createObjectURL(file);
        const clip = projectTimelineTools.normalizeClip({
          id, type: kind, trackId: targetTrack.id, fileName: file.name, mediaSizeBytes: file.size,
          videoDuration: dimensions.duration || 0, trimStart: 0, trimEnd: dimensions.duration || 0,
          start, end, opacity: 0.5, volume: 1, speed: 1,
          localMediaSaved: true, localMediaKey
        }, total);
        clip.pendingFile = file;
        if (!added) recordUndo();
        project.timelineClips ||= [];
        project.timelineClips.push(clip);
        layerMediaUrls.set(id, url);
        ownedMediaUrls.add(url);
        added++;
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
        if (stored) await removeLocalMedia(localMediaKey);
        if (url) URL.revokeObjectURL(url);
      }
    }
    elements.projectTimelineInput.value = '';
    if (added) {
      renderAll();
      saveProject();
      pruneMediaUrls();
    }
    if (files.length > capacity) errors.push(`Chỉ có thể thêm ${capacity} clip độc lập vào dự án.`);
    setStatus(errors.length
      ? `${added ? `Đã thêm ${added} clip. ` : ''}${errors.join(' ')}`
      : `Đã thêm ${added} clip vào track toàn dự án. Media được lưu trên thiết bị.`,
    errors.length > 0);
  }

  function updateProjectTimelineClip(event) {
    const input = event.target.closest('[data-project-track-field]');
    if (!input || exportBusy) return;
    const clip = project?.timelineClips?.find((item) => item.id === input.dataset.projectTrackId);
    if (!clip) return;
    const currentTrack = project.timelineTracks.find((track) => track.id === clip.trackId);
    if (clip.locked || currentTrack?.locked) {
      renderProjectTimelineControls();
      return;
    }
    const property = input.dataset.projectTrackField;
    let value;
    if (property === 'trackId') {
      const targetTrack = project.timelineTracks.find((track) => track.id === input.value);
      const expectedKind = clip.type === 'audio' ? 'audio' : 'visual';
      if (!targetTrack || targetTrack.kind !== expectedKind || targetTrack.locked) {
        setStatus('Clip phải được gán vào track cùng loại đang mở khóa.', true);
        renderProjectTimelineControls();
        return;
      }
      value = targetTrack.id;
    } else {
      const raw = Number(input.value);
      if (!Number.isFinite(raw)) {
        setStatus('Thời gian và thông số track phải là số hợp lệ.', true);
        renderProjectTimelineControls();
        return;
      }
      value = property === 'volume' || property === 'opacity' ? raw / 100 : raw;
    }
    const candidate = { ...clip, [property]: value };
    if (property === 'start' || property === 'end') {
      candidate.start = Math.max(0, Math.min(totalDuration(), Number(candidate.start)));
      candidate.end = Math.max(0, Math.min(totalDuration(), Number(candidate.end)));
      if (!(candidate.end > candidate.start)) {
        setStatus('Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu.', true);
        renderProjectTimelineControls();
        return;
      }
    }
    recordUndo(`timeline-clip:${clip.id}:${property}`);
    const pendingFile = clip.pendingFile;
    Object.assign(clip, projectTimelineTools.normalizeClip(candidate, totalDuration()));
    if (pendingFile) clip.pendingFile = pendingFile;
    renderTimeline();
    renderProjectTimelineControls();
    renderPreviewFrame();
    saveProject();
  }

  function removeProjectTimelineClip(clipId) {
    const clip = project?.timelineClips?.find((item) => item.id === clipId);
    const track = project?.timelineTracks?.find((item) => item.id === clip?.trackId);
    if (!clip || clip.locked || track?.locked || exportBusy) return;
    recordUndo();
    project.timelineClips = project.timelineClips.filter((item) => item.id !== clipId);
    layerMediaUrls.delete(clipId);
    if (selectedTimelineClipId === clipId) selectedTimelineClipId = '';
    renderAll();
    saveProject();
    pruneMediaUrls();
    setStatus(`Đã xóa clip "${clip.fileName}".`);
  }

  function toggleProjectTimelineClip(event) {
    const button = event.target.closest('[data-project-track-toggle]');
    if (!button || exportBusy) return false;
    const clip = project?.timelineClips?.find((item) => item.id === button.dataset.projectTrackId);
    if (!clip) return true;
    const property = button.dataset.projectTrackToggle;
    const track = project.timelineTracks.find((item) => item.id === clip.trackId);
    if ((property !== 'locked' && clip.locked) || track?.locked) return true;
    if (!['locked', 'hidden', 'muted', 'solo'].includes(property)) return true;
    recordUndo(`timeline-clip:${clip.id}:${property}`);
    clip[property] = !clip[property];
    renderTimeline();
    renderProjectTimelineControls();
    renderPreviewFrame();
    saveProject();
    const state = clip[property] ? 'đã bật' : 'đã tắt';
    setStatus(`${property === 'locked' ? 'Trạng thái khóa' : property === 'hidden' ? 'Ẩn hình' : property === 'muted' ? 'Tắt tiếng' : 'Solo'} ${state} cho "${clip.fileName}".`);
    return true;
  }

  function addProjectTimelineTrack(kind) {
    if (!project || exportBusy) return;
    const tracks = projectTimelineTools.normalizeTracks(project.timelineTracks);
    if (tracks.length >= projectTimelineTools.MAX_TRACKS) {
      setStatus(`Mỗi dự án hỗ trợ tối đa ${projectTimelineTools.MAX_TRACKS} track.`, true);
      return;
    }
    const label = kind === 'audio' ? 'Âm thanh' : 'Video';
    const count = tracks.filter((track) => track.kind === kind).length + 1;
    const track = {
      id: uid(), name: `${label} ${count}`, kind,
      locked: false, hidden: false, muted: false, solo: false
    };
    recordUndo('timeline-track:add');
    project.timelineTracks = [...tracks, track];
    renderAll();
    elements.projectTimelineTarget.value = track.id;
    saveProject();
    setStatus(`Đã thêm track "${track.name}".`);
  }

  function updateProjectTimelineTrack(event) {
    const input = event.target.closest('[data-project-timeline-track-field="name"]');
    if (!input || exportBusy) return;
    const track = project?.timelineTracks?.find((item) => item.id === input.dataset.projectTimelineTrackId);
    if (!track || track.locked) {
      renderProjectTimelineControls();
      return;
    }
    const name = input.value.trim().slice(0, 60);
    if (!name) {
      setStatus('Tên track không được để trống.', true);
      renderProjectTimelineControls();
      return;
    }
    recordUndo(`timeline-track:${track.id}:name`);
    track.name = name;
    renderTimeline();
    renderProjectTimelineControls();
    saveProject();
  }

  function toggleProjectTimelineTrack(event) {
    const button = event.target.closest('[data-project-track-control]');
    if (!button || exportBusy) return false;
    const track = project?.timelineTracks?.find((item) => item.id === button.dataset.projectTimelineTrackId);
    if (!track) return true;
    const property = button.dataset.projectTrackControl;
    if (property !== 'locked' && track.locked) return true;
    if (!['locked', 'hidden', 'muted', 'solo'].includes(property)) return true;
    recordUndo(`timeline-track:${track.id}:${property}`);
    track[property] = !track[property];
    renderTimeline();
    renderProjectTimelineControls();
    renderPreviewFrame();
    saveProject();
    setStatus(`Đã ${track[property] ? 'bật' : 'tắt'} ${property} cho track "${track.name}".`);
    return true;
  }

  function removeProjectTimelineTrack(trackId) {
    const track = project?.timelineTracks?.find((item) => item.id === trackId);
    if (!track || track.locked || exportBusy) return;
    const clips = project.timelineClips.filter((clip) => clip.trackId === track.id);
    if (clips.some((clip) => clip.locked)) {
      setStatus('Hãy mở khóa các clip trong track trước khi xóa track.', true);
      return;
    }
    const replacement = project.timelineTracks.find((item) =>
      item.id !== track.id && item.kind === track.kind && !item.locked
    );
    if (!replacement) {
      setStatus('Cần giữ lại ít nhất một track cho mỗi loại media.', true);
      return;
    }
    recordUndo('timeline-track:remove');
    clips.forEach((clip) => { clip.trackId = replacement.id; });
    project.timelineTracks = project.timelineTracks.filter((item) => item.id !== track.id);
    renderAll();
    elements.projectTimelineTarget.value = replacement.id;
    saveProject();
    setStatus(`Đã xóa track "${track.name}" và chuyển ${clips.length} clip sang "${replacement.name}".`);
  }

  async function addMediaLayers(files) {
    const scene = activeScene();
    const projectAtSelection = project;
    if (!scene || !files?.length || exportBusy) return;
    const capacity = mediaLayerTools.MAX_LAYERS - (scene.mediaLayers?.length || 0);
    if (capacity <= 0) {
      setStatus(`Mỗi cảnh hỗ trợ tối đa ${mediaLayerTools.MAX_LAYERS} lớp media.`, true);
      return;
    }

    let added = 0;
    const errors = [];
    for (const file of Array.from(files).slice(0, capacity)) {
      const kind = file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg)$/i.test(file.name)
        ? 'audio'
        : file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'image' : 'video';
      const localMediaKey = `layer:${scene.id}:${crypto.randomUUID()}`;
      let stored = false;
      let url = '';
      try {
        const dimensions = await inspectMediaFile(file, kind);
        if (project !== projectAtSelection || !project.scenes.includes(scene)) return;
        await storeLocalMedia(localMediaKey, file);
        stored = true;
        if (project !== projectAtSelection || !project.scenes.includes(scene)) return;
        url = URL.createObjectURL(file);
        const layer = mediaLayerTools.normalize({
          id: uid(), type: kind, fileName: file.name, mediaSizeBytes: file.size,
          videoDuration: dimensions.duration || 0, trimStart: 0, trimEnd: dimensions.duration || 0,
          start: 0, end: scene.duration, opacity: 0.5, volume: 1, speed: 1,
          localMediaSaved: true, localMediaKey
        });
        if (!added) recordUndo();
        layer.pendingFile = file;
        scene.mediaLayers ||= [];
        scene.mediaLayers.push(layer);
        layerMediaUrls.set(layer.id, url);
        ownedMediaUrls.add(url);
        added++;
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
        if (stored) await removeLocalMedia(localMediaKey);
        if (url) URL.revokeObjectURL(url);
      }
    }
    elements.mediaLayerInput.value = '';
    if (added) {
      renderAll();
      pruneMediaUrls();
    }
    if (files.length > capacity) errors.push(`Chỉ có thể thêm ${capacity} lớp bổ sung vào cảnh này.`);
    setStatus(errors.length
      ? `${added ? `Đã thêm ${added} lớp. ` : ''}${errors.join(' ')}`
      : `Đã thêm ${added} lớp media. Tệp được lưu trên thiết bị.`,
    errors.length > 0);
  }

  function renderSceneEffectsControls(scene, hasMedia, isImage) {
    elements.imageMotion.value = sceneEffects.normalizeImageMotion(scene.imageMotion);
    elements.imageMotion.disabled = !isImage;
    elements.beatMotionEffect.value = sceneEffects.normalizeBeatMotionEffect(scene.motionEffect);
    elements.colorFilter.value = sceneEffects.normalizeColorFilter(scene.colorFilter);
    elements.mediaBrightness.value = String(Math.round(Math.min(1.5, Math.max(0.5, Number(scene.brightness) || 1)) * 100));
    elements.mediaBrightnessOutput.textContent = `${elements.mediaBrightness.value}%`;
    scene.colorGrade = sceneEffects.normalizeColorGrade(scene.colorGrade);
    const gradeControls = [
      ['Temperature', 'temperature'], ['Tint', 'tint'], ['Exposure', 'exposure'],
      ['Contrast', 'contrast'], ['Highlights', 'highlights'], ['Shadows', 'shadows']
    ];
    gradeControls.forEach(([name, key]) => {
      const input = elements[`color${name}`];
      const output = elements[`color${name}Output`];
      if (!input || !output) return;
      const value = scene.colorGrade[key];
      input.value = String(key === 'temperature' || key === 'tint' ? value : Math.round(value));
      output.textContent = key === 'temperature' || key === 'tint' ? `${value}` : `${value}%`;
    });
    scene.keyframes = sceneEffects.normalizeKeyframes(scene.keyframes);
    renderSceneKeyframes(scene, hasMedia);
    elements.keyframePanel.hidden = !hasMedia;
  }

  function renderSceneKeyframes(scene, hasMedia) {
    const definitions = [
      ['zoom', 'Thu phóng', 100, 300],
      ['x', 'Dịch ngang', -50, 50],
      ['y', 'Dịch dọc', -50, 50],
      ['opacity', 'Độ mờ', 0, 100]
    ];
    const tracks = scene.keyframes.tracks;
    const hasCapacity = definitions.some(([property]) =>
      tracks[property].length < sceneEffects.MAX_KEYFRAMES_PER_PROPERTY
    );
    elements.keyframeAdd.disabled = !hasMedia || exportBusy || !hasCapacity;
    elements.keyframeList.innerHTML = definitions.map(([property, label, minimum, maximum]) => {
      const points = tracks[property];
      return `<fieldset class="scene-keyframe-track">
        <legend>${label}<button class="text-button compact" type="button" data-keyframe-add-property="${property}" aria-label="Thêm keyframe ${label}" ${exportBusy || points.length >= sceneEffects.MAX_KEYFRAMES_PER_PROPERTY ? 'disabled' : ''}>+</button></legend>
        <div class="scene-keyframe-track-points">${points.map((frame, index) => {
          const id = escapeHtml(frame.id);
          const value = property === 'zoom' || property === 'opacity'
            ? Math.round(frame.value * 100)
            : Math.round(frame.value);
          return `<div class="scene-keyframe">
            <div class="field scene-keyframe-position">
              <div class="field-label-row"><label for="scene-keyframe-${property}-${index}-position">Vị trí</label><output data-keyframe-output="position">${(frame.position * scene.duration).toFixed(2)}s</output></div>
              <input id="scene-keyframe-${property}-${index}-position" type="range" min="0" max="1000" step="1" value="${Math.round(frame.position * 1000)}" data-keyframe-id="${id}" data-keyframe-property="${property}" data-keyframe-field="position" ${exportBusy ? 'disabled' : ''}>
            </div>
            <div class="field">
              <div class="field-label-row"><label for="scene-keyframe-${property}-${index}-value">Giá trị</label><output data-keyframe-output="value">${value}%</output></div>
              <input id="scene-keyframe-${property}-${index}-value" type="range" min="${minimum}" max="${maximum}" step="1" value="${value}" data-keyframe-id="${id}" data-keyframe-property="${property}" data-keyframe-field="value" ${exportBusy ? 'disabled' : ''}>
            </div>
            <button class="text-button compact" type="button" data-keyframe-remove="${id}" data-keyframe-property="${property}" aria-label="Xóa keyframe ${label} ${index + 1}" ${exportBusy || points.length <= 2 ? 'disabled' : ''}>×</button>
          </div>`;
        }).join('')}</div>
      </fieldset>`;
    }).join('');
  }

  function addSceneKeyframe(event) {
    const scene = activeScene();
    if (!scene || exportBusy) return;
    const keyframes = sceneEffects.normalizeKeyframes(scene.keyframes);
    const selectedProperty = event?.target?.closest('[data-keyframe-add-property]')?.dataset.keyframeAddProperty;
    const properties = selectedProperty ? [selectedProperty] : sceneEffects.KEYFRAME_PROPERTIES;
    const elapsed = Math.min(Number(scene.duration), Math.max(0, currentPreviewElapsed()));
    const position = elapsed / Number(scene.duration);
    const positionTolerance = Math.max(0.001, 0.05 / Number(scene.duration));
    const availableProperties = properties.filter((property) => {
      const points = keyframes.tracks[property];
      return points.length < sceneEffects.MAX_KEYFRAMES_PER_PROPERTY &&
        !points.some((frame) => Math.abs(frame.position - position) < positionTolerance);
    });
    if (!availableProperties.length) {
      setStatus(selectedProperty
        ? 'Thuộc tính này đã có keyframe tại playhead hoặc đã đạt giới hạn.'
        : 'Các thuộc tính đã có keyframe tại playhead hoặc đã đạt giới hạn.', true);
      return;
    }
    recordUndo('field:keyframes-add');
    const values = sceneEffects.interpolateKeyframes(keyframes, elapsed, Number(scene.duration));
    availableProperties.forEach((property) => {
      keyframes.tracks[property].push({
        id: uid(),
        position,
        value: values[property]
      });
    });
    scene.keyframes = sceneEffects.normalizeKeyframes(keyframes);
    renderSceneEffectsControls(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing), /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || ''));
    renderPreviewFrame(elapsed);
    saveProject();
    setStatus(`Đã thêm keyframe tại ${(elapsed).toFixed(2)} giây.`);
  }

  function updateSceneKeyframe(event) {
    const scene = activeScene();
    if (!scene) return;
    if (exportBusy) {
      scene.keyframes = sceneEffects.normalizeKeyframes(scene.keyframes);
      renderSceneKeyframes(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing));
      return;
    }
    const addButton = event.target.closest('[data-keyframe-add-property]');
    if (addButton) {
      addSceneKeyframe(event);
      return;
    }
    const removeButton = event.target.closest('[data-keyframe-remove]');
    const keyframes = sceneEffects.normalizeKeyframes(scene.keyframes);
    if (removeButton) {
      const property = removeButton.dataset.keyframeProperty;
      const points = keyframes.tracks[property];
      if (!points || points.length <= 2) return;
      const index = points.findIndex((frame) => frame.id === removeButton.dataset.keyframeRemove);
      if (index < 0) return;
      recordUndo('field:keyframes-remove');
      points.splice(index, 1);
      scene.keyframes = sceneEffects.normalizeKeyframes(keyframes);
      renderSceneEffectsControls(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing), /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || ''));
      renderPreviewFrame();
      saveProject();
      return;
    }
    const control = event.target.closest('[data-keyframe-field]');
    if (!control) return;
    const property = control.dataset.keyframeProperty;
    const points = keyframes.tracks[property];
    if (!points) return;
    const frame = points.find((point) => point.id === control.dataset.keyframeId);
    if (!frame) return;
    const field = control.dataset.keyframeField;
    const inputValue = Number(control.value);
    let positionBounds = null;
    if (field === 'position') {
      const ordered = [...points].sort((a, b) => a.position - b.position);
      const index = ordered.findIndex((point) => point.id === frame.id);
      const minimum = index > 0 ? ordered[index - 1].position + 0.001 : 0;
      const maximum = index < ordered.length - 1 ? ordered[index + 1].position - 0.001 : 1;
      if (minimum > maximum) {
        control.value = String(Math.round(frame.position * 1000));
        return;
      }
      positionBounds = { minimum, maximum };
    }
    recordUndo('field:keyframes');
    if (field === 'position' && positionBounds) {
      const { minimum, maximum } = positionBounds;
      frame.position = Math.min(maximum, Math.max(minimum, inputValue / 1000));
      control.value = String(Math.round(frame.position * 1000));
    } else if (field === 'value') {
      frame.value = property === 'zoom' || property === 'opacity' ? inputValue / 100 : inputValue;
    }
    scene.keyframes = sceneEffects.normalizeKeyframes(keyframes);
    const output = control.closest('.field')?.querySelector('output');
    if (output) {
      output.textContent = field === 'position'
        ? `${(frame.position * scene.duration).toFixed(2)}s`
        : `${Math.round(inputValue)}%`;
    }
    renderPreviewFrame();
    updateOutputQualityWarning();
    saveProject();
  }

  function updateSceneEffect(control) {
    const scene = activeScene();
    if (!scene || !control) return;
    if (exportBusy) {
      renderSceneEffectsControls(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing), /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || ''));
      return;
    }
    recordUndo(`field:${control.id}`);
    if (control.id === 'image-motion') {
      scene.imageMotion = sceneEffects.normalizeImageMotion(control.value);
    } else if (control.id === 'beat-motion-effect') {
      scene.motionEffect = sceneEffects.normalizeBeatMotionEffect(control.value);
    } else if (control.id === 'color-filter') {
      scene.colorFilter = sceneEffects.normalizeColorFilter(control.value);
    } else if (control.id === 'media-brightness') {
      scene.brightness = Math.min(1.5, Math.max(0.5, Number(control.value) / 100));
      elements.mediaBrightnessOutput.textContent = `${Math.round(scene.brightness * 100)}%`;
    } else {
      const gradeFields = {
        'color-temperature': 'temperature', 'color-tint': 'tint',
        'color-exposure': 'exposure', 'color-contrast': 'contrast',
        'color-highlights': 'highlights', 'color-shadows': 'shadows'
      };
      const field = gradeFields[control.id];
      if (!field) return;
      const grade = sceneEffects.normalizeColorGrade(scene.colorGrade);
      grade[field] = Number(control.value);
      scene.colorGrade = sceneEffects.normalizeColorGrade(grade);
      const output = $(`#${control.id}-output`);
      output.textContent = field === 'temperature' || field === 'tint'
        ? String(grade[field])
        : `${grade[field]}%`;
    }
    renderPreviewFrame();
    updateOutputQualityWarning();
    saveProject();
  }

  function resetSceneKeyframes() {
    const scene = activeScene();
    if (!scene || exportBusy) return;
    recordUndo('field:keyframes-reset');
    scene.keyframes = sceneEffects.normalizeKeyframes();
    renderSceneEffectsControls(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing), /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || ''));
    renderPreviewFrame();
    updateOutputQualityWarning();
    saveProject();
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
    renderSourceAudioAutomation(scene);
    renderTransitionControls(scene);
    const isVideo = hasMedia && /\.(mp4|webm|mov)$/i.test(scene.fileName);
    const isImage = hasMedia && /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName);
    renderVideoTrimControls(scene, isVideo);
    renderSceneEffectsControls(scene, hasMedia, isImage);
    renderMediaLayerControls(scene);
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
    clearPreviewLayerElements();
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
        video.playbackRate = Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1));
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
    (scene.mediaLayers || []).forEach((rawLayer) => {
      const layer = mediaLayerTools.normalize(rawLayer);
      const layerUrl = layerMediaUrls.get(layer.id);
      if (!layerUrl || layer.mediaMissing) return;
      let element;
      if (layer.type === 'image') {
        element = new Image();
        element.decoding = 'async';
        element.src = layerUrl;
      } else {
        element = document.createElement(layer.type === 'audio' ? 'audio' : 'video');
        element.src = layerUrl;
        element.preload = 'auto';
        element.muted = true;
        if (layer.type === 'video') {
          element.playsInline = true;
          element.playbackRate = layer.speed;
          element.addEventListener('loadedmetadata', () => {
            const trim = videoTrim.normalize(layer, element.duration);
            if (trim && (element.currentTime < trim.start || element.currentTime >= trim.end)) element.currentTime = trim.start;
          }, { once: true });
          element.addEventListener('timeupdate', () => loopTrimmedLayer(element, layer));
          element.addEventListener('ended', () => loopTrimmedLayer(element, layer));
        } else {
          element.loop = true;
        }
        element.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
        document.body.append(element);
      }
      previewLayerElements.set(layer.id, element);
      if (element instanceof HTMLMediaElement) {
        element.play().then(() => {
          if (previewAudioEnabled) connectPreviewLayerAudio(element, layer);
        }).catch((error) => {
          if (previewAudioEnabled) setStatus(`Không thể phát lớp "${layer.fileName}". ${error.message}`, true);
        });
      }
    });
    (project.timelineClips || []).forEach((clip) => {
      const clipUrl = layerMediaUrls.get(clip.id);
      if (!clipUrl || clip.mediaMissing) return;
      let element;
      if (clip.type === 'image') {
        element = new Image();
        element.decoding = 'async';
        element.src = clipUrl;
      } else {
        element = document.createElement(clip.type === 'audio' ? 'audio' : 'video');
        element.src = clipUrl;
        element.preload = 'auto';
        element.muted = true;
        element.loop = false;
        if (clip.type === 'video') {
          element.playsInline = true;
          element.playbackRate = clip.speed;
          element.addEventListener('timeupdate', () => loopTrimmedLayer(element, clip));
        }
        element.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
        document.body.append(element);
      }
      previewLayerElements.set(clip.id, element);
    });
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

  function syncProjectTimelinePlayback(layers, projectTime, audioEnabled, previewMode = true) {
    const soloMode = hasSoloTimelineAudio();
    for (const item of layers) {
      const clip = item.timelineClip;
      const element = item.video || item.audio;
      if (!clip || !element) continue;
      const active = projectTimelineTools.isActiveAt(clip, projectTime);
      const clipAudioEnabled = projectTimelineTools.isAudioAudible(clip, soloMode, project?.timelineTracks);
      if (element instanceof HTMLVideoElement) {
        element.playbackRate = clip.speed;
        element.muted = !audioEnabled || !clipAudioEnabled;
      }
      if (clip.type === 'audio' && (!audioEnabled || !clipAudioEnabled)) {
        element.pause();
      } else if (active) {
        const targetTime = projectTimelineTools.sourceTimeAt(clip, projectTime);
        const tolerance = element instanceof HTMLVideoElement ? 0.75 : 0.35;
        if (Math.abs(element.currentTime - targetTime) > tolerance) element.currentTime = targetTime;
        if (previewMode && audioEnabled && clipAudioEnabled) connectPreviewLayerAudio(element, clip);
        if (element.paused) element.play().catch((error) => {
          if (audioEnabled) setStatus(`Không thể phát track "${clip.fileName}". ${error.message}`, true);
        });
      } else {
        element.pause();
      }
      if (previewMode && audioEnabled && clip.type !== 'image') {
        const activeAudio = activePreviewLayerAudio.find((entry) => entry.element === element);
        if (activeAudio && previewAudioContext) {
          const gain = active && clipAudioEnabled
            ? clip.volume * audioMixer.normalizeAudioSettings(project.audioSettings).masterGain
            : 0;
          activeAudio.gain.gain.setTargetAtTime(gain, previewAudioContext.currentTime, 0.02);
        }
      }
    }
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
    const preparedLayers = (scene.mediaLayers || []).map((layer) => {
      const element = previewLayerElements.get(layer.id);
      if (!element || element instanceof HTMLMediaElement && element.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
      return layer.type === 'image' ? { layer, image: element } : layer.type === 'video' ? { layer, video: element } : null;
    }).filter(Boolean);
    const projectStart = timelineStartForScene(scene.id);
    const projectLayers = orderProjectTimelineClips(project.timelineClips).filter((clip) =>
      clip.type === 'audio' || clip.type === 'video' || isProjectTimelineClipVisible(clip)
    ).map((clip) => {
      const element = previewLayerElements.get(clip.id);
      if (!element || clip.end <= projectStart || clip.start >= projectStart + Number(scene.duration)) return null;
      const layer = {
        ...clip,
        start: Math.max(0, clip.start - projectStart),
        end: clip.end - projectStart
      };
      if (clip.type === 'image') {
        return { layer, image: element, timelineClip: clip };
      }
      return clip.type === 'video'
        ? isProjectTimelineClipVisible(clip)
          ? { layer, video: element, timelineClip: clip }
          : { layer, audio: element, timelineClip: clip }
        : { layer, audio: element, timelineClip: clip };
    }).filter(Boolean);
    const allPreparedLayers = [...preparedLayers, ...projectLayers];
    const prepared = {
      video: video?.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA ? video : null,
      image: image?.complete && image.naturalWidth ? image : null,
      layers: allPreparedLayers
    };
    const absoluteElapsed = timelineStartForScene(scene.id) + elapsed;
    (scene.mediaLayers || []).forEach((rawLayer) => {
      const layer = mediaLayerTools.normalize(rawLayer);
      const element = previewLayerElements.get(layer.id);
      if (element instanceof HTMLMediaElement) {
        syncTimelineMediaLayer(
          element,
          layer,
          timelineStartForScene(scene.id),
          scene.duration,
          absoluteElapsed,
          !previewAudioEnabled
        );
      }
    });
    syncSceneSourceVideo(video, scene, elapsed);
    prepared.video = video?.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.seeking
      ? video
      : null;
    syncProjectTimelinePlayback(projectLayers, projectStart + elapsed, previewAudioEnabled);
    updatePreviewAudioTrackGains(absoluteElapsed);
    if (previewAudioEnabled) applyPreviewMusicSettings();
    if (!prepared.video && !prepared.image && !prepared.layers.length) {
      if (prepared.video || prepared.image) return;
    }
    try {
      const transition = transitions.normalizeTransition(scene.transition);
      const type = transition.type;
      let surface = null;
      if (!['none', 'cut', 'fade'].includes(type)) {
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
      drawScene(
        context, scene, width, height, elapsed, prepared, surface,
        previewTransitionPreviousFrame, previewTransitionOutgoing
      );
      if (type === 'cross-dissolve' && elapsed >= transition.duration) {
        previewTransitionPreviousFrame = null;
        previewTransitionOutgoing = null;
      }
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

  function copyCanvasFrame(source, target = null) {
    if (!source?.width || !source?.height) return null;
    const canvas = target || document.createElement('canvas');
    if (canvas.width !== source.width || canvas.height !== source.height) {
      canvas.width = source.width;
      canvas.height = source.height;
    }
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0);
    return canvas;
  }

  function previewBackgroundForScene(scene) {
    return transitions.normalizeTransition(scene?.transition).type === 'cross-dissolve'
      ? copyCanvasFrame(elements.previewCanvas)
      : null;
  }

  function capturePreviewOutgoing(scene) {
    if (!scene) return null;
    const layers = (scene.mediaLayers || []).map((layer) => {
      const element = previewLayerElements.get(layer.id);
      if (!element) return null;
      return layer.type === 'image' ? { layer, image: element } :
        layer.type === 'video' ? { layer, video: element } : null;
    }).filter(Boolean);
    const sceneStart = timelineStartForScene(scene.id);
    const projectLayers = orderProjectTimelineClips(project?.timelineClips).filter((clip) =>
      clip.type === 'audio' || clip.type === 'video' || isProjectTimelineClipVisible(clip)
    ).map((clip) => {
      const element = previewLayerElements.get(clip.id);
      if (!element || clip.end <= sceneStart || clip.start >= sceneStart + scene.duration) return null;
      const layer = {
        ...clip,
        start: Math.max(0, clip.start - sceneStart),
        end: clip.end - sceneStart
      };
      return {
        layer,
        ...(clip.type === 'image' ? { image: element } :
          clip.type === 'video'
            ? isProjectTimelineClipVisible(clip) ? { video: element } : { audio: element }
            : { audio: element }),
        timelineClip: clip
      };
    }).filter(Boolean);
    return {
      scene,
      media: {
        video: elements.mediaLayer.querySelector('video'),
        image: elements.mediaLayer.querySelector('img'),
        layers: [...layers, ...projectLayers]
      }
    };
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
      playbackSpeed: 1, mediaLayers: [], sourceAudioGain: 0.8,
      sourceAudioFadeIn: 0, sourceAudioFadeOut: 0, sourceAudioVolumeKeyframes: [],
      mediaPositionX: 50, mediaPositionY: 50, mediaScale: 1,
      transition: transitions.DEFAULT_TRANSITION,
      keyframes: sceneEffects.normalizeKeyframes(), imageMotion: 'none', motionEffect: 'none',
      colorFilter: 'none', brightness: 1, colorGrade: sceneEffects.normalizeColorGrade()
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
    duplicate.mediaLayers = (source.mediaLayers || []).map((layer) => ({ ...layer, id: uid() }));
    project.scenes.splice(index + 1, 0, duplicate);
    const mediaUrl = mediaUrls.get(source.id);
    if (mediaUrl) mediaUrls.set(duplicate.id, mediaUrl);
    duplicate.mediaLayers.forEach((layer, layerIndex) => {
      const sourceLayer = source.mediaLayers[layerIndex];
      const layerUrl = layerMediaUrls.get(sourceLayer.id);
      if (layerUrl) layerMediaUrls.set(layer.id, layerUrl);
    });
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
    (removed.mediaLayers || []).forEach((layer) => layerMediaUrls.delete(layer.id));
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
      scene.playbackSpeed = 1;
      scene.mediaPositionX = 50;
      scene.mediaPositionY = 50;
      scene.mediaScale = 1;
      scene.keyframes = sceneEffects.normalizeKeyframes();
      scene.imageMotion = 'none';
      scene.colorFilter = 'none';
      scene.brightness = 1;
      scene.colorGrade = sceneEffects.normalizeColorGrade();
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
    scene.keyframes = sceneEffects.normalizeKeyframes();
    scene.imageMotion = 'none';
    scene.colorFilter = 'none';
    scene.brightness = 1;
    scene.colorGrade = sceneEffects.normalizeColorGrade();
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
    clearPreviewLayerElements();
    previewTransitionPreviousFrame = null;
    if (transitionLayerCanvas) {
      transitionLayerCanvas.width = 0;
      transitionLayerCanvas.height = 0;
      transitionLayerCanvas = null;
    }
    ownedMediaUrls.forEach((url) => URL.revokeObjectURL(url));
    ownedMediaUrls.clear();
    mediaUrls = new Map();
    layerMediaUrls = new Map();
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

  function updateTimelineDuration(sceneId, value) {
    const scene = project?.scenes.find((item) => item.id === sceneId);
    if (!scene) return;
    if (exportBusy) {
      const input = elements.timelineTrack.querySelector(`[data-timeline-duration="${CSS.escape(sceneId)}"]`);
      if (input) input.value = String(scene.duration);
      return;
    }
    recordUndo(`field:duration:${sceneId}`);
    scene.duration = Math.round(
      Math.min(MAX_PROJECT_SCENE_DURATION_SECONDS, Math.max(2, Number(value) || 3)) * 10
    ) / 10;
    const clip = elements.timelineTrack.querySelector(`[data-timeline-scene="${CSS.escape(sceneId)}"]`);
    if (clip) {
      const width = scene.duration * TIMELINE_PIXELS_PER_SECOND;
      clip.style.width = `${width}px`;
      clip.style.flexBasis = `${width}px`;
    }
    if (scene.id === activeSceneId) {
      elements.duration.value = String(scene.duration);
      elements.durationOutput.textContent = `${scene.duration} giây`;
      previewElapsed = Math.min(previewElapsed, scene.duration);
    }
    const sceneItem = elements.sceneList.querySelector(`[data-scene="${CSS.escape(sceneId)}"] .scene-duration-value`);
    if (sceneItem) sceneItem.textContent = `${scene.duration}s`;
    elements.durationTotal.textContent = formatTime(totalDuration());
    elements.totalTime.textContent = formatTime(totalDuration());
    updateTimelineMeasurements();
    renderTimelineMediaTracks(totalDuration());
    if (!playing) updateTimelinePlayhead(timelineStartForScene(activeSceneId));
    saveProject();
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

  function updateClipSpeed() {
    const scene = activeScene();
    if (!scene || !scene.fileName || !/\.(mp4|webm|mov)$/i.test(scene.fileName)) return;
    if (exportBusy) {
      elements.clipSpeed.value = String(scene.playbackSpeed || 1);
      return;
    }
    recordUndo('field:clip-speed');
    scene.playbackSpeed = Math.min(4, Math.max(0.25, Number(elements.clipSpeed.value) || 1));
    const video = elements.mediaLayer.querySelector('.local-preview-video');
    if (video) video.playbackRate = scene.playbackSpeed;
    saveProject();
    setStatus(`Đã đặt tốc độ clip ${scene.playbackSpeed}×.`);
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
    previewTransitionOutgoing = null;
    if (elements.previewTimingStatus) {
      elements.previewTimingStatus.textContent = previewMissedFrames
        ? `Preview: trễ clock tối đa ${Math.round(previewTimingDriftMs)} ms`
        : 'Preview: clock ổn định';
    }
    previewSceneStartedAt = performance.now() - previewElapsed * 1000;
    updateTimelinePlayhead(timelineStartForScene(activeSceneId) + previewElapsed);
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
    previewTimingDriftMs = 0;
    previewMissedFrames = 0;
    previewLastFrameAt = playStarted;
    let index = project.scenes.findIndex((scene) => scene.id === activeSceneId);
    if (index < 0) index = 0;
    let elapsedBefore = project.scenes.slice(0, index).reduce((sum, scene) => sum + scene.duration, 0);
    const frame = (now) => {
      if (!playing) return;
      const elapsed = timelineScheduler.elapsedAt(playStarted, now);
      const absolute = timelineScheduler.elapsedAt(playStarted, now, elapsedBefore);
      const callbackInterval = previewLastFrameAt ? now - previewLastFrameAt : 0;
      previewLastFrameAt = now;
      const targetInterval = 1000 / Math.max(1, Number(project.format?.fps) || 30);
      const measuredDrift = callbackInterval > 0
        ? timelineScheduler.clockDriftMilliseconds(targetInterval / 1000, callbackInterval / 1000)
        : 0;
      if (Math.abs(measuredDrift) > targetInterval * 0.5) previewMissedFrames++;
      previewTimingDriftMs = Math.max(previewTimingDriftMs, Math.abs(measuredDrift));
      if (absolute >= totalDuration()) {
        stopPlayback();
        previewTransitionPreviousFrame = null;
        previewTransitionOutgoing = null;
        activeSceneId = project.scenes[0].id;
        renderAll();
        return;
      }
      updateTimelinePlayhead(absolute);
      elements.currentTime.textContent = formatTime(absolute);
      elements.progress.style.width = `${(absolute / totalDuration()) * 100}%`;
      const nextIndex = project.scenes.findIndex((scene) => absolute < project.scenes.slice(0, project.scenes.indexOf(scene) + 1).reduce((sum, item) => sum + item.duration, 0));
      if (nextIndex >= 0 && project.scenes[nextIndex].id !== activeSceneId) {
        const nextScene = project.scenes[nextIndex];
        const outgoingScene = activeScene();
        previewTransitionPreviousFrame = transitions.normalizeTransition(nextScene.transition).type === 'cross-dissolve'
          ? copyCanvasFrame(elements.previewCanvas)
          : null;
        previewTransitionOutgoing = transitions.normalizeTransition(nextScene.transition).type === 'cross-dissolve'
          ? capturePreviewOutgoing(outgoingScene)
          : null;
        activeSceneId = project.scenes[nextIndex].id;
        renderAll();
      }
      const sceneStart = project.scenes.slice(0, nextIndex).reduce((sum, scene) => sum + scene.duration, 0);
      previewElapsed = Math.max(0, absolute - sceneStart);
      renderPreviewFrame(previewElapsed);
      if (elements.previewTimingStatus) {
        elements.previewTimingStatus.textContent = previewMissedFrames
          ? `Preview: trễ clock tối đa ${Math.round(previewTimingDriftMs)} ms`
          : 'Preview: clock ổn định';
      }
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

  function drawCover(ctx, image, width, height, alpha = 1, cropSettings = {}, filter = 'none') {
    const iw = image.videoWidth || image.naturalWidth || image.width, ih = image.videoHeight || image.naturalHeight || image.height;
    if (!iw || !ih) return;
    const crop = mediaCrop.coverCrop(iw, ih, width, height, cropSettings);
    if (!crop) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    if ('filter' in ctx) ctx.filter = filter;
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    ctx.restore();
  }

  function drawSubtitleCue(ctx, cue, width, height) {
    if (!cue?.text) return;
    const fontSize = Math.round(width * 0.036);
    const maxTextWidth = width * 0.82;
    const paddingX = Math.round(width * 0.035);
    const lineHeight = fontSize * 1.3;
    ctx.save();
    ctx.font = `700 ${fontSize}px "DM Sans", sans-serif`;
    const words = cue.text.split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxTextWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
      if (lines.length === 2) break;
    }
    if (line && lines.length < 2) lines.push(line);
    if (lines.length === 2 && words.join(' ').length > lines.join(' ').length) {
      lines[1] = `${lines[1].slice(0, Math.max(0, lines[1].length - 1)).trimEnd()}…`;
    }
    const boxWidth = Math.min(maxTextWidth + paddingX * 2, Math.max(...lines.map((item) => ctx.measureText(item).width)) + paddingX * 2);
    const boxHeight = lines.length * lineHeight + paddingX;
    const x = (width - boxWidth) / 2;
    const y = height * 0.82 - boxHeight / 2;
    roundedRect(ctx, x, y, boxWidth, boxHeight, Math.max(8, fontSize * 0.35));
    ctx.fillStyle = 'rgba(0,0,0,.72)';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((text, index) => ctx.fillText(text, width / 2, y + paddingX / 2 + lineHeight * (index + 0.5), maxTextWidth));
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

    const effectElapsed = playing || exportBusy ? elapsed : previewElapsed;
    const beatEffect = sceneEffects.beatMotionEffectAt(
      scene.motionEffect, effectElapsed, project.beatMarkers,
      timelineStartForScene(scene.id), scene.duration
    );
    ctx.save();
    ctx.translate(width * (0.5 + beatEffect.x), height * (0.5 + beatEffect.y));
    ctx.scale(beatEffect.scale, beatEffect.scale);
    ctx.translate(-width / 2, -height / 2);

    const source = prepared?.video || prepared?.image;
    if (source) {
      if (prepared?.video && prepared.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        throw new Error(`Cảnh ${sceneIndex + 1} "${scene.title}": video nguồn không giải mã được khung hình (readyState=${prepared.video.readyState}, seeking=${prepared.video.seeking}, time=${prepared.video.currentTime.toFixed(2)}).`);
      }
      const isImage = Boolean(prepared?.image && !prepared?.video);
      const transform = sceneEffects.mediaTransform(scene, effectElapsed, scene.duration, isImage);
      const crop = {
        ...scene,
        mediaPositionX: transform.x,
        mediaPositionY: transform.y,
        mediaScale: transform.scale
      };
      drawCover(
        ctx, source, width, height, MEDIA_OVERLAY_OPACITY * transform.opacity,
        crop, [
          sceneEffects.canvasFilter(scene.colorFilter, scene.brightness, scene.colorGrade),
          beatEffect.blur ? `blur(${beatEffect.blur}px)` : ''
        ].filter(Boolean).join(' ')
      );
    }
    (prepared?.layers || []).forEach(({ layer: rawLayer, image, video, timelineClip }) => {
      const layer = mediaLayerTools.normalize(rawLayer);
      if (timelineClip?.hidden) return;
      if (!mediaLayerTools.isVisibleAt(layer, elapsed) || layer.opacity <= 0) return;
      const layerSource = video || image;
      const imageReady = image && (image instanceof HTMLImageElement
        ? image.complete && image.naturalWidth > 0
        : image.width > 0 && image.height > 0);
      if (!layerSource || video && video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
        image && !imageReady) return;
      drawCover(ctx, layerSource, width, height, layer.opacity, {
        mediaPositionX: layer.positionX,
        mediaPositionY: layer.positionY,
        mediaScale: layer.scale
      });
    });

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
    const absoluteTime = timelineStartForScene(scene.id) + elapsed;
    const subtitle = (project.subtitles || []).find((cue) => absoluteTime >= cue.start && absoluteTime < cue.end);
    if (subtitle) drawSubtitleCue(ctx, subtitle, width, height);
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `${Math.round(width * .023)}px "DM Sans", sans-serif`;
    const index = project.scenes.indexOf(scene) + 1;
    ctx.fillText(`${String(index).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`, width - width * .08, height - height * .045);
    ctx.restore();
    if (beatEffect.flash > 0) {
      ctx.save();
      ctx.globalAlpha = beatEffect.flash;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  function drawScene(ctx, scene, width, height, elapsed, prepared = null, transitionSurface = null, transitionBackground = null, dynamicOutgoing = null) {
    const config = transitions.normalizeTransition(scene.transition);
    const state = transitions.evaluateTransition(config, elapsed, scene.duration, width, height);
    const sceneIndex = project.scenes.indexOf(scene);
    const nextScene = project.scenes[sceneIndex + 1];
    if (state.phase === 'out'
      && transitions.normalizeTransition(nextScene?.transition).type === 'cross-dissolve') {
      renderSceneContents(ctx, scene, width, height, elapsed, prepared);
      return;
    }
    if (config.type === 'cross-dissolve' && state.phase === 'in' &&
      dynamicOutgoing?.scene && dynamicOutgoing.media && transitionSurface?.context) {
      if (!transitionSurface.outgoingCanvas) {
        transitionSurface.outgoingCanvas = document.createElement('canvas');
        transitionSurface.outgoingContext = transitionSurface.outgoingCanvas.getContext('2d');
        if (!transitionSurface.outgoingContext) throw new Error('Không khởi tạo được vùng dựng cảnh chuyển tiếp.');
      }
      const outgoingCanvas = transitionSurface.outgoingCanvas;
      if (outgoingCanvas.width !== width || outgoingCanvas.height !== height) {
        outgoingCanvas.width = width;
        outgoingCanvas.height = height;
      }
      transitionSurface.context.clearRect(0, 0, width, height);
      renderSceneContents(transitionSurface.context, scene, width, height, elapsed, prepared);
      const outgoingElapsed = Math.min(
        dynamicOutgoing.scene.duration,
        Math.max(0, dynamicOutgoing.scene.duration - config.duration + elapsed)
      );
      syncSceneSourceVideo(dynamicOutgoing.media.video, dynamicOutgoing.scene, outgoingElapsed);
      (dynamicOutgoing.media.layers || []).forEach((layer) => {
        if (layer.timelineClip) return;
        const element = layer.video || layer.audio;
        if (element) {
          syncTimelineMediaLayer(
            element,
            layer.layer,
            0,
            dynamicOutgoing.scene.duration,
            outgoingElapsed,
            true
          );
        }
      });
      syncProjectTimelinePlayback(
        (dynamicOutgoing.media.layers || []).filter((layer) => layer.timelineClip),
        timelineStartForScene(dynamicOutgoing.scene.id) + outgoingElapsed,
        false,
        false
      );
      transitionSurface.outgoingContext.clearRect(0, 0, width, height);
      renderSceneContents(
        transitionSurface.outgoingContext,
        dynamicOutgoing.scene,
        width,
        height,
        outgoingElapsed,
        dynamicOutgoing.media
      );
      transitions.drawCrossDissolve(
        ctx,
        outgoingCanvas,
        transitionSurface.canvas,
        width,
        height,
        state.alpha
      );
      return;
    }
    if (config.type === 'cross-dissolve') {
      if (state.phase !== 'in' || state.alpha >= 1) {
        renderSceneContents(ctx, scene, width, height, elapsed, prepared);
        return;
      }
      if (!transitionSurface?.context) throw new Error('Không khởi tạo được vùng dựng hiệu ứng hoà tan.');
      transitionSurface.context.clearRect(0, 0, width, height);
      renderSceneContents(transitionSurface.context, scene, width, height, elapsed, prepared);
      transitions.drawCrossDissolve(
        ctx, transitionBackground, transitionSurface.canvas, width, height, state.alpha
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

  async function waitForVideoFrame(video, signal) {
    const deadline = performance.now() + 20_000;
    while (performance.now() < deadline) {
      if (signal?.aborted) throw new Error('Đã hủy xuất video.');
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0 && video.videoHeight > 0) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) break;
      }
      if (video.paused) video.play().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) {
      throw new Error('Video không giải mã được khung hình hiện tại.');
    }
  }

  async function seekVideoToTime(video, time, signal) {
    if (Math.abs(video.currentTime - time) > 0.05) {
      await waitForMediaEvent(
        video,
        'seeked',
        10_000,
        'Thời gian chờ tua video cho chuyển cảnh đã hết.',
        signal,
        () => { video.currentTime = time; }
      );
    }
    await waitForVideoFrame(video, signal);
  }

  function waitForRecorderStop(stoppedPromise, timeoutMs) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('MediaRecorder không dừng trong thời gian chờ.'));
      }, timeoutMs);
      stoppedPromise.then(
        () => {
          clearTimeout(timer);
          resolve();
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        }
      );
    });
  }

  function connectSourceVideoAudio(video, scene, index, audioContext, audioDestination) {
    if (!audioContext || !audioDestination || audioMixer.normalizeSceneGain(scene.sourceAudioGain) <= 0) {
      return { warnings: [], release: null, gainNode: null, analyser: null };
    }
    try {
      const source = audioContext.createMediaElementSource(video);
      const gain = audioContext.createGain();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      gain.gain.value = audioMixer.normalizeSceneGain(scene.sourceAudioGain) *
        (hasSoloTimelineAudio() ? 0 : 1);
      source.connect(gain).connect(audioDestination);
      source.connect(analyser);
      video.muted = false;
      let released = false;
      return {
        warnings: [],
        gainNode: gain,
        analyser,
        release: () => {
          if (released) return;
          released = true;
          source.disconnect();
          gain.disconnect();
          video.muted = true;
        }
      };
    } catch (error) {
      video.muted = true;
      return {
        warnings: [`Cảnh ${index + 1}: không thể trộn âm thanh gốc (${error.message}).`],
        release: null,
        gainNode: null,
        analyser: null
      };
    }
  }

  async function prepareSceneMedia(scene, index, audioContext, audioDestination, signal) {
    const media = { video: null, image: null, layers: [] };
    const warnings = [];
    const url = mediaUrls.get(scene.id);
    if (url && !scene.mediaMissing) {
      let video = null;
      let image = null;
      try {
        if (/\.(mp4|webm|mov)$/i.test(scene.fileName)) {
          video = document.createElement('video');
          video.preload = 'auto';
          video.playsInline = true;
          video.loop = false;
          video.muted = true;
          await waitForMediaEvent(video, 'loadedmetadata', 20_000, 'Thời gian chờ metadata video đã hết.', signal, () => {
            video.src = url;
            video.load();
          });
          video.playbackRate = Math.min(4, Math.max(0.25, Number(scene.playbackSpeed) || 1));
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
          if (audioContext && audioDestination) {
            const audio = connectSourceVideoAudio(video, scene, index, audioContext, audioDestination);
            media.releaseAudio = audio.release;
            media.sourceAudioGainNode = audio.gainNode;
            media.sourceAudioAnalyser = audio.analyser;
            warnings.push(...audio.warnings);
          }
          media.video = video;
        } else {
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
          if (/\.gif$/i.test(scene.fileName)) {
            media.image = image;
          } else {
            const preparedSize = preparedImageDimensions(image.naturalWidth, image.naturalHeight);
            const bitmap = document.createElement('canvas');
            bitmap.width = preparedSize.width;
            bitmap.height = preparedSize.height;
            const bitmapContext = bitmap.getContext('2d');
            if (!bitmapContext) throw new Error('Không tạo được vùng xử lý ảnh.');
            bitmapContext.imageSmoothingQuality = 'high';
            bitmapContext.drawImage(image, 0, 0, bitmap.width, bitmap.height);
            image.removeAttribute('src');
            media.image = bitmap;
          }
        }
        updateOutputQualityWarning();
      } catch (error) {
        if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
        if (image) image.removeAttribute('src');
        if (signal?.aborted) throw error;
        const detail = video?.error?.code === 4
          ? 'Định dạng hoặc codec video không được trình duyệt hỗ trợ.'
          : error.message;
        throw new Error(`Cảnh ${index + 1} "${scene.title}": không thể dùng media chính (${detail}).`);
      }
    }

    const projectStart = timelineStartForScene(scene.id);
    const projectLayers = orderProjectTimelineClips(project.timelineClips)
      .filter((clip) => clip.type === 'audio' || clip.type === 'video' || isProjectTimelineClipVisible(clip))
      .filter((clip) => layerMediaUrls.has(clip.id) && !clip.mediaMissing &&
        clip.end > projectStart && clip.start < projectStart + Number(scene.duration))
      .map((clip) => ({
        ...clip,
        start: Math.max(0, clip.start - projectStart),
        end: clip.end - projectStart,
        projectTimeline: true,
        timelineClip: clip
      }));
    for (const rawLayer of [...(scene.mediaLayers || []), ...projectLayers]) {
      const layer = mediaLayerTools.normalize(rawLayer);
      const timelineClip = rawLayer.projectTimeline ? rawLayer.timelineClip : null;
      const layerUrl = layerMediaUrls.get(layer.id);
      if (!layerUrl || layer.mediaMissing) {
        if (layer.fileName && layer.mediaMissing) warnings.push(`Lớp "${layer.fileName}" đang thiếu media.`);
        continue;
      }
      let element = null;
      try {
        if (layer.type === 'image') {
          const source = new Image();
          source.decoding = 'async';
          await waitForMediaEvent(source, 'load', 20_000, 'Thời gian chờ tải ảnh lớp đã hết.', signal, () => { source.src = layerUrl; });
          if (!source.naturalWidth || !source.naturalHeight || source.naturalWidth * source.naturalHeight > MAX_MEDIA_PIXELS) {
            throw new Error('Ảnh lớp thiếu kích thước hợp lệ hoặc quá lớn.');
          }
          if (/\.gif$/i.test(layer.fileName)) {
            media.layers.push({ layer, image: source, timelineClip });
            continue;
          }
          const preparedSize = preparedImageDimensions(source.naturalWidth, source.naturalHeight);
          const bitmap = document.createElement('canvas');
          bitmap.width = preparedSize.width;
          bitmap.height = preparedSize.height;
          const bitmapContext = bitmap.getContext('2d');
          if (!bitmapContext) throw new Error('Không tạo được vùng xử lý lớp ảnh.');
          bitmapContext.imageSmoothingQuality = 'high';
          bitmapContext.drawImage(source, 0, 0, bitmap.width, bitmap.height);
          source.removeAttribute('src');
          media.layers.push({ layer, image: bitmap, timelineClip });
          continue;
        }

        element = document.createElement(layer.type === 'audio' ? 'audio' : 'video');
        element.preload = 'metadata';
        element.loop = layer.type === 'audio';
        element.muted = true;
        if (layer.type === 'video') {
          element.playsInline = true;
          element.playbackRate = layer.speed;
        }
        await waitForMediaEvent(element, 'loadedmetadata', 20_000, `Thời gian chờ metadata lớp "${layer.fileName}" đã hết.`, signal, () => {
          element.src = layerUrl;
          element.load();
        });
        if (!Number.isFinite(element.duration) || element.duration <= 0 ||
          layer.type === 'video' && (!element.videoWidth || !element.videoHeight)) {
          throw new Error('Lớp media thiếu metadata hợp lệ.');
        }
        layer.videoDuration = element.duration;
        if (layer.type === 'video') {
          const trim = videoTrim.normalize(layer, element.duration);
          layer.trimStart = trim.start;
          layer.trimEnd = trim.end;
          element.addEventListener('timeupdate', () => loopTrimmedLayer(element, layer));
          element.addEventListener('ended', () => loopTrimmedLayer(element, layer));
          const initialTime = timelineClip
            ? projectTimelineTools.sourceTimeAt(timelineClip, Math.max(projectStart, timelineClip.start))
            : trim.start;
          if (Math.abs(element.currentTime - initialTime) > 0.05) {
            await waitForMediaEvent(element, 'seeked', 10_000, 'Thời gian chờ tua lớp video đã hết.', signal, () => {
              element.currentTime = initialTime;
            });
          }
        }
        let releaseAudio = null;
        let audioGain = null;
        let audioAnalyser = null;
        const soloMode = hasSoloTimelineAudio();
        const layerAudioEnabled = timelineClip
          ? projectTimelineTools.isAudioAudible(timelineClip, soloMode, project?.timelineTracks)
          : !soloMode;
        if (audioContext && audioDestination && layerAudioEnabled && layer.volume > 0) {
          try {
            const source = audioContext.createMediaElementSource(element);
            audioGain = audioContext.createGain();
            audioAnalyser = audioContext.createAnalyser();
            audioAnalyser.fftSize = 1024;
            audioGain.gain.value = layer.volume;
            source.connect(audioGain).connect(audioDestination);
            source.connect(audioAnalyser);
            element.muted = false;
            releaseAudio = () => {
              source.disconnect();
              audioGain.disconnect();
              element.muted = true;
            };
          } catch (error) {
            warnings.push(`Lớp "${layer.fileName}": không thể trộn âm thanh (${error.message}).`);
          }
        }
        media.layers.push(layer.type === 'audio'
          ? { layer, audio: element, releaseAudio, timelineClip, audioGain, audioAnalyser }
          : timelineClip && !isProjectTimelineClipVisible(timelineClip)
            ? { layer, audio: element, releaseAudio, timelineClip, audioGain, audioAnalyser }
            : { layer, video: element, releaseAudio, timelineClip, audioGain, audioAnalyser });
      } catch (error) {
        if (element) { element.pause(); element.removeAttribute('src'); element.load(); }
        if (signal?.aborted) {
          releasePreparedScene(media);
          throw error;
        }
        warnings.push(`Lớp "${layer.fileName}": không thể dùng media (${error.message}).`);
      }
    }
    updateOutputQualityWarning();
    return { media, warnings };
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
    (media?.layers || []).forEach((layer) => {
      const element = layer.video || layer.audio;
      if (element) {
        layer.releaseAudio?.();
        element.pause();
        element.removeAttribute('src');
        element.load();
      }
      if (layer.image) {
        layer.image.width = 0;
        layer.image.height = 0;
      }
    });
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
          const preflightVideos = [
            preparedMedia?.video,
            ...(preparedMedia?.layers || []).map((layer) => layer.video)
          ].filter(Boolean);
          for (const video of preflightVideos) {
            await withAbort(video.play(), signal);
            await waitForVideoFrame(video, signal);
          }
          drawScene(ctx, scene, width, height, 0, preparedMedia, transitionSurface);
          if (index !== 0) preflightVideos.forEach((video) => video.pause());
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

  async function inspectRecordedVideo(url, signal, isMp4 = false, expectedDuration = 0) {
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
      const validDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
      if (validDuration <= 0) {
        if (isMp4) throw new Error('MP4 đã xuất thiếu thời lượng hợp lệ.');
      }
      if (validDuration > 1 && isMp4) {
        const probeTime = Math.max(0, validDuration - 0.1);
        await new Promise((resolve, reject) => {
          let timeoutTimer = 0;
          let settled = false;
          const finish = (error = null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutTimer);
            video.removeEventListener('seeked', onSeeked);
            video.removeEventListener('error', onError);
            signal.removeEventListener('abort', onAbort);
            if (error) reject(error);
            else resolve();
          };
          const onSeeked = () => finish();
          const onError = () => finish(new Error('Không seek được đến khung cuối.'));
          const onAbort = () => finish(new Error('Đã hủy xuất video.'));
          video.addEventListener('seeked', onSeeked, { once: true });
          video.addEventListener('error', onError, { once: true });
          signal.addEventListener('abort', onAbort, { once: true });
          if (signal.aborted) {
            onAbort();
            return;
          }
          timeoutTimer = setTimeout(
            () => finish(new Error('Timeout khi seek đến khung cuối.')),
            10_000
          );
          try { video.currentTime = probeTime; }
          catch (error) { finish(error); }
        });
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          throw new Error('Khung cuối của video không giải mã được.');
        }
      }
      if (!isMp4) {
        video.currentTime = 0;
        await new Promise((resolve, reject) => {
          let timeoutTimer = 0;
          let settled = false;
          const finish = (error = null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutTimer);
            video.removeEventListener('ended', onEnded);
            video.removeEventListener('error', onError);
            signal.removeEventListener('abort', onAbort);
            if (error) reject(error);
            else resolve();
          };
          const onEnded = () => finish();
          const onError = () => finish(new Error('Lỗi giải mã trong quá trình phát toàn bộ WebM.'));
          const onAbort = () => finish(new Error('Đã hủy xuất video.'));
          video.addEventListener('ended', onEnded, { once: true });
          video.addEventListener('error', onError, { once: true });
          signal.addEventListener('abort', onAbort, { once: true });
          if (signal.aborted) {
            onAbort();
            return;
          }
          const duration = Number.isFinite(expectedDuration) && expectedDuration > 0
            ? expectedDuration
            : 120;
          timeoutTimer = setTimeout(
            () => finish(new Error('Timeout khi phát toàn bộ WebM tới cuối.')),
            Math.max(120_000, duration * 2_000)
          );
          try {
            video.play().catch((error) => finish(error));
          } catch (error) {
            finish(error);
          }
        });
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          throw new Error('WebM không còn khung hình giải mã được ở cuối luồng.');
        }
      }
      return { duration: validDuration };
    } catch (error) {
      if (signal.aborted) throw error;
      throw new Error(`Không thể xác thực video đã xuất bằng bộ giải mã của trình duyệt: ${error.message}`);
    } finally {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
  }

  async function exportVideo(outputFormat = elements.exportFormat.value) {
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
    const soloTimelineAudio = projectTimelineTools.hasSoloAudio(
      project.timelineClips, totalDuration(), project.timelineTracks
    );
    const mp4Options = {
      mode: elements.exportMp4Mode.value,
      rateControl: elements.exportRateControl.value,
      crf: Number(elements.exportCrf.value),
      preset: elements.exportPreset.value,
      bitrate,
      fps,
      requireAudio: soloTimelineAudio
        ? projectTimelineTools.requiresAudioOutput(project.timelineClips, totalDuration(), project.timelineTracks)
        : Boolean(audioUrl) || project.scenes.some((scene) =>
          (mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName)) ||
          (scene.mediaLayers || []).some((layer) =>
            ['audio', 'video'].includes(layer.type) &&
            layerMediaUrls.has(layer.id) && !layer.mediaMissing)) ||
          projectTimelineTools.requiresAudioOutput(project.timelineClips, totalDuration(), project.timelineTracks),
      expectedDuration: totalDuration()
    };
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
    let canvasVideoTrack = null;
    try {
      stream = canvas.captureStream(fps);
      canvasVideoTrack = stream.getVideoTracks()[0] || null;
      if (!canvasVideoTrack) throw new Error('Canvas stream did not provide a video track.');
    } catch (error) {
      setStatus(`Không thể khởi tạo luồng ghi video. ${error.message}`, true);
      return;
    }
    let audioContext = null, audioDestination = null, audioElement = null, preparedMedia = null, recorder = null;
    let prefetchedSceneIndex = -1, prefetchedScenePromise = null;
    let recorderStopped = null, recorderCompletion = null, recorderVideoBitrate = 0;
    let recorderStarted = false, recorderDidStop = false, recorderFailure = null;
    let recordingLimitError = null;
    let recorderStartedAt = 0, recorderStoppedAt = 0, downloadUrl = '';
    let masterGain = null, musicGainNode = null, musicDuckingGain = null, musicFadeGain = null, musicSettingsForExport = null;
    let musicLoopHandler = null, musicEndedHandler = null, transitionSurface = null, previousSceneFrame = null;
    let dynamicOutgoing = null;
    const warnings = [];
    const controller = new AbortController();
    exportAbortController = controller;
    exportCancellationMessage = '';
    exportCancellationIsError = false;
    const hasSourceVideo = project.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName)) ||
      project.scenes.some((scene) => (scene.mediaLayers || []).some((layer) =>
        ['audio', 'video'].includes(layer.type) && layerMediaUrls.has(layer.id) && !layer.mediaMissing)) ||
      (project.timelineClips || []).some((clip) =>
        ['audio', 'video'].includes(clip.type) && layerMediaUrls.has(clip.id) && !clip.mediaMissing);
    stopPreviewRenderLoop();
    exportBusy = true; toggleExport(true);
    elements.back.disabled = true;
    elements.format.disabled = true;
    elements.cancelExport.hidden = false;
    elements.exportFormat.disabled = true;
    elements.exportResolution.disabled = true;
    elements.exportFps.disabled = true;
    elements.exportBitrate.disabled = true;
    elements.exportMp4Mode.disabled = true;
    elements.exportRateControl.disabled = true;
    elements.exportCrf.disabled = true;
    elements.exportPreset.disabled = true;
    [elements.transition, elements.videoTrimStart, elements.videoTrimEnd, elements.clipSpeed, elements.musicVolume, elements.videoVolume,
      elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale].forEach((input) => { input.disabled = true; });
    elements.mediaCropControls.querySelectorAll('input, select, button').forEach((input) => { input.disabled = true; });
    elements.mediaLayerInput.disabled = true;
    elements.mediaLayerList.querySelectorAll('input, select, button').forEach((input) => { input.disabled = true; });
    elements.audioMixerSettings.querySelectorAll('input, select, button').forEach((input) => { input.disabled = true; });
    elements.sourceAudioAutomation.querySelectorAll('input, select, button').forEach((input) => { input.disabled = true; });
    elements.beatMarkerList.querySelectorAll('input, button').forEach((input) => { input.disabled = true; });
    elements.addBeatMarker.disabled = true;
    elements.timelineScroll.querySelectorAll('button, input').forEach((input) => { input.disabled = true; });
    elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">◌</span> Đang xuất…'; });
    elements.exportHint.textContent = `Đang dựng ${outputFormat.toUpperCase()} ${ratio[0]}×${ratio[1]} · ${fps} FPS. Giữ trang mở và ở nền trước.`;
    setStatus('Đang dựng các cảnh và mã hóa tệp video…');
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
        compressor.threshold.value = -1;
        compressor.knee.value = 0;
        compressor.ratio.value = 20;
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
          musicGainNode = audioContext.createGain();
          musicDuckingGain = audioContext.createGain();
          musicFadeGain = audioContext.createGain();
          musicGainNode.gain.value = soloTimelineAudio ? 0 : settings.musicGain * settings.loudnessGain;
          musicDuckingGain.gain.value = 1;
          source.connect(musicGainNode).connect(musicDuckingGain).connect(musicFadeGain).connect(masterGain);
        }
        await withAbort(audioContext.resume(), controller.signal);
      }
      if (audioContext && masterGain) {
        if (preparedMedia?.video && !preparedMedia.sourceAudioGainNode) {
          const sourceAudio = connectSourceVideoAudio(
            preparedMedia.video, project.scenes[0], 0, audioContext, masterGain
          );
          preparedMedia.releaseAudio = sourceAudio.release;
          preparedMedia.sourceAudioGainNode = sourceAudio.gainNode;
          preparedMedia.sourceAudioAnalyser = sourceAudio.analyser;
          warnings.push(...sourceAudio.warnings);
        }
        for (const layer of preparedMedia?.layers || []) {
          const element = layer.video || layer.audio;
          const layerAudioEnabled = layer.timelineClip
            ? projectTimelineTools.isAudioAudible(layer.timelineClip, soloTimelineAudio, project.timelineTracks)
            : !soloTimelineAudio;
          if (!element || layer.releaseAudio || layer.layer.volume <= 0 || !layerAudioEnabled) continue;
          try {
            const source = audioContext.createMediaElementSource(element);
            const gain = audioContext.createGain();
            gain.gain.value = layer.layer.volume;
            source.connect(gain).connect(masterGain);
            element.muted = false;
            layer.releaseAudio = () => {
              source.disconnect();
              gain.disconnect();
              element.muted = true;
            };
          } catch (error) {
            warnings.push(`Lớp "${layer.layer.fileName}": không thể trộn âm thanh (${error.message}).`);
          }
        }
      }
      const deviceMemoryGiB = Number(navigator.deviceMemory) || 0;
      const intermediateLimitMiB = exportQuality.safeIntermediateLimitMiB(deviceMemoryGiB);
      const intermediateLimitBytes = intermediateLimitMiB * 1024 * 1024;
      let recordedBytes = 0;
      let dataAvailableEvents = 0;
      let nonEmptyDataAvailableEvents = 0;
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
      recorder.ondataavailable = (event) => {
        dataAvailableEvents++;
        if (!event.data.size || recordingLimitError) return;
        nonEmptyDataAvailableEvents++;
        if (exportQuality.wouldExceedByteLimit(recordedBytes, event.data.size, intermediateLimitBytes)) {
          recordingLimitError = new Error(
            `Tệp ghi vượt quá giới hạn ${intermediateLimitMiB} MiB cho máy có ~${deviceMemoryGiB || 'không xác định'} GB RAM; hãy giảm thời lượng, độ phân giải hoặc bitrate để tránh thiếu bộ nhớ.`
          );
          controller.abort();
          if (recorder.state !== 'inactive') recorder.stop();
          return;
        }
        recordedBytes += event.data.size;
        chunks.push(event.data);
      };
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
        let prepared;
        if (sceneIndex === 0 && preparedMedia) {
          prepared = { media: preparedMedia, warnings: [] };
        } else if (prefetchedScenePromise && prefetchedSceneIndex === sceneIndex) {
          const outcome = await Promise.race([
            prefetchedScenePromise,
            recorderCompletion.then(() => ({ error: new Error('MediaRecorder đã dừng trước khi hoàn tất xuất.') }))
          ]);
          prefetchedScenePromise = null;
          prefetchedSceneIndex = -1;
          if (outcome.error) throw outcome.error;
          prepared = outcome.prepared;
        } else {
          prepared = await Promise.race([
            prepareSceneMedia(scene, sceneIndex, audioContext, masterGain, controller.signal),
            recorderCompletion.then(() => { throw new Error('MediaRecorder đã dừng trước khi hoàn tất xuất.'); })
          ]);
        }
        preparedMedia = prepared.media;
        warnings.push(...prepared.warnings);
        const media = preparedMedia;
        const sceneVideo = media?.video;
        const nextSceneIndex = sceneIndex + 1;
        if (nextSceneIndex < project.scenes.length && !prefetchedScenePromise) {
          prefetchedSceneIndex = nextSceneIndex;
          prefetchedScenePromise = prepareSceneMedia(
            project.scenes[nextSceneIndex], nextSceneIndex, audioContext, masterGain, controller.signal
          ).then(
            (value) => ({ prepared: value }),
            (error) => ({ error })
          );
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
        const mediaPlaybackPromises = [];
        if (sceneVideo) {
          const trim = videoTrim.normalize(scene, sceneVideo.duration);
          const sceneStartTime = trim?.start || 0;
          if (sceneVideo.seeking) {
            await Promise.race([
              waitForMediaEvent(
                sceneVideo, 'seeked', 10_000, 'Thời gian chờ tua video đến điểm bắt đầu đã hết.',
                controller.signal, () => {}
              ),
              recorderCompletion
            ]);
          }
          if (Math.abs(sceneVideo.currentTime - sceneStartTime) > 0.01) {
            await Promise.race([
              waitForMediaEvent(
                sceneVideo, 'seeked', 10_000, 'Thời gian chờ tua video đến điểm bắt đầu đã hết.',
                controller.signal, () => { sceneVideo.currentTime = sceneStartTime; }
              ),
              recorderCompletion
            ]);
          }
          mediaPlaybackPromises.push(withAbort(sceneVideo.play(), controller.signal)
            .then(() => waitForVideoFrame(sceneVideo, controller.signal))
            .catch((error) => {
              if (controller.signal.aborted) throw error;
              throw new Error(`Cảnh ${sceneIndex + 1} "${scene.title}": không thể phát video nguồn (${error.message}).`);
            }));
        }
        for (const layer of media?.layers || []) {
          const element = layer.video || layer.audio;
          if (!element) continue;
          const trim = layer.video ? videoTrim.normalize(layer.layer, element.duration) : null;
          const timelineClip = layer.timelineClip;
          const layerTime = timelineClip
            ? projectTimelineTools.sourceTimeAt(timelineClip, Math.max(elapsedAll, timelineClip.start))
            : trim?.start || 0;
          if (layer.video) {
            if (element.seeking) {
              await Promise.race([
                waitForMediaEvent(
                  element, 'seeked', 10_000, 'Thời gian chờ tua lớp video đến điểm bắt đầu đã hết.',
                  controller.signal, () => {}
                ),
                recorderCompletion
              ]);
            }
            if (Math.abs(element.currentTime - layerTime) > 0.01) {
              await Promise.race([
                waitForMediaEvent(
                  element, 'seeked', 10_000, 'Thời gian chờ tua lớp video đến điểm bắt đầu đã hết.',
                  controller.signal, () => { element.currentTime = layerTime; }
                ),
                recorderCompletion
              ]);
            }
            if (element.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
              await Promise.race([
                waitForMediaEvent(
                  element, 'loadeddata', 10_000, 'Lớp video chưa giải mã được khung hình đầu tiên.',
                  controller.signal, () => {}
                ),
                recorderCompletion
              ]);
            }
            element.playbackRate = layer.layer.speed;
          } else {
            element.currentTime = layerTime;
          }
          if (timelineClip && !projectTimelineTools.isActiveAt(timelineClip, elapsedAll)) {
            element.pause();
            continue;
          }
          mediaPlaybackPromises.push(withAbort(element.play(), controller.signal)
            .then(() => element instanceof HTMLVideoElement
              ? waitForVideoFrame(element, controller.signal)
              : undefined)
            .catch((error) => {
              if (controller.signal.aborted) throw error;
              warnings.push(`Lớp "${layer.layer.fileName}": không thể phát media (${error.message}).`);
              element.muted = true;
            }));
        }
        await Promise.race([Promise.all(mediaPlaybackPromises), recorderCompletion]);
        const sceneStart = recorderStartedAt + elapsedAll * 1000;
        let frameDeadline = sceneStart;
        let previousFrameAt = null;
        while (!controller.signal.aborted && performance.now() - sceneStart < scene.duration * 1000) {
          await Promise.race([waitUntil(frameDeadline, controller.signal), recorderCompletion]);
          const frameAt = performance.now();
          const elapsed = timelineScheduler.scheduledFrameTime(sceneStart, frameDeadline, scene.duration);
          if (elapsed >= scene.duration) break;
          const absoluteElapsed = elapsedAll + elapsed;
          for (const layer of media?.layers || []) {
            const element = layer.video || layer.audio;
            if (!element) continue;
            const active = syncTimelineMediaLayer(
              element,
              layer.layer,
              elapsedAll,
              scene.duration,
              absoluteElapsed,
              false,
              element instanceof HTMLVideoElement ? 0.12 * layer.layer.speed : 0.25
            );
            if (layer.audioGain && audioContext) {
              const trackDuration = layer.timelineClip
                ? layer.timelineClip.end - layer.timelineClip.start
                : Math.max(0, layer.layer.end > 0 ? layer.layer.end - layer.layer.start : scene.duration - layer.layer.start);
              const trackTime = layer.timelineClip
                ? absoluteElapsed - layer.timelineClip.start
                : mediaLayerTools.timelineStateAt(
                  layer.layer, elapsedAll, scene.duration, absoluteElapsed, element.duration
                ).elapsed;
              const layerAudioEnabled = layer.timelineClip
                ? projectTimelineTools.isAudioAudible(layer.timelineClip, soloTimelineAudio, project.timelineTracks)
                : !soloTimelineAudio;
              const gain = active && layerAudioEnabled
                ? audioTrackTools.gainAt(layer.layer, trackTime, trackDuration)
                : 0;
              layer.audioGain.gain.setTargetAtTime(gain, audioContext.currentTime, 0.025);
            }
            if (!active && layer.audio) element.muted = true;
          }
          if (sceneVideo) {
            await syncSceneSourceVideoForExport(sceneVideo, scene, elapsed, controller.signal);
          }
          if (dynamicOutgoing?.media?.video) {
            const outgoingElapsed = Math.min(
              dynamicOutgoing.scene.duration,
              Math.max(0, dynamicOutgoing.scene.duration -
                transitions.normalizeTransition(scene.transition).duration + elapsed)
            );
            await syncSceneSourceVideoForExport(
              dynamicOutgoing.media.video,
              dynamicOutgoing.scene,
              outgoingElapsed,
              controller.signal
            );
          }
          syncProjectTimelinePlayback(
            (preparedMedia.layers || []).filter((layer) => layer.timelineClip),
            elapsedAll + elapsed,
            true,
            false
          );
          if (preparedMedia.sourceAudioGainNode && audioContext) {
            const sourceAudioTrack = {
              volume: scene.sourceAudioGain,
              fadeIn: scene.sourceAudioFadeIn || 0,
              fadeOut: scene.sourceAudioFadeOut || 0,
              volumeKeyframes: scene.sourceAudioVolumeKeyframes || []
            };
            preparedMedia.sourceAudioGainNode.gain.setTargetAtTime(
              audioTrackTools.gainAt(sourceAudioTrack, elapsed, scene.duration) *
                (soloTimelineAudio ? 0 : 1),
              audioContext.currentTime,
              0.025
            );
          }
          if (musicDuckingGain && audioContext) {
            const analysers = [
              preparedMedia.sourceAudioAnalyser && {
                analyser: preparedMedia.sourceAudioAnalyser,
                gain: preparedMedia.sourceAudioGainNode
              },
              ...(preparedMedia.layers || [])
                .filter((layer) => layer.audioAnalyser && (layer.video || layer.audio))
                .map((layer) => ({ analyser: layer.audioAnalyser, gain: layer.audioGain }))
            ].filter(Boolean);
            const duckingSettings = audioMixer.normalizeAudioSettings(project.audioSettings);
            const levels = analysers.map((item) =>
              readAudioRms(item.analyser, duckingSettings.duckingMode) * Math.max(0, item.gain?.gain.value ?? 1));
            const rms = levels.length
              ? Math.sqrt(levels.reduce((sum, level) => sum + level * level, 0) / levels.length)
              : 0;
            musicDuckingGain.gain.setTargetAtTime(
              audioTrackTools.rmsDuckFactor(rms, duckingSettings.ducking),
              audioContext.currentTime,
              0.08
            );
          }
          drawScene(
            ctx, scene, canvas.width, canvas.height, elapsed, preparedMedia,
            transitionSurface, previousSceneFrame, dynamicOutgoing
          );
          if (dynamicOutgoing && elapsed >= transitions.normalizeTransition(scene.transition).duration) {
            releasePreparedScene(dynamicOutgoing.media);
            dynamicOutgoing = null;
          }
          const frameFinishedAt = performance.now();
          if (previousFrameAt !== null) {
            renderedFrameIntervals++;
            renderedFrameSpanMs += frameFinishedAt - previousFrameAt;
          }
          previousFrameAt = frameFinishedAt;
          const overall = elapsedAll + elapsed;
          if (musicGainNode && audioContext && musicSettingsForExport) {
            const keyframeGain = audioMixer.keyframeGainAt(
              musicSettingsForExport.volumeKeyframes,
              overall
            );
            musicGainNode.gain.setTargetAtTime(
              musicSettingsForExport.musicGain * musicSettingsForExport.loudnessGain *
                keyframeGain * (soloTimelineAudio ? 0 : 1),
              audioContext.currentTime,
              0.025
            );
          }
          elements.progress.style.width = `${Math.min(100, overall / totalDuration() * 100)}%`;
          elements.currentTime.textContent = formatTime(overall);
          const nextDeadline = timelineScheduler.advanceFrameDeadline(frameDeadline, frameFinishedAt, frameInterval);
          frameDeadline = nextDeadline.deadline;
          missedFrameDeadlines += nextDeadline.missed;
          if (frameFinishedAt >= nextPerformanceUpdate) {
            const measuredFps = exportQuality.estimateRenderFps(renderedFrameIntervals, renderedFrameSpanMs);
            const shortfall = exportQuality.isBelowTargetFps(measuredFps, fps);
            elements.exportHint.textContent = `Đang dựng ${ratio[0]}×${ratio[1]} · vẽ khoảng ${measuredFps.toFixed(0)}/${fps} FPS${shortfall ? ` · đã trễ ${missedFrameDeadlines} mốc khung hình` : ''}.`;
            nextPerformanceUpdate = frameFinishedAt + 1000;
          }
        }
        const nextScene = project.scenes[sceneIndex + 1];
        if (nextScene && transitions.normalizeTransition(nextScene.transition).type === 'cross-dissolve') {
          syncProjectTimelinePlayback(
            (preparedMedia.layers || []).filter((layer) => layer.timelineClip),
            elapsedAll + Number(scene.duration),
            true,
            false
          );
          drawScene(ctx, scene, canvas.width, canvas.height, scene.duration, preparedMedia, transitionSurface);
          previousSceneFrame = copyCanvasFrame(canvas, previousSceneFrame);
        } else {
          previousSceneFrame = null;
        }
        const holdForDissolve = nextScene &&
          transitions.normalizeTransition(nextScene.transition).type === 'cross-dissolve';
        if (holdForDissolve) {
          if (preparedMedia.video) {
            const dissolveDuration = transitions.normalizeTransition(nextScene.transition).duration;
            const outgoingElapsed = Math.max(0, Number(scene.duration) - dissolveDuration);
            const sourceTime = timelineScheduler.sceneSourceTimeAt(
              scene, outgoingElapsed, preparedMedia.video.duration
            );
            await seekVideoToTime(preparedMedia.video, sourceTime, controller.signal);
            await withAbort(preparedMedia.video.play(), controller.signal);
          }
          dynamicOutgoing = { scene, media: preparedMedia };
        } else {
          releasePreparedScene(preparedMedia);
        }
        preparedMedia = null;
        elapsedAll += scene.duration;
      }
      if (recorder.state !== 'inactive') recorder.stop();
      await waitForRecorderStop(recorderStopped, 5000);
      await recorderCompletion;
      if (recordingLimitError) throw recordingLimitError;
      if (controller.signal.aborted) {
        setStatus('Đã hủy xuất video.');
        elements.exportHint.textContent = 'Quá trình xuất đã được hủy; không tạo tệp.';
        return;
      }
      let blob = new Blob(chunks, { type: mimeType });
      chunks.length = 0;
      if (!blob.size) {
        const trackState = canvasVideoTrack
          ? `${canvasVideoTrack.readyState}${canvasVideoTrack.muted ? ', muted' : ''}, ${canvasVideoTrack.getSettings().frameRate || 'unknown'} FPS`
          : 'missing';
        throw new Error(
          `Tệp video được tạo nhưng không có dữ liệu (${dataAvailableEvents} lần nhận dữ liệu, ${nonEmptyDataAvailableEvents} khối không rỗng, track ${trackState}).`
        );
      }
      let extension = 'webm';
      let encodedMetadata = null;
      if (outputFormat === 'mp4') {
        if (blob.size > intermediateLimitMiB * 1024 * 1024) {
          throw new Error(`Tệp dựng trung gian vượt quá ${intermediateLimitMiB} MB cho máy có ~${deviceMemoryGiB || 'không xác định'} GB RAM; hãy xuất ở 720p hoặc giảm thời lượng để tránh thiếu bộ nhớ khi chuyển MP4.`);
        }
        elements.exportHint.textContent = 'Đang tải FFmpeg và chuyển mã MP4 cục bộ…';
        setStatus('Đang chuyển mã H.264 trên thiết bị. Media không được tải lên máy chủ.');
        const conversion = mp4Export.convertWebmToMp4(blob, {
          ...mp4Options,
          width: ratio[0],
          height: ratio[1],
          signal: controller.signal,
          onProgress: ({ stage, progress }) => {
            if (controller.signal.aborted) return;
            const percent = Number.isFinite(progress) ? ` ${Math.round(progress * 100)}%` : '';
            const message = stage.startsWith('loading')
              ? `Đang tải FFmpeg cục bộ${percent}…`
              : stage === 'encoding' ? `Đang mã hóa H.264${percent}…` : 'Đang chuẩn bị chuyển mã MP4…';
            elements.exportHint.textContent = message;
            setStatus(message);
          }
        });
        blob = null;
        const mp4Result = await conversion;
        blob = mp4Result.blob;
        encodedMetadata = mp4Result.metadata;
        extension = 'mp4';
      }
      downloadUrl = URL.createObjectURL(blob);
      elements.exportHint.textContent = extension === 'mp4'
        ? 'Đang kiểm tra toàn luồng MP4, khung cuối và metadata…'
        : 'Đang phát và kiểm tra toàn bộ WebM tới cuối…';
      setStatus('Đang kiểm tra tính toàn vẹn của tệp video đã xuất…');
      const { duration: outputDuration } = await inspectRecordedVideo(
        downloadUrl,
        controller.signal,
        extension === 'mp4',
        totalDuration()
      );
      if (controller.signal.aborted && !recorderFailure) {
        URL.revokeObjectURL(downloadUrl);
        downloadUrl = '';
        const cancellationMessage = exportCancellationMessage || 'Đã hủy xuất video.';
        setStatus(cancellationMessage, exportCancellationIsError);
        elements.exportHint.textContent = `${cancellationMessage} Không tạo tệp.`;
        return;
      }
      const link = document.createElement('a');
      link.href = downloadUrl; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}.${extension}`;
      document.body.append(link); link.click(); link.remove();
      const handedOffUrl = downloadUrl;
      setTimeout(() => URL.revokeObjectURL(handedOffUrl), 60_000);
      downloadUrl = '';
      const warningText = warnings.length ? ` Cần lưu ý: ${warnings.join(' ')}` : '';
      const measuredFps = exportQuality.estimateRenderFps(renderedFrameIntervals, renderedFrameSpanMs);
      const recordedDuration = recorderStoppedAt > recorderStartedAt
        ? (recorderStoppedAt - recorderStartedAt) / 1000
        : 0;
      const bitrateDuration = recordedDuration || totalDuration();
      const averageBitrate = exportQuality.estimateAverageBitrate(blob.size, bitrateDuration);
      const estimatedBytes = exportQuality.estimateOutputBytes(bitrate, totalDuration());
      const fpsShortfall = exportQuality.isBelowTargetFps(measuredFps, fps);
      const encodedFormat = extension === 'mp4' ? 'MP4' : 'WebM';
      const encodedFpsSummary = encodedMetadata
        ? ` FPS mã hóa ${encodedFormat} theo metadata: ${encodedMetadata.fps.toFixed(2)}.`
        : ` FPS mã hóa ${encodedFormat} chưa được đo trực tiếp.`;
      const fpsSummary = ` FPS mục tiêu ${fps}; tốc độ vẽ Canvas ước tính ${measuredFps.toFixed(1)} FPS;${encodedFpsSummary}`;
      const bitrateMethod = outputDuration
        ? 'đo theo thời lượng tệp đã xác thực'
        : recordedDuration ? 'đo theo thời gian ghi' : 'ước tính theo thời lượng timeline';
      const recorderBitrateSummary = recorderVideoBitrate
        ? `MediaRecorder WebM trung gian báo bitrate video ${(recorderVideoBitrate / 1_000_000).toFixed(1)} Mbps`
        : 'MediaRecorder không cung cấp bitrate video';
      const bitrateSummary = outputFormat === 'mp4'
        ? ` MP4 ${mp4Options.mode === 'quality'
          ? `dùng CRF ${mp4Options.crf} (${mp4Options.preset})`
          : `dùng ${mp4Options.rateControl.toUpperCase()} mục tiêu ${(bitrate / 1_000_000).toFixed(1)} Mbps (${mp4Options.preset})`}; metadata báo H.264 ${encodedMetadata.width}×${encodedMetadata.height}, ${encodedMetadata.pixelFormat}${encodedMetadata.audioCodec ? `, âm thanh ${encodedMetadata.audioCodec.toUpperCase()}` : ', không có audio stream'}. Bitrate trung bình toàn tệp ${bitrateMethod}: ${(averageBitrate / 1_000_000).toFixed(1)} Mbps; ${recorderBitrateSummary}.`
        : ` Bitrate trung bình toàn tệp ${bitrateMethod}: ${(averageBitrate / 1_000_000).toFixed(1)} Mbps; ${recorderBitrateSummary} (mục tiêu ${(bitrate / 1_000_000).toFixed(1)} Mbps). Kích thước ước tính cho phần video ${(estimatedBytes / 1_000_000).toFixed(1)} MB.`;
      const bitrateWarning = recorderVideoBitrate > 0 && recorderVideoBitrate < bitrate * 0.8
        ? ' Trình duyệt cấu hình bitrate WebM trung gian thấp hơn đáng kể so với mức đã chọn.'
        : '';
      const fpsWarning = fpsShortfall
        ? ` Thiết bị không duy trì được tốc độ đã chọn; đã trễ ${missedFrameDeadlines} mốc khung hình. Cân nhắc giảm FPS hoặc độ phân giải.`
        : '';
      setStatus(`Đã xuất ${link.download} (${(blob.size / 1_000_000).toFixed(1)} MB) dưới dạng ${extension.toUpperCase()}.${bitrateSummary}${fpsSummary}${bitrateWarning}${fpsWarning}${warningText}`, warnings.length > 0 || fpsShortfall || Boolean(bitrateWarning));
      elements.exportHint.textContent = `Hoàn tất: ${(blob.size / 1_000_000).toFixed(1)} MB; bitrate trung bình toàn tệp ${(averageBitrate / 1_000_000).toFixed(1)} Mbps; mục tiêu ${fps} FPS, vẽ Canvas ${measuredFps.toFixed(1)} FPS${encodedMetadata ? `, mã hóa ${encodedMetadata.fps.toFixed(2)} FPS` : '; FPS mã hóa chưa đo trực tiếp'}.`;
      elements.progress.style.width = '100%'; elements.currentTime.textContent = formatTime(totalDuration());
    } catch (error) {
      const wasCancelled = controller.signal.aborted && !recorderFailure && !recordingLimitError;
      if (!controller.signal.aborted) controller.abort();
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
      if (recordingLimitError) error = recordingLimitError;
      if (wasCancelled) {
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
      if (prefetchedScenePromise) {
        const outcome = await prefetchedScenePromise;
        if (outcome.prepared) releasePreparedScene(outcome.prepared.media);
      }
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
      if (dynamicOutgoing) releasePreparedScene(dynamicOutgoing.media);
      if (audioContext) await audioContext.close().catch(() => {});
      stream.getTracks().forEach((track) => track.stop());
      activeSceneId = originalId; renderAll();
      exportBusy = false; elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">↧</span> Xuất video'; });
      startPreviewRenderLoop();
      elements.back.disabled = false;
      elements.format.disabled = false;
      elements.cancelExport.hidden = true;
      elements.cancelExport.disabled = false;
      elements.exportFormat.disabled = false;
      elements.exportResolution.disabled = false;
      elements.exportFps.disabled = false;
      elements.exportBitrate.disabled = false;
      elements.exportMp4Mode.disabled = false;
      elements.exportRateControl.disabled = false;
      elements.exportCrf.disabled = false;
      elements.exportPreset.disabled = false;
      [elements.transition, elements.videoTrimStart, elements.videoTrimEnd, elements.clipSpeed, elements.musicVolume, elements.videoVolume,
        elements.mediaPositionX, elements.mediaPositionY, elements.mediaScale].forEach((input) => { input.disabled = false; });
      elements.mediaCropControls.querySelectorAll('input, select, button').forEach((input) => { input.disabled = false; });
      elements.mediaLayerInput.disabled = false;
      elements.mediaLayerList.querySelectorAll('input, select, button').forEach((input) => { input.disabled = false; });
      elements.audioMixerSettings.querySelectorAll('input, select, button').forEach((input) => { input.disabled = false; });
      elements.sourceAudioAutomation.querySelectorAll('input, select, button').forEach((input) => { input.disabled = false; });
      elements.beatMarkerList.querySelectorAll('input, button').forEach((input) => { input.disabled = false; });
      elements.timelineScroll.querySelectorAll('button, input').forEach((input) => { input.disabled = false; });
      updateAudioToolControls();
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

  function setWaveformStatus(message) {
    elements.waveformStatus.textContent = message;
  }

  function clearAudioWaveform() {
    waveformGeneration++;
    waveformAbortController?.abort();
    waveformAbortController = null;
    audioPeaks = [];
    audioDuration = 0;
    elements.waveformPanel.hidden = true;
    elements.waveformCanvas.width = 1;
    elements.waveformDuration.textContent = '--:--';
    elements.waveformCanvas.setAttribute('aria-valuenow', '0');
    setWaveformStatus('Đang chờ phân tích âm thanh.');
  }

  function drawAudioWaveform() {
    const canvas = elements.waveformCanvas;
    if (!canvas || !audioPeaks.length) return;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(pixelRatio, pixelRatio);
    context.clearRect(0, 0, width, height);
    context.fillStyle = 'rgba(255,255,255,.07)';
    context.fillRect(0, 0, width, height);
    const progress = audioDuration > 0 && previewAudio
      ? Math.min(1, Math.max(0, previewAudio.currentTime / audioDuration))
      : 0;
    const slot = width / audioPeaks.length;
    const center = height / 2;
    for (let index = 0; index < audioPeaks.length; index++) {
      const barHeight = Math.max(2, audioPeaks[index] * (height * 0.82));
      context.fillStyle = index / audioPeaks.length <= progress ? '#8de4c2' : 'rgba(173,190,205,.62)';
      context.fillRect(index * slot, center - barHeight / 2, Math.max(1, slot * 0.58), barHeight);
    }
    canvas.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  }

  function reportWaveformError(error, generation) {
    if (generation !== waveformGeneration) return;
    setWaveformStatus(`Không thể tạo dạng sóng. ${error.message || 'Hãy thử tải lại tệp âm thanh.'}`);
  }

  async function generateAudioWaveform() {
    if (!audioUrl) {
      clearAudioWaveform();
      return;
    }
    waveformAbortController?.abort();
    const controller = new AbortController();
    waveformAbortController = controller;
    const generation = ++waveformGeneration;
    elements.waveformPanel.hidden = false;
    if (audioPeaks.length) {
      drawAudioWaveform();
      return;
    }
    setWaveformStatus('Đang phân tích âm thanh trên thiết bị…');
    const duration = audioDuration || previewAudio?.duration || 0;
    if (Number.isFinite(duration) && duration > 0) elements.waveformDuration.textContent = formatTime(duration);
    if (audioFile?.size > MAX_WAVEFORM_SOURCE_BYTES) {
      setWaveformStatus('Tệp quá lớn để phân tích dạng sóng trong trình duyệt.');
      return;
    }
    if (Number.isFinite(duration) && duration > 0 &&
      duration * 48000 * 2 * Float32Array.BYTES_PER_ELEMENT > MAX_WAVEFORM_DECODE_BYTES) {
      setWaveformStatus('Tệp quá dài để giải mã an toàn cho dạng sóng; vẫn có thể nghe và xuất bình thường.');
      return;
    }
    let decodeContext;
    try {
      let bytes;
      if (audioFile) {
        bytes = await audioFile.arrayBuffer();
      } else {
        const response = await fetch(audioUrl, { signal: controller.signal, credentials: 'omit' });
        if (!response.ok) throw new Error(`Tải âm thanh thất bại (HTTP ${response.status}).`);
        bytes = await response.arrayBuffer();
        if (bytes.byteLength > MAX_WAVEFORM_SOURCE_BYTES) {
          setWaveformStatus('Tệp quá lớn để phân tích dạng sóng trong trình duyệt.');
          return;
        }
      }
      if (generation !== waveformGeneration) return;
      if (bytes.byteLength > MAX_WAVEFORM_SOURCE_BYTES) {
        setWaveformStatus('Tệp quá lớn để phân tích dạng sóng trong trình duyệt.');
        return;
      }
      if (typeof AudioContext === 'undefined') throw new Error('Trình duyệt không hỗ trợ giải mã âm thanh.');
      decodeContext = new AudioContext();
      const decoded = await decodeContext.decodeAudioData(bytes);
      if (generation !== waveformGeneration) return;
      if (decoded.duration * decoded.sampleRate * decoded.numberOfChannels * Float32Array.BYTES_PER_ELEMENT > MAX_WAVEFORM_DECODE_BYTES) {
        setWaveformStatus('Tệp quá dài để giải mã an toàn cho dạng sóng; vẫn có thể nghe và xuất bình thường.');
        return;
      }
      const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
      audioPeaks = audioWaveform.buildPeaks(channels);
      audioDuration = decoded.duration;
      elements.waveformDuration.textContent = formatTime(audioDuration);
      setWaveformStatus('Dạng sóng đã sẵn sàng. Bấm vào sóng âm hoặc dùng phím mũi tên để tua.');
      drawAudioWaveform();
    } catch (error) {
      if (generation === waveformGeneration && error.name !== 'AbortError') {
        reportWaveformError(error, generation);
      }
    } finally {
      if (decodeContext && decodeContext.state !== 'closed') {
        try {
          await decodeContext.close();
        } catch (error) {
          if (generation === waveformGeneration) reportWaveformError(error, generation);
        }
      }
      if (generation === waveformGeneration) waveformAbortController = null;
    }
  }

  function createPreviewAudio(url, duration = 0) {
    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'metadata';
    if (Number.isFinite(duration) && duration > 0) audioDuration = duration;
    audio.addEventListener('loadedmetadata', () => {
      if (previewAudio !== audio) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) audioDuration = audio.duration;
      generateAudioWaveform();
    });
    audio.addEventListener('timeupdate', () => {
      if (previewAudio === audio) drawAudioWaveform();
    });
    audio.addEventListener('error', () => {
      if (previewAudio === audio) setWaveformStatus('Không thể tải metadata âm thanh để tạo dạng sóng.');
    });
    return audio;
  }

  function seekAudioWaveform(event) {
    if (!previewAudio || !audioDuration) return;
    const bounds = elements.waveformCanvas.getBoundingClientRect();
    if (!bounds.width) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    previewAudio.currentTime = ratio * audioDuration;
    drawAudioWaveform();
  }

  async function toggleAudioPreview() {
    const enabled = elements.soundToggle.getAttribute('aria-pressed') !== 'true';
    const video = elements.mediaLayer.querySelector('.local-preview-video');
    const hasVideoInProject = project?.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName)) ||
      project?.scenes.some((scene) => (scene.mediaLayers || []).some((layer) =>
        ['audio', 'video'].includes(layer.type) && layerMediaUrls.has(layer.id) && !layer.mediaMissing)) ||
      (project?.timelineClips || []).some((clip) =>
        ['audio', 'video'].includes(clip.type) && layerMediaUrls.has(clip.id) && !clip.mediaMissing);
    if (!enabled) {
      previewAudioEnabled = false;
      previewAudio?.pause();
      if (previewAudio) previewAudio.currentTime = project?.audioSettings?.musicStart || 0;
      disconnectActivePreviewVideo();
      disconnectPreviewLayerAudio();
      previewLayerElements.forEach((element) => {
        if (element instanceof HTMLMediaElement) element.muted = true;
      });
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
      for (const layer of activeScene()?.mediaLayers || []) {
        const element = previewLayerElements.get(layer.id);
        if (!(element instanceof HTMLMediaElement) || !['audio', 'video'].includes(layer.type)) continue;
        if (!connectPreviewLayerAudio(element, layer)) throw new Error(`Không thể kết nối lớp "${layer.fileName}".`);
        const sceneStart = timelineStartForScene(activeScene().id);
        const sceneDuration = activeScene().duration;
        const absoluteElapsed = sceneStart + previewElapsed;
        if (syncTimelineMediaLayer(element, layer, sceneStart, sceneDuration, absoluteElapsed, false)) {
          await element.play();
        }
      }
      renderPreviewFrame();
      elements.soundToggle.setAttribute('aria-pressed', 'true');
      setStatus('Đang nghe thử bản phối gồm nhạc nền và tất cả lớp âm thanh.');
    } catch (error) {
      previewAudioEnabled = false;
      previewAudio?.pause();
      disconnectActivePreviewVideo();
      disconnectPreviewLayerAudio();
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
    subtitleAbortController?.abort();
    if (!file) {
      subtitleAbortController?.abort();
      const previousLocalAudioKey = localAudioKey || 'audio';
      clearAudioWaveform();
      disconnectPreviewMusic();
      previewAudio?.pause();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      audioFile = null;
      audioPendingUpload = false;
      localAudioSaved = false;
      localAudioKey = '';
      audioUrl = '';
      if (project) {
        project.beatMarkers = [];
        project.beatGrid = [];
        project.beatBpm = 0;
        project.beatDownbeat = 0;
        project.beatConfidence = 0;
      }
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
      updateAudioToolControls();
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
      const dimensions = await inspectMediaFile(file, 'audio');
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
      if (project) {
        project.beatMarkers = [];
        project.beatGrid = [];
        project.beatBpm = 0;
        project.beatDownbeat = 0;
        project.beatConfidence = 0;
      }
      clearAudioWaveform();
      previewAudio = createPreviewAudio(audioUrl, dimensions.duration);
      generateAudioWaveform();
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
      if (project) project.audioSizeBytes = file.size;
      updateAudioToolControls();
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
      updateAudioToolControls();
    }
  }

  elements.inspectorTitle = $('#inspector-title');
  const inspectorTabs = Array.from(document.querySelectorAll('[data-inspector-tab]'));
  const inspectorPanels = Array.from(document.querySelectorAll('[data-inspector-panel]'));
  function activateInspectorTab(tab, focus = false) {
    const activeTab = typeof tab === 'string'
      ? inspectorTabs.find((item) => item.dataset.inspectorTab === tab)
      : tab;
    if (!activeTab) return;
    inspectorTabs.forEach((item) => {
      const active = item === activeTab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    inspectorPanels.forEach((panel) => {
      panel.hidden = panel.dataset.inspectorPanel !== activeTab.dataset.inspectorTab;
    });
    if (focus) activeTab.focus();
  }
  const inspectorTabList = $('.inspector-tabs');
  inspectorTabList.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-inspector-tab]');
    if (tab) activateInspectorTab(tab);
  });
  inspectorTabList.addEventListener('keydown', (event) => {
    const currentTab = event.target.closest('[data-inspector-tab]');
    if (!currentTab) return;
    const currentIndex = inspectorTabs.indexOf(currentTab);
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % inspectorTabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + inspectorTabs.length) % inspectorTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = inspectorTabs.length - 1;
    else return;
    event.preventDefault();
    activateInspectorTab(inspectorTabs[nextIndex], true);
  });
  elements.templateGrid.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') event.target.closest('[data-template]')?.click();
  });
  elements.back.addEventListener('click', goBack);
  elements.birthdayNav.addEventListener('click', showBirthdayDirectory);
  elements.birthdayBack.addEventListener('click', hideBirthdayDirectory);
  elements.birthdayRecipientSelect.addEventListener('change', () => {
    const isCustom = elements.birthdayRecipientSelect.value === 'custom';
    elements.birthdayCustomField.hidden = !isCustom;
    if (isCustom) elements.birthdayRecipientCustom.focus();
  });
  elements.birthdayTemplateSelect.addEventListener('change', updateBirthdayTemplateFields);
  elements.birthdayImageUrl.addEventListener('input', () => {
    birthdayImageLoadToken += 1;
    birthdayImagePending = false;
    birthdayUploadedImage = '';
    birthdayImageId = '';
    elements.birthdayImageFile.value = '';
    setBirthdayImageStatus(elements.birthdayImageUrl.value.trim()
      ? 'Sẽ dùng ảnh từ liên kết đã dán.'
      : 'Ảnh minh họa mặc định sẽ dùng nếu để trống.');
    elements.birthdayImageUrl.removeAttribute('aria-invalid');
  });
  elements.birthdayImageFile.addEventListener('change', async () => {
    const file = elements.birthdayImageFile.files?.[0];
    const requestToken = ++birthdayImageLoadToken;
    birthdayUploadedImage = '';
    birthdayImageId = '';
    if (!file) {
      birthdayImagePending = false;
      setBirthdayImageStatus(elements.birthdayImageUrl.value.trim()
        ? 'Sẽ dùng ảnh từ liên kết đã dán.'
        : 'Ảnh minh họa mặc định sẽ dùng nếu để trống.');
      return;
    }
    birthdayImagePending = true;
    setBirthdayImageStatus('Đang tối ưu ảnh để gửi kèm liên kết…');
    try {
      const dataUrl = await compressBirthdayImage(file);
      if (requestToken !== birthdayImageLoadToken) return;
      birthdayUploadedImage = dataUrl;
      birthdayImagePending = false;
      setBirthdayImageStatus('Ảnh đã tối ưu. Link dùng ảnh trên cùng trình duyệt và địa chỉ trang này; nơi thiếu dữ liệu sẽ dùng ảnh mặc định.');
    } catch (error) {
      if (requestToken !== birthdayImageLoadToken) return;
      birthdayImagePending = false;
      setBirthdayImageStatus(error instanceof Error ? error.message : 'Không thể tối ưu ảnh.', true);
    }
  });
  elements.birthdayBaseUrl.addEventListener('input', () => {
    elements.birthdayBaseUrl.removeAttribute('aria-invalid');
    updateBirthdayBaseNotice();
  });
  elements.birthdayBuilderForm.addEventListener('submit', createBirthdayShareLink);
  elements.birthdayGeneratedCopy.addEventListener('click', () => {
    copyBirthdayLink(
      elements.birthdayGeneratedUrl.href,
      elements.birthdayGeneratedCopy,
      elements.birthdayBuilderStatus
    );
  });
  updateBirthdayBaseNotice();
  updateBirthdayTemplateFields();
  readBirthdayLinks();
  elements.birthdayDeleteAll.addEventListener('click', () => {
    try {
      localStorage.setItem(BIRTHDAY_LINKS_KEY, '[]');
      renderBirthdayLinks();
      elements.birthdayFeedback.classList.remove('is-error');
      elements.birthdayFeedback.textContent = 'Đã xóa tất cả link đã tạo. Mẫu mặc định vẫn được giữ.';
    } catch (error) {
      elements.birthdayFeedback.classList.add('is-error');
      elements.birthdayFeedback.textContent =
        `Không thể xóa các link đã tạo: ${error instanceof Error ? error.message : 'Lỗi lưu trữ trên thiết bị.'}`;
    }
  });
  elements.birthdayGrid.addEventListener('click', (event) => {
    const deleteButton = event.target.closest('[data-birthday-delete]');
    if (deleteButton) {
      const url = deleteButton.dataset.birthdayDelete;
      try {
        const entries = readBirthdayLinks().filter((item) => item.url !== url);
        localStorage.setItem(BIRTHDAY_LINKS_KEY, JSON.stringify(entries));
        renderBirthdayLinks();
        elements.birthdayFeedback.classList.remove('is-error');
        elements.birthdayFeedback.textContent = 'Đã xóa liên kết sinh nhật.';
      } catch {
        elements.birthdayFeedback.classList.add('is-error');
        elements.birthdayFeedback.textContent = 'Không thể xóa liên kết sinh nhật.';
      }
      return;
    }
    const button = event.target.closest('[data-birthday-url]');
    if (button) copyBirthdayLink(button.dataset.birthdayUrl, button);
  });
  window.setInterval(() => {
    const labels = elements.birthdayGrid.querySelectorAll('[data-birthday-expiry]');
    let expired = false;
    labels.forEach((label) => {
      const expiresAt = Number(label.dataset.birthdayExpiry);
      if (expiresAt <= Date.now()) expired = true;
      else label.textContent = formatBirthdayRemaining(expiresAt);
    });
    if (expired) renderBirthdayLinks();
  }, 30000);
  window.addEventListener('storage', (event) => {
    if (event.key === BIRTHDAY_LINKS_KEY) renderBirthdayLinks();
  });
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
  elements.timelineTrack.addEventListener('click', (event) => {
    const button = event.target.closest('[data-timeline-select]');
    if (!button || exportBusy) return;
    stopPlayback();
    const selectedScene = project.scenes.find((scene) => scene.id === button.dataset.timelineSelect);
    previewTransitionPreviousFrame = previewBackgroundForScene(selectedScene);
    activeSceneId = button.dataset.timelineSelect;
    renderAll();
  });
  elements.timelineScroll.addEventListener('click', (event) => {
    const projectClip = event.target.closest('[data-timeline-project-clip]');
    if (projectClip && !exportBusy) {
      selectedTimelineClipId = projectClip.dataset.timelineProjectClip;
      renderProjectTimelineControls();
      elements.projectTimelineList.querySelector(`[data-project-track-clip="${CSS.escape(selectedTimelineClipId)}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const button = event.target.closest('[data-timeline-layer-select]');
    if (!button || exportBusy) return;
    const scene = project.scenes.find((item) => item.id === button.dataset.timelineScene);
    if (!scene) return;
    stopPlayback();
    previewTransitionPreviousFrame = previewBackgroundForScene(scene);
    activeSceneId = scene.id;
    renderAll();
    activateInspectorTab(button.dataset.timelineInspectorTab);
  });
  elements.timelineTrack.addEventListener('input', (event) => {
    const input = event.target.closest('[data-timeline-duration]');
    if (input) updateTimelineDuration(input.dataset.timelineDuration, input.value);
  });
  elements.timelineTrack.addEventListener('dragstart', (event) => {
    const clip = event.target.closest('[data-timeline-scene]');
    if (!clip || event.target.matches('input')) {
      event.preventDefault();
      return;
    }
    draggedTimelineSceneId = clip.dataset.timelineScene;
    clip.classList.add('dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', draggedTimelineSceneId);
    }
  });
  elements.timelineTrack.addEventListener('dragover', (event) => {
    const clip = event.target.closest('[data-timeline-scene]');
    if (!clip || !draggedTimelineSceneId) return;
    event.preventDefault();
    elements.timelineTrack.querySelectorAll('.drag-over').forEach((item) => item.classList.remove('drag-over'));
    if (clip.dataset.timelineScene !== draggedTimelineSceneId) clip.classList.add('drag-over');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  });
  elements.timelineTrack.addEventListener('drop', (event) => {
    if (!draggedTimelineSceneId) return;
    const clip = event.target.closest('[data-timeline-scene]');
    event.preventDefault();
    let targetId = clip?.dataset.timelineScene || null;
    if (clip && targetId !== draggedTimelineSceneId) {
      const bounds = clip.getBoundingClientRect();
      const targetIndex = project.scenes.findIndex((scene) => scene.id === targetId);
      if (event.clientX > bounds.left + bounds.width / 2) {
        targetId = project.scenes[targetIndex + 1]?.id || null;
      }
    }
    reorderScene(
      event.dataTransfer?.getData('text/plain') || draggedTimelineSceneId,
      targetId
    );
    draggedTimelineSceneId = '';
  });
  elements.timelineTrack.addEventListener('dragend', () => {
    draggedTimelineSceneId = '';
    elements.timelineTrack.querySelectorAll('.dragging, .drag-over').forEach((item) => item.classList.remove('dragging', 'drag-over'));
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
  elements.clipSpeed.addEventListener('change', updateClipSpeed);
  elements.mediaPositionX.addEventListener('input', () => updateMediaCrop('mediaPositionX'));
  elements.mediaPositionY.addEventListener('input', () => updateMediaCrop('mediaPositionY'));
  elements.mediaScale.addEventListener('input', () => updateMediaCrop('mediaScale'));
  elements.imageMotion.addEventListener('change', () => updateSceneEffect(elements.imageMotion));
  elements.beatMotionEffect.addEventListener('change', () => updateSceneEffect(elements.beatMotionEffect));
  elements.colorFilter.addEventListener('change', () => updateSceneEffect(elements.colorFilter));
  elements.mediaBrightness.addEventListener('input', () => updateSceneEffect(elements.mediaBrightness));
  [
    elements.colorTemperature, elements.colorTint, elements.colorExposure,
    elements.colorContrast, elements.colorHighlights, elements.colorShadows
  ].forEach((input) => input.addEventListener('input', () => updateSceneEffect(input)));
  elements.resetKeyframes.addEventListener('click', resetSceneKeyframes);
  elements.keyframeAdd.addEventListener('click', addSceneKeyframe);
  elements.keyframeList.addEventListener('input', updateSceneKeyframe);
  elements.keyframeList.addEventListener('change', (event) => {
    if (event.target.dataset.keyframeField === 'position') {
      const scene = activeScene();
      if (scene) renderSceneEffectsControls(scene, Boolean(mediaUrls.get(scene.id) && !scene.mediaMissing), /\.(png|jpe?g|webp|gif)$/i.test(scene.fileName || ''));
    }
  });
  elements.keyframeList.addEventListener('click', updateSceneKeyframe);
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
  elements.musicDuckingMode.addEventListener('change', () => updateAudioSetting('duckingMode'));
  elements.normalizeMusic.addEventListener('click', normalizeMusicLoudness);
  elements.musicKeyframeAdd.addEventListener('click', editAudioTrackKeyframe);
  elements.musicKeyframeList.addEventListener('change', updateAudioTrackControl);
  elements.musicKeyframeList.addEventListener('click', editAudioTrackKeyframe);
  elements.musicStart.addEventListener('change', () => updateAudioSetting('musicStart'));
  elements.musicEnd.addEventListener('change', () => updateAudioSetting('musicEnd'));
  elements.mediaInput.addEventListener('change', () => setSceneMedia(elements.mediaInput.files?.[0]));
  elements.mediaLayerInput.addEventListener('change', () => addMediaLayers(elements.mediaLayerInput.files));
  elements.projectTimelineInput.addEventListener('change', () => addProjectTimelineClips(elements.projectTimelineInput.files));
  elements.addVisualTimelineTrack.addEventListener('click', () => addProjectTimelineTrack('visual'));
  elements.addAudioTimelineTrack.addEventListener('click', () => addProjectTimelineTrack('audio'));
  elements.projectTimelineList.addEventListener('change', updateProjectTimelineClip);
  elements.projectTimelineList.addEventListener('change', updateProjectTimelineTrack);
  elements.projectTimelineList.addEventListener('change', updateAudioTrackControl);
  elements.projectTimelineList.addEventListener('click', editAudioTrackKeyframe);
  elements.sourceAudioAutomation.addEventListener('change', updateAudioTrackControl);
  elements.sourceAudioAutomation.addEventListener('click', editAudioTrackKeyframe);
  elements.projectTimelineList.addEventListener('click', (event) => {
    if (toggleProjectTimelineTrack(event)) return;
    if (toggleProjectTimelineClip(event)) return;
    const removeTrackButton = event.target.closest('[data-project-track-delete]');
    if (removeTrackButton) {
      removeProjectTimelineTrack(removeTrackButton.dataset.projectTrackDelete);
      return;
    }
    const removeButton = event.target.closest('[data-project-track-remove]');
    if (removeButton) {
      removeProjectTimelineClip(removeButton.dataset.projectTrackRemove);
      return;
    }
    const clip = event.target.closest('[data-project-track-clip]');
    if (!clip) return;
    selectedTimelineClipId = clip.dataset.projectTrackClip;
    elements.projectTimelineList.querySelectorAll('.is-selected').forEach((item) => item.classList.remove('is-selected'));
    clip.classList.add('is-selected');
  });
  elements.mediaLayerList.addEventListener('input', updateMediaLayerControl);
  elements.mediaLayerList.addEventListener('change', updateMediaLayerControl);
  elements.mediaLayerList.addEventListener('change', updateAudioTrackControl);
  elements.mediaLayerList.addEventListener('click', editAudioTrackKeyframe);
  elements.mediaLayerList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-layer-remove]');
    if (button) removeMediaLayer(button.dataset.layerRemove);
  });
  elements.removeMedia.addEventListener('click', removeSceneMedia);
  elements.audioInput.addEventListener('change', () => handleAudio(elements.audioInput.files?.[0]));
  elements.clearAudio.addEventListener('click', () => { elements.audioInput.value = ''; handleAudio(null); });
  elements.waveformCanvas.addEventListener('click', seekAudioWaveform);
  elements.waveformCanvas.addEventListener('keydown', (event) => {
    if (!previewAudio || !audioDuration) return;
    let target = previewAudio.currentTime;
    if (event.key === 'ArrowLeft') target -= event.shiftKey ? 5 : 1;
    else if (event.key === 'ArrowRight') target += event.shiftKey ? 5 : 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = audioDuration;
    else return;
    event.preventDefault();
    previewAudio.currentTime = Math.min(audioDuration, Math.max(0, target));
    drawAudioWaveform();
  });
  elements.soundToggle.addEventListener('click', toggleAudioPreview);
  elements.autoSubtitles.addEventListener('click', generateSubtitles);
  elements.addSubtitle.addEventListener('click', addSubtitleCue);
  elements.clearSubtitles.addEventListener('click', () => {
    if (!project || exportBusy || !project.subtitles.length) return;
    recordUndo();
    project.subtitles = [];
    renderSubtitleControls();
    renderPreviewFrame();
    saveProject();
  });
  elements.subtitleList.addEventListener('input', updateSubtitleCue);
  elements.subtitleList.addEventListener('change', updateSubtitleCue);
  elements.subtitleList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-subtitle-remove]');
    if (button) removeSubtitleCue(button.dataset.subtitleRemove);
  });
  elements.detectBeats.addEventListener('click', analyzeAudioBeats);
  elements.addBeatMarker.addEventListener('click', addBeatMarkerAtPlayhead);
  elements.beatMarkerList.addEventListener('change', updateBeatMarker);
  elements.beatMarkerList.addEventListener('click', removeBeatMarker);
  elements.syncToBeats.addEventListener('click', syncSceneDurationsToBeats);
  elements.publishCommunityTemplate.addEventListener('click', publishCommunityTemplate);
  elements.format.addEventListener('change', setFormat);
  elements.exportResolution.addEventListener('change', () => {
    updateOutputQualityWarning();
    updateExportEstimate();
  });
  elements.exportFormat.addEventListener('change', () => {
    updateMp4Controls();
    updateExportEstimate();
  });
  elements.exportMp4Mode.addEventListener('change', updateMp4Controls);
  elements.exportFps.addEventListener('change', updateExportEstimate);
  elements.exportBitrate.addEventListener('change', updateExportEstimate);
  elements.play.addEventListener('click', playTimeline);
  elements.exportButtons.forEach((button) => button.addEventListener('click', () => exportVideo()));
  elements.cancelExport.addEventListener('click', () => cancelExport());
  window.addEventListener('resize', () => {
    updatePreviewRenderVariables();
    drawAudioWaveform();
  });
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
  renderBirthdayLinks();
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
