# VibeVoice TTS Backend

Python backend service running Microsoft's VibeVoice-Realtime-0.5B model for text-to-speech generation.

## Features

- Real-time TTS with ~300ms latency
- RESTful API endpoints
- Streaming and batch synthesis
- Real-time volume analysis for jaw animation
- CORS support for React frontend
- MPS acceleration on Mac M4 Pro

## Requirements

- Python 3.13+
- Mac M4 Pro (recommended) or NVIDIA GPU
- 48GB RAM recommended
- Virtual environment

## Installation

### 1. Create Virtual Environment

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Install VibeVoice

```bash
pip install git+https://github.com/microsoft/VibeVoice.git
```

### 4. Configure Environment

Copy `.env.example` to `.env` and adjust if needed:

```bash
cp .env.example .env
```

## Usage

### Start the Server

```bash
./start_backend.sh
```

Or manually:

```bash
source venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The server will be available at:
- API: `http://localhost:8000`
- Documentation: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

## API Endpoints

### Health Check

```bash
GET /health
```

Returns service status and model readiness.

### Synthesize Speech

```bash
POST /api/tts/synthesize
Content-Type: application/json

{
  "text": "Hello, this is a test",
  "speaker_name": "Carter"
}
```

Returns audio file (WAV format).

### Stream Speech (Real-time)

```bash
POST /api/tts/stream
Content-Type: application/json

{
  "text": "Hello, this is a test",
  "speaker_name": "Carter"
}
```

Returns streaming audio response.

## Configuration

Environment variables (`.env`):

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

## Architecture

```
backend/
├── app/
│   ├── main.py              # FastAPI server
│   ├── services/
│   │   └── vibevoice_service.py  # TTS service wrapper
│   ├── routes/              # API routes (future)
│   └── models/              # Data models (future)
├── venv/                    # Virtual environment
├── requirements.txt         # Python dependencies
├── .env                     # Environment config
└── start_backend.sh        # Startup script
```

## Integration with React Frontend

The React frontend connects via the `vibevoice-client.js` module:

```javascript
import { getVibeVoiceClient } from './lib/vibevoice-client'

const ttsClient = getVibeVoiceClient()

// Check health
await ttsClient.checkHealth()

// Synthesize speech
await ttsClient.synthesize('Hello world', {
  speakerName: 'Carter',
  onVolumeChange: (volume) => console.log(volume),
  onStart: () => console.log('Started'),
  onEnd: () => console.log('Finished'),
})
```

## Performance

- First audio latency: ~300ms
- Model size: 0.5B parameters
- Device: MPS (Metal Performance Shaders) on Mac M4 Pro
- Max speech duration: ~10 minutes
- Supported language: English only

## Troubleshooting

### Model not loading

```bash
# Check if VibeVoice is installed
pip list | grep vibevoice

# Reinstall if needed
pip install --force-reinstall git+https://github.com/microsoft/VibeVoice.git
```

### MPS/CUDA issues

The service automatically detects and uses:
1. MPS (Mac M4 Pro)
2. CUDA (NVIDIA GPU)
3. CPU (fallback)

Check logs on startup to see which device is being used.

### CORS errors

Ensure `CORS_ORIGINS` in `.env` includes your frontend URL.

## Limitations

- Research use only (not production-ready)
- English language only
- Single speaker per model
- Cannot generate non-speech audio
- No code/formula generation support

## License

MIT License (VibeVoice model)

## Resources

- [VibeVoice GitHub](https://github.com/microsoft/VibeVoice)
- [VibeVoice Model Card](https://huggingface.co/microsoft/VibeVoice-Realtime-0.5B)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
