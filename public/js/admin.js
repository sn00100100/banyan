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

loadWeights().catch(err => showAlert(err.message));