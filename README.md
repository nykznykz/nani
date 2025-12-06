# Nani - AI Companion

A web-based AI companion with 3D stylized avatar that responds to text input with voice and synchronized animations.

## Features

- Text-based conversation with Azure OpenAI
- 3D avatar with animations (idle, thinking, speaking)
- Text-to-speech with simple jaw animation
- Real-time streaming responses

## Setup

### Prerequisites

- Node.js v18 or higher
- npm
- Azure OpenAI account with API key

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` file (copy from `.env.local.example`):
```bash
cp .env.local.example .env.local
```

3. Fill in your Azure OpenAI credentials in `.env.local`:
```
VITE_AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
VITE_AZURE_OPENAI_KEY=your-api-key-here
VITE_AZURE_OPENAI_DEPLOYMENT=gpt-35-turbo
```

### Running Development Server

```bash
npm run dev
```

Open http://localhost:5173/ in your browser.

### Building for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
/src
  /components       - React components
    ChatInterface.jsx
    AvatarViewer.jsx
    MessageList.jsx
    InputBox.jsx
  /lib              - Utility libraries
    openai-client.js
    audio-manager.js
  /hooks            - React hooks
    useConversation.js
  /assets           - Static assets
    /models         - 3D avatar files
      avatar.glb
      /animations
  App.jsx           - Main app component
  main.jsx          - App entry point
```

## Development Phases

- [x] Phase 1: Project Setup
- [ ] Phase 2: Azure OpenAI Integration
- [ ] Phase 3: 3D Avatar Setup
- [ ] Phase 4: Speech & Jaw Animation
- [ ] Phase 5: Polish & UX
- [ ] Phase 6: Deployment

## Technologies

- **Frontend:** React + Vite
- **3D Rendering:** Three.js + React Three Fiber
- **AI:** Azure OpenAI (GPT-3.5/GPT-4)
- **TTS:** Web Speech API
- **Avatar:** ReadyPlayerMe

## License

MIT
