import { useState } from 'react'
import './App.css'
import ChatInterface from './components/ChatInterface'
import AvatarViewer from './components/AvatarViewer'
import { useConversation } from './hooks/useConversation'
import { DEFAULT_PERSONALITY } from './config/personalities'

function App() {
  const [selectedPersonality, setSelectedPersonality] = useState(DEFAULT_PERSONALITY)
  const conversation = useConversation(selectedPersonality)

  const handlePersonalityChange = (newPersonality) => {
    setSelectedPersonality(newPersonality)
    // Clear conversation when personality changes
    conversation.clearConversation()
  }

  return (
    <div className="app-container">
      <div className="avatar-section">
        <AvatarViewer
          animationState={conversation.animationState}
          jawOpen={conversation.jawOpen}
          personalityId={selectedPersonality}
        />
      </div>
      <div className="chat-section">
        <ChatInterface
          conversation={conversation}
          selectedPersonality={selectedPersonality}
          onPersonalityChange={handlePersonalityChange}
        />
      </div>
    </div>
  )
}

export default App
