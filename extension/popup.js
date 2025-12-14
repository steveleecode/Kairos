// Popup script: sign in, collect token, build form and call /create API
const API_ORIGIN = 'http://localhost:3000';

const signinBtn = document.getElementById('signinBtn');
const statusEl = document.getElementById('status');
const createBtn = document.getElementById('createBtn');
const clearBtn = document.getElementById('clearBtn');
const results = document.getElementById('results');
const tabCreate = document.getElementById('tabCreate');
const tabTasks = document.getElementById('tabTasks');
const createPanel = document.getElementById('createPanel');
const tasksPanel = document.getElementById('tasksPanel');
const refreshTasksBtn = document.getElementById('refreshTasks');
const taskList = document.getElementById('taskList');

async function getStoredToken() {
  return new Promise((res) => chrome.storage.local.get(['token'], (obj) => res(obj.token)));
}

async function setToken(token) {
  return new Promise((res) => chrome.storage.local.set({ token }, () => res(token)));
}

async function updateStatus() {
  const token = await getStoredToken();
  const signedIn = Boolean(token);
  // prefer stored email if present
  const email = await new Promise((res) => chrome.storage.local.get(['email'], (obj) => res(obj.email)));
  if (signedIn) {
    if (email) {
      statusEl.textContent = `Signed in (${email})`;
    } else {
      const short = token.length > 12 ? token.slice(0, 8) + '...' : token;
      statusEl.textContent = `Signed in (${short})`;
    }
  } else {
    statusEl.textContent = 'Not signed in';
  }
  signinBtn.textContent = signedIn ? 'Sign out' : 'Sign in';
  createBtn.disabled = !signedIn;
}

signinBtn.addEventListener('click', async () => {
  const token = await getStoredToken();
  if (token) {
    // sign out
    await setToken('');
    chrome.storage.local.set({ email: null });
    results.innerHTML = '';
    updateStatus();
    return;
  }
  // Not signed in -> open auth
  chrome.tabs.create({ url: API_ORIGIN + '/auth' });
});

function showPanel(name) {
  if (name === 'create') {
    tabCreate.classList.add('active');
    tabTasks.classList.remove('active');
    createPanel.classList.remove('hidden');
    tasksPanel.classList.add('hidden');
  } else {
    tabCreate.classList.remove('active');
    tabTasks.classList.add('active');
    createPanel.classList.add('hidden');
    tasksPanel.classList.remove('hidden');
    loadTasks();
  }
}

tabCreate.addEventListener('click', () => showPanel('create'));
tabTasks.addEventListener('click', () => showPanel('tasks'));

refreshTasksBtn.addEventListener('click', () => loadTasks());

async function loadTasks() {
  taskList.textContent = 'Loading…';
  const token = await getStoredToken();
  if (!token) {
    taskList.textContent = 'Please sign in to view tasks.';
    return;
  }

  try {
    const resp = await fetch(API_ORIGIN + '/tasks?token=' + encodeURIComponent(token));
    const data = await resp.json();
    if (data.status !== 'ok') {
      taskList.textContent = 'Failed to load tasks';
      return;
    }

    if (!data.tasks || !data.tasks.length) {
      taskList.textContent = 'No recurring tasks found.';
      return;
    }

    taskList.innerHTML = '';
    data.tasks.forEach((t) => {
      const div = document.createElement('div');
      div.className = 'task-item';
      const info = document.createElement('div');
      info.className = 'task-info';
      const title = document.createElement('div');
      title.className = 'task-title';
      title.textContent = t.title || t.id;
      const sub = document.createElement('div');
      sub.className = 'task-sub';
      sub.textContent = `${t.id} — ${t.count} events — sample start: ${t.sampleStart || ''}`;
      info.appendChild(title);
      info.appendChild(sub);

      const actions = document.createElement('div');
      actions.className = 'task-actions';
      const del = document.createElement('button');
      del.className = 'btn';
      del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        if (!confirm('Delete all events for this recurring task? This cannot be undone.')) return;
        del.disabled = true;
        del.textContent = 'Deleting…';
        const dresp = await fetch(API_ORIGIN + '/tasks/' + encodeURIComponent(t.id) + '?token=' + encodeURIComponent(token), { method: 'DELETE' });
        const dd = await dresp.json();
        if (dd.status === 'ok') {
          // refresh list
          loadTasks();
          results.innerHTML = `Deleted ${dd.deleted?.length || 0} events for ${t.id}`;
        } else {
          alert('Delete failed');
        }
      });
      actions.appendChild(del);

      div.appendChild(info);
      div.appendChild(actions);
      taskList.appendChild(div);
    });
  } catch (err) {
    taskList.textContent = 'Error: ' + (err.message || err);
  }
}

createBtn.addEventListener('click', async () => {
  const token = await getStoredToken();
  if (!token) {
    alert('Please sign in first');
    return;
  }

  const title = document.getElementById('title').value;
  const startTime = document.getElementById('startTime').value;
  const endTime = document.getElementById('endTime').value;
  const startDate = document.getElementById('startDate').value;
  const endDate = document.getElementById('endDate').value;
  const masterId = document.getElementById('masterId').value;

  const dayChecks = Array.from(document.querySelectorAll('.days input:checked')).map((el) => el.value);

  const params = new URLSearchParams();
  params.set('masterTaskId', masterId);
  params.set('summary', title);
  params.set('startTime', startTime);
  params.set('endTime', endTime);
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  if (dayChecks.length) params.set('days', dayChecks.join(','));
  params.set('token', token);

  results.innerHTML = '<em>Creating events…</em>';

  try {
    const resp = await fetch(API_ORIGIN + '/create?' + params.toString());
    const data = await resp.json();
    if (data.status === 'ok') {
      results.innerHTML = '';
      data.created.forEach((c) => {
        const div = document.createElement('div');
        div.className = 'result-item';
        div.textContent = `${c.id || 'created'}: ${c.start} — ${c.end}`;
        results.appendChild(div);
      });
    } else {
      results.innerHTML = '<div class="result-item">Failed</div>';
    }
  } catch (err) {
    results.innerHTML = '<div class="result-item">Error: ' + (err.message || err) + '</div>';
  }
});

clearBtn.addEventListener('click', async () => {
  await setToken('');
  results.innerHTML = '';
  updateStatus();
});

// Keep UI in sync
document.addEventListener('DOMContentLoaded', updateStatus);
// Set default dates to today and two weeks out
document.addEventListener('DOMContentLoaded', () => {
  const s = document.getElementById('startDate');
  const e = document.getElementById('endDate');
  if (s && e) {
    const today = new Date();
    const two = new Date(Date.now() + 14 * 86400000);
    s.value = today.toISOString().slice(0, 10);
    e.value = two.toISOString().slice(0, 10);
  }
});
// observe token changes in storage
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.token || changes.email)) updateStatus();
});
