# WebSoundboard - Troubleshooting & Diagnostics

## The Problem
OBS overlay is not receiving button commands from the desktop interface.

## What We've Fixed

### 1. **Desktop Page (app/page.tsx)**
- ✅ Buttons call `sendOverlayCommand()` on press
- ✅ `sendOverlayCommand` makes POST to `/api/overlay/send` 
- ✅ Console logs show: "[v0] Sending overlay command to OBS: [type] [payload]"

### 2. **Overlay Send Endpoint (app/api/overlay/send/route.ts)**
- ✅ Receives POST requests
- ✅ Queues commands in `global.overlayCommandQueue`
- ✅ Console logs show: "[v0] *** OBS OVERLAY COMMAND RECEIVED ***"

### 3. **Overlay Poll Endpoint (app/api/overlay/poll/route.ts)**
- ✅ OBS overlay polls every 250ms
- ✅ Returns queued commands
- ✅ Console logs show: "[v0] POLL: Returning X commands"

### 4. **OBS Overlay Page (app/obs-overlay/page.tsx)**
- ✅ Polling every 250ms
- ✅ Processes received commands
- ✅ Console logs show: "[v0] OBS: Received X commands"

## How to Diagnose

### Step 1: Check Desktop Button Clicks
1. Open browser console (F12)
2. Click a soundboard button on desktop
3. **Look for**: `[v0] Sending overlay command to OBS: sound`
4. If you see this → Desktop is working ✅
5. If NOT → Problem is on desktop click handlers

### Step 2: Check API Endpoint
1. The `/api/overlay/send` endpoint should log when clicked
2. **Look for**: `[v0] *** OBS OVERLAY COMMAND RECEIVED ***`
3. If you see this → API is working ✅
4. If NOT → Commands aren't reaching the API

### Step 3: Check OBS Polling
1. Add OBS overlay using `/obs-test.html` URL (includes test buttons)
2. Click "Test Poll Now" button in OBS
3. **Look for**: `[v0] POLL: Returning` in server logs
4. If you see this → Polling is working ✅
5. If NOT → OBS can't reach the API

### Step 4: Check OBS Overlay Processing
1. In OBS browser source console (right-click source → Inspect)
2. Click a button on desktop
3. **Look for**: `[v0] OBS: Received X commands`
4. If you see this → Commands reached OBS ✅
5. If NOT → Response wasn't processed

## Quick Test URLs

### Full Application
- **Desktop**: `https://yoursite.com/` 
- **OBS Overlay**: `https://yoursite.com/obs-overlay`
- **OBS Test Page**: `https://yoursite.com/obs-test.html`
- **Nest Hub**: `https://yoursite.com/nest-hub`

### To Test in OBS
1. Add Browser Source
2. URL: `https://yoursite.com/obs-overlay`
3. Width: 1920, Height: 1080
4. Check "Shutdown source when not visible" = OFF
5. Right-click source → Filters → (optional) Color Correction for visibility

## Console Log Mapping

**Desktop clicks a button:**
```
[v0] Sending overlay command to OBS: sound {soundUrl: "..."}
[v0] OBS command response: {success: true, queueSize: 1}
```

**Server receives and queues:**
```
[v0] *** OBS OVERLAY COMMAND RECEIVED ***
[v0] Command Type: sound | Payload: {soundUrl: "..."}
[v0] ✓ QUEUED: sound | Total queue: 1
```

**OBS polls for commands:**
```
[v0] POLL: Returning 1 commands. Total queue: 1
[v0] POLL CMD: sound
```

**OBS processes command:**
```
[v0] OBS: Received 1 commands. Queue size: 0
[v0] OBS: Processing command: sound
```

## Common Issues & Fixes

### "I don't see any logs"
- ❌ F12 console not open
- ❌ Logs are being filtered
- ✅ Open console, click buttons, watch for `[v0]` messages

### "Buttons don't light up when clicked"
- ❌ CSS issue (buttons exist but not visible)
- ❌ Button component not receiving clicks
- ✅ Check StreamDeckButton component event handlers

### "OBS shows nothing"
- ❌ URL is wrong
- ❌ Browser source is blocked/hidden
- ❌ CORS issue (less likely, same domain)
- ✅ Test with `/obs-test.html` first

### "Sounds play on desktop but not OBS"
- ❌ CORS issue with audio files
- ❌ OBS browser source permissions
- ✅ Check browser console for CORS errors

## What to Report if Still Broken

When asking for help, include:
1. Desktop browser console output (copy full [v0] logs)
2. Server logs (from terminal running v0)
3. OBS browser source inspector console output
4. Screenshots of where you're clicking
5. The exact error messages you see (if any)
