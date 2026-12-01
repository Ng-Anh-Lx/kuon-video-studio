(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const config = window.VIDEO_STUDIO_SUPABASE;
  let client = null;

  function setStatus(node, message, state = 'info') {
    if (!node) return;
    node.textContent = message;
    node.dataset.state = state;
    node.hidden = !message;
  }

  function getClient() {
    if (client) return client;
    if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
      throw new Error('Chưa kết nối được tài khoản Supabase. Hãy tải lại trang và kiểm tra cấu hình đăng nhập.');
    }
    client = window.VIDEO_STUDIO_SUPABASE_CLIENT || window.supabase.createClient(config.url, config.publishableKey);
    window.VIDEO_STUDIO_SUPABASE_CLIENT = client;
    return client;
  }

  async function requestAi(payload) {
    const supabase = getClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error('Không đọc được phiên đăng nhập. Hãy đăng nhập lại rồi thử tiếp.');
    const accessToken = data?.session?.access_token;
    if (!accessToken) throw new Error('Hãy đăng nhập tài khoản trước khi dùng trợ lý AI.');

    let response;
    try {
      response = await fetch('/api/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + accessToken
        },
        body: JSON.stringify({
          ...payload,
          supabaseUrl: config.url,
          publishableKey: config.publishableKey
        })
      });
    } catch {
      throw new Error('Không kết nối được dịch vụ AI. Hãy kiểm tra mạng và thử lại.');
    }

    let result = {};
    try { result = await response.json(); }
    catch { result = {}; }
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('API AI chưa được triển khai. Hãy triển khai dự án trên Vercel trước.');
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(result.error || 'Tài khoản của bạn chưa có quyền dùng chức năng AI này.');
      }
      throw new Error(result.error || 'AI chưa sẵn sàng. Hãy kiểm tra cấu hình máy chủ rồi thử lại.');
    }
    return result;
  }

  function applySuggestion(suggestion) {
    const title = $('#scene-title');
    const caption = $('#scene-caption');
    let applied = false;
    if (title && typeof suggestion.title === 'string') {
      title.value = suggestion.title.slice(0, Number(title.maxLength) || 70);
      title.dispatchEvent(new Event('input', { bubbles: true }));
      applied = true;
    }
    if (caption && typeof suggestion.caption === 'string') {
      caption.value = suggestion.caption.slice(0, Number(caption.maxLength) || 140);
      caption.dispatchEvent(new Event('input', { bubbles: true }));
      applied = true;
    }
    const status = $('#ai-chat-status');
    if (status) status.textContent = applied
      ? 'Đã đưa gợi ý vào cảnh đang chọn. Bạn có thể tiếp tục chỉnh sửa.'
      : 'Gợi ý này không có nội dung tiêu đề hoặc mô tả để áp dụng.';
    if (applied) title?.focus({ preventScroll: true });
  }

  function makeMessage(role, text, options = {}) {
    const article = document.createElement('article');
    article.className = 'ai-message ' + (role === 'user' ? 'ai-message-user' : 'ai-message-assistant') + (options.error ? ' ai-message-error' : '');
    const label = document.createElement('span');
    label.className = 'ai-message-label';
    label.textContent = role === 'user' ? 'BẠN' : options.error ? 'TRẠNG THÁI' : 'TRỢ LÝ';
    const body = document.createElement('p');
    body.textContent = text;
    article.append(label, body);

    if (options.suggestion && (typeof options.suggestion.title === 'string' || typeof options.suggestion.caption === 'string')) {
      const apply = document.createElement('button');
      apply.className = 'ai-apply-suggestion';
      apply.type = 'button';
      apply.textContent = 'Áp dụng cho cảnh đang chọn';
      apply.addEventListener('click', () => applySuggestion(options.suggestion));
      article.append(apply);
    }
    return article;
  }

  function initializeGenerator() {
    const form = $('#ai-template-form');
    if (!form) return;
    const status = $('#ai-template-status');
    const generateButton = $('#ai-template-generate');
    const preview = $('#ai-template-preview');
    const previewTitle = $('#ai-template-preview-title');
    const previewDescription = $('#ai-template-preview-description');
    const previewMeta = $('#ai-template-preview-meta');
    const previewScenes = $('#ai-template-preview-scenes');
    const useButton = $('#ai-template-use');
    let draft = null;
    let busy = false;

    function normalizeDraft(raw) {
      if (!raw || typeof raw !== 'object') throw new Error('AI trả về dữ liệu khuôn không hợp lệ. Hãy thử tạo lại.');
      const scenes = Array.isArray(raw.scenes) ? raw.scenes : [];
      if (!scenes.length || scenes.length > 12) throw new Error('AI chưa tạo được danh sách cảnh hợp lệ. Hãy thử tạo lại.');
      const normalizedScenes = scenes.map((scene) => ({
        kicker: typeof scene?.kicker === 'string' ? scene.kicker.slice(0, 60) : '',
        title: typeof scene?.title === 'string' ? scene.title.slice(0, 70) : '',
        caption: typeof scene?.caption === 'string' ? scene.caption.slice(0, 140) : '',
        duration: Math.min(8, Math.max(2, Number(scene?.duration) || 3))
      }));
      if (normalizedScenes.some((scene) => !scene.title.trim())) {
        throw new Error('Một số cảnh chưa có tiêu đề. Hãy thử tạo lại.');
      }
      const category = $('#ai-template-category').value;
      const ratio = $('#ai-template-ratio').value;
      const ratioLabel = ['9:16', '1:1', '16:9'].includes(ratio) ? ratio : '9:16';
      const rawTag = typeof raw.tag === 'string' && raw.tag.trim() ? raw.tag.trim() : 'KHUÔN AI';
      const tag = /(?:9:16|1:1|16:9)/.test(rawTag) ? rawTag.slice(0, 40) : (rawTag + ' · ' + ratioLabel).slice(0, 40);
      const validVisuals = ['visual-birthday', 'visual-travel', 'visual-memory', 'visual-lienquan'];
      const validArt = ['art-1', 'art-2', 'art-3', 'art-game'];
      return {
        id: '',
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 70) : 'Khuôn AI mới',
        tag,
        description: typeof raw.description === 'string' ? raw.description.slice(0, 180) : '',
        category: raw.category === 'game' || raw.category === 'studio' ? raw.category : category,
        visual: validVisuals.includes(raw.visual) ? raw.visual : category === 'game' ? 'visual-lienquan' : 'visual-memory',
        art: validArt.includes(raw.art) ? raw.art : category === 'game' ? 'art-game' : 'art-3',
        scenes: normalizedScenes,
        is_published: false
      };
    }

    function appendMeta(label) {
      const tag = document.createElement('span');
      tag.textContent = label;
      previewMeta.append(tag);
    }

    function renderPreview(template) {
      previewTitle.textContent = template.name;
      previewDescription.textContent = template.description || 'Chưa có mô tả.';
      previewMeta.replaceChildren();
      previewScenes.replaceChildren();
      appendMeta(template.category === 'game' ? 'LIÊN QUÂN' : 'STUDIO');
      appendMeta($('#ai-template-ratio').selectedOptions[0].textContent.split('·')[0].trim());
      appendMeta(template.scenes.length + ' CẢNH');
      template.scenes.forEach((scene) => {
        const item = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = scene.title.replace(/\n/g, ' / ');
        const description = document.createElement('small');
        description.textContent = [scene.kicker, scene.duration + 's', scene.caption].filter(Boolean).join(' · ');
        item.append(title, description);
        previewScenes.append(item);
      });
      preview.hidden = false;
    }

    async function generate() {
      if (busy) return;
      const brief = $('#ai-template-brief').value.trim();
      if (brief.length < 8) {
        setStatus(status, 'Hãy mô tả ý tưởng dài hơn một chút để AI tạo các cảnh phù hợp.', 'error');
        $('#ai-template-brief').focus();
        return;
      }
      busy = true;
      generateButton.disabled = true;
      generateButton.setAttribute('aria-busy', 'true');
      generateButton.dataset.label = generateButton.innerHTML;
      generateButton.innerHTML = '<span class="ai-loading-dot" aria-hidden="true"></span> Đang phác thảo…';
      preview.hidden = true;
      draft = null;
      setStatus(status, 'Đang sắp xếp ý tưởng thành từng cảnh…');
      try {
        const result = await requestAi({
          mode: 'generate',
          brief,
          category: $('#ai-template-category').value,
          aspectRatio: $('#ai-template-ratio').value,
          sceneCount: Number($('#ai-template-scene-count').value)
        });
        draft = normalizeDraft(result.template);
        renderPreview(draft);
        setStatus(status, 'Bản phác thảo đã sẵn sàng. Hãy xem lại các cảnh rồi dùng làm bản nháp.', 'success');
        preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (error) {
        setStatus(status, error.message || 'Không tạo được bản phác thảo. Hãy thử lại.', 'error');
      } finally {
        busy = false;
        generateButton.disabled = false;
        generateButton.removeAttribute('aria-busy');
        generateButton.innerHTML = generateButton.dataset.label || '<span aria-hidden="true">✦</span> Tạo bản phác thảo';
      }
    }

    form.addEventListener('submit', (event) => { event.preventDefault(); generate(); });
    $('#ai-template-regenerate')?.addEventListener('click', generate);
    useButton?.addEventListener('click', () => {
      if (!draft) return;
      window.dispatchEvent(new CustomEvent('ai-template-draft', { detail: draft }));
      setStatus(status, 'Bản nháp đã chuyển vào biểu mẫu khuôn. Kiểm tra lại trước khi lưu.', 'success');
      preview.hidden = true;
    });
  }

  function initializeHelper() {
    const panel = $('#ai-helper-panel');
    if (!panel) return;
    const toggle = $('#ai-helper-toggle');
    const form = $('#ai-chat-form');
    const input = $('#ai-chat-input');
    const log = $('#ai-chat-log');
    const sendButton = $('#ai-chat-send');
    const status = $('#ai-chat-status');
    const helperState = $('#ai-helper-state');
    const helperStateText = $('#ai-helper-state-text');
    let messages = [];
    let busy = false;

    function setHelperState(state, message) {
      if (!helperState || !helperStateText) return;
      helperState.dataset.state = state;
      helperStateText.textContent = message;
    }

    function appendMessage(role, text, options = {}) {
      log.append(makeMessage(role, text, options));
      log.scrollTop = log.scrollHeight;
    }

    function currentContext() {
      const editor = $('#editor');
      const title = $('#editor-title')?.textContent.replace(/\s*[—-]\s*chỉnh sửa khuôn\s*$/i, '').trim() || 'Khuôn đang mở';
      return {
        templateName: title,
        category: editor?.dataset.category || 'studio',
        format: $('#format-select')?.value || 'portrait',
        scene: {
          label: $('#inspector-title')?.textContent || '',
          title: $('#scene-title')?.value || '',
          caption: $('#scene-caption')?.value || '',
          duration: Number($('#scene-duration')?.value) || 3
        }
      };
    }

    async function sendMessage(text) {
      const content = (text ?? input.value).trim();
      if (!content || busy) return;
      input.value = '';
      messages.push({ role: 'user', content });
      if (messages.length > 12) messages = messages.slice(-12);
      appendMessage('user', content);
      busy = true;
      sendButton.disabled = true;
      sendButton.setAttribute('aria-busy', 'true');
      setHelperState('loading', 'Đang kết nối với trợ lý');
      setStatus(status, 'Trợ lý đang suy nghĩ…');
      try {
        const result = await requestAi({ mode: 'support', messages, context: currentContext() });
        if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('AI chưa gửi được câu trả lời. Hãy thử lại.');
        const reply = result.reply.trim().slice(0, 4000);
        messages.push({ role: 'assistant', content: reply });
        if (messages.length > 12) messages = messages.slice(-12);
        appendMessage('assistant', reply, { suggestion: result.suggestion });
        setHelperState('ready', 'AI đã phản hồi');
        setStatus(status, 'Câu trả lời chưa thay đổi nội dung cảnh. Bấm “Áp dụng” nếu bạn muốn dùng gợi ý.');
      } catch (error) {
        appendMessage('assistant', error.message || 'Không thể nhận câu trả lời lúc này.', { error: true });
        setHelperState('error', 'Chưa kết nối được AI');
        setStatus(status, 'Hãy thử lại sau khi dịch vụ AI được cấu hình.', 'error');
      } finally {
        busy = false;
        sendButton.disabled = false;
        sendButton.removeAttribute('aria-busy');
        input.focus({ preventScroll: true });
      }
    }

    toggle?.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
      if (!expanded) input.focus({ preventScroll: true });
    });
    form?.addEventListener('submit', (event) => { event.preventDefault(); sendMessage(); });
    input?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    $$('.ai-prompt-chip').forEach((button) => button.addEventListener('click', () => {
      input.value = button.dataset.aiPrompt || '';
      input.focus();
      setStatus(status, 'Câu hỏi đã được điền. Bấm mũi tên để gửi.');
    }));
  }

  initializeGenerator();
  initializeHelper();
})();
