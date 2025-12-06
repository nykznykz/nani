#!/bin/bash

# VibeVoice TTS Backend Startup Script

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}==================================${NC}"
echo -e "${BLUE}  VibeVoice TTS Backend Server   ${NC}"
echo -e "${BLUE}==================================${NC}"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo -e "${RED}❌ Virtual environment not found!${NC}"
    echo -e "${YELLOW}Please run: python3 -m venv venv${NC}"
    exit 1
fi

# Activate virtual environment
echo -e "${BLUE}🔄 Activating virtual environment...${NC}"
source venv/bin/activate

# Check if dependencies are installed
echo -e "${BLUE}🔍 Checking dependencies...${NC}"
python -c "import fastapi, uvicorn, torch" 2>/dev/null
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Dependencies not installed!${NC}"
    echo -e "${YELLOW}Installing dependencies...${NC}"
    pip install -r requirements.txt
fi

# Load environment variables
if [ -f ".env" ]; then
    echo -e "${GREEN}✅ Loading environment variables from .env${NC}"
    export $(cat .env | grep -v '^#' | xargs)
else
    echo -e "${YELLOW}⚠️  No .env file found, using defaults${NC}"
fi

# Start the FastAPI server
echo -e "${GREEN}🚀 Starting VibeVoice TTS backend server...${NC}"
echo -e "${BLUE}Server will be available at: http://localhost:8000${NC}"
echo -e "${BLUE}API documentation at: http://localhost:8000/docs${NC}"
echo ""

# Run uvicorn with auto-reload for development
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
