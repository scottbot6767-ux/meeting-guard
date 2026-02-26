/**
 * platform.js
 * Detects which meeting platform we're on and exports platform-specific
 * state readers. Each reader returns true/false for the current state.
 *
 * Adding a new platform: add an entry to PLATFORMS with a `match`
 * function and a `checks` map where each value is a function → boolean.
 */

/**
 * Returns the first element matching `selector` that is actually visible
 * (in the DOM, not hidden via display:none or zero dimensions).
 * This prevents stale/hidden elements from triggering false alerts.
 */
function visibleEl(selector) {
  const els = document.querySelectorAll(selector);
  for (const el of els) {
    if (el.offsetParent !== null || el.getBoundingClientRect().width > 0) {
      return el;
    }
  }
  return null;
}

const PLATFORMS = {

  // ── Google Meet ──────────────────────────────────────────────────────────
  meet: {
    name: 'Google Meet',
    match: () => location.hostname === 'meet.google.com',

    checks: {
      /**
       * MUTED
       * Meet's mic button aria-label reads what clicking WOULD do.
       * "Turn on microphone"  → currently muted   (clicking will turn ON)
       * "Turn off microphone" → currently unmuted  (clicking will turn OFF)
       *
       * Strategy: confirm unmuted state first (positive check).
       * Only flag muted if the unmuted button is absent AND the muted
       * button is visible. This kills both false positives and stale alerts.
       */
      muted() {
        // If the "turn OFF" button is visible, we are definitely NOT muted
        const activeBtn = visibleEl('[aria-label*="Turn off microphone" i]');
        if (activeBtn) return false;

        // If the "turn ON" button is visible, we ARE muted
        const mutedBtn = visibleEl('[aria-label*="Turn on microphone" i]');
        if (mutedBtn) return true;

        // Fallback: data attribute on mic icon (some Meet versions)
        const mutedIcon = document.querySelector('[data-is-muted="true"]');
        if (mutedIcon) return true;

        return false;
      },

      /**
       * SCREEN_SHARING
       * When presenting, a "Stop presenting" button appears in the toolbar.
       * Must be visible — Meet sometimes keeps a hidden copy in the DOM.
       */
      screenSharing() {
        return !!(
          visibleEl('[aria-label*="Stop presenting" i]') ||
          visibleEl('[aria-label*="stop sharing" i]')
        );
      },

      /**
       * LOBBY_WAITING
       * Someone is knocking — Meet shows an "Admit" button or
       * a notification chip with "wants to join".
       * Scoped to visible elements only to avoid phantom matches.
       */
      lobbyWaiting() {
        // Admit button visible in the participant panel or notification
        const admitBtn = visibleEl('[aria-label*="Admit" i]');
        if (admitBtn) return true;

        return false;
      },

      /**
       * CAM_OFF — "Turn on camera" → cam is currently off.
       * Positive + negative check same as muted.
       */
      camOff() {
        const activeBtn = visibleEl('[aria-label*="Turn off camera" i]');
        if (activeBtn) return false;
        return !!(
          visibleEl('[aria-label*="Turn on camera" i]') ||
          visibleEl('[data-tooltip*="Turn on camera" i]')
        );
      },
    },
  },

  // ── Zoom Web Client ───────────────────────────────────────────────────────
  zoom: {
    name: 'Zoom',
    match: () =>
      location.hostname === 'zoom.us' ||
      location.hostname === 'app.zoom.us',

    checks: {
      /**
       * MUTED
       * Zoom web client uses aria-label on the audio button.
       * "Mute" label → currently unmuted (clicking will mute).
       * "Unmute" label → currently muted (clicking will unmute).
       * Same positive/negative check as Meet to kill stale matches.
       */
      muted() {
        // If a visible "Mute" button exists, we are NOT muted
        const activeBtn =
          visibleEl('[aria-label="Mute"]') ||
          visibleEl('[aria-label*="mute my audio" i]');
        if (activeBtn) return false;

        // Visible "Unmute" button → we ARE muted
        const mutedBtn =
          visibleEl('[aria-label="Unmute"]') ||
          visibleEl('[aria-label*="unmute my audio" i]') ||
          visibleEl('[title*="unmute" i]');
        if (mutedBtn) return true;

        return false;
      },

      /**
       * SCREEN_SHARING
       * When sharing, Zoom shows a "Stop Share" button in the toolbar.
       */
      screenSharing() {
        return !!(
          visibleEl('[aria-label*="Stop Share" i]') ||
          visibleEl('[aria-label*="stop sharing" i]')
        );
      },

      /**
       * LOBBY_WAITING
       * Zoom shows a waiting room notification when participants are holding.
       */
      lobbyWaiting() {
        const banner =
          visibleEl('[class*="waiting-room"]') ||
          visibleEl('[aria-label*="waiting room" i]');
        return !!banner;
      },

      camOff() {
        const activeBtn = visibleEl('[aria-label="Stop Video"]');
        if (activeBtn) return false;
        return !!(
          visibleEl('[aria-label="Start Video"]') ||
          visibleEl('[aria-label*="turn on video" i]')
        );
      },
    },
  },
};

// Export the active platform (or null if not on a supported page)
window.MG_PLATFORM = null;
for (const [id, platform] of Object.entries(PLATFORMS)) {
  if (platform.match()) {
    window.MG_PLATFORM = { id, ...platform };
    break;
  }
}
