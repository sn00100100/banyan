// Shared helpers: token storage and fetch with the JWT attached
const TOKEN_KEY = 'banyanToken';

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

// Calls the Banyan API; throws an Error with .status on failure
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  // Expired or missing token on a protected route: back to login
  if (res.status === 401 && !path.startsWith('/api/auth')) {
    clearToken();
    window.location.href = '/login.html';
  }
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

const STAGE_COLORS = { Seed: 'secondary', Sprout: 'info', Tree: 'primary', Grove: 'success', Banyan: 'dark' };

// Escapes text before it goes inside HTML
function esc(s) {
  const div = document.createElement('div');
  div.textContent = s ?? '';
  return div.innerHTML;
}

// Opens a Socket.IO connection that logs in with the same JWT
function connectSocket() {
  const socket = io({ auth: { token: getToken() } });
  const badge = document.getElementById('liveBadge');
  const setLive = on => {
    if (!badge) return;
    badge.className = `badge ${on ? 'bg-light text-success' : 'bg-secondary'}`;
    badge.textContent = on ? 'Live' : 'Offline';
  };
  socket.on('connect', () => setLive(true));
  socket.on('disconnect', () => setLive(false));
  socket.on('connect_error', err => {
    setLive(false);
    console.warn('Socket error:', err.message);
  });
  return socket;
}

// Reads the JWT payload, e.g. { id, role, exp }; used only to show or hide UI
function getUser() {
  const token = getToken();
  if (!token) return null;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part));
  } catch {
    return null;
  }
}