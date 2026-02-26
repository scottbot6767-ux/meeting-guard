/**
 * platform.js
 * Detects which meeting platform we're on and exports platform-specific
 * state readers. Each reader returns true/false for the current state.
 *
 * Adding a new platform: add an entry to PLATFORMS with a `match`
 * function and a `checks` map where each value is a function → boolean.
 */

const PLATFORMS = {

  // ── Google Meet ──────────────────────────────────────────────────────────
  meet: {
    name: 'Google Meet',
    match: () => location.hostname === 'meet.google.com',

    checks: {
      /**
       * MUTED
       * Meet's mic button aria-label reads what clicking WOULD do.
       * "Turn on microphone" → currently muted.
       * "Turn off microphone" → currently active.
       * We also check for a muted data attribute as a fallback.
       */
      muted() {
        // Primary: aria-label on the mic button
        const micBtn =
          document.querySelector('[aria-label*="Turn on microphone" i]') ||
          document.querySelector('[data-tooltip*="Turn on microphone" i]') ||
          document.querySelector('[aria-label*="Unmute" i]');
        if (micBtn) return true;

        // Fallback: look for the crossed-out mic SVG indicator
        const mutedIcon = document.querySelector('[data-is-muted="true"]');
        if (mutedIcon) return true;

        return false;
      },

      /**
       * SCREEN_SHARING
       * When presenting, a "Stop presenting" button appears.
       */
      screenSharing() {
        return !!(
          document.querySelector('[aria-label*="Stop presenting" i]') ||
          document.querySelector('[data-tooltip*="Stop presenting" i]') ||
          document.querySelector('[aria-label*="stop sharing" i]')
        );
      },

      /**
       * LOBBY_WAITING
       * Someone is knocking — Meet shows an "Admit" button or
       * a notification chip with "wants to join".
       */
      lobbyWaiting() {
        // Admit button visible in the participant panel or notification
        const admitBtn = document.querySelector('[aria-label*="Admit" i]');
        if (admitBtn) return true;

        // "X people waiting" text in the UI
        const bodyText = document.body.innerText || '';
        if (/\bwaiting\b/i.test(bodyText) && /\badmit\b/i.test(bodyText)) return true;

        return false;
      },

      /**
       * CAM_OFF  (bonus — future alert)
       * "Turn on camera" → cam is off.
       */
      camOff() {
        return !!(
          document.querySelector('[aria-label*="Turn on camera" i]') ||
          document.querySelector('[data-tooltip*="Turn on camera" i]')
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
       * "unmute my audio" → muted. "mute my audio" → active.
       */
      muted() {
        // Zoom web client (wc) controls
        const audioBtn =
          document.querySelector('[aria-label*="unmute my audio" i]') ||
          document.querySelector('button[aria-label*="unmute" i]') ||
          document.querySelector('.join-audio-by-voip__mute-icon') || // legacy class
          document.querySelector('[class*="AudioMuted"]');

        if (audioBtn) return true;

        // Check title attribute fallback
        const titledBtn = document.querySelector('[title*="unmute" i]');
        return !!titledBtn;
      },

      /**
       * SCREEN_SHARING
       * When sharing, Zoom shows a "Stop Share" button in the meeting toolbar.
       */
      screenSharing() {
        return !!(
          document.querySelector('[aria-label*="Stop Share" i]') ||
          document.querySelector('button[aria-label*="stop share" i]') ||
          document.querySelector('[class*="ScreenShareIndicator"]') ||
          document.querySelector('.sharing-entry-point') // legacy
        );
      },

      /**
       * LOBBY_WAITING
       * Zoom shows a "Participants" badge or a waiting-room notification.
       */
      lobbyWaiting() {
        // Waiting room notification banner
        const banner =
          document.querySelector('[class*="waiting-room"]') ||
          document.querySelector('[aria-label*="waiting room" i]');
        if (banner) return true;

        // "N people are waiting" text
        const bodyText = document.body.innerText || '';
        if (/\bwaiting room\b/i.test(bodyText) && /\badmit\b/i.test(bodyText)) return true;

        return false;
      },

      camOff() {
        return !!(
          document.querySelector('[aria-label*="start video" i]') ||
          document.querySelector('button[aria-label*="turn on video" i]')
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
