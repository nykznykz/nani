#!/bin/bash

echo "💬 Starting Chat Backend (port 8001)..."
cd backend
source venv/bin/activate
python -m uvicorn chat_server:app --host 0.0.0.0 --port 8001 --reload
