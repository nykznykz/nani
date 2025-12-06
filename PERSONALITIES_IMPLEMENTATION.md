# Multiple Personalities Implementation

## Overview
Successfully implemented a multiple personality system that allows users to switch between different AI personalities, each with:
- Distinct avatar (3D model)
- Unique voice characteristics (VibeVoice settings)
- Custom system prompt/behavior

## What Was Implemented

### Backend Changes

#### 1. Personality Configuration System
- **File**: `backend/app/config/personalities.py`
- Defines 2 personalities: Carter and Emma
- Each personality has:
  - `id`: Unique identifier
  - `name`: Display name
  - `avatar_path`: Path to 3D model
  - `voice_cache_path`: Path to VibeVoice voice cache file
  - `speaker_name`: VibeVoice speaker name
  - `system_prompt`: Personality-specific behavior instructions

#### 2. API Updates
- **File**: `backend/app/main.py`
- Added `/api/personalities` endpoint to list available personalities
- Updated `/api/chat/stream` to accept `personality_id` parameter
- Updated `/api/tts/synthesize` and `/api/tts/stream` to accept `personality_id` parameter
- System prompts now dynamically injected based on selected personality

#### 3. Voice Service Enhancement
- **File**: `backend/app/services/vibevoice_service.py`
- Added dynamic voice cache loading capability
- Can load multiple voice prompts and switch between them
- Caches loaded voices for performance

### Frontend Changes

#### 1. Personality Configuration
- **File**: `src/config/personalities.js`
- Frontend personality definitions
- Fetches personalities from backend API
- Helper functions to get personality info

#### 2. Personality Selector Component
- **File**: `src/components/PersonalitySelector.jsx`
- Dropdown UI component
- Fetches available personalities from backend
- Disabled during loading/speaking states

#### 3. App State Management
- **File**: `src/App.jsx`
- Manages selected personality state
- Clears conversation when personality changes
- Passes personality to both Avatar and Chat components

#### 4. Chat Interface Updates
- **File**: `src/components/ChatInterface.jsx`
- Integrated PersonalitySelector component
- Displays in header next to title

#### 5. Avatar Loading
- **Files**: `src/components/Avatar.jsx`, `src/components/AvatarViewer.jsx`
- Dynamically loads avatar models based on personality
- Force re-renders when personality changes
- Preloads multiple avatar models for smooth switching

#### 6. API Client Updates
- **Files**: `src/lib/openai-client.js`, `src/lib/vibevoice-client.js`
- Pass `personality_id` to backend endpoints
- Fixed API URL (changed from 8001 to 8000)

#### 7. Conversation Hook
- **File**: `src/hooks/useConversation.js`
- Accepts `personalityId` parameter
- Passes personality to chat and TTS requests

#### 8. Styling
- **File**: `src/App.css`
- Added styling for personality selector dropdown
- Responsive and accessible design

## How to Use

### 1. Setup Required Files

#### Voice Cache Files
Currently configured for:
- Carter: `backend/voices/en-Carter_man.pt`
- Emma: `backend/voices/en-Emma_woman.pt`

You'll need to obtain or generate VibeVoice cache files for each personality.

#### Avatar Models
Place GLB files at:
- Carter: `public/models/avatar.glb`
- Emma: `public/models/avatar-emma.glb`

You can create avatars at [ReadyPlayer.me](https://readyplayer.me/) and download as GLB.

### 2. Adding New Personalities

To add a new personality:

1. **Update Backend Config** (`backend/app/config/personalities.py`):
```python
"new_personality": {
    "id": "new_personality",
    "name": "Display Name",
    "avatar_path": "/models/avatar-new.glb",
    "voice_cache_path": "voices/en-New_voice.pt",
    "speaker_name": "NewSpeaker",
    "system_prompt": "Your custom system prompt here..."
}
```

2. **Update Frontend Config** (`src/config/personalities.js`):
```javascript
{
  id: 'new_personality',
  name: 'Display Name',
  avatar_path: '/models/avatar-new.glb'
}
```

3. **Add Required Files**:
   - Voice cache: `backend/voices/en-New_voice.pt`
   - Avatar model: `public/models/avatar-new.glb`

4. **Update Preload** in `src/components/Avatar.jsx`:
```javascript
useGLTF.preload('/models/avatar-new.glb')
```

### 3. Testing

1. Start the backend server:
   ```bash
   cd backend
   source venv/bin/activate
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. Start the frontend:
   ```bash
   npm run dev
   ```

3. Open the app and use the personality dropdown in the chat header
4. Verify:
   - Avatar changes when personality switches
   - Voice characteristics change
   - AI behavior/responses reflect personality's system prompt
   - Conversation clears on personality switch

## Architecture Notes

- **Stateless**: Each request includes personality_id
- **Caching**: Voice prompts cached for performance
- **Fallback**: If voice cache missing, falls back to default (Carter)
- **Dynamic**: Backend serves personality list to frontend
- **Separation**: System prompts kept private on backend

## Next Steps

To fully test, you'll need to:
1. Obtain or generate VibeVoice cache files for Emma
2. Create/download a second avatar model for Emma
3. Verify the voice cache path format matches VibeVoice expectations
4. Test personality switching in the live app

## Files Modified/Created

### Backend
- `backend/app/config/__init__.py` (created)
- `backend/app/config/personalities.py` (created)
- `backend/app/main.py` (modified)
- `backend/app/services/vibevoice_service.py` (modified)

### Frontend
- `src/config/personalities.js` (created)
- `src/components/PersonalitySelector.jsx` (created)
- `src/App.jsx` (modified)
- `src/components/ChatInterface.jsx` (modified)
- `src/components/Avatar.jsx` (modified)
- `src/components/AvatarViewer.jsx` (modified)
- `src/hooks/useConversation.js` (modified)
- `src/lib/openai-client.js` (modified)
- `src/lib/vibevoice-client.js` (modified)
- `src/App.css` (modified)
