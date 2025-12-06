# VibeVoice Voice Samples

This directory contains pre-trained voice embeddings from Microsoft's VibeVoice project for multiple personality support.

## Available Voices

| Name | Gender | Size | Description | Personality Match |
|------|--------|------|-------------|------------------|
| **Carter** | Male | 4.1MB | Deep, authoritative | Professional, Formal, Mentor |
| **Davis** | Male | 2.4MB | Casual, friendly | Casual, Friendly, Buddy |
| **Emma** | Female | 3.2MB | Clear, professional | Professional, Formal, Assistant |
| **Frank** | Male | 3.2MB | Energetic, enthusiastic | Energetic, Enthusiastic, Motivator |
| **Grace** | Female | 2.6MB | Warm, soothing | Calm, Soothing, Supportive |
| **Mike** | Male | 1.9MB | Neutral, balanced | Neutral, Balanced, Informative |
| **Samuel** | Male | 3.6MB | Distinctive accent | Distinctive, Unique, Worldly |

## Usage with VibeVoice

```python
from vibevoice import VibeVoiceProcessor
import os

# Load the processor
processor = VibeVoiceProcessor.from_pretrained("microsoft/VibeVoice-Streaming")

# Define voice samples for your personalities
voice_samples = [
    "voice_samples/en-Carter_man.pt",  # Professional personality
    "voice_samples/en-Grace_woman.pt", # Supportive personality
]

# Process text with voice samples
text = """
Speaker 0: Hello, I'm here to help you with professional advice.
Speaker 1: Don't worry, I'll support you every step of the way.
"""

inputs = processor(
    text=text,
    voice_samples=voice_samples,
    return_tensors="pt"
)

# Generate speech with the model
# ... (load and use the VibeVoice model)
```

## Integration with Personality System

You can map these voices to different AI personalities:

### Example Mapping

```python
PERSONALITY_VOICES = {
    "professional": "voice_samples/en-Carter_man.pt",
    "friendly": "voice_samples/en-Davis_man.pt",
    "supportive": "voice_samples/en-Grace_woman.pt",
    "energetic": "voice_samples/en-Frank_man.pt",
    "calm": "voice_samples/en-Mike_man.pt",
}
```

## File Format

These files are PyTorch tensor files (`.pt`) containing pre-processed voice embeddings:
- They can be loaded directly by VibeVoice
- No additional conversion needed
- Each file represents a unique voice timbre and style

## Source

Downloaded from: [VibeVoice Demo Voices](https://github.com/microsoft/VibeVoice/tree/main/demo/voices/streaming_model)

## Notes

- These voices work with the VibeVoice streaming model
- Voice embeddings are used for voice cloning/synthesis
- Each personality can use a different voice for more immersive experience
- You can mix male and female voices in multi-speaker conversations
