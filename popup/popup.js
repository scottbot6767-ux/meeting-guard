// Alert definitions (mirrored from alerts.js for popup display)
const ALERT_DEFS = [
  { id: 'muted',          severity: 'critical', label: 'You Are Muted',                 sub: 'Nobody can hear you' },
  { id: 'screen_sharing', severity: 'warning',  label: 'Screen Still Sharing',           sub: 'Everything on screen is visible' },
  { id: 'lobby_waiting',  severity: 'info',     label: 'People Waiting in Lobby',        sub: 'Admit them when ready' },
  { id: 'cam_off',        severity: 'info',     label: 'Camera Is Off',                  sub: 'You are not visible', defaultOff: true },
];

const SEV_CLASS = { critical: 'sev-critical', warning: 'sev-warning', info: 'sev-info' };

// Detect platform from the active tab URL
function getPlatformFromUrl(url) {
  if (!url) return null;
  if (url.includes('meet.google.com')) return 'Google Meet';
  if (url.includes('zoom.us')) return 'Zoom';
  return null;
}

// Load saved toggle states from storage
chrome.storage.local.get('mg_enabled', (result) => {
  const saved = result.mg_enabled || {};

  // Render alert rows
  const list = document.getElementById('alertList');
  for (const def of ALERT_DEFS) {
    const isEnabled = def.id in saved ? saved[def.id] : !def.defaultOff;

    const row = document.createElement('div');
    row.className = 'alert-row';
    row.innerHTML = `
      <div class="alert-sev ${SEV_CLASS[def.severity]}"></div>
      <div class="alert-label">
        ${def.label}
        <div class="alert-sub">${def.sub}</div>
      </div>
      <label class="toggle">
        <input type="checkbox" data-id="${def.id}" ${isEnabled ? 'checked' : ''}>
        <div class="toggle-track"></div>
      </label>
    `;
    list.appendChild(row);

    // Toggle handler
    row.querySelector('input').addEventListener('change', (e) => {
      chrome.storage.local.get('mg_enabled', (r) => {
        const states = r.mg_enabled || {};
        states[def.id] = e.target.checked;
        chrome.storage.local.set({ mg_enabled: states });
      });
    });
  }
});

// Detect active tab platform
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  const platform = getPlatformFromUrl(tab?.url);
  const dot = document.getElementById('platformDot');
  const name = document.getElementById('platformName');

  if (platform) {
    dot.classList.add('active');
    name.innerHTML = `Active: <span>${platform}</span>`;
  } else {
    name.textContent = 'Not on a meeting page';
  }
});
