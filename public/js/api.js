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