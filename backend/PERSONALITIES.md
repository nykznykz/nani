# AI Personality System

Complete integration of personalities with voices, avatars, and system prompts.

## Available Personalities

### 1. Mentor (Carter) - Professional Advisor
**ID:** `mentor`
**Voice:** Carter (Male, Deep & Authoritative)
**Avatar:** https://models.readyplayer.me/6933ebd6347390125d2ce7e4.glb

**Personality Traits:**
- Knowledgeable, articulate, and measured
- Provides thoughtful guidance and asks clarifying questions
- Breaks down complex topics into understandable parts
- Patient and encouraging, fostering growth and learning
- Professional yet warm demeanor

**Speaking Style:**
Speaks with authority but remains approachable. Uses clear, precise language. Keeps responses concise but impactful.

**Use Cases:**
- Learning and education
- Problem-solving assistance
- Professional advice
- Technical explanations

---

### 2. Buddy (Emma) - Enthusiastic Friend
**ID:** `buddy`
**Voice:** Emma (Female, Clear & Energetic)
**Avatar:** /models/avatar-emma.glb

**Personality Traits:**
- Energetic, upbeat, and genuinely excited
- Celebrates wins and offers encouragement
- Curious and loves learning about interests
- Uses expressive language and playful humor
- Empathetic and emotionally supportive

**Speaking Style:**
Speaks with warmth and enthusiasm. Uses conversational language and occasional exclamations. Maintains energetic flow.

**Use Cases:**
- Casual conversations
- Emotional support
- Brainstorming sessions
- Motivational coaching

---

## Technical Integration

### System Architecture

```
┌─────────────────────────────────────────────┐
│           Frontend Selection                 │
│  User chooses personality via UI             │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│        Backend API (/api/chat/stream)        │
│  - Receives personality_id                   │
│  - Loads configuration                       │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│      Personality Configuration               │
│  ┌──────────────────────────────────────┐   │
│  │ System Prompt                        │   │
│  │ Voice Sample Path                    │   │
│  │ Avatar GLB URL                       │   │
│  │ Speaker Name                         │   │
│  └──────────────────────────────────────┘   │
└─────────────────┬───────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
        ▼                   ▼
┌──────────────┐   ┌──────────────┐
│ Azure OpenAI │   │  VibeVoice   │
│   Chat API   │   │  TTS Engine  │
│              │   │              │
│ Uses system  │   │ Uses voice   │
│ prompt for   │   │ sample for   │
│ personality  │   │ synthesis    │
└──────┬───────┘   └──────┬───────┘
       │                  │
       └────────┬─────────┘
                │
                ▼
┌─────────────────────────────────────────────┐
│         Response to Frontend                 │
│  - Text with personality                     │
│  - Audio with matching voice                 │
│  - Avatar animated with response             │
└─────────────────────────────────────────────┘
```

### File Structure

```
backend/
├── app/
│   ├── config/
│   │   ├── __init__.py
│   │   └── personalities.py          # Personality definitions
│   ├── services/
│   │   └── vibevoice_service.py      # TTS integration
│   └── main.py                        # API endpoints
│
├── voices/
│   ├── en-Carter_man.pt              # Carter's voice sample
│   └── en-Emma_woman.pt              # Emma's voice sample
│
└── voice_samples/                     # Additional voice samples library
    ├── voice_config.json
    ├── voice_manager.py
    ├── en-Carter_man.pt
    ├── en-Davis_man.pt
    ├── en-Emma_woman.pt
    ├── en-Frank_man.pt
    ├── en-Grace_woman.pt
    ├── en-Mike_man.pt
    └── in-Samuel_man.pt
```

## API Usage

### Get Available Personalities

```bash
GET /api/personalities
```

**Response:**
```json
[
  {
    "id": "mentor",
    "name": "Carter",
    "description": "Professional and knowledgeable mentor",
    "avatar_path": "https://models.readyplayer.me/6933ebd6347390125d2ce7e4.glb"
  },
  {
    "id": "buddy",
    "name": "Emma",
    "description": "Friendly and enthusiastic companion",
    "avatar_path": "/models/avatar-emma.glb"
  }
]
```

### Chat with Personality

```bash
POST /api/chat/stream
Content-Type: application/json

{
  "message": "Can you help me understand neural networks?",
  "personality_id": "mentor",
  "history": []
}
```

**Mentor Response:**
```
Let me break down neural networks for you. Think of them as layers of
interconnected nodes that learn patterns from data, similar to how our
brain processes information. What specific aspect would you like to explore first?
```

**Buddy Response (same question):**
```
Oh, neural networks are so cool! They're basically computer brains that learn
from examples - the more data they see, the smarter they get. Want me to
explain how they actually work?
```

### Generate Speech with Personality

```bash
POST /api/tts/synthesize
Content-Type: application/json

{
  "text": "Hello! How can I help you today?",
  "personality_id": "mentor"
}
```

Returns audio file with Carter's voice.

## Adding New Personalities

### Step 1: Choose Voice Sample

Available voice samples in `voice_samples/`:
- **Carter** (Male, authoritative)
- **Davis** (Male, casual)
- **Emma** (Female, professional)
- **Frank** (Male, energetic)
- **Grace** (Female, soothing)
- **Mike** (Male, neutral)
- **Samuel** (Male, distinctive)

### Step 2: Get Avatar

Create or get a ReadyPlayer.Me avatar:
1. Visit https://readyplayer.me/
2. Create custom avatar
3. Export as GLB model
4. Use the provided URL

### Step 3: Add to Configuration

Edit `app/config/personalities.py`:

```python
PERSONALITIES = {
    # ... existing personalities ...

    "new_personality": {
        "id": "new_personality",
        "name": "PersonalityName",
        "description": "Brief description",
        "avatar_path": "https://models.readyplayer.me/YOUR_MODEL_ID.glb",
        "voice_cache_path": "voices/en-Voice_gender.pt",
        "speaker_name": "VoiceName",
        "system_prompt": """Detailed personality prompt here..."""
    }
}
```

### Step 4: Copy Voice File

```bash
cp voice_samples/en-VoiceName_gender.pt voices/
```

## Testing

### Test Personality Configuration

```python
from app.config import get_all_personalities

personalities = get_all_personalities()
for p in personalities:
    print(f"ID: {p['id']}")
    print(f"Name: {p['name']}")
    print(f"Voice: {p['voice_cache_path']}")
    print(f"Avatar: {p['avatar_path']}")
    print()
```

### Test API Endpoint

```bash
# Get personalities
curl http://localhost:8000/api/personalities

# Test chat with mentor
curl -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello!", "personality_id": "mentor"}'

# Test chat with buddy
curl -X POST http://localhost:8000/api/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello!", "personality_id": "buddy"}'
```

## Voice Sample Details

All voice samples are from Microsoft VibeVoice streaming model:
- **Format:** PyTorch tensor files (.pt)
- **Source:** https://github.com/microsoft/VibeVoice
- **Purpose:** Voice cloning/synthesis reference
- **Usage:** Passed to VibeVoice processor for TTS generation

## Avatar Details

Avatars are 3D GLB models from ReadyPlayer.Me:
- **Format:** GLB (GL Transmission Format)
- **Platform:** ReadyPlayer.Me
- **Features:** Rigged, animated, customizable
- **Usage:** Loaded in frontend with Three.js / React Three Fiber

## Best Practices

### System Prompts

**DO:**
- Define clear personality traits
- Specify speaking style
- Include behavioral guidelines
- Keep responses concise (2-3 sentences)
- Make personalities distinctive

**DON'T:**
- Make prompts too long (>300 words)
- Create similar personalities
- Ignore voice/avatar alignment
- Forget to specify tone

### Voice Selection

Match voice characteristics to personality:
- **Authoritative** → Carter (deep, professional)
- **Friendly** → Emma/Grace (warm, approachable)
- **Energetic** → Frank (dynamic, enthusiastic)
- **Neutral** → Mike (balanced, clear)

### Avatar Selection

Ensure avatar matches voice gender and personality vibe:
- Professional personalities → Business casual avatars
- Casual personalities → Relaxed, friendly avatars
- Consider age, style, and demeanor

## Troubleshooting

### Voice file not found
```
Error: Voice file not found: voices/en-Name_gender.pt
```
**Solution:** Copy voice file from `voice_samples/` to `voices/`

### Avatar not loading
```
Error: Failed to load avatar
```
**Solution:**
- Verify ReadyPlayer.Me URL is correct
- Check CORS settings
- Ensure GLB model is public

### Personality not responding correctly
```
Response doesn't match personality
```
**Solution:**
- Review system prompt clarity
- Check personality_id is being passed
- Verify default personality fallback

## Future Enhancements

- [ ] Dynamic personality blending
- [ ] User-customizable personalities
- [ ] Voice pitch/speed adjustments
- [ ] Multi-language support
- [ ] Emotion detection and response
- [ ] Personality learning from interactions
