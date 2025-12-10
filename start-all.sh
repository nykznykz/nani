#!/bin/bash

# Color codes for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Starting Nani - AI Companion${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if services are already running
if lsof -Pi :5173 -sTCP:LISTEN -t >/dev/null ; then
    echo -e "${YELLOW}⚠️  Frontend already running on port 5173${NC}"
else
    echo -e "${GREEN}🚀 Starting Frontend (port 5173)...${NC}"
    npm run dev > /dev/null 2>&1 &
    echo $! > .pids/frontend.pid
fi

if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null ; then
    echo -e "${YELLOW}⚠️  TTS Backend already running on port 8000${NC}"
else
    echo -e "${GREEN}🎤 Starting TTS Backend (port 8000)...${NC}"
    cd backend && ./start_backend.sh > /dev/null 2>&1 &
    echo $! > ../.pids/tts.pid
    cd ..
fi

if lsof -Pi :8001 -sTCP:LISTEN -t >/dev/null ; then
    echo -e "${YELLOW}⚠️  Chat Backend already running on port 8001${NC}"
else
    echo -e "${GREEN}💬 Starting Chat Backend (port 8001)...${NC}"
    cd backend && source venv/bin/activate && python -m uvicorn chat_server:app --host 0.0.0.0 --port 8001 --reload > /dev/null 2>&1 &
    echo $! > ../.pids/chat.pid
    cd ..
fi

# Create .pids directory if it doesn't exist
mkdir -p .pids

echo ""
echo -e "${GREEN}✅ All services starting...${NC}"
echo ""
echo -e "${BLUE}Services:${NC}"
echo -e "  Frontend:     http://localhost:5173"
echo -e "  TTS Backend:  http://localhost:8000"
echo -e "  Chat Backend: http://localhost:8001"
echo ""
echo -e "${BLUE}To stop all services, run:${NC} ./stop-all.sh"
echo ""

# Wait a bit and verify services started
sleep 3
echo -e "${BLUE}Checking service health...${NC}"

if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Frontend running${NC}"
else
    echo -e "${YELLOW}⚠ Frontend still starting...${NC}"
fi

if curl -s http://localhost:8000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ TTS Backend running${NC}"
else
    echo -e "${YELLOW}⚠ TTS Backend still starting...${NC}"
fi

if curl -s http://localhost:8001 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Chat Backend running${NC}"
else
    echo -e "${YELLOW}⚠ Chat Backend still starting...${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Ready! Open http://localhost:5173 in your browser${NC}"
