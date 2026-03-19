// Simple test to verify overlay API is working
// Open browser console and run: fetch('/api/overlay/send', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({type: 'sound', payload: {soundUrl: 'https://example.com/sound.mp3'}}) }).then(r => r.json()).then(console.log)

async function testOverlayAPI() {
  console.log('[v0-TEST] Testing overlay API...')
  
  try {
    const response = await fetch('/api/overlay/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'sound',
        payload: { soundUrl: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' }
      })
    })
    const data = await response.json()
    console.log('[v0-TEST] API Response:', data)
  } catch (error) {
    console.error('[v0-TEST] API Error:', error)
  }
}

async function testPollAPI() {
  console.log('[v0-TEST] Testing poll API...')
  
  try {
    const response = await fetch('/api/overlay/poll?lastId=test')
    const data = await response.json()
    console.log('[v0-TEST] Poll Response:', data)
  } catch (error) {
    console.error('[v0-TEST] Poll Error:', error)
  }
}

console.log('[v0-TEST] Available test functions:')
console.log('testOverlayAPI() - Send a test sound command')
console.log('testPollAPI() - Poll for commands')
