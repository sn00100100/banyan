if (!getToken()) window.location.href = '/login.html';

// Reads ?id=... from the URL
const contactId = new URLSearchParams(window.location.search).get('id');
if (!contactId) window.location.href = '/index.html';

function showError(message) {
  const box = document.getElementById('alertBox');
  box.className = 'alert alert-danger';
  box.textContent = message;
}

async function loadHeader() {
  const contact = await api(`/api/contacts/${contactId}`);
  const bond = await api(`/api/contacts/${contactId}/bond`);
  const score = Math.max(0, Math.min(100, bond.score ?? 0));
  document.title = `Banyan | ${contact.name}`;
  document.getElementById('contactHeader').innerHTML = `
    <div class="d-flex justify-content-between align-items-start">
      <div>
        <h1 class="h4 mb-1">${esc(contact.name)}</h1>
        <p class="text-muted mb-2">${esc(contact.relationship)} · ${esc(contact.city)}</p>
      </div>
      <span class="badge bg-${STAGE_COLORS[bond.stage] || 'secondary'} fs-6">${esc(bond.stage)}</span>
    </div>
    <small class="text-muted">Bond score ${score}/100</small>
    <div class="progress mb-2" role="progressbar" aria-label="Bond score"
         aria-valuenow="${score}" aria-valuemin="0" aria-valuemax="100">
      <div class="progress-bar bg-success" style="width: ${score}%"></div>
    </div>
    ${bond.owes ? '<span class="badge bg-warning text-dark">You owe</span>' : ''}`;
}

async function loadSuggestion() {
  const box = document.getElementById('suggestionBox');
  const { suggestions } = await api(`/api/suggestions?contactId=${contactId}`);
  const s = suggestions[0];
  if (!s) {
    box.innerHTML = '<p class="text-muted mb-0">No suggestion right now.</p>';
    return;
  }

  const rows = [];
  if (s.activity) {
    rows.push(`<li class="list-group-item"><strong>Weather:</strong> ${esc(s.activity.date)} · ${esc(s.activity.idea)} · ${esc(s.activity.tempMaxF)}°F · ${esc(s.activity.precipChance)}% rain</li>`);
  }
  if (s.event) {
    rows.push(`<li class="list-group-item"><strong>Event:</strong> <a href="${esc(s.event.url)}" target="_blank" rel="noopener">${esc(s.event.name)}</a> · ${esc(s.event.date)}${s.event.venue ? ' · ' + esc(s.event.venue) : ''}</li>`);
  }
  if (s.holiday) {
    rows.push(`<li class="list-group-item"><strong>Holiday:</strong> ${esc(s.holiday.name)} · ${esc(s.holiday.date)}</li>`);
  }

  box.innerHTML = `
    <p class="mb-2">${esc(s.reason)}</p>
    <ul class="list-group list-group-flush">${rows.join('')}</ul>`;
}

// Today's date in local time as YYYY-MM-DD
const today = () => new Date().toLocaleDateString('en-CA');

function favorRow(f) {
  const date = new Date(f.occurredAt).toISOString().slice(0, 10);
  const color = f.direction === 'given' ? 'success' : 'primary';
  return `
    <li class="list-group-item d-flex justify-content-between align-items-start">
      <div>
        <span class="badge bg-${color} me-1">${f.direction === 'given' ? 'Gave' : 'Received'}</span>
        <span class="badge bg-secondary me-2">${esc(f.size)}</span>
        <small class="text-muted">${date}</small>
        ${f.note ? `<div class="small mt-1">${esc(f.note)}</div>` : ''}
      </div>
      <button class="btn btn-outline-danger btn-sm" data-delete="${f._id}">Delete</button>
    </li>`;
}

async function loadFavors() {
  const favors = await api(`/api/favors?contact=${contactId}`);
  document.getElementById('favorList').innerHTML = favors.length
    ? favors.map(favorRow).join('')
    : '<li class="list-group-item text-muted">No favors logged yet.</li>';
}

// After a favor changes: reload the list and the bond header
async function refresh() {
  await Promise.all([loadFavors(), loadHeader()]);
}

document.getElementById('favorForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    contact: contactId,
    direction: document.getElementById('fDirection').value,
    size: document.getElementById('fSize').value,
    occurredAt: document.getElementById('fDate').value
  };
  const note = document.getElementById('fNote').value.trim();
  if (note) body.note = note;

  try {
    await api('/api/favors', { method: 'POST', body: JSON.stringify(body) });
    e.target.reset();
    document.getElementById('fDate').value = today();
    await refresh();
  } catch (err) {
    showError(err.message);
  }
});

// One listener handles every Delete button in the list
document.getElementById('favorList').addEventListener('click', async e => {
  const id = e.target.dataset.delete;
  if (!id) return;
  if (!confirm('Delete this favor?')) return;
  try {
    await api(`/api/favors/${id}`, { method: 'DELETE' });
    await refresh();
  } catch (err) {
    showError(err.message);
  }
});

// Fill the edit form with current values each time it opens
document.getElementById('editContactBox').addEventListener('show.bs.collapse', async () => {
  try {
    const c = await api(`/api/contacts/${contactId}`);
    document.getElementById('eName').value = c.name;
    document.getElementById('eRelationship').value = c.relationship;
    document.getElementById('eCity').value = c.city;
    document.getElementById('eBirthday').value = c.birthday ? c.birthday.slice(0, 10) : '';
  } catch (err) {
    showError(err.message);
  }
});

document.getElementById('editContactForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    name: document.getElementById('eName').value.trim(),
    relationship: document.getElementById('eRelationship').value,
    city: document.getElementById('eCity').value.trim(),
    birthday: document.getElementById('eBirthday').value || null
  };
  try {
    await api(`/api/contacts/${contactId}`, { method: 'PATCH', body: JSON.stringify(body) });
    bootstrap.Collapse.getOrCreateInstance('#editContactBox').hide();
    await loadHeader();
    loadSuggestion().catch(() => {});
  } catch (err) {
    showError(err.message);
  }
});

document.getElementById('deleteContactBtn').addEventListener('click', async () => {
  if (!confirm('Delete this contact?')) return;
  try {
    await api(`/api/contacts/${contactId}`, { method: 'DELETE' });
    window.location.href = '/index.html';
  } catch (err) {
    showError(err.message);
  }
});

// Run both at once; a slow or failed suggestion never hides the header
loadHeader().catch(err => showError(err.message));
loadSuggestion().catch(() => {
  document.getElementById('suggestionBox').innerHTML =
    '<p class="text-danger mb-0">Could not load suggestion.</p>';
});

document.getElementById('fDate').value = today();
loadFavors().catch(err => showError(err.message));

// Real time: update only when the change is about this contact
const socket = connectSocket();
socket.on('bond:updated', b => {
  if (b.contactId === contactId) loadHeader().catch(err => showError(err.message));
});
['favor:created', 'favor:updated', 'favor:deleted'].forEach(event =>
  socket.on(event, f => {
    if (String(f.contact) === contactId) loadFavors().catch(err => showError(err.message));
  })
);

socket.on('contact:updated', c => {
  if (String(c._id) === contactId) loadHeader().catch(err => showError(err.message));
});
socket.on('contact:deleted', c => {
  if (String(c._id) === contactId) window.location.href = '/index.html';
});