from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Dict, Optional
import io
import os
from openai import AzureOpenAI

from app.services.vibevoice_service import VibeVoiceService
from app.config import get_personality, get_all_personalities, DEFAULT_PERSONALITY

app = FastAPI(title="VibeVoice TTS API")

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Vite default port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize VibeVoice service
tts_service = None


class TTSRequest(BaseModel):
    text: str
    speaker_name: str = "Carter"  # Default speaker
    personality_id: Optional[str] = None


class TTSStreamRequest(BaseModel):
    text: str
    speaker_name: str = "Carter"
    personality_id: Optional[str] = None


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []
    personality_id: Optional[str] = None


@app.on_event("startup")
async def startup_event():
    """Initialize VibeVoice service on startup"""
    global tts_service
    try:
        tts_service = VibeVoiceService(model_path="microsoft/VibeVoice-Realtime-0.5B")
        print("✅ VibeVoice service initialized successfully")
    except Exception as e:
        print(f"⚠️ Failed to initialize VibeVoice service: {e}")
        print("⚠️ TTS endpoints will not be available, but chat will work")


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "ok",
        "service": "VibeVoice TTS API",
        "model": "microsoft/VibeVoice-Realtime-0.5B"
    }


@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "tts_service_loaded": tts_service is not None,
        "model_ready": tts_service.is_ready() if tts_service else False
    }


@app.get("/api/personalities")
async def get_personalities():
    """
    Get all available personalities

    Returns:
        List of personality configurations (without system prompts)
    """
    personalities = get_all_personalities()
    # Don't expose system prompts to frontend
    return [
        {
            "id": p["id"],
            "name": p["name"],
            "description": p.get("description", ""),
            "avatar_path": p["avatar_path"]
        }
        for p in personalities
    ]


@app.post("/api/tts/synthesize")
async def synthesize_speech(request: TTSRequest):
    """
    Generate speech from text and return audio file

    Args:
        text: The text to convert to speech
        speaker_name: The speaker voice to use (default: Carter)

    Returns:
        Audio file (WAV format)
    """
    if not tts_service:
        raise HTTPException(status_code=503, detail="TTS service not initialized")

    try:
        # Get personality configuration for voice settings
        personality = get_personality(request.personality_id)
        speaker_name = personality["speaker_name"]

        audio_data = await tts_service.synthesize(
            request.text,
            speaker_name,
            personality["voice_cache_path"]
        )

        # Convert audio data to bytes
        audio_buffer = io.BytesIO()
        # Assuming audio_data is a numpy array or tensor
        # This will be implemented in the service
        audio_buffer.write(audio_data)
        audio_buffer.seek(0)

        return StreamingResponse(
            audio_buffer,
            media_type="audio/wav",
            headers={"Content-Disposition": "attachment; filename=speech.wav"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS generation failed: {str(e)}")


@app.post("/api/tts/stream")
async def stream_speech(request: TTSStreamRequest):
    """
    Stream speech generation in real-time

    Args:
        text: The text to convert to speech
        speaker_name: The speaker voice to use (default: Carter)

    Returns:
        Streaming audio response
    """
    if not tts_service:
        raise HTTPException(status_code=503, detail="TTS service not initialized")

    try:
        # Get personality configuration for voice settings
        personality = get_personality(request.personality_id)
        speaker_name = personality["speaker_name"]

        async def audio_stream():
            async for chunk in tts_service.stream_synthesize(
                request.text,
                speaker_name,
                personality["voice_cache_path"]
            ):
                yield chunk

        return StreamingResponse(
            audio_stream(),
            media_type="audio/wav"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS streaming failed: {str(e)}")


@app.post("/api/chat/stream")
async def stream_chat(request: ChatRequest):
    """
    Stream chat responses from Azure OpenAI

    Args:
        message: The user's message
        history: Previous conversation history

    Returns:
        Streaming text response
    """
    try:
        # Get the endpoint URL and remove /openai/v1/ suffix if present
        endpoint = os.getenv("AZURE_OPENAI_ENDPOINT", "")
        endpoint = endpoint.rstrip('/').replace('/openai/v1', '')

        # Initialize Azure OpenAI client
        client = AzureOpenAI(
            api_key=os.getenv("AZURE_OPENAI_API_KEY"),
            api_version="2024-08-01-preview",
            azure_endpoint=endpoint
        )

        # Get personality configuration
        personality = get_personality(request.personality_id)

        # Build messages array with personality-specific system prompt
        messages = [
            {
                "role": "system",
                "content": personality["system_prompt"]
            }
        ]

        # Add conversation history
        for msg in request.history:
            messages.append({"role": msg.role, "content": msg.content})

        # Add current user message
        messages.append({"role": "user", "content": request.message})

        # Stream the response
        async def generate():
            stream = client.chat.completions.create(
                model=os.getenv("AZURE_OPENAI_MODEL", "gpt-4"),
                messages=messages,
                max_tokens=200,
                temperature=0.7,
                stream=True
            )

            for chunk in stream:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content

        return StreamingResponse(generate(), media_type="text/plain")

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
