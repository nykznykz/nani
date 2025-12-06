import { useEffect, useRef } from 'react'

function MessageList({ messages }) {
  const messagesEndRef = useRef(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="message-list">
      {messages.length === 0 ? (
        <div className="empty-state">
          <p>Start a conversation with your AI companion!</p>
          <p className="hint">Try asking: "Tell me a joke" or "What can you help me with?"</p>
        </div>
      ) : (
        <>
          {messages.map((message, index) => (
            <div key={index} className={`message message-${message.role}`}>
              <div className="message-role">
                {message.role === 'user' ? 'You' : message.role === 'error' ? 'Error' : 'AI'}
              </div>
              <div className="message-content">{message.content}</div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  )
}

export default MessageList
