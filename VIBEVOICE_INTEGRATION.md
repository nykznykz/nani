# VibeVoice TTS Integration Guide

This guide explains how to use the VibeVoice backend integration for text-to-speech in your React application.

## Architecture Overview

```
┌─────────────────────────────────────────┐
│         React Frontend (Vite)           │
│  - src/lib/vibevoice-client.js         │
│  - Audio playback & volume analysis     │
│  - Jaw animation control                │
└──────────────┬───────────────────────────┘
               │ HTTP/REST API
               │ (localhost:8000)
┌──────────────▼───────────────────────────┐
│       Python Backend (FastAPI)           │
│  - VibeVoice model loading              │
│  - MPS acceleration (Mac M4 Pro)        │
│  - TTS synthesis endpoints              │
└──────────────────────────────────────────┘
```

## Quick Start

### 1. Start Backend Server

```bash
cd backend
./start_backend.sh
```

The backend will be available at `http://localhost:8000`

### 2. Start Frontend

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Using VibeVoice TTS in React

### Basic Usage

```javascript
import { getVibeVoiceClient } from './lib/vibevoice-client'

const ttsClient = getVibeVoiceClient()

// Synthesize speech
await ttsClient.synthesize('Hello, world!', {
  speakerName: 'Carter',
  onStart: () => console.log('Speech started'),
  onEnd: () => console.log('Speech ended'),
  onVolumeChange: (volume) => {
    // Use volume for jaw animation (0.0 to 1.0)
    console.log('Volume:', volume)
  },
  onError: (error) => console.error('TTS error:', error)
})
```

### Integration with Existing Audio Manager

You can replace or augment the existing `audio-manager.js` with VibeVoice:

```javascript
// In your conversation hook
import { getVibeVoiceClient } from './lib/vibevoice-client'
import { getAudioManager } from './lib/audio-manager'

// Choose TTS engine
const USE_VIBEVOICE = true

const speak = async (text) => {
  if (USE_VIBEVOICE) {
    const ttsClient = getVibeVoiceClient()
    await ttsClient.synthesize(text, {
      onVolumeChange: (volume) => {
        setJawOpen(volume) // Update avatar animation
      },
      onStart: () => setAnimationState('talking'),
      onEnd: () => setAnimationState('idle')
    })
  } else {
    const audioManager = getAudioManager()
    await audioManager.speak(text, {
      onVolumeChange: (volume) => setJawOpen(volume)
    })
  }
}
```

### Health Check

Before using TTS, check if the backend is ready:

```javascript
const health = await ttsClient.checkHealth()

if (health.status === 'healthy' && health.model_ready) {
  // Safe to use TTS
  await ttsClient.synthesize(text)
} else {
  console.error('Backend not ready:', health)
  // Fall back to Web Speech API
}
```

## Environment Configuration

### Frontend (.env.local)

```bash
# Azure OpenAI (existing)
VITE_AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
VITE_AZURE_OPENAI_KEY=your-key-here
VITE_AZURE_OPENAI_MODEL=gpt-4.1

# VibeVoice Backend (new)
VITE_TTS_API_URL=http://localhost:8000
```

### Backend (backend/.env)

```bash
# Server
PORT=8000
HOST=0.0.0.0

# Model
VIBEVOICE_MODEL_PATH=microsoft/VibeVoice-Realtime-0.5B
DEFAULT_SPEAKER=Carter

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Features

### VibeVoice Advantages

- ✅ Real-time synthesis (~300ms latency)
- ✅ Natural voice quality
- ✅ Real audio volume analysis for jaw animation
- ✅ MPS acceleration on Mac M4 Pro
- ✅ Consistent voice across sessions
- ✅ No internet required (runs locally)

### Web Speech API (Fallback)

- ✅ No backend required
- ✅ Works immediately in browser
- ✅ Multiple voices available
- ⚠️  Simulated volume (no real analysis)
- ⚠️  Voice quality varies by browser
- ⚠️  Requires internet on some platforms

## API Endpoints

### GET /health

Check backend status

**Response:**
```json
{
  "status": "healthy",
  "tts_service_loaded": true,
  "model_ready": true
}
```

### POST /api/tts/synthesize

Generate complete speech audio

**Request:**
```json
{
  "text": "Hello, this is a test",
  "speaker_name": "Carter"
}
```

**Response:** Audio file (WAV format)

### POST /api/tts/stream

Stream speech generation (future)

**Request:**
```json
{
  "text": "Hello, this is a test",
  "speaker_name": "Carter"
}
```

**Response:** Streaming audio

## Performance

### Mac M4 Pro Performance

- First audio latency: ~300ms
- Model load time: ~5-10 seconds
- Memory usage: ~2-3GB
- Device: MPS (Metal Performance Shaders)

### Resource Usage

```
Model Size:      0.5B parameters
RAM Required:    2-4GB
Storage:         ~2GB for model
Max Duration:    ~10 minutes per synthesis
```

## Troubleshooting

### Backend won't start

```bash
# Check virtual environment
cd backend
source venv/bin/activate
python --version  # Should be 3.13+

# Reinstall dependencies
pip install -r requirements.txt
pip install git+https://github.com/microsoft/VibeVoice.git
```

### Model not loading

Check backend logs for errors. Common issues:

1. **MPS not available:** Falls back to CPU (slower)
2. **Insufficient RAM:** Need at least 4GB free
3. **Model download failed:** Check internet connection

### CORS errors

Ensure backend `.env` includes your frontend URL:

```bash
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Audio not playing

1. Check browser console for errors
2. Ensure user interaction before playing (browser security)
3. Test with Web Speech API fallback
4. Check backend health endpoint

## Development Workflow

### Running Both Services

Terminal 1 (Backend):
```bash
cd backend
./start_backend.sh
```

Terminal 2 (Frontend):
```bash
npm run dev
```

### Testing TTS

1. Open browser DevTools
2. Open http://localhost:8000/docs for API testing
3. Use Swagger UI to test endpoints directly
4. Check Network tab for API calls from frontend

## Production Considerations

### ⚠️ Important Limitations

- **Research use only** - Not production-ready
- **English only** - No multi-language support
- **No commercial license** - Check MIT license terms
- **Deepfake risks** - Disclosure requirements

### Deployment Options

1. **Local Development:** Current setup
2. **Docker Container:** Package backend as container
3. **Cloud GPU:** Deploy to GPU-enabled cloud instance
4. **Hybrid:** Frontend on CDN, backend on cloud

## Resources

- [VibeVoice GitHub](https://github.com/microsoft/VibeVoice)
- [Model Card](https://huggingface.co/microsoft/VibeVoice-Realtime-0.5B)
- [Backend README](./backend/README.md)
- [FastAPI Docs](http://localhost:8000/docs) (when running)

## Next Steps

1. ✅ Backend installed and running
2. ✅ Frontend client created
3. ⚠️  Integration with conversation hook (pending)
4. ⚠️  Fallback logic (pending)
5. ⚠️  Error handling (pending)
6. ⚠️  User preference toggle (pending)

## License

- **VibeVoice:** MIT License
- **Your Application:** Check your license
- **Disclosure:** Required to inform users of AI-generated content
