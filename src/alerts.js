/**
 * alerts.js
 * Each alert definition maps a platform check key to a visual config.
 *
 * Adding a new alert type:
 *   1. Add the check function to the relevant platform in platform.js
 *   2. Add an entry here with the matching `check` key
 *
 * severity: 'critical' (red) | 'warning' (orange) | 'info' (blue)
 */

window.MG_ALERTS = [
  {
    id: 'muted',
    check: 'muted',           // key in platform.checks
    severity: 'critical',
    label: 'YOU ARE MUTED',
    sublabel: 'Nobody can hear you',
    enabled: true,
  },
  {
    id: 'screen_sharing',
    check: 'screenSharing',
    severity: 'warning',
    label: 'YOU ARE SHARING YOUR SCREEN',
    sublabel: 'Everything on screen is visible',
    enabled: true,
  },
  {
    id: 'lobby_waiting',
    check: 'lobbyWaiting',
    severity: 'info',
    label: 'PEOPLE ARE WAITING IN YOUR LOBBY',
    sublabel: 'Admit them when ready',
    enabled: true,
  },
  // Future: cam off alert (disabled by default — not everyone cares)
  {
    id: 'cam_off',
    check: 'camOff',
    severity: 'info',
    label: 'YOUR CAMERA IS OFF',
    sublabel: '',
    enabled: false,
  },
];

// Severity → CSS class and border color
window.MG_SEVERITY = {
  critical: { cls: 'mg-critical', color: '#E8271B' },
  warning:  { cls: 'mg-warning',  color: '#E87B1B' },
  info:     { cls: 'mg-info',     color: '#1B6FE8' },
};
