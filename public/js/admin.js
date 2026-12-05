if (!getToken()) window.location.href = '/login.html';
else if (getUser()?.role !== 'admin') window.location.href = '/index.html';

// API field name -> input id
const WEIGHT_FIELDS = { small: 'wSmall', medium: 'wMedium', large: 'wLarge', decayPerWeek: 'wDecay' };

function showAlert(message, type = 'danger') {
  const box = document.getElementById('alertBox');
  box.className = `alert alert-${type}`;
  box.textContent = message;
}

async function loadWeights() {
  const weights = await api('/api/admin/scoring-weights');
  for (const [field, inputId] of Object.entries(WEIGHT_FIELDS)) {
    document.getElementById(inputId).value = weights[field];
  }
}

document.getElementById('weightsForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {};
  for (const [field, inputId] of Object.entries(WEIGHT_FIELDS)) {
    body[field] = Number(document.getElementById(inputId).value);
  }
  try {
    await api('/api/admin/scoring-weights', { method: 'PUT', body: JSON.stringify(body) });
    showAlert('Weights saved', 'success');
  } catch (err) {
    showAlert(err.message);
  }
});

const me = getUser();

function userRow(u) {
  const isMe = u._id === me.id;
  const newRole = u.role === 'admin' ? 'user' : 'admin';
  return `
    <tr>
      <td>${esc(u.name)}${isMe ? ' <span class="badge bg-secondary">You</span>' : ''}</td>
      <td>${esc(u.email)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'bg-warning text-dark' : 'bg-light text-dark border'}">${esc(u.role)}</span></td>
      <td class="text-end text-nowrap">
        <button class="btn btn-outline-secondary btn-sm" data-id="${u._id}" data-role="${newRole}" ${isMe ? 'disabled' : ''}>Make ${newRole}</button>
        <button class="btn btn-outline-danger btn-sm" data-delete="${u._id}" ${isMe ? 'disabled' : ''}>Delete</button>
      </td>
    </tr>`;
}

async function loadUsers() {
  const users = await api('/api/admin/users');
  document.getElementById('userTable').innerHTML = users.map(userRow).join('');
}

// One listener handles every button in the table
document.getElementById('userTable').addEventListener('click', async e => {
  const { id, role, delete: deleteId } = e.target.dataset;
  try {
    if (id && role) {
      await api(`/api/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      showAlert(`Role changed to ${role}`, 'success');
    } else if (deleteId) {
      if (!confirm('Delete this user and all their contacts and favors?')) return;
      await api(`/api/admin/users/${deleteId}`, { method: 'DELETE' });
      showAlert('User deleted', 'success');
    } else {
      return;
    }
    await loadUsers();
  } catch (err) {
    showAlert(err.message);
  }
});

loadWeights().catch(err => showAlert(err.message));
loadUsers().catch(err => showAlert(err.message));