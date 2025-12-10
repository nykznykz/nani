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

**Key Pattern: Wait-Then-Reveal with Single Synthesis**

The application implements a streamlined synthesis architecture where:
1. AI responses stream from Azure OpenAI (buffered completely)
2. Complete message sent to TTS as single synthesis call
3. Sentences revealed progressively during audio playback (proportionally timed)
4. Text display synchronized with calculated sentence timing
5. Avatar animations sync with audio volume analysis

**Core Components:**

- `App.jsx` - Root component managing personality state and layout
- `hooks/useConversation.js` - **Central state manager** for the entire conversation flow
  - Coordinates streaming, synthesis, playback, and UI updates
  - Waits for complete LLM response before single TTS synthesis
  - Calculates proportional sentence timing based on audio duration
  - Manages animation states: idle → thinking → speaking → idle
  - Progressive text reveal synchronized with audio playback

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
- `app/config/personalities.py` - Personality system configuration
- `voice_samples/` - Voice reference samples for TTS fine-tuning

### Personality System

Each personality has:
- `id` - Unique identifier (e.g., "mentor", "buddy")
- `name` - Display name (e.g., "Carter", "Emma")
- `system_prompt` - AI behavior instructions
- `avatar_path` - 3D model path (e.g., `/avatars/carter.glb`, `/avatars/emma.glb`)
- `voice_cache_path` - VibeVoice cached model path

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

The hook orchestrates a streamlined pipeline:
1. User sends message → added to `conversationHistory.current`
2. Avatar enters "thinking" state
3. OpenAI streams response chunks (buffered into `fullResponse`)
4. After streaming completes, parse sentences with `extractSentences()`
5. Single TTS synthesis call with complete message
6. Calculate sentence timings with `calculateSentenceTimings()` (proportional to character length)
7. Progressive text reveal via `playWithProgressiveReveal()` synchronized with audio
8. **Key behavior:** Sentences appear at calculated times during audio playback
9. Volume analysis drives jaw animation via `setJawOpen()`

**Critical State Variables:**
- `fullResponse` - Complete AI response (hidden until audio plays)
- `displayedResponse` - Text currently visible to user (revealed progressively)
- `revealIntervalRef` - Timer reference for sentence reveal cleanup

**Key Functions:**
- `extractSentences()` - Parse text into sentence array
- `calculateSentenceTimings()` - Calculate proportional timing based on audio duration and sentence length
- `playWithProgressiveReveal()` - Play audio with timed sentence reveals

### Animation States
- `idle` - Default resting state
- `thinking` - Waiting for AI response (while streaming)
- `speaking` - Audio playing with jaw animation

### Audio Context Management

Web Audio API requires user interaction before initialization. The VibeVoiceClient automatically initializes and resumes context on first synthesis.

## Asset Locations

- 3D Avatar Models: `frontend/public/avatars/*.glb` (carter.glb, emma.glb)
- Voice Samples: `backend/voice_samples/`
- Voice Cache Files: `backend/voices/` (VibeVoice cached models)

## Development Workflow

### Quick Start (All Services)

```bash
# Start all services (Frontend + TTS Backend + Chat Backend)
./start-all.sh

# Stop all services
./stop-all.sh
```

### Manual Start (Individual Services)

**Option 1: Start All Together**
```bash
# Terminal 1: TTS Backend (port 8000)
cd backend
./start_backend.sh

# Terminal 2: Chat Backend (port 8001)
./start-chat.sh

# Terminal 3: Frontend (port 5173)
./start-frontend.sh
```

**Option 2: Use Individual Scripts**
```bash
# TTS Backend
cd backend && ./start_backend.sh

# Chat Backend
./start-chat.sh

# Frontend
./start-frontend.sh
```

### Access Points

- **Frontend**: http://localhost:5173
- **TTS Backend**: http://localhost:8000 (VibeVoice)
  - API Docs: http://localhost:8000/docs
  - Health: http://localhost:8000/health
- **Chat Backend**: http://localhost:8001 (Azure OpenAI)
  - Status: http://localhost:8001/

## Known Constraints

- VibeVoice is research-only (not production-ready)
- English language only for TTS
- Backend requires 48GB RAM (recommended) for VibeVoice model
- MPS acceleration requires Apple Silicon (M-series)
- Web Audio API requires user gesture for initialization
- Avatar GLB files must be in `frontend/public/avatars/` to be served by Vite

## Adding New Personalities

1. Add voice sample to `backend/voice_samples/[personality_id]/`
2. Add 3D avatar to `frontend/public/avatars/[name].glb` (e.g., `carter.glb`)
3. Update `backend/app/config/personalities.py` with new personality config
4. Restart backend server
5. Frontend will auto-fetch new personality list

## Debugging Tips

- Check backend health: `curl http://localhost:8000/health`
- Backend logs show device (MPS/CUDA/CPU) on startup
- Frontend console logs show synthesis timing and sentence reveals
- Use `console.log` prefixes: 🔄 (synthesizing), ✅ (audio ready), 🎤 (playing)
