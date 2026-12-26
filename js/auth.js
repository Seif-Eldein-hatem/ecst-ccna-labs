// Authentication module: login, user registration, and logout

let mode = 'login';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Set or clear an inline validation error under a field
function setFieldError(id, msg) {
  const input = $(id);
  const errEl = $('err-' + id);
  if (input) {
    input.classList.toggle('is-invalid', Boolean(msg));
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  if (errEl) {
    errEl.textContent = msg || '';
  }
}

function clearFieldError(id) {
  setFieldError(id, '');
}

// Toggle password visibility for a given input id
function togglePw(id, btn) {
  const input = $(id);
  if (!input) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  if (btn) {
    btn.textContent = show ? 'Hide' : 'Show';
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
  }
}

// Live password strength hint (register mode only)
function updatePwStrength() {
  const pwInput = $('pw');
  const hint = $('pw-strength');
  if (!pwInput || !hint) return;
  const pw = pwInput.value;
  if (!pw) {
    hint.textContent = 'Use at least 6 characters.';
    hint.className = 'pw-strength';
    return;
  }
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (pw.length < 6 || score <= 2) {
    hint.textContent = pw.length < 6 ? 'Too short (minimum 6 characters)' : 'Weak — add numbers or symbols';
    hint.className = 'pw-strength is-weak';
  } else if (score <= 3) {
    hint.textContent = 'Fair — longer or mixed characters are stronger';
    hint.className = 'pw-strength is-fair';
  } else {
    hint.textContent = 'Strong password';
    hint.className = 'pw-strength is-strong';
  }
}

function auth() {
  const isReg = mode === 'reg';
  return `<main id="main-content" class="auth" tabindex="-1"><img src="${LOGO}" class="auth-logo" alt="ECST"><h1 class="auth-title">${isReg ? 'Create account' : 'Welcome back'}</h1>
<p class="text-mut">ECST · CCNA Challenge Labs</p><form class="card" novalidate onsubmit="event.preventDefault();${isReg ? 'reg()' : 'login()'}">
${isReg ? `<div class="auth-field"><label for="n">Full name</label><input id="n" type="text" autocomplete="name" placeholder="Your name" oninput="clearFieldError('n')"><div id="err-n" class="field-error" role="alert"></div></div>` : ''}
<div class="auth-field"><label for="em">Email</label><input id="em" type="email" autocomplete="email" placeholder="you@example.com" oninput="clearFieldError('em')"><div id="err-em" class="field-error" role="alert"></div></div>
<div class="auth-field"><label for="pw">Password</label><div class="auth-pw-wrap"><input id="pw" type="password" autocomplete="${isReg ? 'new-password' : 'current-password'}" placeholder="••••••••" oninput="clearFieldError('pw')${isReg ? ';updatePwStrength()' : ''}"><button type="button" class="auth-pw-toggle" onclick="togglePw('pw',this)" aria-label="Show password" aria-pressed="false">Show</button></div>${isReg ? '<div id="pw-strength" class="pw-strength">Use at least 6 characters.</div>' : ''}<div id="err-pw" class="field-error" role="alert"></div></div>
${isReg ? `<div class="auth-field"><label for="pw2">Confirm password</label><div class="auth-pw-wrap"><input id="pw2" type="password" autocomplete="new-password" placeholder="••••••••" oninput="clearFieldError('pw2')"><button type="button" class="auth-pw-toggle" onclick="togglePw('pw2',this)" aria-label="Show password" aria-pressed="false">Show</button></div><div id="err-pw2" class="field-error" role="alert"></div></div>` : ''}
<button type="submit" class="btn auth-btn">${isReg ? 'Sign up' : 'Log in'}</button></form>
<p class="text-mut">${isReg ? "Have an account? <button type=\"button\" class=\"auth-switch-link\" onclick=\"mode='login';draw()\">Log in</button>" : "Don't have an account? <button type=\"button\" class=\"auth-switch-link\" onclick=\"mode='reg';draw()\">Create one</button>"}</p>
</main>`;
}

function login() {
  const emailInput = $('em');
  const passInput = $('pw');
  if (!emailInput || !passInput) return;

  const em = emailInput.value.trim().toLowerCase();
  const pw = passInput.value;

  let firstBad = null;
  if (!em) {
    setFieldError('em', 'Email is required');
    firstBad = firstBad || emailInput;
  } else {
    clearFieldError('em');
  }

  if (!pw) {
    setFieldError('pw', 'Password is required');
    firstBad = firstBad || passInput;
  } else {
    clearFieldError('pw');
  }

  if (firstBad) {
    firstBad.focus();
    return;
  }

  const u = S.users.find(x => (x.email || '').trim().toLowerCase() === em && x.pass === pw);
  if (!u) {
    setFieldError('pw', 'Wrong email or password');
    toast('Wrong email or password');
    passInput.focus();
    return;
  }

  S.me = u;
  save();
  location.hash = 'study';
  draw();
}

function reg() {
  const nameInput = $('n');
  const emailInput = $('em');
  const passInput = $('pw');
  const pass2Input = $('pw2');
  if (!emailInput || !passInput) return;

  const n = nameInput ? nameInput.value.trim() : '';
  const em = emailInput.value.trim().toLowerCase();
  const pw = passInput.value;
  const pw2 = pass2Input ? pass2Input.value : '';

  let firstBad = null;

  if (!n) {
    setFieldError('n', 'Full name is required');
    firstBad = firstBad || nameInput;
  } else {
    clearFieldError('n');
  }

  if (!em) {
    setFieldError('em', 'Email is required');
    firstBad = firstBad || emailInput;
  } else if (!EMAIL_RE.test(em)) {
    setFieldError('em', 'Enter a valid email address');
    firstBad = firstBad || emailInput;
  } else if (S.users.some(x => (x.email || '').trim().toLowerCase() === em)) {
    setFieldError('em', 'Email is already registered');
    firstBad = firstBad || emailInput;
  } else {
    clearFieldError('em');
  }

  if (!pw) {
    setFieldError('pw', 'Password is required');
    firstBad = firstBad || passInput;
  } else if (pw.length < 6) {
    setFieldError('pw', 'Password must be at least 6 characters');
    firstBad = firstBad || passInput;
  } else {
    clearFieldError('pw');
  }

  if (pass2Input) {
    if (!pw2) {
      setFieldError('pw2', 'Please confirm your password');
      firstBad = firstBad || pass2Input;
    } else if (pw !== pw2) {
      setFieldError('pw2', 'Passwords do not match');
      firstBad = firstBad || pass2Input;
    } else {
      clearFieldError('pw2');
    }
  }

  if (firstBad) {
    firstBad.focus();
    return;
  }

  const u = { name: n, email: em, pass: pw, role: 'student' };
  S.users.push(u);
  S.me = u;
  save();
  location.hash = 'study';
  draw();
}

function out() {
  S.me = null;
  save();
  draw();
}
