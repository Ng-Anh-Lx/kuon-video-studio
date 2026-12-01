(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const gate = $('#admin-gate');
  const dashboard = $('#admin-dashboard');
  const intro = $('#admin-intro');
  const gateNotice = $('#admin-notice');
  const dashboardNotice = $('#dashboard-notice');
  const returnLink = $('#admin-return');
  const templateList = $('#template-list');
  const templateStatus = $('#template-status');
  const templateForm = $('#template-form');
  const sceneList = $('#scene-editor-list');
  const userList = $('#user-list');
  const usersStatus = $('#users-status');
  const signOutButton = $('#admin-signout');
  const mfaPanel = $('#admin-mfa-panel');
  const mfaDescription = $('#admin-mfa-description');
  const mfaEnrollment = $('#admin-mfa-enrollment');
  const mfaQr = $('#admin-mfa-qr');
  const mfaSecret = $('#admin-mfa-secret');
  const mfaFactorField = $('#admin-mfa-factor-field');
  const mfaFactorSelect = $('#admin-mfa-factor');
  const mfaForm = $('#admin-mfa-form');
  const mfaCode = $('#admin-mfa-code');
  const mfaSubmit = $('#admin-mfa-submit');
  const mfaAction = $('#admin-mfa-action');
  const mfaSignOut = $('#admin-mfa-signout');
  const mfaStatus = $('#admin-mfa-status');
  const config = window.VIDEO_STUDIO_SUPABASE;
  const hasConfig = Boolean(
    config?.url &&
    /^https:\/\//i.test(config.url) &&
    config.publishableKey &&
    !/YOUR_|PLACEHOLDER/i.test(`${config.url} ${config.publishableKey}`)
  );

  let client = null;
  let currentUser = null;
  let templates = [];
  let users = [];
  let sceneDrafts = [];
  let editorBusy = false;
  let templateBaseline = '';
  let mfaMode = '';
  let mfaFactors = [];
  let pendingMfaFactorId = '';

  function make(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== '') node.textContent = text;
    return node;
  }

  function setNotice(node, message, state = 'info') {
    node.textContent = message;
    node.dataset.state = state;
    node.hidden = !message;
  }

  function authErrorMessage(error) {
    if (error?.code === '42501') return 'Supabase đã từ chối thao tác. Hãy kiểm tra role admin, TOTP/AAL2 và chạy supabase/admin-features.sql.';
    if (error?.name === 'TypeError') return 'Không kết nối được Supabase. Hãy kiểm tra mạng và cấu hình dự án.';
    return error?.message || 'Có lỗi xảy ra. Hãy thử lại.';
  }

  function deny(message, state = 'error') {
    hideMfaPrompt();
    intro.hidden = false;
    intro.textContent = 'Không thể mở khu vực quản trị.';
    setNotice(gateNotice, message, state);
    returnLink.classList.remove('is-hidden');
    dashboard.classList.add('is-hidden');
    signOutButton.disabled = true;
  }

  function hideMfaPrompt() {
    mfaPanel.hidden = true;
    mfaEnrollment.hidden = true;
    mfaQr.removeAttribute('src');
    mfaSecret.textContent = '';
    mfaCode.value = '';
    mfaMode = '';
    mfaFactors = [];
    pendingMfaFactorId = '';
  }

  function showMfaPrompt(mode, description, factors = []) {
    mfaMode = mode;
    mfaFactors = factors;
    intro.hidden = true;
    gateNotice.hidden = true;
    returnLink.classList.add('is-hidden');
    mfaPanel.hidden = false;
    mfaDescription.textContent = description;
    mfaEnrollment.hidden = mode !== 'enroll';
    mfaForm.hidden = mode !== 'challenge' && mode !== 'enroll';
    mfaAction.hidden = mode !== 'setup' && mode !== 'pending';
    mfaFactorField.hidden = mode !== 'challenge' || factors.length < 2;
    mfaCode.value = '';
    mfaStatus.hidden = true;
    mfaAction.disabled = false;
    mfaSubmit.disabled = false;
    mfaCode.disabled = false;
    mfaSubmit.textContent = mode === 'enroll' ? 'Kích hoạt TOTP' : 'Xác minh';
    mfaAction.textContent = mode === 'pending' ? 'Xóa thiết lập dở dang' : 'Thiết lập TOTP';

    if (mode !== 'enroll') {
      mfaQr.removeAttribute('src');
      mfaSecret.textContent = '';
    }

    mfaFactorSelect.replaceChildren();
    factors.forEach((factor, index) => {
      const option = document.createElement('option');
      option.value = factor.id;
      option.textContent = factor.friendly_name || `Ứng dụng xác thực ${index + 1}`;
      mfaFactorSelect.append(option);
    });
  }

  async function beginMfaEnrollment() {
    mfaAction.disabled = true;
    setNotice(mfaStatus, 'Đang tạo thiết lập xác thực…', 'info');
    try {
      const { data, error } = await client.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Khuôn Video Studio Admin'
      });
      if (error) throw error;

      pendingMfaFactorId = data?.id || '';
      const qrCode = data?.totp?.qr_code;
      const secret = data?.totp?.secret;
      if (!pendingMfaFactorId || typeof qrCode !== 'string' || !/^data:image\/svg\+xml[;,]/i.test(qrCode) || typeof secret !== 'string') {
        if (pendingMfaFactorId) {
          showMfaPrompt('pending', 'Có thiết lập TOTP chưa hoàn tất. Hãy xóa thiết lập đó rồi bắt đầu lại.');
        }
        throw new Error('Supabase không trả về thông tin thiết lập TOTP hợp lệ.');
      }

      mfaQr.src = qrCode;
      mfaSecret.textContent = secret;
      showMfaPrompt('enroll', 'Quét mã bằng ứng dụng xác thực, sau đó nhập mã 6 chữ số để kích hoạt TOTP.');
      setNotice(mfaStatus, 'Khóa thiết lập chỉ hiển thị trên trang này. Không chia sẻ khóa này với người khác.', 'info');
      mfaCode.focus();
    } catch (error) {
      setNotice(mfaStatus, `Không thể bắt đầu thiết lập TOTP. ${authErrorMessage(error)}`, 'error');
    } finally {
      mfaAction.disabled = false;
    }
  }

  async function restartMfaEnrollment() {
    if (!pendingMfaFactorId) return;
    mfaAction.disabled = true;
    setNotice(mfaStatus, 'Đang xóa thiết lập TOTP chưa hoàn tất…', 'info');
    try {
      const { error } = await client.auth.mfa.unenroll({ factorId: pendingMfaFactorId });
      if (error) throw error;
      pendingMfaFactorId = '';
      await beginMfaEnrollment();
    } catch (error) {
      setNotice(mfaStatus, `Không thể xóa thiết lập chưa hoàn tất. ${authErrorMessage(error)}`, 'error');
    } finally {
      mfaAction.disabled = false;
    }
  }

  async function submitMfa(event) {
    event.preventDefault();
    if (mfaMode !== 'challenge' && mfaMode !== 'enroll') return;

    const code = mfaCode.value.trim();
    const factorId = mfaMode === 'enroll' ? pendingMfaFactorId : (mfaFactorSelect.value || mfaFactors[0]?.id);
    if (!factorId || !/^\d{6}$/.test(code)) {
      setNotice(mfaStatus, 'Nhập mã 6 chữ số từ ứng dụng xác thực.', 'error');
      return;
    }

    mfaSubmit.disabled = true;
    mfaCode.disabled = true;
    let verificationSucceeded = false;
    try {
      const { data: challenge, error: challengeError } = await client.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      if (!challenge?.id) throw new Error('Supabase không tạo được thử thách TOTP.');

      const { error: verifyError } = await client.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code
      });
      if (verifyError) throw verifyError;

      const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.currentLevel !== 'aal2' || assurance.nextLevel !== 'aal2') {
        throw new Error('Phiên chưa đạt AAL2. Hãy thử lại bằng mã mới.');
      }
      verificationSucceeded = true;
    } catch (error) {
      mfaCode.value = '';
      setNotice(mfaStatus, `Không xác minh được mã TOTP. ${authErrorMessage(error)}`, 'error');
    } finally {
      mfaSubmit.disabled = false;
      mfaCode.disabled = false;
    }

    if (!verificationSucceeded) return;
    pendingMfaFactorId = '';
    mfaQr.removeAttribute('src');
    mfaSecret.textContent = '';
    setNotice(mfaStatus, 'Đã xác thực hai bước. Đang mở khu vực quản trị…', 'success');
    try {
      await initialize();
    } catch (error) {
      deny(`Xác thực thành công nhưng không thể mở khu vực quản trị. ${authErrorMessage(error)}`);
    }
  }

  mfaAction.addEventListener('click', () => {
    if (mfaMode === 'pending') restartMfaEnrollment();
    else if (mfaMode === 'setup') beginMfaEnrollment();
  });
  mfaForm.addEventListener('submit', submitMfa);
  mfaCode.addEventListener('input', () => {
    mfaCode.value = mfaCode.value.replace(/\D/g, '').slice(0, 6);
    mfaCode.removeAttribute('aria-invalid');
    if (!mfaStatus.hidden && mfaStatus.dataset.state === 'error') setNotice(mfaStatus, '');
  });
  mfaSignOut.addEventListener('click', async () => {
    if (!client) return;
    mfaSignOut.disabled = true;
    setNotice(mfaStatus, 'Đang đăng xuất…', 'info');
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      window.location.assign('account.html');
    } catch (error) {
      mfaSignOut.disabled = false;
      setNotice(mfaStatus, `Không thể đăng xuất. ${authErrorMessage(error)}`, 'error');
    }
  });

  function showDashboard() {
    hideMfaPrompt();
    gate.classList.add('is-hidden');
    dashboard.classList.remove('is-hidden');
    signOutButton.disabled = false;
  }

  function showPanelStatus(node, message, state = 'info') {
    setNotice(node, message, state);
  }

  function categoryName(category) {
    return category === 'game' ? 'Liên Quân Mobile' : 'Studio chính';
  }

  function normalizeScene(scene) {
    if (Array.isArray(scene)) {
      return { kicker: scene[0] || '', title: scene[1] || '', caption: scene[2] || '', duration: Number(scene[3]) || 3 };
    }
    return {
      kicker: String(scene?.kicker || ''),
      title: String(scene?.title || ''),
      caption: String(scene?.caption || ''),
      duration: Math.max(2, Math.min(8, Number(scene?.duration) || 3))
    };
  }

  function renderTemplateRows() {
    templateList.replaceChildren();
    $('#template-count').textContent = String(templates.length);
    if (!templates.length) {
      const empty = make('div', 'template-empty');
      empty.append(make('strong', '', 'Chưa có khuôn nào'), make('span', '', 'Tạo khuôn đầu tiên để bắt đầu xây thư viện của bạn.'));
      templateList.append(empty);
      return;
    }

    templates.forEach((template, index) => {
      const row = make('article', 'template-row');
      row.style.animationDelay = `${Math.min(index, 8) * 35}ms`;

      const primary = make('div', 'template-primary-info');
      primary.append(make('span', 'template-sigil'));
      const name = make('div', 'template-name');
      name.append(make('strong', '', template.name || 'Khuôn chưa đặt tên'));
      name.append(make('small', '', template.tag || 'Khuôn video'));
      primary.append(name);

      const scenes = make('div', 'template-meta');
      scenes.append(make('small', '', 'DÒNG KỂ'));
      scenes.append(make('span', '', `${template.scenes.length} ${template.scenes.length === 1 ? 'cảnh' : 'cảnh'}`));

      const category = make('span', 'template-category', categoryName(template.category));
      const status = make('span', `template-status${template.is_published ? '' : ' is-draft'}`, template.is_published ? 'Đang hiển thị' : 'Bản nháp');

      const actions = make('div', 'template-actions');
      const edit = make('button', 'admin-small-action', 'Chỉnh sửa');
      edit.type = 'button';
      edit.dataset.action = 'edit';
      edit.dataset.id = template.id;
      const duplicate = make('button', 'admin-small-action', 'Nhân bản');
      duplicate.type = 'button';
      duplicate.dataset.action = 'duplicate';
      duplicate.dataset.id = template.id;
      const publish = make('button', 'admin-small-action', template.is_published ? 'Ẩn khuôn' : 'Xuất bản');
      publish.type = 'button';
      publish.dataset.action = 'publish';
      publish.dataset.id = template.id;
      const remove = make('button', 'admin-small-action is-danger', 'Xóa');
      remove.type = 'button';
      remove.dataset.action = 'delete';
      remove.dataset.id = template.id;
      actions.append(edit, duplicate, publish, remove);

      row.append(primary, scenes, category, status, actions);
      templateList.append(row);
    });
  }

  async function loadTemplates() {
    templateList.replaceChildren(make('div', 'admin-loading', 'Đang tải khuôn…'));
    const { data, error } = await client.from('templates').select('*').order('created_at', { ascending: false });
    if (error) {
      templates = [];
      renderTemplateRows();
      showPanelStatus(templateStatus, `Không tải được thư viện khuôn. Hãy chạy supabase/admin-features.sql trong SQL Editor. ${authErrorMessage(error)}`, 'error');
      return;
    }
    templates = (data || []).map((row) => ({ ...row, scenes: Array.isArray(row.scenes) ? row.scenes.map(normalizeScene) : [] }));
    renderTemplateRows();
    showPanelStatus(templateStatus, 'Thư viện đã được đồng bộ.', 'success');
  }

  function createSceneField(labelText, fieldName, value, multiline = false, inputType = 'text') {
    const wrapper = make('label', `scene-edit-field${fieldName === 'duration' ? ' duration-field' : ''}`);
    wrapper.append(make('span', '', labelText));
    const input = multiline ? make('textarea') : make('input');
    if (!multiline) input.type = inputType;
    if (multiline) input.rows = fieldName === 'caption' ? 2 : 2;
    input.value = value ?? '';
    input.dataset.sceneField = fieldName;
    if (fieldName === 'duration') {
      input.min = '2';
      input.max = '8';
      input.step = '1';
      input.required = true;
    } else if (fieldName === 'title' || fieldName === 'kicker') {
      input.maxLength = fieldName === 'title' ? 70 : 60;
      input.required = fieldName === 'title';
    } else if (fieldName === 'caption') {
      input.maxLength = 140;
    }
    wrapper.append(input);
    return wrapper;
  }

  function readSceneDrafts() {
    return $$('.scene-edit-card', sceneList).map((card) => ({
      kicker: $('[data-scene-field="kicker"]', card).value.trim(),
      title: $('[data-scene-field="title"]', card).value.trim(),
      caption: $('[data-scene-field="caption"]', card).value.trim(),
      duration: Number($('[data-scene-field="duration"]', card).value)
    }));
  }

  function renderSceneDrafts() {
    sceneList.replaceChildren();
    $('#scene-editor-count').textContent = String(sceneDrafts.length);
    sceneDrafts.forEach((scene, index) => {
      const card = make('article', 'scene-edit-card');
      const header = make('div', 'scene-edit-top');
      header.append(make('strong', '', `CẢNH ${String(index + 1).padStart(2, '0')}`));
      const remove = make('button', 'admin-small-action is-danger', 'Gỡ cảnh');
      remove.type = 'button';
      remove.dataset.sceneRemove = String(index);
      remove.disabled = sceneDrafts.length <= 1;
      header.append(remove);

      const fields = make('div', 'scene-edit-fields');
      fields.append(createSceneField('Nhãn cảnh', 'kicker', scene.kicker));
      fields.append(createSceneField('Tiêu đề trên video', 'title', scene.title, true));
      fields.append(createSceneField('Thời lượng · 2–8 giây', 'duration', scene.duration, false, 'number'));
      fields.append(createSceneField('Mô tả cảnh', 'caption', scene.caption, true));
      card.append(header, fields);
      sceneList.append(card);
    });
    renderTemplatePreviewOptions();
  }

  function resetTemplateForm() {
    templateForm.reset();
    $('#template-id').value = '';
    $('#template-category').value = 'studio';
    $('#template-visual').value = 'visual-birthday';
    $('#template-art').value = 'art-1';
    $('#template-published').checked = true;
    templateForm.classList.add('is-hidden');
    $('#new-template').disabled = false;
    editorBusy = false;
    $('#save-template').disabled = false;
    sceneDrafts = [];
    sceneList.replaceChildren();
    templateBaseline = '';
  }

  function templateFormSnapshot() {
    return JSON.stringify({
      name: $('#template-name').value.trim(),
      tag: $('#template-tag').value.trim(),
      description: $('#template-description').value.trim(),
      category: $('#template-category').value,
      visual: $('#template-visual').value,
      art: $('#template-art').value,
      published: $('#template-published').checked,
      scenes: readSceneDrafts()
    });
  }

  function templateFormIsDirty() {
    return !templateForm.classList.contains('is-hidden') && templateBaseline !== templateFormSnapshot();
  }

  function closeTemplateForm() {
    if (templateFormIsDirty() && !window.confirm('Bạn có thay đổi chưa lưu. Đóng biểu mẫu và bỏ các thay đổi này?')) return;
    resetTemplateForm();
  }

  function updateTemplatePreview() {
    if (!sceneDrafts.length) return;
    const selected = Math.max(0, Math.min(sceneDrafts.length - 1, Number($('#template-preview-scene').value) || 0));
    const scene = sceneDrafts[selected];
    const previewArt = $('#template-preview-art');
    const category = $('#template-category').value;
    previewArt.className = `preview-art ${$('#template-art').value}`;
    $('#template-preview-kicker').textContent = scene.kicker;
    $('#template-preview-title').textContent = scene.title;
    $('#template-preview-caption').textContent = scene.caption;
    $('#template-preview-counter').textContent = `${String(selected + 1).padStart(2, '0')} / ${String(sceneDrafts.length).padStart(2, '0')}`;
    previewArt.dataset.category = category;
    const option = $('#template-preview-scene').selectedOptions[0];
    if (option) option.textContent = `Cảnh ${String(selected + 1).padStart(2, '0')} · ${scene.title || 'Chưa đặt tên'}`;
  }

  function renderTemplatePreviewOptions() {
    const selector = $('#template-preview-scene');
    const selected = Math.min(Number(selector.value) || 0, Math.max(0, sceneDrafts.length - 1));
    selector.replaceChildren(...sceneDrafts.map((scene, index) => {
      const option = make('option', '', `Cảnh ${String(index + 1).padStart(2, '0')} · ${scene.title || 'Chưa đặt tên'}`);
      option.value = String(index);
      return option;
    }));
    selector.value = String(selected);
    updateTemplatePreview();
  }

  function openTemplateForm(template = null, duplicate = false) {
    if (templateFormIsDirty() && !window.confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi để mở biểu mẫu khác?')) return;
    resetTemplateForm();
    templateForm.classList.remove('is-hidden');
    $('#new-template').disabled = true;
    if (template) {
      $('#editor-mode').textContent = duplicate ? 'NHÂN BẢN KHUÔN' : 'CHỈNH SỬA KHUÔN';
      $('#editor-title').textContent = `${duplicate ? 'Nhân bản' : 'Chỉnh sửa'} ${template.name || 'khuôn video'}`;
      $('#template-id').value = duplicate ? '' : template.id;
      $('#template-name').value = duplicate ? `${template.name || 'Khuôn video'} (bản sao)`.slice(0, 70) : template.name || '';
      $('#template-tag').value = template.tag || '';
      $('#template-description').value = template.description || '';
      $('#template-category').value = template.category || 'studio';
      $('#template-visual').value = template.visual || 'visual-birthday';
      $('#template-art').value = template.art || 'art-1';
      $('#template-published').checked = duplicate ? false : Boolean(template.is_published);
      sceneDrafts = template.scenes.length ? template.scenes.map(normalizeScene) : [{ kicker: '', title: '', caption: '', duration: 3 }];
    } else {
      $('#editor-mode').textContent = 'KHUÔN MỚI';
      $('#editor-title').textContent = 'Tạo khuôn video';
      sceneDrafts = [{ kicker: 'KHOẢNH KHẮC CỦA BẠN', title: 'Một câu chuyện mới', caption: 'Viết một dòng ngắn cho cảnh này.', duration: 3 }];
    }
    renderSceneDrafts();
    templateBaseline = templateFormSnapshot();
    templateForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#template-name').focus({ preventScroll: true });
    showPanelStatus(templateStatus, '');
  }

  function openAiTemplateDraft(template) {
    if (!template || !Array.isArray(template.scenes)) return;
    if (templateFormIsDirty() && !window.confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi để mở bản nháp AI?')) return;
    resetTemplateForm();
    templateForm.classList.remove('is-hidden');
    $('#new-template').disabled = true;
    $('#editor-mode').textContent = 'BẢN NHÁP TỪ AI';
    $('#editor-title').textContent = 'Xem lại khuôn được tạo';
    $('#template-id').value = '';
    $('#template-name').value = String(template.name || '').slice(0, 70);
    $('#template-tag').value = String(template.tag || '').slice(0, 40);
    $('#template-description').value = String(template.description || '').slice(0, 180);
    $('#template-category').value = template.category === 'game' ? 'game' : 'studio';
    $('#template-visual').value = ['visual-birthday', 'visual-travel', 'visual-memory', 'visual-lienquan'].includes(template.visual)
      ? template.visual
      : template.category === 'game' ? 'visual-lienquan' : 'visual-memory';
    $('#template-art').value = ['art-1', 'art-2', 'art-3', 'art-game'].includes(template.art)
      ? template.art
      : template.category === 'game' ? 'art-game' : 'art-3';
    $('#template-published').checked = false;
    sceneDrafts = template.scenes.slice(0, 12).map(normalizeScene);
    if (!sceneDrafts.length) sceneDrafts = [{ kicker: '', title: '', caption: '', duration: 3 }];
    renderSceneDrafts();
    templateBaseline = templateFormSnapshot();
    templateForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#template-name').focus({ preventScroll: true });
    showPanelStatus(templateStatus, 'AI đã tạo bản nháp chưa xuất bản. Hãy kiểm tra từng cảnh trước khi lưu.', 'success');
  }

  window.addEventListener('ai-template-draft', (event) => openAiTemplateDraft(event.detail));

  function templateIdFromName(name) {
    const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return slug || `template-${Date.now().toString(36)}`;
  }

  async function saveTemplate(event) {
    event.preventDefault();
    if (editorBusy) return;
    const nameInput = $('#template-name');
    if (!nameInput.value.trim()) {
      nameInput.setAttribute('aria-invalid', 'true');
      nameInput.focus();
      showPanelStatus(templateStatus, 'Hãy nhập tên khuôn video.', 'error');
      return;
    }

    const scenes = readSceneDrafts();
    const name = nameInput.value.trim();
    const tag = $('#template-tag').value.trim();
    const description = $('#template-description').value.trim();
    if (name.length > 70 || tag.length > 40 || description.length > 180) {
      showPanelStatus(templateStatus, 'Tên, nhãn hoặc mô tả khuôn vượt quá giới hạn cho phép.', 'error');
      return;
    }
    if (!scenes.length || scenes.length > 12 || scenes.some((scene) =>
      !scene.title || scene.title.length > 70 || scene.kicker.length > 60 || scene.caption.length > 140 ||
      !Number.isInteger(scene.duration) || scene.duration < 2 || scene.duration > 8)) {
      showPanelStatus(templateStatus, 'Mỗi khuôn cần từ 1 đến 12 cảnh. Hãy thêm tiêu đề và đặt thời lượng mỗi cảnh từ 2 đến 8 giây.', 'error');
      return;
    }

    const editingId = $('#template-id').value;
    const id = editingId || templateIdFromName(nameInput.value.trim());
    if (!editingId && templates.some((template) => template.id === id)) {
      showPanelStatus(templateStatus, 'Tên này đã có khuôn sử dụng. Hãy đổi tên rồi thử lại.', 'error');
      nameInput.focus();
      return;
    }

    const record = {
      id,
      name,
      tag: tag || 'KHUÔN MỚI',
      description,
      category: $('#template-category').value,
      visual: $('#template-visual').value,
      art: $('#template-art').value,
      scenes,
      is_published: $('#template-published').checked
    };

    editorBusy = true;
    $('#save-template').disabled = true;
    try {
      const result = editingId
        ? await client.from('templates').update(record).eq('id', editingId)
        : await client.from('templates').insert(record);
      if (result.error) throw result.error;
      resetTemplateForm();
      await loadTemplates();
      showPanelStatus(templateStatus, editingId ? 'Đã lưu thay đổi cho khuôn.' : 'Đã tạo khuôn mới.', 'success');
    } catch (error) {
      editorBusy = false;
      $('#save-template').disabled = false;
      showPanelStatus(templateStatus, `Không lưu được khuôn. ${authErrorMessage(error)}`, 'error');
    }
  }

  async function updateTemplate(template, changes, successMessage) {
    showPanelStatus(templateStatus, 'Đang lưu…');
    const { error } = await client.from('templates').update(changes).eq('id', template.id);
    if (error) {
      showPanelStatus(templateStatus, `Không cập nhật được khuôn. ${authErrorMessage(error)}`, 'error');
      return;
    }
    await loadTemplates();
    showPanelStatus(templateStatus, successMessage, 'success');
  }

  async function removeTemplate(template) {
    const confirmed = window.confirm(`Xóa khuôn “${template.name}”? Thao tác này không thể hoàn tác.`);
    if (!confirmed) return;
    showPanelStatus(templateStatus, 'Đang xóa khuôn…');
    const { error } = await client.from('templates').delete().eq('id', template.id);
    if (error) {
      showPanelStatus(templateStatus, `Không xóa được khuôn. ${authErrorMessage(error)}`, 'error');
      return;
    }
    if ($('#template-id').value === template.id) resetTemplateForm();
    await loadTemplates();
    showPanelStatus(templateStatus, 'Đã xóa khuôn.', 'success');
  }

  async function onTemplateListClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const template = templates.find((item) => item.id === button.dataset.id);
    if (!template) return;
    button.disabled = true;
    try {
      if (button.dataset.action === 'edit') openTemplateForm(template);
      else if (button.dataset.action === 'duplicate') openTemplateForm(template, true);
      else if (button.dataset.action === 'publish') {
        await updateTemplate(template, { is_published: !template.is_published }, template.is_published ? 'Khuôn đã được ẩn khỏi studio.' : 'Khuôn đã được xuất bản trong studio.');
      } else if (button.dataset.action === 'delete') await removeTemplate(template);
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  }

  function formatCreatedAt(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
  }

  function renderUsers() {
    userList.replaceChildren();
    $('#user-count').textContent = String(users.length);
    if (!users.length) {
      const row = make('tr');
      const cell = make('td', 'table-empty', 'Chưa có tài khoản nào.');
      cell.colSpan = 4;
      row.append(cell);
      userList.append(row);
      return;
    }

    users.forEach((user) => {
      const row = make('tr');
      const account = make('td', 'user-account-cell');
      account.append(make('strong', '', user.email || 'Email chưa xác thực'));
      account.append(make('small', '', `ID · ${user.user_id}`));

      const date = make('td', 'user-date', formatCreatedAt(user.created_at));
      const roleCell = make('td');
      const select = make('select', 'user-role-select');
      select.setAttribute('aria-label', `Quyền tài khoản ${user.email || user.user_id}`);
      const userOption = make('option', '', 'Người dùng');
      userOption.value = 'user';
      const adminOption = make('option', '', 'Quản trị viên');
      adminOption.value = 'admin';
      select.append(userOption, adminOption);
      select.value = user.role;
      const isSelf = user.user_id === currentUser.id;
      select.disabled = isSelf;
      roleCell.append(select);

      const actionCell = make('td');
      if (isSelf) {
        actionCell.append(make('span', 'user-self-label', 'Tài khoản của bạn'));
      } else {
        const save = make('button', 'admin-small-action user-save', 'Lưu');
        save.type = 'button';
        save.disabled = true;
        save.dataset.userId = user.user_id;
        save.dataset.originalRole = user.role;
        select.addEventListener('change', () => { save.disabled = select.value === user.role; });
        save.addEventListener('click', async () => {
          if (save.disabled) return;
          save.disabled = true;
          select.disabled = true;
          showPanelStatus(usersStatus, 'Đang lưu quyền…');
          try {
            const { error } = await client.rpc('admin_set_user_role', {
              target_user_id: user.user_id,
              target_role: select.value
            });
            if (error) throw error;
            showPanelStatus(usersStatus, `Đã cập nhật quyền cho ${user.email || 'tài khoản'}.`, 'success');
            await loadUsers();
          } catch (error) {
            select.disabled = false;
            save.disabled = select.value === user.role;
            showPanelStatus(usersStatus, `Không cập nhật được quyền. ${authErrorMessage(error)}`, 'error');
          }
        });
        actionCell.append(save);
      }
      row.append(account, date, roleCell, actionCell);
      userList.append(row);
    });
  }

  async function loadUsers() {
    userList.replaceChildren();
    const row = make('tr');
    const loading = make('td', 'table-loading', 'Đang tải tài khoản…');
    loading.colSpan = 4;
    row.append(loading);
    userList.append(row);

    const { data, error } = await client.rpc('admin_list_users');
    if (error) {
      users = [];
      renderUsers();
      showPanelStatus(usersStatus, `Không tải được danh sách tài khoản. Hãy chạy supabase/admin-features.sql trong SQL Editor. ${authErrorMessage(error)}`, 'error');
      return;
    }
    users = Array.isArray(data) ? data : [];
    renderUsers();
    showPanelStatus(usersStatus, 'Danh sách tài khoản đã được làm mới.', 'success');
  }

  function setActiveTab(button) {
    const isTemplates = button.id === 'templates-tab';
    const target = isTemplates ? $('#templates-panel') : $('#users-panel');
    const otherButton = isTemplates ? $('#users-tab') : $('#templates-tab');
    const otherPanel = isTemplates ? $('#users-panel') : $('#templates-panel');
    button.classList.add('is-active');
    button.setAttribute('aria-selected', 'true');
    button.tabIndex = 0;
    otherButton.classList.remove('is-active');
    otherButton.setAttribute('aria-selected', 'false');
    otherButton.tabIndex = -1;
    target.classList.remove('is-hidden');
    otherPanel.classList.add('is-hidden');
    if (!isTemplates && !users.length) loadUsers();
  }

  function setupTabs() {
    const tabs = $$('.admin-tab');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => setActiveTab(tab));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const currentIndex = tabs.indexOf(tab);
        const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (currentIndex + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        tabs[nextIndex].focus();
        setActiveTab(tabs[nextIndex]);
      });
    });
  }

  async function requireAdminMfa() {
    if (!client.auth.mfa?.getAuthenticatorAssuranceLevel || !client.auth.mfa.listFactors) {
      deny('Thư viện Supabase đang tải không hỗ trợ MFA. Hãy kiểm tra phiên bản SDK đã ghim.');
      return false;
    }

    const { data: assurance, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assuranceError) {
      deny(`Không kiểm tra được mức xác thực MFA. ${authErrorMessage(assuranceError)}`);
      return false;
    }
    if (!assurance) {
      deny('Supabase không trả về mức xác thực MFA.');
      return false;
    }

    const { data: factors, error: factorsError } = await client.auth.mfa.listFactors();
    if (factorsError) {
      deny(`Không kiểm tra được thiết bị xác thực. ${authErrorMessage(factorsError)}`);
      return false;
    }
    if (!Array.isArray(factors?.totp)) {
      deny('Supabase không trả về danh sách thiết bị TOTP hợp lệ.');
      return false;
    }

    const totpFactors = factors.totp;
    const verifiedFactors = totpFactors.filter((factor) => factor.status === 'verified');
    if (assurance.currentLevel === 'aal2' && assurance.nextLevel === 'aal2' && verifiedFactors.length) {
      return true;
    }

    if (verifiedFactors.length) {
      showMfaPrompt('challenge', 'Quản trị viên phải xác minh mã TOTP trước khi mở trang quản trị.', verifiedFactors);
      return false;
    }

    const pendingFactor = totpFactors.find((factor) => factor.status !== 'verified');
    if (pendingFactor) {
      pendingMfaFactorId = pendingFactor.id;
      showMfaPrompt('pending', 'Có thiết lập TOTP chưa hoàn tất. Xóa thiết lập đó để bắt đầu lại.');
      return false;
    }

    showMfaPrompt('setup', 'Tài khoản quản trị cần thiết lập TOTP bằng ứng dụng xác thực trước khi tiếp tục.');
    return false;
  }

  async function initialize() {
    if (!hasConfig || !window.supabase?.createClient) {
      deny('Chưa kết nối Supabase. Hãy kiểm tra supabase-config.js và tải thư viện Supabase.');
      return;
    }

    client = window.VIDEO_STUDIO_SUPABASE_CLIENT || window.supabase.createClient(config.url, config.publishableKey);
    window.VIDEO_STUDIO_SUPABASE_CLIENT = client;
    const { data, error: sessionError } = await client.auth.getSession();
    const session = data?.session;
    if (sessionError || !session?.user) {
      deny('Hãy đăng nhập bằng tài khoản quản trị viên.', 'info');
      return;
    }

    currentUser = session.user;
    const { data: profile, error } = await client.from('profiles').select('role').eq('id', currentUser.id).single();
    if (error) {
      deny(`Không đọc được quyền tài khoản. Hãy kiểm tra SQL đã chạy trong Supabase. ${authErrorMessage(error)}`);
      return;
    }
    if (profile.role !== 'admin') {
      deny('Tài khoản này chưa được cấp quyền quản trị viên.', 'info');
      return;
    }

    if (!(await requireAdminMfa())) return;

    $('#admin-email').textContent = currentUser.email || 'Tài khoản đã xác thực';
    showDashboard();
    await loadTemplates();
    setupTabs();
    $('#new-template').addEventListener('click', () => openTemplateForm());
    $('#cancel-template').addEventListener('click', closeTemplateForm);
    $('#cancel-template-footer').addEventListener('click', closeTemplateForm);
    $('#template-preview-scene').addEventListener('change', updateTemplatePreview);
    templateForm.addEventListener('input', () => {
      sceneDrafts = readSceneDrafts();
      updateTemplatePreview();
    });
    templateForm.addEventListener('change', updateTemplatePreview);
    window.addEventListener('beforeunload', (event) => {
      if (!templateFormIsDirty()) return;
      event.preventDefault();
      event.returnValue = '';
    });
    $('#add-template-scene').addEventListener('click', () => {
      if (sceneDrafts.length >= 12) {
        showPanelStatus(templateStatus, 'Một khuôn không thể có quá 12 cảnh.', 'error');
        return;
      }
      sceneDrafts = readSceneDrafts();
      sceneDrafts.push({ kicker: 'KHOẢNH KHẮC CỦA BẠN', title: '', caption: '', duration: 3 });
      renderSceneDrafts();
      $('[data-scene-field="title"]', sceneList.lastElementChild)?.focus();
    });
    sceneList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-scene-remove]');
      if (!button || sceneDrafts.length <= 1) return;
      sceneDrafts = readSceneDrafts();
      sceneDrafts.splice(Number(button.dataset.sceneRemove), 1);
      renderSceneDrafts();
    });
    templateForm.addEventListener('submit', saveTemplate);
    templateList.addEventListener('click', onTemplateListClick);
    $('#refresh-users').addEventListener('click', loadUsers);
    signOutButton.addEventListener('click', async () => {
      signOutButton.disabled = true;
      const { error: signOutError } = await client.auth.signOut();
      if (signOutError) {
        signOutButton.disabled = false;
        setNotice(dashboardNotice, `Không đăng xuất được. ${authErrorMessage(signOutError)}`, 'error');
        return;
      }
      window.location.assign('account.html');
    });
  }

  initialize().catch((error) => deny(`Không thể kết nối Supabase. ${authErrorMessage(error)}`));
})();
