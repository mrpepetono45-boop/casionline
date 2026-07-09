const API_URL = '/api';

const STORE = {
  get(key) {
    return localStorage.getItem(key) || sessionStorage.getItem(key);
  },
  set(key, value, remember) {
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(key, value);
    if (remember) {
      sessionStorage.removeItem(key);
    } else {
      localStorage.removeItem(key);
    }
  },
  remove(key) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
};

function setToken(token, remember) { STORE.set('token', token, remember); }
function getToken() { return STORE.get('token'); }
function setRefreshToken(token, remember) { STORE.set('refreshToken', token, remember); }
function getRefreshToken() { return STORE.get('refreshToken'); }
function removeToken() {
  STORE.remove('token');
  STORE.remove('refreshToken');
}

async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_URL}/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });

    if (!res.ok) return null;

    const data = await res.json();
    const remember = !!localStorage.getItem('token') || !!localStorage.getItem('refreshToken');
    setToken(data.token, remember);
    return data.token;
  } catch {
    return null;
  }
}

async function authenticatedFetch(url, options = {}) {
  let token = getToken();
  if (!token) {
    window.location.href = 'index.html';
    return null;
  }

  options.headers = { ...options.headers, 'Authorization': `Bearer ${token}` };

  let res = await fetch(url, options);

  if (res.status === 403) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      removeToken();
      window.location.href = 'index.html';
      return null;
    }
    options.headers['Authorization'] = `Bearer ${newToken}`;
    res = await fetch(url, options);
  }

  return res;
}

// Auto-redirect si ya hay sesión activa
async function redirectIfAuthenticated() {
  const token = getToken();
  if (!token) return;

  try {
    const res = await fetch(`${API_URL}/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (res.ok) {
      window.location.href = 'dashboard.html';
      return;
    }

    if (res.status === 403) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        window.location.href = 'dashboard.html';
      }
    }
  } catch {
    // Sin conexión, no redirigir
  }
}

function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) {
    el.textContent = message;
    el.classList.add('show');
  }
}

function hideError(elementId) {
  const el = document.getElementById(elementId);
  if (el) {
    el.classList.remove('show');
  }
}

function setLoading(buttonId, loading) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  btn.disabled = loading;
  btn.innerHTML = loading ? '<span class="spinner"></span> Cargando...' : btn.dataset.originalText || btn.textContent;
}

// Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  redirectIfAuthenticated();

  const btn = loginForm.querySelector('button[type="submit"]');
  btn.dataset.originalText = btn.textContent;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError('loginError');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember')?.checked || false;

    if (!email || !password) {
      showError('loginError', 'Completa todos los campos');
      return;
    }

    setLoading('loginBtn', true);

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        showError('loginError', data.error || 'Error al iniciar sesión');
        return;
      }

      setToken(data.token, remember);
      setRefreshToken(data.refreshToken, remember);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showError('loginError', 'Error de conexión con el servidor');
    } finally {
      setLoading('loginBtn', false);
    }
  });
}

// Register
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  redirectIfAuthenticated();

  const btn = registerForm.querySelector('button[type="submit"]');
  btn.dataset.originalText = btn.textContent;

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError('registerError');

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!name || !email || !password || !confirmPassword) {
      showError('registerError', 'Completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      showError('registerError', 'Las contraseñas no coinciden');
      return;
    }

    if (password.length < 6) {
      showError('registerError', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading('registerBtn', true);

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        showError('registerError', data.error || 'Error al registrarse');
        return;
      }

      setToken(data.token, true);
      setRefreshToken(data.refreshToken, true);
      window.location.href = 'dashboard.html';
    } catch (err) {
      showError('registerError', 'Error de conexión con el servidor');
    } finally {
      setLoading('registerBtn', false);
    }
  });
}

// Dashboard
async function loadDashboard() {
  const token = getToken();
  if (!token) {
    window.location.href = 'index.html';
    return;
  }

  try {
    const res = await authenticatedFetch(`${API_URL}/me`);
    if (!res) return;

    const data = await res.json();
    const user = data.user;

    const displayName = document.getElementById('userDisplayName');
    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const userId = document.getElementById('userId');

    if (displayName) displayName.textContent = user.name;
    if (userName) userName.textContent = user.name;
    if (userEmail) userEmail.textContent = user.email;
    if (userId) userId.textContent = user.id;

    // Actualizar inicial del avatar
    const initials = document.getElementById('userInitials');
    const initialsLarge = document.getElementById('userInitialsLarge');
    const initial = user.name.charAt(0).toUpperCase();
    if (initials) initials.textContent = initial;
    if (initialsLarge) initialsLarge.textContent = initial;
  } catch (err) {
    removeToken();
    window.location.href = 'index.html';
  }
}

const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      await fetch(`${API_URL}/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      }).catch(() => {});
    }
    removeToken();
    window.location.href = 'index.html';
  });
}

if (window.location.pathname.endsWith('dashboard.html') || window.location.pathname === '/dashboard') {
  loadDashboard();
}
