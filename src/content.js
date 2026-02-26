/**
 * content.js
 * Orchestrates alert detection and overlay rendering.
 * Runs on meet.google.com and zoom.us.
 */

(function () {
  'use strict';

  const POLL_MS = 800;       // State check interval
  const SETTLE_MS = 1200;    // How long a state must persist before showing alert
  const platform = window.MG_PLATFORM;
  const alertDefs = window.MG_ALERTS;

  if (!platform) return; // Not a supported meeting page

  // ── State tracking ──────────────────────────────────────────────────────
  // Maps alert id → { active: bool, since: timestamp }
  const state = {};
  for (const def of alertDefs) {
    state[def.id] = { active: false, since: null, confirmed: false };
  }

  // ── Overlay container ───────────────────────────────────────────────────
  function ensureContainer() {
    let c = document.getElementById('mg-container');
    if (!c) {
      c = document.createElement('div');
      c.id = 'mg-container';
      document.body.appendChild(c);
    }
    return c;
  }

  // ── Build a single alert banner ─────────────────────────────────────────
  function buildBanner(def) {
    const sev = window.MG_SEVERITY[def.severity];
    const el = document.createElement('div');
    el.className = `mg-banner ${sev.cls}`;
    el.dataset.alertId = def.id;

    // Left colored stripe
    const stripe = document.createElement('div');
    stripe.className = 'mg-stripe';

    // Icon column
    const icon = document.createElement('div');
    icon.className = 'mg-icon';
    icon.innerHTML = ICONS[def.id] || ICONS.default;

    // Text column
    const text = document.createElement('div');
    text.className = 'mg-text';

    const label = document.createElement('div');
    label.className = 'mg-label';
    label.textContent = def.label;

    const sub = document.createElement('div');
    sub.className = 'mg-sublabel';
    sub.textContent = def.sublabel;

    text.appendChild(label);
    if (def.sublabel) text.appendChild(sub);

    // Dismiss button
    const dismiss = document.createElement('button');
    dismiss.className = 'mg-dismiss';
    dismiss.title = 'Snooze for 30s';
    dismiss.innerHTML = '&times;';
    dismiss.addEventListener('click', (e) => {
      e.stopPropagation();
      snoozeBanner(def.id);
    });

    el.appendChild(stripe);
    el.appendChild(icon);
    el.appendChild(text);
    el.appendChild(dismiss);
    return el;
  }

  // ── Snooze: temporarily hide an alert ───────────────────────────────────
  const snoozed = {};
  function snoozeBanner(id) {
    snoozed[id] = Date.now() + 30_000;
    removeBanner(id);
  }
  function isSnoozed(id) {
    return snoozed[id] && Date.now() < snoozed[id];
  }

  // ── Add / remove banners ─────────────────────────────────────────────────
  function addBanner(def) {
    const container = ensureContainer();
    if (container.querySelector(`[data-alert-id="${def.id}"]`)) return;
    const banner = buildBanner(def);
    banner.style.opacity = '0';
    container.appendChild(banner);
    // Animate in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { banner.style.opacity = '1'; });
    });
  }

  function removeBanner(id) {
    const c = document.getElementById('mg-container');
    if (!c) return;
    const banner = c.querySelector(`[data-alert-id="${id}"]`);
    if (!banner) return;
    banner.style.opacity = '0';
    setTimeout(() => banner.remove(), 300);
  }

  // ── Also update the page border overlay ─────────────────────────────────
  function updateBorderOverlay(activeAlerts) {
    let overlay = document.getElementById('mg-border-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'mg-border-overlay';
      document.body.appendChild(overlay);
    }

    if (activeAlerts.length === 0) {
      overlay.className = '';
      return;
    }

    // Priority: critical > warning > info
    const priority = ['critical', 'warning', 'info'];
    for (const sev of priority) {
      if (activeAlerts.some(d => d.severity === sev)) {
        overlay.className = `mg-border-${sev}`;
        return;
      }
    }
  }

  // ── Main check loop ─────────────────────────────────────────────────────
  let inMeeting = false;

  function checkInMeeting() {
    // Heuristic: check for a common meeting UI element
    if (platform.id === 'meet') {
      inMeeting = !!document.querySelector('[data-call-ended="false"]') ||
                  !!document.querySelector('[aria-label*="microphone" i]') ||
                  !!document.querySelector('[aria-label*="Leave call" i]');
    } else if (platform.id === 'zoom') {
      inMeeting = !!document.querySelector('.meeting-info-container') ||
                  !!document.querySelector('[aria-label*="Leave" i]') ||
                  !!document.querySelector('.footer-button__button');
    }
    return inMeeting;
  }

  function tick() {
    if (!checkInMeeting()) {
      // Not in a meeting — clear everything
      for (const def of alertDefs) {
        removeBanner(def.id);
        state[def.id] = { active: false, since: null, confirmed: false };
      }
      updateBorderOverlay([]);
      return;
    }

    const now = Date.now();
    const activeAlerts = [];

    for (const def of alertDefs) {
      if (!def.enabled) continue;

      // Run the platform check
      const checkFn = platform.checks[def.check];
      const isActive = checkFn ? checkFn() : false;
      const s = state[def.id];

      if (isActive) {
        if (!s.active) {
          // State just became active — start settle timer
          s.active = true;
          s.since = now;
          s.confirmed = false;
        } else if (!s.confirmed && now - s.since >= SETTLE_MS) {
          // Settled — confirm and show
          s.confirmed = true;
        }

        if (s.confirmed && !isSnoozed(def.id)) {
          activeAlerts.push(def);
          addBanner(def);
        }
      } else {
        if (s.active) {
          // State cleared
          s.active = false;
          s.since = null;
          s.confirmed = false;
          removeBanner(def.id);
        }
      }
    }

    updateBorderOverlay(activeAlerts);
  }

  // ── Sync enabled states from storage ────────────────────────────────────
  function syncEnabled(states) {
    for (const def of alertDefs) {
      if (def.id in states) def.enabled = states[def.id];
    }
  }

  chrome.storage.local.get('mg_enabled', (r) => {
    if (r.mg_enabled) syncEnabled(r.mg_enabled);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.mg_enabled) syncEnabled(changes.mg_enabled.newValue || {});
  });

  // ── Kick off ─────────────────────────────────────────────────────────────
  // Wait a bit after page load for the meeting UI to settle
  setTimeout(() => {
    tick();
    setInterval(tick, POLL_MS);
  }, 3000);

  // Also react immediately to DOM mutations (faster than polling alone)
  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(tick, 200);
  });
  observer.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-label', 'data-is-muted', 'aria-pressed', 'class'],
    childList: true,
  });

  // ── SVG Icons ─────────────────────────────────────────────────────────────
  const ICONS = {
    muted: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
      <line x1="1" y1="1" x2="23" y2="23"/>
      <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
      <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>`,

    screen_sharing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
      <rect x="2" y="3" width="20" height="14" rx="2"/>
      <path d="M8 21h8M12 17v4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>`,

    lobby_waiting: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>`,

    cam_off: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
      <line x1="1" y1="1" x2="23" y2="23"/>
      <path d="M21 21H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3m3-3h6l2 3h2a2 2 0 0 1 2 2v9.34m-7.72-2.06A4 4 0 1 1 7.74 7.74"/>
    </svg>`,

    default: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>`,
  };

})();
