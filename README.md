# Meeting Guard

Unmissable visual alerts for Zoom and Google Meet.

## What It Does

- **YOU ARE MUTED** — big red border + banner when your mic is off but you're probably talking
- **STILL SHARING YOUR SCREEN** — orange alert when you've forgotten to stop presenting
- **PEOPLE WAITING IN LOBBY** — blue alert when participants are stuck waiting to be admitted
- Toggle each alert type on/off from the extension popup

## Installing (Chrome / Edge / Arc)

1. Download or clone this repo
2. Open your browser and go to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `meeting-guard/` folder
6. Join a Google Meet or Zoom web meeting — alerts will appear automatically

## How It Works

A content script injects into `meet.google.com` and `zoom.us`. It watches the DOM using a MutationObserver + 1-second polling loop and reads button `aria-label` attributes to detect:

- Mute state (mic button label changes: "Turn on microphone" = muted)
- Screen share (a "Stop presenting" button appearing in the toolbar)
- Waiting lobby (an "Admit" button or "waiting" text becoming visible)

When a state is detected for 1.8+ seconds (to avoid flicker), a banner slides up from the bottom of the page and a colored border pulses around the viewport edge.

## Adding New Alerts

1. Add a check function to your platform in `src/platform.js`
2. Add an alert definition in `src/alerts.js`

That's it — no other code changes needed.

## File Structure

```
meeting-guard/
  manifest.json          Chrome extension manifest (MV3)
  src/
    platform.js          Platform detection + DOM state readers
    alerts.js            Alert definitions (label, severity, check key)
    content.js           Orchestrator — polling loop, overlay, banners
    overlay.css          Styles for border overlay + banners
  popup/
    popup.html           Extension popup UI
    popup.js             Popup logic + toggle persistence
  icons/                 Extension icons (16, 48, 128px)
```

## Supported Platforms

| Platform | URL | Support |
|---|---|---|
| Google Meet | meet.google.com | Full |
| Zoom Web Client | zoom.us/wc/, app.zoom.us | Full |
| Zoom Desktop App | — | Not supported (browser-only) |
