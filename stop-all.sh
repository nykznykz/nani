#!/bin/bash

# Color codes for output
RED='\033[0;31m'
BLUE='\033[0;34m'
GREEN='\033[0;32m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Stopping Nani Services${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Function to stop a service by port
stop_by_port() {
    local port=$1
    local name=$2

    PID=$(lsof -ti:$port)
    if [ -n "$PID" ]; then
        echo -e "${RED}🛑 Stopping $name (port $port, PID $PID)...${NC}"
        kill $PID 2>/dev/null
        sleep 1
        # Force kill if still running
        if kill -0 $PID 2>/dev/null; then
            kill -9 $PID 2>/dev/null
        fi
        echo -e "${GREEN}✓ $name stopped${NC}"
    else
        echo -e "${BLUE}ℹ  $name not running on port $port${NC}"
    fi
}

# Stop services
stop_by_port 5173 "Frontend"
stop_by_port 8000 "TTS Backend"
stop_by_port 8001 "Chat Backend"

# Clean up PID files
if [ -d ".pids" ]; then
    rm -rf .pids
fi

echo ""
echo -e "${GREEN}✅ All services stopped${NC}"
