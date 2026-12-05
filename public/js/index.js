// No token: go to login before anything loads
if (!getToken()) window.location.href = '/login.html';

// Show the Admin button only for admins (the server still checks the role)
if (getUser()?.role === 'admin') document.getElementById('adminLink').classList.remove('d-none');

function contactCard(c) {
  const score = Math.max(0, Math.min(100, c.bondScore ?? 0));
  const stage = c.stage || 'Seed';
  return `
    <div class="col-sm-6 col-lg-4">
      <div class="card h-100 shadow-sm">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start">
            <h2 class="h5 card-title mb-1">${esc(c.name)}</h2>
            <span class="badge bg-${STAGE_COLORS[stage] || 'secondary'}">${esc(stage)}</span>
          </div>
          <p class="text-muted small mb-2">${esc(c.relationship)} · ${esc(c.city)}</p>
          <small class="text-muted">Bond score ${score}/100</small>
          <div class="progress mb-2" role="progressbar" aria-label="Bond score"
               aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100">
            <div class="progress-bar bg-success" style="width: ${score}%"></div>
          </div>
          ${c.owes ? '<span class="badge bg-warning text-dark">You owe</span>' : ''}
        </div>
        <div class="card-footer bg-white border-0">
          <a href="/contact.html?id=${c._id}" class="btn btn-outline-success btn-sm">Open</a>
        </div>
      </div>
    </div>`;
}

async function loadContacts() {
  try {
    const contacts = await api('/api/contacts');
    document.getElementById('contactGrid').innerHTML = contacts.map(contactCard).join('');
    document.getElementById('emptyMsg').classList.toggle('d-none', contacts.length > 0);
  } catch (err) {
    const box = document.getElementById('alertBox');
    box.className = 'alert alert-danger';
    box.textContent = err.message;
  }
}

document.getElementById('logoutBtn').addEventListener('click', () => {
  clearToken();
  window.location.href = '/login.html';
});

document.getElementById('addContactForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    name: document.getElementById('cName').value.trim(),
    relationship: document.getElementById('cRelationship').value,
    city: document.getElementById('cCity').value.trim()
  };
  const birthday = document.getElementById('cBirthday').value;
  if (birthday) body.birthday = birthday;

  try {
    await api('/api/contacts', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    bootstrap.Collapse.getOrCreateInstance('#addContactBox').hide();
    loadContacts();
  } catch (err) {
    const box = document.getElementById('alertBox');
    box.className = 'alert alert-danger';
    box.textContent = err.message;
  }
});

loadContacts();

// Real time: redraw the Grove when a contact or bond changes in any tab or device
const socket = connectSocket();
['contact:created', 'contact:updated', 'contact:deleted', 'bond:updated']
  .forEach(event => socket.on(event, () => loadContacts()));