(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const recoveryQuery = new URLSearchParams(window.location.search);
  const recoveryHash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const recoveryCallback = {
    requested: recoveryQuery.get('password-reset') === '1' ||
      recoveryQuery.get('type') === 'recovery' ||
      recoveryHash.get('type') === 'recovery',
    error: recoveryQuery.get('error') || recoveryHash.get('error') || '',
    errorCode: recoveryQuery.get('error_code') || recoveryHash.get('error_code') || '',
    errorDescription: recoveryQuery.get('error_description') || recoveryHash.get('error_description') || ''
  };
  const form = $('#account-form');
  const signInTab = $('#signin-tab');
  const registerTab = $('#register-tab');
  const emailInput = $('#email');
  const password = $('#password');
  const confirmPassword = $('#confirm-password');
  const passwordToggle = $('#password-toggle');
  const confirmPasswordToggle = $('#confirm-toggle');
  const fieldErrors = new Map([
    ['email', $('#email-error')],
    ['password', $('#password-error')],
    ['confirm-password', $('#confirm-error')]
  ]);
  const passwordStrength = $('#password-strength');
  const passwordStrengthLabel = $('#password-strength-label');
  const passwordStrengthMeter = $('#password-strength-meter');
  const passwordStrengthMessage = $('#password-strength-message');
  const notice = $('#account-notice');
  const submitButton = $('#account-submit');
  const accountTabs = $('.account-tabs');
  const accountSession = $('#account-session');
  const sessionEmail = $('#session-email');
  const sessionHomeLink = $('#session-home-link');
  const signOutButton = $('#signout-button');
  const roleRetryButton = $('#role-retry');
  const forgotPasswordButton = $('#forgot-password');
  const connectionNotice = $('#connection-notice');
  const captchaContainer = $('#account-captcha');
  const captchaStatus = $('#captcha-status');
  const captchaWidget = $('#captcha-widget');
  const confirmationPanel = $('#email-action-panel');
  const confirmationEmailText = $('#confirmation-email');
  const confirmationEyebrow = $('#confirmation-eyebrow');
  const confirmationCopy = $('#confirmation-copy');
  const confirmationHelp = $('#confirmation-help');
  const confirmationNotice = $('#confirmation-notice');
  const resendConfirmationButton = $('#resend-confirmation');
  const confirmationBackButton = $('#confirmation-back-login');
  const retrySignoutButton = $('#retry-signout');
  let isPasswordRecovery = recoveryCallback.requested;
  let mode = 'signin';
  let hasActiveSession = false;
  let activeUser = null;
  let roleResolutionId = 0;
  let roleCheckInProgress = false;
  let reconnectTimeout;
  let confirmationEmailAddress = '';
  let resendCooldown = 0;
  let resendCooldownTimer;
  let resetRequestCooldown = 0;
  let resetRequestCooldownTimer;
  let resendInProgress = false;
  let emailActionType = '';
  let hasRecoverySession = false;
  let recoverySession = null;
  let recoveryValidationTimer;
  let passwordUpdateCompleted = false;
  let captchaToken = '';
  let captchaWidgetId = null;
  let captchaLoadFailed = false;
  const config = window.VIDEO_STUDIO_SUPABASE;
  const hasConfig = Boolean(
    config?.url &&
    /^https:\/\//i.test(config.url) &&
    config.publishableKey &&
    !/YOUR_|PLACEHOLDER/i.test(`${config.url} ${config.publishableKey}`)
  );
  const client = hasConfig && window.supabase?.createClient
    ? window.supabase.createClient(config.url, config.publishableKey)
    : null;
  const captchaEnabled = Boolean(
    client &&
    typeof config.turnstileSiteKey === 'string' &&
    config.turnstileSiteKey.trim()
  );
  const commonPasswords = new Set([
    'password', 'password123', 'qwerty', 'qwerty123', 'letmein',
    'welcome1', 'admin123', 'iloveyou', 'abc123', '12345678',
    '11111111', '00000000'
  ]);
  const resetRequestCooldownKey = 'kuon-video-studio:password-reset-cooldown-until';

  function showNotice(message, state = 'info') {
    notice.textContent = message;
    notice.dataset.state = state;
    notice.hidden = false;
  }

  function renderCaptchaWidget() {
    if (!captchaEnabled || captchaWidgetId !== null) return;
    if (!window.turnstile?.render) {
      captchaLoadFailed = true;
      captchaStatus.textContent = 'Không tải được xác minh bảo mật. Hãy tải lại trang hoặc thử sau.';
      return;
    }

    try {
      captchaWidgetId = window.turnstile.render(captchaWidget, {
        sitekey: config.turnstileSiteKey.trim(),
        theme: 'dark',
        callback: (token) => {
          captchaToken = token;
          captchaLoadFailed = false;
          captchaStatus.textContent = 'Đã xác minh. Bạn có thể tiếp tục.';
        },
        'expired-callback': () => {
          captchaToken = '';
          captchaStatus.textContent = 'Xác minh đã hết hạn. Hãy hoàn tất lại để tiếp tục.';
        },
        'error-callback': () => {
          captchaToken = '';
          captchaLoadFailed = true;
          captchaStatus.textContent = 'Không thể xác minh lúc này. Hãy thử tải lại trang.';
        }
      });
    } catch {
      captchaLoadFailed = true;
      captchaStatus.textContent = 'Không thể tải xác minh bảo mật. Hãy kiểm tra site key và thử lại.';
    }
  }

  function initializeCaptcha() {
    if (!captchaEnabled) return;
    captchaContainer.hidden = false;
    captchaStatus.textContent = 'Hoàn tất xác minh bảo mật để tiếp tục.';

    if (window.turnstile?.render) {
      renderCaptchaWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = renderCaptchaWidget;
    script.onerror = () => {
      captchaLoadFailed = true;
      captchaStatus.textContent = 'Không tải được xác minh bảo mật. Hãy kiểm tra kết nối rồi tải lại trang.';
      showNotice('Không tải được xác minh bảo mật. Hãy kết nối mạng hoặc thử lại sau.', 'error');
    };
    document.head.append(script);
  }

  function getCaptchaToken() {
    if (!captchaEnabled) return undefined;
    if (captchaToken) return captchaToken;
    showNotice(
      captchaLoadFailed
        ? 'Không thể xác minh bảo mật. Hãy thử tải lại trang.'
        : 'Hoàn tất xác minh bảo mật trước khi tiếp tục.',
      'error'
    );
    return null;
  }

  function resetCaptcha() {
    if (!captchaEnabled) return;
    captchaToken = '';
    captchaStatus.textContent = 'Hoàn tất xác minh bảo mật để tiếp tục.';
    if (captchaWidgetId !== null && window.turnstile?.reset) {
      try {
        window.turnstile.reset(captchaWidgetId);
      } catch {
        captchaLoadFailed = true;
        captchaStatus.textContent = 'Không thể làm mới xác minh. Hãy tải lại trang để tiếp tục.';
      }
    }
  }

  function captchaOptions(token) {
    return token ? { captchaToken: token } : {};
  }

  function showOfflineNotice() {
    window.clearTimeout(reconnectTimeout);
    connectionNotice.textContent = 'Bạn đang ngoại tuyến. Hãy kết nối mạng để sử dụng tài khoản.';
    connectionNotice.dataset.state = 'error';
    connectionNotice.hidden = false;
  }

  window.addEventListener('offline', showOfflineNotice);
  window.addEventListener('online', () => {
    window.clearTimeout(reconnectTimeout);
    connectionNotice.textContent = 'Kết nối mạng đã được khôi phục.';
    connectionNotice.dataset.state = 'success';
    connectionNotice.hidden = false;
    reconnectTimeout = window.setTimeout(() => {
      if (navigator.onLine) connectionNotice.hidden = true;
    }, 4000);
  });
  if (!navigator.onLine) showOfflineNotice();

  function analyzePassword(value) {
    const compact = value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const predictable = commonPasswords.has(compact) ||
      /^(password|qwerty|welcome|admin|letmein|iloveyou|abc123)\d*$/.test(compact) ||
      /(0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|abcdef|qwerty|asdf|zxcv)/.test(compact) ||
      /(.)\1{3,}/.test(compact);

    if (!value) {
      return {
        level: 0,
        label: 'Chưa nhập',
        message: 'Dùng ít nhất 8 ký tự; ưu tiên cụm từ dài và khó đoán.'
      };
    }

    if (predictable) {
      return {
        level: 1,
        label: 'Yếu',
        message: 'Mật khẩu có vẻ phổ biến hoặc chứa chuỗi dễ đoán. Hãy chọn cụm từ riêng, không dùng thông tin cá nhân.'
      };
    }

    if (value.length < 8) {
      return {
        level: 1,
        label: 'Yếu',
        message: 'Mật khẩu cần ít nhất 8 ký tự. Dùng cụm từ dài sẽ dễ nhớ và khó đoán hơn.'
      };
    }

    const characterGroups = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/]
      .filter((pattern) => pattern.test(value)).length;
    const level = value.length >= 16 || (value.length >= 12 && characterGroups >= 2)
      ? 4
      : value.length >= 12 ? 3 : 2;
    const messages = {
      2: 'Đạt mức tối thiểu; tăng độ dài sẽ giúp mật khẩu khó đoán hơn.',
      3: 'Khá tốt. Dùng mật khẩu riêng và tránh thông tin cá nhân.',
      4: 'Mạnh hơn. Hãy dùng riêng cho dịch vụ này và lưu bằng trình quản lý mật khẩu.'
    };

    return {
      level,
      label: ['Chưa nhập', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][level],
      message: messages[level]
    };
  }

  function updatePasswordStrength() {
    const { level, label, message } = analyzePassword(password.value);
    passwordStrength.dataset.level = String(level);
    passwordStrengthLabel.textContent = label;
    passwordStrengthMeter.dataset.level = String(level);
    passwordStrengthMeter.setAttribute('aria-valuenow', String(level));
    passwordStrengthMeter.setAttribute('aria-valuetext', label);
    passwordStrengthMessage.textContent = message;
  }

  function updateResendControls() {
    resendConfirmationButton.disabled = resendInProgress || resendCooldown > 0;
    resendConfirmationButton.textContent = resendInProgress
      ? 'Đang gửi…'
      : resendCooldown > 0
        ? `Gửi lại sau ${resendCooldown} giây`
        : emailActionType === 'recovery'
          ? 'Gửi lại liên kết khôi phục'
          : 'Gửi lại email xác nhận';
    confirmationBackButton.disabled = resendInProgress;
  }

  function startResendCooldown(seconds) {
    window.clearInterval(resendCooldownTimer);
    resendCooldown = seconds;
    updateResendControls();
    if (!seconds) return;

    resendCooldownTimer = window.setInterval(() => {
      resendCooldown = Math.max(0, resendCooldown - 1);
      updateResendControls();
      if (!resendCooldown) {
        window.clearInterval(resendCooldownTimer);
        resendCooldownTimer = undefined;
      }
    }, 1000);
  }

  function updateResetRequestControls() {
    if (mode !== 'reset') return;
    const remaining = Math.max(0, Math.ceil((resetRequestCooldown - Date.now()) / 1000));
    const busy = form.getAttribute('aria-busy') === 'true';
    submitButton.disabled = remaining > 0 || busy;
    submitButton.innerHTML = busy
      ? 'Đang gửi…'
      : remaining
        ? `Gửi lại sau ${remaining} giây`
        : 'Gửi liên kết <span aria-hidden="true">→</span>';
  }

  function readResetRequestCooldown() {
    try {
      const expiresAt = Number(window.sessionStorage.getItem(resetRequestCooldownKey));
      if (Number.isFinite(expiresAt) && expiresAt > Date.now()) return expiresAt;
      window.sessionStorage.removeItem(resetRequestCooldownKey);
    } catch (error) {
      console.warn('Không thể đọc giới hạn gửi yêu cầu khôi phục trong phiên trình duyệt.', error);
    }
    return 0;
  }

  function clearStoredResetRequestCooldown() {
    try {
      window.sessionStorage.removeItem(resetRequestCooldownKey);
    } catch (error) {
      console.warn('Không thể xóa giới hạn gửi yêu cầu khôi phục trong phiên trình duyệt.', error);
    }
  }

  function scheduleResetRequestCooldown() {
    window.clearInterval(resetRequestCooldownTimer);
    if (resetRequestCooldown <= Date.now()) {
      resetRequestCooldown = 0;
      clearStoredResetRequestCooldown();
      updateResetRequestControls();
      return;
    }

    updateResetRequestControls();
    resetRequestCooldownTimer = window.setInterval(() => {
      if (resetRequestCooldown <= Date.now()) {
        window.clearInterval(resetRequestCooldownTimer);
        resetRequestCooldownTimer = undefined;
        resetRequestCooldown = 0;
        clearStoredResetRequestCooldown();
      }
      updateResetRequestControls();
    }, 1000);
  }

  function startResetRequestCooldown(seconds) {
    resetRequestCooldown = Date.now() + seconds * 1000;
    try {
      window.sessionStorage.setItem(resetRequestCooldownKey, String(resetRequestCooldown));
    } catch (error) {
      console.warn('Không thể lưu giới hạn gửi yêu cầu khôi phục trong phiên trình duyệt.', error);
    }
    scheduleResetRequestCooldown();
  }

  function resetEmailAction() {
    confirmationPanel.hidden = true;
    confirmationEmailAddress = '';
    confirmationEmailText.textContent = '';
    confirmationNotice.hidden = true;
    emailActionType = '';
    window.clearInterval(resendCooldownTimer);
    resendCooldownTimer = undefined;
    resendCooldown = 0;
    resendInProgress = false;
    updateResendControls();
  }

  function showEmailAction(type, email) {
    emailActionType = type;
    confirmationEmailAddress = email;
    confirmationEmailText.textContent = email;
    confirmationEyebrow.textContent = type === 'recovery' ? 'KHÔI PHỤC MẬT KHẨU' : 'XÁC NHẬN EMAIL';
    confirmationCopy.textContent = type === 'recovery'
      ? 'Nếu email này có tài khoản, liên kết khôi phục sẽ được gửi đến'
      : 'Email xác nhận đã được gửi đến';
    confirmationHelp.textContent = type === 'recovery'
      ? 'Mở liên kết trong email để đặt mật khẩu mới. Nếu chưa thấy thư, hãy kiểm tra mục thư rác hoặc Quảng cáo.'
      : 'Mở liên kết trong email để kích hoạt tài khoản. Nếu chưa thấy thư, hãy kiểm tra mục thư rác hoặc Quảng cáo.';
    confirmationPanel.hidden = false;
    accountSession.hidden = true;
    accountTabs.hidden = true;
    form.hidden = true;
    captchaContainer.hidden = !captchaEnabled;
    notice.hidden = true;
    $('#account-title').innerHTML = type === 'recovery'
      ? 'Kiểm tra <span>hộp thư.</span>'
      : 'Kiểm tra <span>email của bạn.</span>';
    $('.account-intro').textContent = type === 'recovery'
      ? 'Dùng liên kết trong email để tiếp tục khôi phục tài khoản.'
      : 'Xác nhận địa chỉ email để kích hoạt tài khoản Khuôn Video Studio.';
    confirmationNotice.textContent = type === 'recovery'
      ? 'Nếu thư không đến, hãy kiểm tra Spam/Quảng cáo hoặc gửi lại liên kết sau khi hết thời gian chờ.'
      : 'Hãy mở liên kết trong email. Nếu chưa thấy thư, hãy kiểm tra mục thư rác hoặc Quảng cáo.';
    confirmationNotice.dataset.state = 'success';
    confirmationNotice.hidden = false;
    startResendCooldown(60);
  }

  async function resendEmailAction() {
    if (!client || !confirmationEmailAddress || resendCooldown || resendInProgress) return;
    if (captchaEnabled && !captchaToken) {
      confirmationNotice.textContent = captchaLoadFailed
        ? 'Không thể xác minh bảo mật. Hãy tải lại trang rồi thử lại.'
        : 'Hoàn tất xác minh bảo mật trước khi gửi lại email.';
      confirmationNotice.dataset.state = 'error';
      confirmationNotice.hidden = false;
      return;
    }

    const requestCaptchaOptions = captchaOptions(captchaToken);
    resendInProgress = true;
    updateResendControls();
    confirmationNotice.textContent = emailActionType === 'recovery'
      ? 'Đang gửi lại liên kết khôi phục…'
      : 'Đang gửi lại email xác nhận…';
    confirmationNotice.dataset.state = 'info';
    confirmationNotice.hidden = false;
    try {
      const { error } = emailActionType === 'recovery'
        ? await client.auth.resetPasswordForEmail(confirmationEmailAddress, {
          redirectTo: `${window.location.origin}${window.location.pathname}?password-reset=1`,
          ...requestCaptchaOptions
        })
        : await client.auth.resend({
          type: 'signup',
          email: confirmationEmailAddress,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
            ...requestCaptchaOptions
          }
        });
      if (error) throw error;
      startResendCooldown(60);
      if (emailActionType === 'recovery') startResetRequestCooldown(60);
      confirmationNotice.textContent = emailActionType === 'recovery'
        ? 'Nếu email này có tài khoản, liên kết khôi phục sẽ được gửi đến địa chỉ này.'
        : 'Nếu tài khoản cần xác nhận, email sẽ được gửi lại đến địa chỉ này.';
      confirmationNotice.dataset.state = 'success';
    } catch (error) {
      const message = emailActionType === 'recovery'
        ? resetRequestErrorMessage(error)
        : authErrorMessage(error);
      confirmationNotice.textContent = `Chưa gửi lại được email. ${message}`;
      confirmationNotice.dataset.state = 'error';
    } finally {
      resendInProgress = false;
      updateResendControls();
      resetCaptcha();
    }
  }

  function setSessionState(session) {
    const user = session?.user;
    const active = Boolean(user);
    if (
      hasActiveSession &&
      (!active || activeUser?.id !== user.id)
    ) {
      roleResolutionId += 1;
      roleCheckInProgress = false;
      roleRetryButton.disabled = false;
    }
    activeUser = active ? user : null;
    accountSession.hidden = !active;
    accountTabs.hidden = active;
    form.hidden = active;
    captchaContainer.hidden = !captchaEnabled || active || mode === 'update';

    if (active) {
      $('#account-title').innerHTML = 'Bạn đã <span>đăng nhập.</span>';
      $('.account-intro').textContent = 'Phiên tài khoản đang hoạt động. Bạn có thể tiếp tục vào phòng dựng.';
      sessionEmail.textContent = user.email || 'Email không khả dụng';
      if (!hasActiveSession) {
        sessionHomeLink.hidden = true;
        roleRetryButton.hidden = true;
        notice.hidden = true;
      }
    } else if (hasActiveSession) {
      $('#account-title').innerHTML = 'Chào bạn <span>quay lại.</span>';
      $('.account-intro').textContent = 'Đăng nhập để tiếp tục câu chuyện sáng tạo của bạn.';
      sessionHomeLink.hidden = true;
      roleRetryButton.hidden = true;
      setMode('signin');
    }

    hasActiveSession = active;
  }

  function clearErrors() {
    ['email', 'password', 'confirm'].forEach((field) => {
      const input = field === 'confirm' ? confirmPassword : $(`#${field}`);
      const error = $(`#${field}-error`);
      if (!input || !error) return;
      input.removeAttribute('aria-invalid');
      error.textContent = '';
    });
  }

  function setError(input, message, errorElement) {
    input.setAttribute('aria-invalid', 'true');
    errorElement.textContent = message;
  }

  function setMode(nextMode) {
    mode = nextMode;
    resetPasswordVisibility();
    resetEmailAction();
    if (accountSession.hidden) {
      accountTabs.hidden = false;
      form.hidden = false;
    }
    const registering = mode === 'register';
    const changingPassword = mode === 'update';
    captchaContainer.hidden = !captchaEnabled || hasActiveSession || changingPassword;
    const showingConfirm = registering || changingPassword;
    passwordStrength.hidden = !showingConfirm;
    updatePasswordStrength();
    signInTab.setAttribute('aria-pressed', String(mode === 'signin'));
    registerTab.setAttribute('aria-pressed', String(registering));
    signInTab.classList.toggle('is-hidden', mode === 'update');
    registerTab.classList.toggle('is-hidden', mode === 'update');
    $('#confirm-field').classList.toggle('is-hidden', !showingConfirm);
    $('#signin-options').classList.toggle('is-hidden', mode !== 'signin');
    password.closest('.account-field').classList.toggle('is-hidden', mode === 'reset');
    password.autocomplete = showingConfirm ? 'new-password' : 'current-password';

    const copy = {
      signin: ['Chào bạn <span>quay lại.</span>', 'Đăng nhập để tiếp tục câu chuyện sáng tạo của bạn.', 'Đăng nhập'],
      register: ['Bắt đầu <span>tạo video.</span>', 'Tạo tài khoản để chuẩn bị cho không gian sáng tạo của bạn.', 'Tạo tài khoản'],
      reset: ['Khôi phục <span>tài khoản.</span>', 'Nhập email để nhận liên kết đặt lại mật khẩu.', 'Gửi liên kết'],
      update: ['Đặt lại <span>mật khẩu.</span>', 'Chọn mật khẩu mới cho tài khoản của bạn.', 'Cập nhật mật khẩu']
    }[mode];
    $('#account-title').innerHTML = copy[0];
    $('.account-intro').textContent = copy[1];
    submitButton.innerHTML = `${copy[2]} <span aria-hidden="true">→</span>`;
    notice.hidden = true;
    clearErrors();
    updateResetRequestControls();

    if (mode === 'reset') emailInput.focus();
    else if (mode === 'signin') signInTab.focus();
    else emailInput.focus();
  }

  function setAuthBusy(busy) {
    signInTab.disabled = busy;
    registerTab.disabled = busy;
    forgotPasswordButton.disabled = busy;
    form.setAttribute('aria-busy', String(busy));
  }

  function validate() {
    clearErrors();
    let valid = true;
    const emailError = $('#email-error');
    if (!emailInput.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
      setError(emailInput, 'Nhập địa chỉ email hợp lệ.', emailError);
      valid = false;
    }

    if (mode !== 'reset') {
      const passwordError = $('#password-error');
      if (!password.value) {
        setError(password, 'Nhập mật khẩu để tiếp tục.', passwordError);
        valid = false;
      } else if ((mode === 'register' || mode === 'update') && password.value.length < 8) {
        setError(password, 'Mật khẩu cần có ít nhất 8 ký tự.', passwordError);
        valid = false;
      }
    }

    if (mode === 'register' || mode === 'update') {
      const confirmError = $('#confirm-error');
      if (!confirmPassword.value) {
        setError(confirmPassword, 'Hãy nhập lại mật khẩu.', confirmError);
        valid = false;
      } else if (confirmPassword.value !== password.value) {
        setError(confirmPassword, 'Hai mật khẩu chưa khớp.', confirmError);
        valid = false;
      }
    }

    form.querySelector('[aria-invalid="true"]')?.focus();
    return valid;
  }

  function setPasswordVisibility(input, button, visible, label) {
    input.type = visible ? 'text' : 'password';
    button.textContent = visible ? 'Ẩn' : 'Hiện';
    button.setAttribute('aria-pressed', String(visible));
    button.setAttribute('aria-label', `${visible ? 'Ẩn' : 'Hiện'} ${label}`);
  }

  function resetPasswordVisibility() {
    setPasswordVisibility(password, passwordToggle, false, 'mật khẩu');
    setPasswordVisibility(confirmPassword, confirmPasswordToggle, false, 'mật khẩu xác nhận');
  }

  function showPassword(input, button, label) {
    const visible = input.type === 'password';
    setPasswordVisibility(input, button, visible, label);
  }

  function authErrorMessage(error) {
    if (error?.code === 'invalid_credentials') return 'Email hoặc mật khẩu chưa đúng.';
    if (error?.code === 'email_not_confirmed') return 'Bạn cần xác nhận email trước khi đăng nhập.';
    if (error?.code === 'weak_password') return 'Mật khẩu chưa đủ mạnh. Hãy chọn mật khẩu khác.';
    if (error?.code === 'user_already_exists') return 'Email này đã được đăng ký. Hãy đăng nhập.';
    if (error?.code === 'captcha_failed') return 'Xác minh bảo mật thất bại. Hãy tải lại CAPTCHA hoặc kiểm tra cấu hình Turnstile.';
    if (error?.status === 429 || error?.code === 'over_request_rate_limit') return 'Có quá nhiều yêu cầu trong thời gian ngắn. Hãy đợi một lúc rồi thử lại.';
    if (error?.code === 'over_email_send_rate_limit') return 'Email xác nhận vừa được gửi gần đây. Hãy đợi trước khi thử lại.';
    if (!navigator.onLine) return 'Bạn đang ngoại tuyến. Hãy kết nối mạng rồi thử lại.';
    if (error?.name === 'TypeError') return 'Không kết nối được dịch vụ tài khoản. Hãy kiểm tra kết nối mạng hoặc thử lại sau.';
    return error?.message || 'Không thể xử lý yêu cầu. Hãy thử lại.';
  }

  function resetRequestErrorMessage(error) {
    if (isNetworkError(error)) {
      return 'Không thể kết nối để gửi email. Kiểm tra mạng rồi thử lại.';
    }
    if (error?.code === 'captcha_failed') {
      return 'Xác minh bảo mật thất bại. Hãy tải lại CAPTCHA hoặc kiểm tra cấu hình Turnstile.';
    }
    if (error?.status === 429 || error?.code === 'over_request_rate_limit' || error?.code === 'over_email_send_rate_limit') {
      return 'Đã yêu cầu gửi email quá nhanh. Hãy đợi một lúc rồi thử lại.';
    }
    return 'Không thể gửi yêu cầu khôi phục lúc này. Hãy thử lại sau.';
  }

  function isNetworkError(error) {
    return !navigator.onLine ||
      error?.name === 'TypeError' ||
      error?.name === 'AuthRetryableFetchError' ||
      /failed to fetch|network request|connection (lost|failed)|timed out/i.test(error?.message || '');
  }

  function recoveryLinkErrorMessage(error) {
    const code = `${error?.code || ''} ${recoveryCallback.errorCode} ${recoveryCallback.error}`.toLowerCase();
    const details = `${error?.message || ''} ${recoveryCallback.errorDescription}`.toLowerCase();
    if (isNetworkError(error)) {
      return 'Không thể kiểm tra liên kết do mất kết nối. Hãy kết nối mạng rồi yêu cầu gửi liên kết mới.';
    }
    if (/redirect|url_not_allowed|redirect_uri/.test(`${code} ${details}`)) {
      return 'Liên kết quay về địa chỉ chưa được cho phép trong Supabase. Hãy kiểm tra Redirect URLs hoặc yêu cầu liên kết mới sau khi cấu hình.';
    }
    if (/otp_expired|expired|has been used|already been used|already used/.test(`${code} ${details}`)) {
      return 'Liên kết khôi phục đã hết hạn hoặc đã được sử dụng. Hãy nhập email để yêu cầu liên kết mới.';
    }
    if (/flow_state_not_found|session_not_found|token_not_found|invalid|bad_jwt|access_denied/.test(`${code} ${details}`)) {
      return 'Liên kết khôi phục không hợp lệ. Hãy nhập email để yêu cầu liên kết mới.';
    }
    return 'Chưa thể xác thực liên kết khôi phục. Liên kết có thể hết hạn hoặc không hợp lệ; hãy nhập email để yêu cầu liên kết mới.';
  }

  function clearRecoveryCallbackUrl() {
    const callbackUrl = new URL(window.location.href);
    [
      'password-reset',
      'error',
      'error_code',
      'error_description',
      'code',
      'token_hash',
      'access_token',
      'refresh_token',
      'expires_in',
      'expires_at',
      'token_type'
    ].forEach((parameter) => callbackUrl.searchParams.delete(parameter));
    if (callbackUrl.searchParams.get('type') === 'recovery') {
      callbackUrl.searchParams.delete('type');
    }
    callbackUrl.hash = '';
    window.history.replaceState(
      window.history.state,
      '',
      `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`
    );
  }

  function showRecoveryLinkError(error) {
    window.clearTimeout(recoveryValidationTimer);
    hasRecoverySession = false;
    recoverySession = null;
    isPasswordRecovery = false;
    clearRecoveryCallbackUrl();
    setMode('reset');
    showNotice(recoveryLinkErrorMessage(error), 'error');
  }

  function scheduleRecoveryValidationFailure(error) {
    window.clearTimeout(recoveryValidationTimer);
    recoveryValidationTimer = window.setTimeout(() => {
      if (!hasRecoverySession) showRecoveryLinkError(error);
    }, 300);
  }

  function activateRecoverySession(session) {
    if (!session?.user?.id || !session.access_token) {
      showRecoveryLinkError();
      return;
    }
    window.clearTimeout(recoveryValidationTimer);
    hasRecoverySession = true;
    recoverySession = session;
    clearRecoveryCallbackUrl();
    setSessionState(null);
    setMode('update');
    showNotice('Đặt mật khẩu mới cho tài khoản của bạn.', 'info');
  }

  function isRecoveryTokenError(error) {
    return /otp_expired|flow_state_expired|invalid_grant|bad_jwt|session_not_found|invalid.*token|token.*invalid|token.*expired/i
      .test(`${error?.code || ''} ${error?.message || ''}`);
  }

  function showRoleResolutionError(error) {
    if (error?.code === 'profile_missing') {
      showNotice('Đăng nhập thành công nhưng chưa tìm thấy hồ sơ trong profiles. Hãy kiểm tra hoặc chạy supabase/setup.sql; bạn có thể thử lại hoặc đăng xuất.', 'error');
    } else if (error?.code === 'invalid_profile_role') {
      showNotice('Hồ sơ có quyền không hợp lệ. Hãy nhờ quản trị viên kiểm tra role trong profiles; bạn có thể thử lại hoặc đăng xuất.', 'error');
    } else {
      showNotice(`Đăng nhập thành công nhưng chưa xác định được quyền tài khoản. Bạn có thể thử lại hoặc đăng xuất. ${authErrorMessage(error)}`, 'error');
    }
    roleRetryButton.hidden = false;
  }

  async function getUserRole(userId) {
    const { data, error } = await client
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      const missingProfileError = new Error('No profile exists for this account.');
      missingProfileError.code = 'profile_missing';
      throw missingProfileError;
    }
    if (!['admin', 'user'].includes(data.role)) {
      const invalidRoleError = new Error('The account profile has an unsupported role.');
      invalidRoleError.code = 'invalid_profile_role';
      throw invalidRoleError;
    }
    return data.role;
  }

  async function continueAfterSignIn(user) {
    if (!user?.id || roleCheckInProgress) return;
    const requestId = ++roleResolutionId;
    roleCheckInProgress = true;
    sessionHomeLink.hidden = true;
    roleRetryButton.hidden = true;
    roleRetryButton.disabled = true;
    showNotice('Đang kiểm tra quyền tài khoản…', 'info');
    try {
      const role = await getUserRole(user.id);
      if (requestId !== roleResolutionId || activeUser?.id !== user.id) return;
      const destination = role === 'admin' ? 'admin.html' : 'index.html';
      sessionHomeLink.href = destination;
      sessionHomeLink.hidden = false;
      window.location.assign(destination);
    } catch (error) {
      if (requestId !== roleResolutionId || activeUser?.id !== user.id) return;
      showRoleResolutionError(error);
    } finally {
      if (requestId === roleResolutionId) {
        roleCheckInProgress = false;
        roleRetryButton.disabled = false;
      }
    }
  }

  async function submitAuth() {
    if (mode === 'reset' && resetRequestCooldown > Date.now()) {
      const remaining = Math.ceil((resetRequestCooldown - Date.now()) / 1000);
      updateResetRequestControls();
      showNotice(`Vui lòng đợi ${remaining} giây trước khi gửi yêu cầu khôi phục tiếp theo.`, 'info');
      return;
    }
    if (mode === 'update' && (!hasRecoverySession || !recoverySession?.user?.id)) {
      showRecoveryLinkError();
      return;
    }
    if (!validate()) return;
    if (!client) {
      if (!navigator.onLine) {
        showNotice('Bạn đang ngoại tuyến. Hãy kết nối mạng rồi thử lại.', 'error');
      } else if (!hasConfig) {
        showNotice('Chưa kết nối Supabase. Hãy điền URL dự án và publishable key trong supabase-config.js.', 'error');
      } else {
        showNotice('Không tải được thư viện xác thực. Hãy kiểm tra kết nối mạng rồi tải lại trang.', 'error');
      }
      return;
    }

    const captchaProtectedAction = ['signin', 'register', 'reset'].includes(mode);
    const captchaRequestToken = captchaProtectedAction ? getCaptchaToken() : undefined;
    if (captchaEnabled && captchaProtectedAction && !captchaRequestToken) return;
    const captchaRequestOptions = captchaOptions(captchaRequestToken);
    const originalLabel = submitButton.innerHTML;
    submitButton.disabled = true;
    setAuthBusy(true);
    submitButton.textContent = 'Đang xử lý…';
    try {
      const email = emailInput.value.trim().toLowerCase();

      if (mode === 'signin') {
        const { data, error } = await client.auth.signInWithPassword({
          email,
          password: password.value,
          ...(captchaRequestToken ? { options: captchaRequestOptions } : {})
        });
        if (error) throw error;
        await continueAfterSignIn(data.user);
      } else if (mode === 'register') {
        const { data, error } = await client.auth.signUp({
          email,
          password: password.value,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
            ...captchaRequestOptions
          }
        });
        if (error) throw error;
        if (data.session && data.user) {
          showNotice('Tài khoản đã được tạo. Đang mở Khuôn Video Studio…', 'success');
          await continueAfterSignIn(data.user);
        } else {
          const recipient = data.user?.email || email;
          form.reset();
          updatePasswordStrength();
          showEmailAction('signup', recipient);
        }
      } else if (mode === 'reset') {
        showNotice('Đang gửi yêu cầu khôi phục…', 'info');
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${window.location.pathname}?password-reset=1`,
          ...captchaRequestOptions
        });
        if (error) throw error;
        startResetRequestCooldown(60);
        form.reset();
        updatePasswordStrength();
        showEmailAction('recovery', email);
      } else if (mode === 'update') {
        const { error: updateError } = await client.auth.updateUser({ password: password.value });
        if (updateError) throw updateError;
        passwordUpdateCompleted = true;
        hasRecoverySession = false;
        recoverySession = null;
        isPasswordRecovery = false;
        form.reset();
        updatePasswordStrength();

        let signOutError;
        try {
          const { error } = await client.auth.signOut();
          signOutError = error;
        } catch (error) {
          signOutError = error;
        }
        if (signOutError) {
          let currentSession = null;
          let sessionCheckFailed = false;
          try {
            const { data, error } = await client.auth.getSession();
            if (error) throw error;
            currentSession = data.session;
          } catch {
            sessionCheckFailed = true;
          }

          setSessionState(currentSession);
          if (currentSession?.user) {
            retrySignoutButton.hidden = true;
          } else {
            setMode('signin');
            retrySignoutButton.hidden = false;
          }
          showNotice(
            `Mật khẩu đã được cập nhật, nhưng chưa thể xác nhận đăng xuất.${sessionCheckFailed ? ' Không kiểm tra được trạng thái phiên.' : ' Hãy thử đăng xuất lại.'}`,
            'error'
          );
          return;
        }

        passwordUpdateCompleted = false;
        retrySignoutButton.hidden = true;
        setSessionState(null);
        setMode('signin');
        showNotice('Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.', 'success');
      }
    } catch (error) {
      if (mode === 'update' && isRecoveryTokenError(error)) {
        showRecoveryLinkError(error);
      } else if (mode === 'reset') {
        showNotice(resetRequestErrorMessage(error), 'error');
      } else {
        showNotice(authErrorMessage(error), 'error');
      }
    } finally {
      submitButton.disabled = false;
      setAuthBusy(false);
      updateResetRequestControls();
      if (submitButton.textContent === 'Đang xử lý…') submitButton.innerHTML = originalLabel;
      if (captchaProtectedAction) resetCaptcha();
    }
  }

  signInTab.addEventListener('click', () => setMode('signin'));
  registerTab.addEventListener('click', () => setMode('register'));
  passwordToggle.addEventListener('click', () => showPassword(password, passwordToggle, 'mật khẩu'));
  confirmPasswordToggle.addEventListener('click', () => showPassword(confirmPassword, confirmPasswordToggle, 'mật khẩu xác nhận'));
  forgotPasswordButton.addEventListener('click', () => setMode('reset'));
  resendConfirmationButton.addEventListener('click', resendEmailAction);
  confirmationBackButton.addEventListener('click', () => {
    const email = confirmationEmailAddress;
    setMode('signin');
    emailInput.value = email;
    emailInput.focus();
  });
  roleRetryButton.addEventListener('click', () => {
    if (activeUser) continueAfterSignIn(activeUser);
  });
  signOutButton.addEventListener('click', async () => {
    if (!client) return;
    signOutButton.disabled = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      const passwordWasUpdated = passwordUpdateCompleted;
      retrySignoutButton.hidden = true;
      passwordUpdateCompleted = false;
      setSessionState(null);
      showNotice(
        passwordWasUpdated
          ? 'Mật khẩu đã được cập nhật và tài khoản đã đăng xuất.'
          : 'Bạn đã đăng xuất khỏi tài khoản.',
        'success'
      );
    } catch (error) {
      showNotice(
        passwordUpdateCompleted
          ? `Mật khẩu đã được cập nhật, nhưng chưa thể đăng xuất. ${authErrorMessage(error)}`
          : authErrorMessage(error),
        'error'
      );
    } finally {
      signOutButton.disabled = false;
    }
  });
  retrySignoutButton.addEventListener('click', async () => {
    if (!client) return;
    retrySignoutButton.disabled = true;
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      retrySignoutButton.hidden = true;
      passwordUpdateCompleted = false;
      setSessionState(null);
      setMode('signin');
      showNotice('Mật khẩu đã được cập nhật và tài khoản đã đăng xuất.', 'success');
    } catch (error) {
      showNotice(
        `Mật khẩu đã được cập nhật, nhưng chưa thể đăng xuất. ${authErrorMessage(error)}`,
        'error'
      );
    } finally {
      retrySignoutButton.disabled = false;
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAuth();
  });
  form.addEventListener('input', (event) => {
    const error = fieldErrors.get(event.target.id);
    if (error && event.target.getAttribute('aria-invalid') === 'true') {
      event.target.removeAttribute('aria-invalid');
      error.textContent = '';
    }
    if (event.target === password) {
      updatePasswordStrength();
      if ((mode === 'register' || mode === 'update') && confirmPassword.value) {
        const confirmError = fieldErrors.get('confirm-password');
        if (confirmPassword.value !== password.value) {
          setError(confirmPassword, 'Hai mật khẩu chưa khớp.', confirmError);
        } else {
          confirmPassword.removeAttribute('aria-invalid');
          confirmError.textContent = '';
        }
      }
    }
  });

  resetRequestCooldown = readResetRequestCooldown();
  scheduleResetRequestCooldown();
  setMode(isPasswordRecovery ? 'reset' : 'signin');
  initializeCaptcha();
  if (client) {
    let authEventReceived = false;
    let sessionInitializationHandled = false;
    client.auth.onAuthStateChange((event, session) => {
      authEventReceived = true;
      if (event === 'PASSWORD_RECOVERY') {
        activateRecoverySession(session);
        return;
      }
      if (event === 'INITIAL_SESSION') {
        if (sessionInitializationHandled) return;
        sessionInitializationHandled = true;
        if (isPasswordRecovery) {
          if (recoveryCallback.errorCode || recoveryCallback.errorDescription) {
            showRecoveryLinkError();
          } else {
            scheduleRecoveryValidationFailure();
          }
          return;
        }
        if (mode === 'update') {
          return;
        }
        setSessionState(session);
        if (session?.user) continueAfterSignIn(session.user);
        return;
      }
      if (event === 'SIGNED_IN') {
        if (mode === 'update' || hasRecoverySession || isPasswordRecovery) return;
        setSessionState(session);
        if (session?.user) continueAfterSignIn(session.user);
        return;
      }
      if (event === 'SIGNED_OUT' && isPasswordRecovery) {
        showRecoveryLinkError();
        return;
      }
      if (mode !== 'update') setSessionState(session);
    });
    client.auth.getSession().then(({ data, error }) => {
      if (authEventReceived || sessionInitializationHandled) return;
      sessionInitializationHandled = true;
      if (error) {
        if (isPasswordRecovery) showRecoveryLinkError(error);
        else showNotice(`Không thể kiểm tra phiên tài khoản. ${authErrorMessage(error)}`, 'error');
        return;
      }
      if (isPasswordRecovery) {
        scheduleRecoveryValidationFailure();
        return;
      }
      setSessionState(data.session);
      if (data.session?.user) continueAfterSignIn(data.session.user);
    }).catch((error) => {
      if (!authEventReceived) {
        if (isPasswordRecovery) showRecoveryLinkError(error);
        else showNotice(`Không thể kiểm tra phiên tài khoản. ${authErrorMessage(error)}`, 'error');
      }
    });
  } else if (isPasswordRecovery) {
    showRecoveryLinkError();
  } else if (!hasConfig) {
    showNotice('Để bật tài khoản, hãy cấu hình URL dự án và publishable key trong supabase-config.js.', 'error');
  } else {
    showNotice('Không tải được thư viện xác thực. Hãy kiểm tra kết nối mạng rồi tải lại trang.', 'error');
  }
})();
