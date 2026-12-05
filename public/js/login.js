// Already logged in: skip the login page
if (getToken()) window.location.href = '/index.html';

const alertBox = document.getElementById('alertBox');

function showAlert(message, type = 'danger') {
  alertBox.className = `alert alert-${type}`;
  alertBox.textContent = message;
}

// Logs in, saves the token, goes to the home page
async function logIn(email, password) {
  const { token } = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  setToken(token);
  window.location.href = '/index.html';
}

document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await logIn(
      document.getElementById('loginEmail').value.trim(),
      document.getElementById('loginPassword').value
    );
  } catch (err) {
    showAlert(err.message);
  }
});

// Register returns no token, so log in right after
document.getElementById('registerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  try {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    await logIn(email, password);
  } catch (err) {
    showAlert(err.message);
  }
});