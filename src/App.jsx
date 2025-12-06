import './App.css'
import ChatInterface from './components/ChatInterface'
import AvatarViewer from './components/AvatarViewer'
import { useConversation } from './hooks/useConversation'

function App() {
  const conversation = useConversation()

  return (
    <div className="app-container">
      <div className="avatar-section">
        <AvatarViewer
          animationState={conversation.animationState}
          jawOpen={conversation.jawOpen}
        />
      </div>
      <div className="chat-section">
        <ChatInterface conversation={conversation} />
      </div>
    </div>
  )
}

export default App
