import MessageList from './MessageList'
import InputBox from './InputBox'
import PersonalitySelector from './PersonalitySelector'
import { isConfigured } from '../lib/openai-client'

function ChatInterface({ conversation, selectedPersonality, onPersonalityChange }) {
  const { messages, isLoading, isSpeaking, error, sendMessage, clearConversation, stopSpeaking } = conversation

  const configured = isConfigured()

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <h1>AI Companion</h1>
        <PersonalitySelector
          selectedPersonality={selectedPersonality}
          onPersonalityChange={onPersonalityChange}
          disabled={isLoading || isSpeaking}
        />
        <div className="header-buttons">
          {isSpeaking && (
            <button className="stop-button" onClick={stopSpeaking}>
              Stop Speaking
            </button>
          )}
          {messages.length > 0 && (
            <button className="clear-button" onClick={clearConversation}>
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {!configured && (
        <div className="config-warning">
          <p><strong>⚠️ Azure OpenAI not configured</strong></p>
          <p>Please set up your credentials in .env.local to enable AI responses.</p>
          <p>See README.md for instructions.</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          <p><strong>Error:</strong> {error}</p>
        </div>
      )}

      <MessageList messages={messages} />
      <InputBox onSend={sendMessage} disabled={isLoading || !configured} />

      {isLoading && !isSpeaking && (
        <div className="loading-indicator">
          <span>Thinking...</span>
        </div>
      )}

      {isSpeaking && (
        <div className="loading-indicator">
          <span>Speaking...</span>
        </div>
      )}
    </div>
  )
}

export default ChatInterface
