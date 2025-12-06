from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List
import os
from openai import AzureOpenAI
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="Chat API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []


@app.get("/")
async def root():
    return {"status": "ok", "service": "Chat API"}


@app.post("/api/chat/stream")
async def stream_chat(request: ChatRequest):
    """Stream chat responses from Azure OpenAI"""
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

        # Build messages array
        messages = [
            {
                "role": "system",
                "content": "You are a helpful AI companion. Be conversational and friendly. Keep responses concise (2-3 sentences) to maintain natural conversation flow."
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
                if chunk.choices and len(chunk.choices) > 0:
                    if chunk.choices[0].delta.content:
                        yield chunk.choices[0].delta.content

        return StreamingResponse(generate(), media_type="text/plain")

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
