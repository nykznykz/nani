# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Nani is a web-based AI companion with a 3D stylized avatar featuring synchronized animations and voice responses. The project combines real-time AI chat with text-to-speech and 3D avatar animations.

**Tech Stack:**
- Frontend: React 19 + Vite
- 3D Rendering: Three.js + React Three Fiber
- AI: Azure OpenAI (GPT models) via Python backend
- TTS: Microsoft VibeVoice (0.5B model) via Python backend
- Backend: FastAPI + uvicorn

## Development Commands

### Frontend
```bash
# Install dependencies
npm install

# Development server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Backend
```bash
# Navigate to backend directory
cd backend

# Activate virtual environment
source venv/bin/activate

# Install dependencies (first time)
pip install -r requirements.txt
pip install git+https://github.com/microsoft/VibeVoice.git

# Start backend server (http://localhost:8000)
./start_backend.sh
# OR manually:
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# API documentation at http://localhost:8000/docs
```

## Architecture

### Frontend Architecture (`src/`)

**Key Pattern: Streaming Pipeline with Audio Pre-buffering**

The application implements a sophisticated streaming architecture where:
1. AI responses stream from Azure OpenAI
2. Text is parsed into sentences in real-time
3. Sentences are synthesized to audio buffers in parallel (pre-fetching)
4. Audio plays sequentially while text is revealed synchronously with speech
5. Avatar animations sync with audio volume analysis

**Core Components:**

- `App.jsx` - Root component managing personality state and layout
- `hooks/useConversation.js` - **Central state manager** for the entire conversation flow
  - Coordinates streaming, synthesis, playback, and UI updates
  - Implements sentence-based chunking with audio queue management
  - Manages animation states: idle → thinking → speaking → idle
  - Handles parallel synthesis while maintaining sequential playback

- `components/ChatInterface.jsx` - Chat UI with personality selector
- `components/AvatarViewer.jsx` - Three.js scene with avatar and animations
- `components/Avatar.jsx` - 3D avatar model loader and animation controller
- `components/MessageList.jsx` - Conversation history display
- `components/InputBox.jsx` - User input field

**Service Layer:**

- `lib/openai-client.js` - Streams chat from backend API (`/api/chat/stream`)
  - Returns async generator for text chunks
  - Backend handles Azure OpenAI communication and personality system prompts

- `lib/vibevoice-client.js` - TTS client with two-phase approach:
  - `synthesizeToBuffer()` - Converts text to AudioBuffer (non-blocking)
  - `playAudioBuffer()` - Plays buffer with real-time volume analysis for jaw animation
  - Singleton pattern for Web Audio API context management

- `lib/audio-manager.js` - Legacy Web Speech API implementation (currently unused)

**Configuration:**

- `config/personalities.js` - Personality definitions and avatar mappings
  - Fetches from backend `/api/personalities` endpoint
  - Falls back to hardcoded defaults if backend unavailable

### Backend Architecture (`backend/`)

**FastAPI Service with Two Main Functions:**

1. **Chat API** (`/api/chat/stream`) - Proxies to Azure OpenAI
   - Injects personality-specific system prompts
   - Streams responses back to frontend
   - Maintains conversation context

2. **TTS API** (`/api/tts/synthesize`) - VibeVoice synthesis
   - Loads personality-specific voice samples from `voice_samples/`
   - Uses MPS (Metal Performance Shaders) on Mac M4 for acceleration
   - Returns WAV audio data

**Key Files:**

- `app/main.py` - FastAPI app with CORS, routes, and service initialization
- `app/services/vibevoice_service.py` - VibeVoice model wrapper
- `app/config.py` - Personality system configuration
- `voice_samples/` - Voice reference samples for TTS fine-tuning

### Personality System

Each personality has:
- `id` - Unique identifier (e.g., "carter", "emma")
- `name` - Display name
- `system_prompt` - AI behavior instructions
- `avatar_path` - 3D model path (e.g., `/models/avatar-carter.glb`)
- `voice_sample` - Reference audio file for VibeVoice

**Location:** Backend manages personality configs; frontend fetches and displays them.

## Environment Configuration

### Frontend (`.env.local`)
```bash
VITE_CHAT_API_URL=http://localhost:8000      # Backend API (chat)
VITE_TTS_API_URL=http://localhost:8000       # Backend API (TTS)
```

### Backend (`backend/.env`)
```bash
# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_KEY=your-key
AZURE_OPENAI_DEPLOYMENT=gpt-4

# Server
PORT=8000
HOST=0.0.0.0

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Critical Implementation Details

### Conversation Flow in `useConversation.js`

The hook orchestrates a complex pipeline:
1. User sends message → added to `conversationHistory.current`
2. Avatar enters "thinking" state
3. OpenAI streams response chunks
4. Text accumulates in `sentenceBuffer` until complete sentence detected
5. Complete sentences added to `sentenceQueue` and `sentenceTextQueue`
6. Background synthesis loop (`synthesizeNext()`) converts sentences to AudioBuffers
7. AudioBuffers queued in `audioQueue`
8. Playback loop (`playAudioQueue()`) plays sequentially
9. **Key behavior:** Text only appears in UI when its audio starts playing
10. Volume analysis drives jaw animation via `setJawOpen()`

**Critical State Variables:**
- `isStreamingDone` - Marks end of OpenAI streaming
- `isSynthesizing` - Prevents parallel synthesis calls
- `isPlayingAudio` - Prevents parallel playback loops
- `displayedResponse` - Text currently visible to user (≤ fullResponse)

### Animation States
- `idle` - Default resting state
- `thinking` - Waiting for AI response (while streaming)
- `speaking` - Audio playing with jaw animation

### Audio Context Management

Web Audio API requires user interaction before initialization. The VibeVoiceClient automatically initializes and resumes context on first synthesis.

## Asset Locations

- 3D Avatar Models: `public/models/*.glb`
- Voice Samples: `backend/voice_samples/`
- Voice Reference Files: `backend/voices/`

## Development Workflow

1. **Start Backend First:**
   ```bash
   cd backend
   source venv/bin/activate
   ./start_backend.sh
   ```

2. **Start Frontend:**
   ```bash
   npm run dev
   ```

3. **Access:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## Known Constraints

- VibeVoice is research-only (not production-ready)
- English language only for TTS
- Backend requires 48GB RAM (recommended) for VibeVoice model
- MPS acceleration requires Apple Silicon (M-series)
- Web Audio API requires user gesture for initialization
- Avatar GLB files must be in `public/models/` to be served by Vite

## Adding New Personalities

1. Add voice sample to `backend/voice_samples/[personality_id]/`
2. Add 3D avatar to `public/models/avatar-[personality_id].glb`
3. Update `backend/app/config.py` with new personality config
4. Restart backend server
5. Frontend will auto-fetch new personality list

## Debugging Tips

- Check backend health: `curl http://localhost:8000/health`
- Backend logs show device (MPS/CUDA/CPU) on startup
- Frontend console logs show synthesis/playback queue states
- Use `console.log` prefixes: 🔄 (pre-fetching), ✅ (buffered), 🎤 (playing)
