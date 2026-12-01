(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const elements = {
    library: $('#library'), editor: $('#editor'), templateGrid: $('#template-grid'),
    back: $('#back-to-library'), editorTitle: $('#editor-title'), sceneList: $('#scene-list'),
    sceneCount: $('#scene-count'), addScene: $('#add-scene'), deleteScene: $('#delete-scene'),
    undo: $('#undo-action'), redo: $('#redo-action'), duplicateScene: $('#duplicate-scene'),
    title: $('#scene-title'), caption: $('#scene-caption'), duration: $('#scene-duration'),
    durationOutput: $('#duration-output'), durationTotal: $('#duration-total'),
    previewFrame: $('#preview-frame'), previewArt: $('#preview-art'), mediaLayer: $('#media-layer'),
    previewTitle: $('#preview-title'), previewCaption: $('#preview-caption'),
    previewKicker: $('#preview-kicker'), previewLabel: $('#preview-scene-label'),
    previewCounter: $('#preview-counter'), format: $('#format-select'),
    mediaInput: $('#media-input'), mediaStatus: $('#media-status'), removeMedia: $('#remove-media'),
    audioInput: $('#audio-input'), audioName: $('#audio-name'), clearAudio: $('#clear-audio'),
    soundToggle: $('#sound-toggle'), play: $('#play-button'), progress: $('#preview-progress'),
    currentTime: $('#current-time'), totalTime: $('#total-time'), exportButtons: [$('#export-top'), $('#export-main')],
    exportHint: $('#export-hint'), status: $('#status-message'), saveLabel: $('#save-label'), editState: $('#edit-state'),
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
  let audioUrl = '';
  let previewAudio = null;
  const PROJECT_KEY = 'kuon-video-project-v1';
  let cloudClient = null;
  let currentUser = null;
  let cloudProjectId = null;
  let cloudSaveTimer = 0;
  let mediaUrls = new Map();
  let playing = false;
  let playStarted = 0;
  let raf = 0;
  let sceneTimer = 0;
  let exportBusy = false;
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
  const MAX_MEDIA_PIXELS = 50_000_000;
  const MAX_PREPARED_IMAGE_EDGE = 1280;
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
  const setStatus = (message, error = false) => {
    elements.status.textContent = message;
    elements.status.classList.toggle('error', error);
  };
  const toggleExport = (enabled) => elements.exportButtons.forEach((button) => { button.disabled = !enabled || exportBusy; });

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
    renderAll();
    pruneMediaUrls();
    updateHistoryButtons();
  }

  function undoEdit() {
    if (!undoStack.length || !project) return;
    redoStack.push(captureEditorState());
    historyGroup = null;
    restoreEditorState(undoStack.pop());
    elements.editState.textContent = 'Đã hoàn tác';
    setStatus('Đã hoàn tác thay đổi gần nhất.');
  }

  function redoEdit() {
    if (!redoStack.length || !project) return;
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

  async function uploadProjectMedia(projectId) {
    if (!cloudClient || !currentUser) return;
    for (const scene of project.scenes) {
      if (!scene.pendingFile) continue;
      const extension = scene.pendingFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
      const path = `${currentUser.id}/${projectId}/${scene.id}.${extension}`;
      const { error } = await cloudClient.storage.from('project-media').upload(path, scene.pendingFile, { upsert: true, contentType: scene.pendingFile.type });
      if (error) throw error;
      scene.mediaPath = path;
      delete scene.pendingFile;
    }
    if (audioFile) {
      const extension = audioFile.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'audio';
      const path = `${currentUser.id}/${projectId}/audio.${extension}`;
      const { error } = await cloudClient.storage.from('project-media').upload(path, audioFile, { upsert: true, contentType: audioFile.type });
      if (error) throw error;
      project.audioPath = path;
    }
  }

  async function saveCloudProject(isAuto = false) {
    if (!project) return;
    if (!currentUser || !cloudClient) {
      if (!isAuto) window.location.assign('account.html');
      return;
    }
    elements.saveCloud.disabled = true;
    setStatus(isAuto ? 'Đang tự động lưu dự án lên tài khoản…' : 'Đang lưu dự án lên tài khoản…');
    try {
      cloudProjectId ||= crypto.randomUUID();
      await uploadProjectMedia(cloudProjectId);
      const scenes = project.scenes.map(({ id, kicker, title, caption, duration, fileName, mediaPath }) => ({
        id, kicker, title, caption, duration, fileName: fileName || '', mediaPath: mediaPath || ''
      }));
      const record = {
        id: cloudProjectId,
        user_id: currentUser.id,
        name: project.name,
        template_id: project.templateId,
        template_snapshot: templateSnapshot(project.templateSnapshot),
        format: project.format,
        scenes,
        audio_path: project.audioPath || null
      };
      const { error } = await cloudClient.from('projects').upsert(record);
      let snapshotSaved = true;
      if (error && /template_snapshot|schema cache/i.test(error.message || '')) {
        const compatibleRecord = { ...record };
        delete compatibleRecord.template_snapshot;
        const retry = await cloudClient.from('projects').upsert(compatibleRecord);
        if (retry.error) throw retry.error;
        snapshotSaved = false;
      } else if (error) throw error;
      elements.saveLabel.textContent = 'Đã lưu dự án trực tuyến';
      elements.saveCloud.textContent = 'Đã lưu';
      setStatus(snapshotSaved ? 'Dự án đã được lưu trên tài khoản.' : 'Dự án đã lưu. Chạy supabase/projects.sql để lưu kèm khuôn.');
      await loadCloudProjects();
      setTimeout(() => { elements.saveCloud.textContent = 'Lưu dự án'; }, 1200);
    } catch (error) {
      console.error(error);
      setStatus(`Không lưu được dự án trực tuyến. ${error.message || 'Hãy thử lại.'}`, true);
    } finally {
      elements.saveCloud.disabled = false;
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
      elements.projectList.innerHTML = '<span class="project-empty">Chưa thể tải dự án. Hãy chạy supabase/projects.sql.</span>';
      return;
    }
    if (!data?.length) {
      elements.projectList.innerHTML = '<span class="project-empty">Chưa có dự án trực tuyến.</span>';
      return;
    }
    elements.projectList.innerHTML = data.map((item) => {
      const date = new Date(item.updated_at);
      const updated = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('vi-VN');
      return `<button class="project-item" type="button" data-project="${escapeHtml(item.id)}"><strong>${escapeHtml(item.name)}</strong><small>Cập nhật ${updated}</small></button>`;
    }).join('');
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
      scenes: Array.isArray(data.scenes) ? data.scenes : []
    };
    if (!openTemplate(saved.templateId, saved, saved.templateSnapshot)) return;
    project.name = data.name;
    project.audioPath = data.audio_path || '';
    for (const scene of project.scenes) {
      const savedScene = saved.scenes.find((item) => item.id === scene.id);
      if (savedScene?.mediaPath) {
        scene.mediaPath = savedScene.mediaPath;
        const { data: signed } = await cloudClient.storage.from('project-media').createSignedUrl(savedScene.mediaPath, 3600);
        if (signed?.signedUrl) {
          scene.fileName = savedScene.fileName || savedScene.mediaPath.split('/').pop();
          mediaUrls.set(scene.id, signed.signedUrl);
        }
      }
    }
    if (data.audio_path) {
      const { data: signed } = await cloudClient.storage.from('project-media').createSignedUrl(data.audio_path, 3600);
      if (signed?.signedUrl) {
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
    const metadata = { templateId: project.templateId, name: project.name, templateSnapshot: templateSnapshot(project.templateSnapshot), format: project.format, scenes: project.scenes.map(({ id, kicker, title, caption, duration, fileName }) => ({ id, kicker, title, caption, duration, fileName })) };
    try {
      localStorage.setItem(PROJECT_KEY, JSON.stringify(metadata));
      elements.saveLabel.textContent = 'Đã lưu nội dung trên thiết bị';
      elements.editState.textContent = 'Đã lưu';
    } catch {
      elements.saveLabel.textContent = 'Không lưu được nội dung';
      elements.editState.textContent = 'Chưa lưu';
    }
    if (currentUser && cloudClient) {
      clearTimeout(cloudSaveTimer);
      cloudSaveTimer = setTimeout(() => saveCloudProject(true), 900);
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
    releaseMediaUrls();
    const ratioLabel = String(template.tag || '').match(/(?:9:16|1:1|16:9)/)?.[0];
    const templateFormat = ratioLabel === '1:1' ? 'square' : ratioLabel === '16:9' ? 'landscape' : id === 'memory' ? 'square' : 'portrait';
    project = { templateId: id, name: saved?.name || template.name, category: template.category, templateSnapshot: templateSnapshot(template), format: saved?.format || templateFormat, scenes: template.scenes.map(([kicker, title, caption, duration], index) => {
      const prior = saved?.scenes?.[index];
      return { id: prior?.id || uid(), kicker: prior?.kicker ?? kicker, title: prior?.title ?? title, caption: prior?.caption ?? caption, duration: Number(prior?.duration || duration), fileName: prior?.fileName || '', mediaPath: prior?.mediaPath || '', mediaMissing: Boolean(prior?.fileName) };
    }) };
    elements.editor.dataset.category = template.category || 'studio';
    if (saved?.scenes?.length > template.scenes.length) saved.scenes.slice(template.scenes.length, 12).forEach((scene) => project.scenes.push({ ...scene, kicker: 'A MOMENT TO KEEP', mediaMissing: Boolean(scene.fileName) }));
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
    stopPlayback();
    releaseMediaUrls();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = '';
    audioFile = null;
    previewAudio?.pause();
    previewAudio = null;
    project = null;
    elements.editor.classList.add('is-hidden');
    elements.library.classList.remove('is-hidden');
    elements.mediaInput.value = '';
    elements.audioInput.value = '';
    elements.audioName.textContent = 'Thêm tệp âm thanh';
    elements.soundToggle.setAttribute('aria-pressed', 'false');
    elements.library.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderAll() {
    if (!project) return;
    renderScenes();
    renderActiveScene();
    elements.format.value = project.format;
    elements.previewFrame.classList.remove('ratio-portrait', 'ratio-square', 'ratio-landscape');
    elements.previewFrame.classList.add(`ratio-${project.format}`);
    const total = totalDuration();
    elements.durationTotal.textContent = formatTime(total);
    elements.totalTime.textContent = formatTime(total);
    elements.sceneCount.textContent = String(project.scenes.length);
    saveProject();
    elements.previewCounter.textContent = `${String(project.scenes.findIndex((scene) => scene.id === activeSceneId) + 1).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`;
    updateHistoryButtons();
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
      if (!button) return;
      activeSceneId = button.dataset.scene;
      renderAll();
    };
    updateHistoryButtons();
  }

  function renderActiveScene() {
    const scene = activeScene();
    if (!scene) return;
    const index = project.scenes.indexOf(scene);
    elements.title.value = scene.title;
    elements.caption.value = scene.caption;
    elements.duration.value = scene.duration;
    elements.durationOutput.textContent = `${scene.duration} giây`;
    elements.inspectorTitle.textContent = `Cảnh ${String(index + 1).padStart(2, '0')}`;
    elements.previewLabel.textContent = `CẢNH ${String(index + 1).padStart(2, '0')} · XEM TRƯỚC`;
    elements.previewKicker.textContent = scene.kicker;
    elements.previewTitle.textContent = scene.title;
    elements.previewCaption.textContent = scene.caption;
    elements.previewArt.classList.toggle('game-intro-beat', project.category === 'game' && index === 0);
    elements.previewArt.classList.toggle('game-combat-beat', project.category === 'game' && index === 2);
    elements.previewCounter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`;
    const url = mediaUrls.get(scene.id);
    elements.mediaLayer.replaceChildren();
    elements.mediaLayer.classList.remove('visible');
    if (url && scene.fileName) {
      if (/\.(png|jpe?g|webp|gif)$/i.test(scene.fileName)) {
        elements.mediaLayer.style.backgroundImage = `url("${url}")`;
        elements.mediaLayer.classList.add('visible');
      } else {
        elements.mediaLayer.style.backgroundImage = 'none';
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.autoplay = true;
        video.className = 'local-preview-video';
        elements.mediaLayer.append(video);
        elements.mediaLayer.classList.add('visible');
        video.play().catch(() => {});
      }
      elements.mediaStatus.textContent = `Đang dùng: ${scene.fileName}`;
      elements.removeMedia.classList.remove('is-hidden');
    } else {
      elements.mediaLayer.style.backgroundImage = '';
      elements.mediaStatus.textContent = 'Đang dùng hình minh họa của khuôn.';
      elements.removeMedia.classList.add('is-hidden');
      if (scene.mediaMissing) elements.mediaStatus.textContent = `Cần chọn lại: ${scene.fileName}`;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function addScene() {
    if (!project || project.scenes.length >= 12) return;
    stopPlayback();
    const index = project.scenes.length + 1;
    const scene = { id: uid(), kicker: 'A MOMENT TO KEEP', title: `Khoảnh khắc\n${String(index).padStart(2, '0')}`, caption: 'Thêm lời nhắn của bạn tại đây.', duration: 3, fileName: '' };
    recordUndo();
    project.scenes.push(scene);
    activeSceneId = scene.id;
    renderAll();
    setStatus('Đã thêm cảnh mới.');
  }

  function duplicateScene() {
    if (!project || project.scenes.length >= 12) return;
    const index = project.scenes.findIndex((scene) => scene.id === activeSceneId);
    if (index < 0) return;
    recordUndo();
    const source = project.scenes[index];
    const duplicate = { ...source, id: uid() };
    project.scenes.splice(index + 1, 0, duplicate);
    const mediaUrl = mediaUrls.get(source.id);
    if (mediaUrl) mediaUrls.set(duplicate.id, mediaUrl);
    activeSceneId = duplicate.id;
    renderAll();
    setStatus('Đã nhân bản cảnh cùng nội dung và media.');
  }

  function reorderScene(sourceId, targetId) {
    const from = project?.scenes.findIndex((scene) => scene.id === sourceId) ?? -1;
    if (from < 0 || sourceId === targetId) return;
    const targetIndex = targetId ? project.scenes.findIndex((scene) => scene.id === targetId) : project.scenes.length;
    if (targetId && targetIndex < 0) return;
    if ((!targetId && from === project.scenes.length - 1) || targetIndex === from + 1) return;
    recordUndo();
    const [scene] = project.scenes.splice(from, 1);
    const to = targetId ? project.scenes.findIndex((item) => item.id === targetId) : project.scenes.length;
    project.scenes.splice(to, 0, scene);
    activeSceneId = scene.id;
    renderAll();
    setStatus('Đã sắp xếp lại thứ tự cảnh.');
  }

  function moveSceneBy(id, direction) {
    const index = project?.scenes.findIndex((scene) => scene.id === id) ?? -1;
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= project.scenes.length) return;
    recordUndo();
    const [scene] = project.scenes.splice(index, 1);
    project.scenes.splice(destination, 0, scene);
    activeSceneId = id;
    renderAll();
    setStatus('Đã sắp xếp lại thứ tự cảnh.');
  }

  function deleteScene() {
    if (!project || project.scenes.length <= 1) return;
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
    const scene = activeScene();
    if (!file || !scene || !project) return;
    const projectAtSelection = project;
    const kind = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name) ? 'image' : 'video';
    elements.mediaInput.disabled = true;
    setStatus('Đang kiểm tra định dạng và metadata của media…');
    try {
      await inspectMediaFile(file, kind);
      if (project !== projectAtSelection || !project.scenes.includes(scene)) return;
      recordUndo();
      mediaUrls.delete(scene.id);
      const mediaUrl = URL.createObjectURL(file);
      ownedMediaUrls.add(mediaUrl);
      mediaUrls.set(scene.id, mediaUrl);
      scene.fileName = file.name;
      scene.pendingFile = file;
      scene.mediaMissing = false;
      stopPlayback();
      renderAll();
      pruneMediaUrls();
      setStatus('Media đã được xác thực và nạp cục bộ trên thiết bị.');
    } catch (error) {
      setStatus(error.message || 'Không thể đọc tệp media này.', true);
    } finally {
      elements.mediaInput.disabled = false;
      elements.mediaInput.value = '';
    }
  }

  function removeSceneMedia() {
    const scene = activeScene();
    if (!scene) return;
    recordUndo();
    mediaUrls.delete(scene.id);
    scene.fileName = '';
    scene.mediaPath = '';
    delete scene.pendingFile;
    scene.mediaMissing = false;
    renderAll();
    pruneMediaUrls();
    setStatus('Đã bỏ media; cảnh dùng lại hình minh họa của khuôn.');
  }

  function releaseMediaUrls() {
    ownedMediaUrls.forEach((url) => URL.revokeObjectURL(url));
    ownedMediaUrls.clear();
    mediaUrls = new Map();
    undoStack.length = 0;
    redoStack.length = 0;
    historyGroup = null;
    updateHistoryButtons();
  }

  function setFormat() {
    if (!project) return;
    recordUndo();
    project.format = elements.format.value;
    renderAll();
  }

  function updateField(field) {
    const scene = activeScene();
    if (!scene) return;
    recordUndo(`field:${field}`);
    if (field === 'title') scene.title = elements.title.value;
    if (field === 'caption') scene.caption = elements.caption.value;
    if (field === 'duration') scene.duration = Number(elements.duration.value);
    renderAll();
  }

  function stopPlayback() {
    playing = false;
    clearTimeout(sceneTimer);
    cancelAnimationFrame(raf);
    elements.play.textContent = '▶';
    elements.play.setAttribute('aria-label', 'Phát xem trước');
    elements.progress.style.width = '0%';
    elements.currentTime.textContent = '00:00';
  }

  function playTimeline() {
    if (!project) return;
    if (playing) { stopPlayback(); return; }
    playing = true;
    elements.play.textContent = 'Ⅱ';
    elements.play.setAttribute('aria-label', 'Tạm dừng xem trước');
    playStarted = performance.now();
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
      if (nextIndex >= 0 && project.scenes[nextIndex].id !== activeSceneId) { activeSceneId = project.scenes[nextIndex].id; renderAll(); }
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

  function drawCover(ctx, image, width, height, alpha = 1) {
    const iw = image.videoWidth || image.naturalWidth || image.width, ih = image.videoHeight || image.naturalHeight || image.height;
    if (!iw || !ih) return;
    const scale = Math.max(width / iw, height / ih);
    const sw = width / scale, sh = height / scale;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, width, height); ctx.restore();
  }

  async function drawScene(ctx, scene, width, height, elapsed, prepared = null, fade = 1) {
    const template = project.templateSnapshot || templates.find((item) => item.id === project.templateId);
    const game = template?.category === 'game';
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
    if (source) { try { drawCover(ctx, source, width, height, .66); } catch { /* use the generated scene background */ } }

    const pulse = 1 + Math.sin(elapsed * (game ? 4.2 : 1.5)) * (game ? .035 : .018);
    ctx.save(); ctx.translate(width / 2, height * .37); ctx.scale(pulse, pulse);
    ctx.beginPath(); ctx.arc(0, 0, width * .2, 0, Math.PI * 2);
    const orb = ctx.createRadialGradient(-width * .06, -width * .07, width * .01, 0, 0, width * .21);
    orb.addColorStop(0, game ? '#d9fcff' : '#ffe8cf'); orb.addColorStop(.42, game ? '#37c3ff' : project.templateId === 'travel' ? '#f2b88e' : '#f394a0'); orb.addColorStop(1, game ? 'rgba(89,74,255,0)' : 'rgba(198,133,184,0)');
    ctx.fillStyle = orb; ctx.shadowColor = game ? '#20bfff' : '#f49bb0'; ctx.shadowBlur = game ? 54 : 35; ctx.fill();
    if (game) {
      ctx.strokeStyle = 'rgba(80,224,255,.82)'; ctx.lineWidth = Math.max(2, width * .004); ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.ellipse(0, 0, width * (.26 + Math.sin(elapsed * 3) * .015), width * .11, elapsed * .16, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(10,8,16,.6)'; ctx.shadowBlur = 16;
    ctx.fillStyle = game ? '#83eeff' : '#ffd9c9'; ctx.font = `600 ${Math.round(width * .027)}px Arial, sans-serif`;
    if (game) { ctx.shadowColor = '#26beff'; ctx.shadowBlur = 18; }
    ctx.fillText(scene.kicker.toUpperCase(), width / 2, height * .6);
    ctx.fillStyle = game ? '#f0fbff' : '#fff7f4'; ctx.font = `bold ${Math.round(width * (game ? .072 : .078))}px Arial, sans-serif`;
    if (game) { ctx.shadowColor = '#337aff'; ctx.shadowBlur = 25; }
    const lines = scene.title.split('\n').slice(0, 3); let y = height * .68;
    for (const line of lines) { ctx.fillText(line, width / 2, y, width * .82); y += width * .09; }
    ctx.fillStyle = game ? '#bad9ff' : '#e8dce8'; ctx.font = `${Math.round(width * .031)}px Arial, sans-serif`;
    wrapText(ctx, scene.caption, width / 2, Math.min(height * .85, y + width * .02), width * .78, width * .045, 2);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `${Math.round(width * .023)}px Arial, sans-serif`;
    const index = project.scenes.indexOf(scene) + 1;
    ctx.fillText(`${String(index).padStart(2, '0')} / ${String(project.scenes.length).padStart(2, '0')}`, width - width * .08, height - height * .045);
    if (fade < 1) { ctx.fillStyle = game ? `rgba(184,244,255,${(1 - fade) * .72})` : `rgba(16,14,24,${1 - fade})`; ctx.fillRect(0, 0, width, height); }
  }

  function wrapText(ctx, text, centerX, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(/\s+/); let line = ''; let lines = [];
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    lines = lines.slice(0, maxLines);
    lines.forEach((value, index) => ctx.fillText(value, centerX, y + index * lineHeight, maxWidth));
  }

  async function prepareSceneMedia(scene, index, audioContext, audioDestination) {
    const url = mediaUrls.get(scene.id);
    if (!url || scene.mediaMissing) return { media: null, warnings: [] };
    let video = null;
    try {
      if (/\.(mp4|webm|mov)$/i.test(scene.fileName)) {
        video = document.createElement('video');
        video.preload = 'metadata';
        video.playsInline = true;
        video.loop = true;
        video.muted = true;
        video.src = url;
        await new Promise((resolve, reject) => {
          const finish = (callback, value) => {
            clearTimeout(timer);
            video.onloadedmetadata = null;
            video.onerror = null;
            callback(value);
          };
          const timer = setTimeout(() => finish(reject, new Error('Thời gian chờ metadata video đã hết.')), 20_000);
          video.onloadedmetadata = () => finish(resolve);
          video.onerror = () => finish(reject, new Error('Không giải mã được video.'));
          video.load();
        });
        if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) {
          throw new Error('Video thiếu metadata hợp lệ.');
        }
        const warnings = [];
        if (audioContext && audioDestination) {
          try {
            const audioSource = audioContext.createMediaElementSource(video);
            const gain = audioContext.createGain();
            gain.gain.value = 0.8;
            audioSource.connect(gain).connect(audioDestination);
            video.muted = false;
          } catch (error) {
            video.muted = true;
            warnings.push(`Cảnh ${index + 1}: không thể trộn âm thanh gốc (${error.message}).`);
          }
        }
        return { media: { video }, warnings };
      }

      const image = new Image();
      image.decoding = 'async';
      await new Promise((resolve, reject) => {
        const finish = (callback, value) => {
          clearTimeout(timer);
          image.onload = null;
          image.onerror = null;
          callback(value);
        };
        const timer = setTimeout(() => finish(reject, new Error('Thời gian chờ tải ảnh đã hết.')), 20_000);
        image.onload = () => finish(resolve);
        image.onerror = () => finish(reject, new Error('Không giải mã được ảnh.'));
        image.src = url;
      });
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > MAX_MEDIA_PIXELS) {
        throw new Error('Ảnh thiếu kích thước hợp lệ hoặc quá lớn.');
      }
      const scale = Math.min(1, MAX_PREPARED_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
      const bitmap = document.createElement('canvas');
      bitmap.width = Math.max(1, Math.round(image.naturalWidth * scale));
      bitmap.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const bitmapContext = bitmap.getContext('2d');
      if (!bitmapContext) throw new Error('Không tạo được vùng xử lý ảnh.');
      bitmapContext.drawImage(image, 0, 0, bitmap.width, bitmap.height);
      image.src = '';
      return { media: { image: bitmap }, warnings: [] };
    } catch (error) {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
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

  async function exportVideo() {
    if (!project || exportBusy) return;
    const mimeType = supportedMimeType();
    if (!mimeType) { setStatus('Trình duyệt này chưa hỗ trợ xuất WebM bằng MediaRecorder. Hãy thử Chrome hoặc Edge mới.', true); return; }
    const canvas = document.createElement('canvas');
    const ratio = project.format === 'landscape' ? [1280, 720] : project.format === 'square' ? [900, 900] : [720, 1280];
    canvas.width = ratio[0]; canvas.height = ratio[1];
    const ctx = canvas.getContext('2d');
    if (!ctx) { setStatus('Không khởi tạo được vùng dựng video trên trình duyệt này.', true); return; }
    const stream = canvas.captureStream(30);
    let audioContext = null, audioDestination = null, audioElement = null, preparedMedia = null, recorder = null;
    const warnings = [];
    const hasSourceVideo = project.scenes.some((scene) =>
      mediaUrls.has(scene.id) && !scene.mediaMissing && /\.(mp4|webm|mov)$/i.test(scene.fileName));
    exportBusy = true; toggleExport(true);
    elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">◌</span> Đang xuất…'; });
    elements.exportHint.textContent = `Đang dựng ${formatTime(totalDuration())} video trong trình duyệt. Đừng đóng trang.`;
    setStatus('Đang dựng các cảnh và mã hóa tệp WebM…');
    const originalId = activeSceneId;
    try {
      if (audioFile || hasSourceVideo) {
        if (typeof AudioContext === 'undefined') {
          throw new Error('Trình duyệt này không hỗ trợ trộn âm thanh. Hãy thử Chrome hoặc Edge mới.');
        }
        audioContext = new AudioContext();
        audioDestination = audioContext.createMediaStreamDestination();
        audioDestination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
        if (audioFile) {
          audioElement = new Audio(audioUrl);
          audioElement.loop = true;
          const source = audioContext.createMediaElementSource(audioElement);
          source.connect(audioDestination);
          source.connect(audioContext.destination);
        }
        await audioContext.resume();
        if (audioElement) await audioElement.play();
      }
      const chunks = [];
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 });
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      const completed = new Promise((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Lỗi trong khi mã hóa video.'));
        recorder.onstop = resolve;
      });
      recorder.start(250);
      let elapsedAll = 0;
      for (let sceneIndex = 0; sceneIndex < project.scenes.length; sceneIndex++) {
        const scene = project.scenes[sceneIndex];
        const prepared = await prepareSceneMedia(scene, sceneIndex, audioContext, audioDestination);
        preparedMedia = prepared.media;
        warnings.push(...prepared.warnings);
        const media = preparedMedia;
        const sceneVideo = media?.video;
        if (sceneVideo) {
          sceneVideo.currentTime = 0;
          try {
            await sceneVideo.play();
          } catch (error) {
            warnings.push(`Cảnh ${sceneIndex + 1}: không thể phát video (${error.message}).`);
            releasePreparedScene(preparedMedia);
            preparedMedia = null;
          }
        }
        const sceneStart = performance.now();
        while (performance.now() - sceneStart < scene.duration * 1000) {
          const elapsed = (performance.now() - sceneStart) / 1000;
          const fade = Math.min(1, elapsed / .35, (scene.duration - elapsed) / .35);
          await drawScene(ctx, scene, canvas.width, canvas.height, elapsed, preparedMedia, Math.max(0, fade));
          const overall = elapsedAll + elapsed;
          elements.progress.style.width = `${Math.min(100, overall / totalDuration() * 100)}%`;
          elements.currentTime.textContent = formatTime(overall);
          await new Promise((resolve) => setTimeout(resolve, 1000 / 30));
        }
        releasePreparedScene(preparedMedia);
        preparedMedia = null;
        elapsedAll += scene.duration;
      }
      if (recorder.state !== 'inactive') recorder.stop();
      await completed;
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) throw new Error('Tệp video được tạo nhưng không có dữ liệu.');
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl; link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}.webm`;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
      const warningText = warnings.length ? ` Cần lưu ý: ${warnings.join(' ')}` : '';
      setStatus(`Đã xuất ${link.download} (${(blob.size / 1024 / 1024).toFixed(1)} MB) dưới dạng WebM.${warningText}`, warnings.length > 0);
      elements.exportHint.textContent = 'Hoàn tất. Tệp WebM đã được tải xuống thiết bị của bạn.';
      elements.progress.style.width = '100%'; elements.currentTime.textContent = formatTime(totalDuration());
    } catch (error) {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      setStatus(error.message || 'Không xuất được video. Hãy thử giảm thời lượng hoặc tệp nguồn.', true);
    } finally {
      if (audioElement) { audioElement.pause(); audioElement.src = ''; }
      if (audioContext) await audioContext.close().catch(() => {});
      stream.getTracks().forEach((track) => track.stop());
      releasePreparedScene(preparedMedia);
      activeSceneId = originalId; renderAll();
      exportBusy = false; elements.exportButtons.forEach((button) => { button.innerHTML = '<span aria-hidden="true">↧</span> Xuất video'; });
      toggleExport(true);
    }
  }

  async function handleAudio(file) {
    if (!file) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      previewAudio?.pause();
      audioFile = null;
      audioUrl = '';
      previewAudio = null;
      elements.audioName.textContent = 'Thêm tệp âm thanh';
      elements.soundToggle.setAttribute('aria-pressed', 'false');
      if (project) { project.audioPath = ''; saveProject(); }
      setStatus('Đã gỡ nhạc nền.');
      return;
    }
    const projectAtSelection = project;
    elements.audioInput.disabled = true;
    setStatus('Đang kiểm tra định dạng và metadata của âm thanh…');
    try {
      await inspectMediaFile(file, 'audio');
      if (project !== projectAtSelection) return;
      const nextUrl = URL.createObjectURL(file);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      previewAudio?.pause();
      audioFile = file;
      audioUrl = nextUrl;
      previewAudio = new Audio(audioUrl);
      previewAudio.loop = true;
      previewAudio.preload = 'metadata';
      elements.audioName.textContent = audioFile.name;
      elements.soundToggle.setAttribute('aria-pressed', 'false');
      if (project) { project.audioPath = ''; saveProject(); }
      setStatus('Âm thanh đã được xác thực; bản nhạc sẽ được trộn khi xuất WebM.');
    } catch (error) {
      setStatus(error.message || 'Không thể đọc tệp âm thanh này.', true);
    } finally {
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
  elements.mediaInput.addEventListener('change', () => setSceneMedia(elements.mediaInput.files?.[0]));
  elements.removeMedia.addEventListener('click', removeSceneMedia);
  elements.audioInput.addEventListener('change', () => handleAudio(elements.audioInput.files?.[0]));
  elements.clearAudio.addEventListener('click', () => { elements.audioInput.value = ''; handleAudio(null); });
  elements.soundToggle.addEventListener('click', () => {
    if (audioFile && previewAudio) {
      const enabled = elements.soundToggle.getAttribute('aria-pressed') !== 'true';
      elements.soundToggle.setAttribute('aria-pressed', String(enabled));
      if (enabled) previewAudio.play().then(() => setStatus('Đang phát thử nhạc nền.')).catch(() => setStatus('Không phát được tệp nhạc này.', true));
      else { previewAudio.pause(); previewAudio.currentTime = 0; setStatus('Đã tắt nghe thử nhạc nền.'); }
      return;
    }
    elements.audioInput.click();
  });
  elements.format.addEventListener('change', setFormat);
  elements.play.addEventListener('click', playTimeline);
  elements.exportButtons.forEach((button) => button.addEventListener('click', exportVideo));
  elements.saveCloud.addEventListener('click', () => saveCloudProject(false));
  elements.projectList.addEventListener('click', (event) => {
    const item = event.target.closest('[data-project]');
    if (item) openCloudProject(item.dataset.project);
  });
  const mediaStyle = document.createElement('style');
  mediaStyle.textContent = '.local-preview-video{display:block;width:100%;height:100%;object-fit:cover;opacity:.78}';
  document.head.append(mediaStyle);
  renderTemplateCards();
  try {
    const saved = JSON.parse(localStorage.getItem(PROJECT_KEY) || 'null');
    if (saved?.templateId) openTemplate(saved.templateId, saved, saved.templateSnapshot);
  } catch { localStorage.removeItem(PROJECT_KEY); }
  loadPublishedTemplates().catch((error) => {
    console.warn('Không tải được dữ liệu Supabase.', error.message);
    setStatus('Không kết nối được dịch vụ trực tuyến. Đang dùng dữ liệu trên thiết bị.');
  });
})();
