(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const form = $('#account-form');
  const signInTab = $('#signin-tab');
  const registerTab = $('#register-tab');
  const emailInput = $('#email');
  const password = $('#password');
  const confirmPassword = $('#confirm-password');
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
  const confirmationPanel = $('#signup-confirmation');
  const confirmationEmailText = $('#confirmation-email');
  const confirmationNotice = $('#confirmation-notice');
  const resendConfirmationButton = $('#resend-confirmation');
  const confirmationBackButton = $('#confirmation-back-login');
  const isPasswordRecovery = window.location.search.includes('password-reset=1');
  let mode = 'signin';
  let hasActiveSession = false;
  let activeUser = null;
  let roleResolutionId = 0;
  let roleCheckInProgress = false;
  let reconnectTimeout;
  let confirmationEmailAddress = '';
  let resendCooldown = 0;
  let resendCooldownTimer;
  let resendInProgress = false;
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
  const commonPasswords = new Set([
    'password', 'password123', 'qwerty', 'qwerty123', 'letmein',
    'welcome1', 'admin123', 'iloveyou', 'abc123', '12345678',
    '11111111', '00000000'
  ]);

  function showNotice(message, state = 'info') {
    notice.textContent = message;
    notice.dataset.state = state;
    notice.hidden = false;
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

  function resetSignupConfirmation() {
    confirmationPanel.hidden = true;
    confirmationEmailAddress = '';
    confirmationEmailText.textContent = '';
    confirmationNotice.hidden = true;
    window.clearInterval(resendCooldownTimer);
    resendCooldownTimer = undefined;
    resendCooldown = 0;
    resendInProgress = false;
    updateResendControls();
  }

  function showSignupConfirmation(email) {
    confirmationEmailAddress = email;
    confirmationEmailText.textContent = email;
    confirmationPanel.hidden = false;
    accountSession.hidden = true;
    accountTabs.hidden = true;
    form.hidden = true;
    notice.hidden = true;
    $('#account-title').innerHTML = 'Kiểm tra <span>email của bạn.</span>';
    $('.account-intro').textContent = 'Xác nhận địa chỉ email để kích hoạt tài khoản Khuôn Video Studio.';
    confirmationNotice.textContent = 'Hãy mở liên kết trong email. Nếu chưa thấy thư, hãy kiểm tra mục thư rác hoặc Quảng cáo.';
    confirmationNotice.dataset.state = 'success';
    confirmationNotice.hidden = false;
    startResendCooldown(60);
  }

  async function resendSignupConfirmation() {
    if (!client || !confirmationEmailAddress || resendCooldown || resendInProgress) return;
    resendInProgress = true;
    startResendCooldown(60);
    confirmationNotice.textContent = 'Đang gửi lại email xác nhận…';
    confirmationNotice.dataset.state = 'info';
    confirmationNotice.hidden = false;
    try {
      const { error } = await client.auth.resend({
        type: 'signup',
        email: confirmationEmailAddress,
        options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
      });
      if (error) throw error;
      confirmationNotice.textContent = 'Nếu tài khoản cần xác nhận, email sẽ được gửi lại đến địa chỉ này.';
      confirmationNotice.dataset.state = 'success';
    } catch (error) {
      confirmationNotice.textContent = `Chưa gửi lại được email. ${authErrorMessage(error)}`;
      confirmationNotice.dataset.state = 'error';
    } finally {
      resendInProgress = false;
      updateResendControls();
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
    resetSignupConfirmation();
    if (accountSession.hidden) {
      accountTabs.hidden = false;
      form.hidden = false;
    }
    const registering = mode === 'register';
    const changingPassword = mode === 'update';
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

  function showPassword(input, button) {
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.textContent = visible ? 'Ẩn' : 'Hiện';
    button.setAttribute('aria-pressed', String(visible));
    button.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  }

  function authErrorMessage(error) {
    if (error?.code === 'invalid_credentials') return 'Email hoặc mật khẩu chưa đúng.';
    if (error?.code === 'email_not_confirmed') return 'Bạn cần xác nhận email trước khi đăng nhập.';
    if (error?.code === 'weak_password') return 'Mật khẩu chưa đủ mạnh. Hãy chọn mật khẩu khác.';
    if (error?.code === 'user_already_exists') return 'Email này đã được đăng ký. Hãy đăng nhập.';
    if (error?.code === 'over_email_send_rate_limit') return 'Email xác nhận vừa được gửi gần đây. Hãy đợi trước khi thử lại.';
    if (!navigator.onLine) return 'Bạn đang ngoại tuyến. Hãy kết nối mạng rồi thử lại.';
    if (error?.name === 'TypeError') return 'Không kết nối được dịch vụ tài khoản. Hãy kiểm tra kết nối mạng hoặc thử lại sau.';
    return error?.message || 'Không thể xử lý yêu cầu. Hãy thử lại.';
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

    const originalLabel = submitButton.innerHTML;
    submitButton.disabled = true;
    setAuthBusy(true);
    submitButton.textContent = 'Đang xử lý…';
    try {
      const email = emailInput.value.trim().toLowerCase();

      if (mode === 'signin') {
        const { data, error } = await client.auth.signInWithPassword({ email, password: password.value });
        if (error) throw error;
        await continueAfterSignIn(data.user);
      } else if (mode === 'register') {
        const { data, error } = await client.auth.signUp({
          email,
          password: password.value,
          options: { emailRedirectTo: `${window.location.origin}${window.location.pathname}` }
        });
        if (error) throw error;
        if (data.session && data.user) {
          showNotice('Tài khoản đã được tạo. Đang mở Khuôn Video Studio…', 'success');
          await continueAfterSignIn(data.user);
        } else {
          const recipient = data.user?.email || email;
          form.reset();
          updatePasswordStrength();
          showSignupConfirmation(recipient);
        }
      } else if (mode === 'reset') {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${window.location.pathname}?password-reset=1`
        });
        if (error) throw error;
        showNotice('Nếu email này có tài khoản, liên kết đặt lại mật khẩu sẽ được gửi đến hộp thư.', 'success');
      } else if (mode === 'update') {
        const { error } = await client.auth.updateUser({ password: password.value });
        if (error) throw error;
        await client.auth.signOut();
        form.reset();
        setMode('signin');
        showNotice('Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.', 'success');
      }
    } catch (error) {
      showNotice(authErrorMessage(error), 'error');
    } finally {
      submitButton.disabled = false;
      setAuthBusy(false);
      if (submitButton.textContent === 'Đang xử lý…') submitButton.innerHTML = originalLabel;
    }
  }

  signInTab.addEventListener('click', () => setMode('signin'));
  registerTab.addEventListener('click', () => setMode('register'));
  $('#password-toggle').addEventListener('click', (event) => showPassword(password, event.currentTarget));
  $('#confirm-toggle').addEventListener('click', (event) => showPassword(confirmPassword, event.currentTarget));
  forgotPasswordButton.addEventListener('click', () => setMode('reset'));
  resendConfirmationButton.addEventListener('click', resendSignupConfirmation);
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
      setSessionState(null);
      showNotice('Bạn đã đăng xuất khỏi tài khoản.', 'success');
    } catch (error) {
      showNotice(authErrorMessage(error), 'error');
    } finally {
      signOutButton.disabled = false;
    }
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitAuth();
  });
  form.addEventListener('input', (event) => {
    const error = event.target.id && $(`#${event.target.id}-error`);
    if (error && event.target.getAttribute('aria-invalid') === 'true') {
      event.target.removeAttribute('aria-invalid');
      error.textContent = '';
    }
    if (event.target === password) updatePasswordStrength();
  });

  setMode('signin');
  if (client) {
    let authEventReceived = false;
    let sessionInitializationHandled = false;
    client.auth.onAuthStateChange((event, session) => {
      authEventReceived = true;
      if (event === 'PASSWORD_RECOVERY') {
        setSessionState(null);
        setMode('update');
        showNotice('Đặt mật khẩu mới cho tài khoản của bạn.', 'info');
        return;
      }
      if (event === 'INITIAL_SESSION') {
        if (sessionInitializationHandled) return;
        sessionInitializationHandled = true;
        if (isPasswordRecovery || mode === 'update') {
          setSessionState(null);
          return;
        }
        setSessionState(session);
        if (session?.user) continueAfterSignIn(session.user);
        return;
      }
      if (mode !== 'update') setSessionState(session);
    });
    client.auth.getSession().then(({ data, error }) => {
      if (authEventReceived || sessionInitializationHandled) return;
      sessionInitializationHandled = true;
      if (error) {
        showNotice(`Không thể kiểm tra phiên tài khoản. ${authErrorMessage(error)}`, 'error');
        return;
      }
      if (isPasswordRecovery) {
        setSessionState(null);
        return;
      }
      setSessionState(data.session);
      if (data.session?.user) continueAfterSignIn(data.session.user);
    }).catch((error) => {
      if (!authEventReceived) {
        showNotice(`Không thể kiểm tra phiên tài khoản. ${authErrorMessage(error)}`, 'error');
      }
    });
  } else if (!hasConfig) {
    showNotice('Để bật tài khoản, hãy cấu hình URL dự án và publishable key trong supabase-config.js.', 'error');
  } else {
    showNotice('Không tải được thư viện xác thực. Hãy kiểm tra kết nối mạng rồi tải lại trang.', 'error');
  }
  if (client && isPasswordRecovery) {
    setMode('update');
    showNotice('Đặt mật khẩu mới cho tài khoản của bạn.', 'info');
  }
})();
