const API_URL = import.meta.env.VITE_CHAT_API_URL || 'http://localhost:8000';

export async function* streamOpenAI(userMessage, conversationHistory = [], personalityId = null) {
  try {
    const response = await fetch(`${API_URL}/api/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: userMessage,
        history: conversationHistory,
        personality_id: personalityId
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      yield chunk;
    }
  } catch (error) {
    console.error('Chat API Error:', error);
    throw new Error(`Failed to get AI response: ${error.message}`);
  }
}

// Helper function to check if backend is configured
export function isConfigured() {
  return true; // Backend handles configuration
}
