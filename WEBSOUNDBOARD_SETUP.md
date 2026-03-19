# WebSoundboard - Complete Setup & Troubleshooting Guide

## Overview
This guide covers all the fixes implemented for real-time connectivity between the Desktop Dashboard, OBS Overlay, and Google Nest Hub.

## What Was Fixed

### 1. OBS Overlay Real-Time Connection
**Status**: FIXED ✓

**Changes Made**:
- Increased polling frequency from 500ms to 250ms for instant feedback
- Improved audio playback with proper error handling
- Added better command queue management
- Implemented command ID tracking to prevent duplicates

**How to Test**:
1. Open Desktop Dashboard (`http://localhost:3000`)
2. Open OBS and add Browser Source pointing to `http://localhost:3000/obs-overlay`
3. Press a soundboard button on Desktop
4. Check if sound plays in OBS overlay within 250ms

### 2. Nest Hub Polling & Responsiveness
**Status**: FIXED ✓

**Changes Made**:
- Reduced polling interval from 1000ms to 500ms
- Improved button touch responsiveness with dedicated handlers
- Better client ID generation to prevent conflicts
- Added proper event filtering to avoid loop messages

**How to Test**:
1. Open Nest Hub page (`http://localhost:3000/nest-hub`)
2. Press any button on Nest Hub
3. Verify scene changes appear on Desktop within 500ms
4. Check OBS overlay updates in real-time

### 3. Chat Messages Sync
**Status**: FIXED ✓

**Changes Made**:
- Desktop now polls YouTube chat and sends messages to Nest Hub
- Added message filtering with usernames and colors
- Implemented graceful fallback for iframe access restrictions
- Messages display in Nest Hub chat panel in real-time

**How to Test**:
1. Connect YouTube Live Chat on Desktop
2. Get a test message in your YouTube stream
3. Check if message appears on Nest Hub within 500ms
4. Verify username and message content are correct

### 4. Soundboard Audio Setup
**Status**: FIXED ✓

**Changes Made**:
- Added default audio URLs for all soundboard buttons
- Improved audio playback with cross-origin support
- Better error handling and logging
- Proper volume control (set to 1.0)

**Default Sound URLs** (editable in buttons):
- Button 5 (Airhorn): Mixkit airhorn
- Button 6 (Applause): Mixkit applause
- Button 7 (Sad Trombone): Mixkit trombone
- Button 15 (Alert): Mixkit alert

**How to Test**:
1. Click "Airhorn" button on Desktop
2. Verify sound plays locally on Desktop
3. Verify sound plays in OBS overlay
4. Check console for any errors: `[v0] Audio playing: Airhorn`

### 5. Real-Time Message Architecture
**Status**: FIXED ✓

**Changes Made**:
- Unified message broadcast system for all clients
- Improved buffer management (60-second retention, max 200 messages)
- Duplicate message prevention with message ID tracking
- Better cleanup and garbage collection

**API Improvements**:
- `/api/overlay/send` - Instant command queueing (250ms polling)
- `/api/overlay/poll` - Fast command retrieval (used by OBS)
- `/api/sync/broadcast` - Unified message broadcast (500ms polling)

---

## Complete Testing Checklist

### Desktop to OBS (Overlay)
- [ ] Press soundboard button → Sound plays in OBS within 250ms
- [ ] Press scene button → Scene indicator shows in OBS within 250ms
- [ ] Press image button → Image appears in OBS within 250ms
- [ ] Multiple buttons → All commands queue and execute in order

### Desktop to Nest Hub
- [ ] Press button on Nest Hub → Scene changes on Desktop within 500ms
- [ ] Press button on Nest Hub → Scene changes in OBS overlay within 500ms
- [ ] Send chat message → Appears in Nest Hub chat within 500ms
- [ ] Check OBS status indicator on Nest Hub

### OBS Overlay Real-Time
- [ ] Commands arrive without latency
- [ ] Audio plays clearly
- [ ] Scene indicators display correctly
- [ ] Check console: `[v0] Overlay command queued:`

### Audio Playback
- [ ] Desktop audio plays immediately
- [ ] Nest Hub audio plays (if supported)
- [ ] OBS overlay audio plays
- [ ] Volume is at maximum (1.0)
- [ ] No CORS errors in console

---

## Configuration Guide

### Setting up YouTube Live Chat
1. Go to Desktop Dashboard
2. Paste your YouTube Live Stream URL in the chat input
3. Click "Connect Live Chat"
4. Chat messages should now sync to Nest Hub in real-time

### Configuring Soundboard Buttons
1. Click any button to select it
2. Enter button title
3. Choose action type:
   - `soundboard-url`: Play audio from URL
   - `obs-scene`: Switch OBS scene
   - `overlay-image`: Show image in OBS
4. Add payload (audio URL, scene name, etc.)
5. Click Save

### Custom Audio URLs
Replace URLs in `/app/page.tsx` with your own:
```
Button 5: "https://your-audio-url.mp3"
Button 6: "https://your-audio-url.mp3"
```

---

## Troubleshooting

### OBS Overlay Not Showing Commands
**Issue**: Commands sent but not appearing in OBS
**Solution**:
1. Check browser source URL is: `http://localhost:3000/obs-overlay`
2. Check console for `[v0] Polling error:`
3. Verify polling interval is 250ms
4. Try refreshing the browser source in OBS

### Nest Hub Not Receiving Messages
**Issue**: Buttons pressed on Nest Hub but Desktop doesn't update
**Solution**:
1. Check polling interval is 500ms (not 1000ms)
2. Verify both devices are on same network
3. Check console for `Polling error:`
4. Ensure clientId is unique per Nest Hub session

### Audio Not Playing
**Issue**: Sound buttons don't play audio
**Solution**:
1. Check audio URL is valid and CORS-enabled
2. Verify browser hasn't blocked autoplay
3. Check browser console for `[v0] Audio play failed:`
4. Try a different audio URL format

### Chat Messages Not Syncing
**Issue**: YouTube chat connected but messages don't appear on Nest Hub
**Solution**:
1. Verify YouTube Live Chat iframe loaded successfully
2. Check browser security: cross-origin access may be restricted
3. Try sending a message and wait 500ms
4. Check if message appears in Desktop chat first

### High Latency (>1 second)
**Issue**: Buttons take too long to respond
**Solution**:
1. Check polling intervals: 250ms (overlay), 500ms (nest hub)
2. Verify network latency with `ping localhost`
3. Check CPU usage - may need optimization
4. Test with fewer connected clients

---

## Performance Metrics

### Expected Latencies
- OBS Overlay: 0-250ms
- Nest Hub: 0-500ms
- Chat Messages: 0-500ms
- Audio Playback: 0-100ms

### Buffer Sizes
- OBS Command Queue: Max 200 commands
- Broadcast Buffer: Max 200 messages (60-second retention)
- Chat Messages: Last 10 messages displayed

### Cleanup Schedule
- Old commands: Removed every 60 seconds
- Old messages: Removed every 60 seconds
- Duplicate prevention: 30-second window

---

## Logging & Debugging

### Enable Debug Logs
Look for `[v0]` prefix in browser console:
```
[v0] Audio playing: Airhorn
[v0] Polling error: Network timeout
[v0] Broadcast from desktop: state_sync
[v0] Overlay command queued: sound
```

### Common Log Messages
- `[v0] Audio playing:` - Sound started successfully
- `[v0] Polling error:` - Network or timeout issue
- `[v0] Broadcast from desktop:` - Message received
- `[v0] Cleaned up N old commands` - Cleanup performed

---

## Browser Compatibility

### Supported Browsers
- Chrome/Chromium: Full support ✓
- Firefox: Full support ✓
- Safari: Full support (check autoplay permissions)
- OBS Browser Source: Full support ✓

### Known Issues
- YouTube chat iframe may require CORS configuration
- Safari may block autoplay audio (user interaction required)
- Firefox may have different autoplay policies

---

## Production Deployment Notes

For production use:
1. Replace in-memory queues with Redis/Upstash
2. Implement rate limiting on `/api/overlay/send`
3. Add authentication for client IDs
4. Monitor queue sizes and clean up aggressively
5. Use environment variables for configuration
6. Add proper error tracking (Sentry, etc.)

---

## Quick Start Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open in browser
# Desktop: http://localhost:3000
# OBS Overlay: http://localhost:3000/obs-overlay
# Nest Hub: http://localhost:3000/nest-hub
```

---

## Support

If you encounter issues:
1. Check console for `[v0]` debug messages
2. Verify all polling intervals are correct
3. Test each component separately
4. Check network connectivity
5. Clear browser cache and reload

Last Updated: 2026-03-19
