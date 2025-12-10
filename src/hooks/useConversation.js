import { useState, useCallback, useRef, useEffect } from 'react'
import { streamOpenAI } from '../lib/openai-client' // Uses direct fetch for Azure
import { getVibeVoiceClient } from '../lib/vibevoice-client'

export function useConversation(personalityId = 'carter') {
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [error, setError] = useState(null)
  const [animationState, setAnimationState] = useState('idle')
  const [jawOpen, setJawOpen] = useState(0)

  // Keep track of full conversation history for context
  const conversationHistory = useRef([])
  const ttsClient = useRef(getVibeVoiceClient())
  const currentPersonalityId = useRef(personalityId)
  const revealIntervalRef = useRef(null)

  // Update personality ID when it changes
  useEffect(() => {
    currentPersonalityId.current = personalityId
  }, [personalityId])

  const sendMessage = useCallback(async (userText) => {
    if (!userText.trim() || isLoading) return

    // Clear any previous errors
    setError(null)

    // Add user message to UI
    const userMessage = { role: 'user', content: userText }
    setMessages(prev => [...prev, userMessage])

    // Add to conversation history for context
    conversationHistory.current.push(userMessage)

    // Set to thinking state
    setAnimationState('thinking')
    setIsLoading(true)

    try {
      // Stream AI response
      let fullResponse = ''
      let displayedResponse = '' // What's shown to user

      setIsStreaming(true)

      // Create a temporary assistant message that we'll update
      const tempMessage = { role: 'assistant', content: '' }
      setMessages(prev => [...prev, tempMessage])

      // Function to extract complete sentences
      const extractSentences = (text) => {
        if (!text || !text.trim()) return []

        const sentenceRegex = /[^.!?]+[.!?]+/g
        const matches = text.match(sentenceRegex)

        if (matches && matches.length > 0) {
          return matches.map(s => s.trim()).filter(s => s.length > 0)
        }

        // No terminators - treat entire text as one sentence
        return [text.trim()]
      }

      // Calculate sentence timings based on proportional character length
      const calculateSentenceTimings = (sentences, totalDuration) => {
        // Count total characters (excluding spaces for better accuracy)
        const totalChars = sentences.reduce((sum, s) =>
          sum + s.replace(/\s+/g, '').length, 0)

        const timings = []
        let currentTime = 0

        for (const sentence of sentences) {
          const charCount = sentence.replace(/\s+/g, '').length
          const proportion = charCount / totalChars
          const duration = totalDuration * proportion

          timings.push({
            text: sentence,
            startTime: currentTime,
            endTime: currentTime + duration
          })

          currentTime += duration
        }

        return timings
      }

      // Play audio with progressive sentence reveal
      const playWithProgressiveReveal = async (audioBuffer, sentenceTimings) => {
        return new Promise((resolve, reject) => {
          const startTime = performance.now()
          let currentSentenceIndex = 0

          ttsClient.current.playAudioBuffer(audioBuffer, {
            onStart: () => {
              setAnimationState('speaking')
              setIsSpeaking(true)

              // Start sentence reveal loop
              revealIntervalRef.current = setInterval(() => {
                const elapsed = (performance.now() - startTime) / 1000

                // Reveal sentences whose time has come
                while (currentSentenceIndex < sentenceTimings.length) {
                  const timing = sentenceTimings[currentSentenceIndex]

                  if (elapsed >= timing.startTime) {
                    displayedResponse += (displayedResponse ? ' ' : '') + timing.text

                    setMessages(prev => {
                      const newMessages = [...prev]
                      newMessages[newMessages.length - 1] = {
                        role: 'assistant',
                        content: displayedResponse
                      }
                      return newMessages
                    })

                    currentSentenceIndex++
                  } else {
                    break
                  }
                }

                if (currentSentenceIndex >= sentenceTimings.length) {
                  clearInterval(revealIntervalRef.current)
                  revealIntervalRef.current = null
                }
              }, 50) // Check every 50ms
            },

            onVolumeChange: (volume) => {
              setJawOpen(volume) // Keep jaw animation
            },

            onEnd: () => {
              if (revealIntervalRef.current) {
                clearInterval(revealIntervalRef.current)
                revealIntervalRef.current = null
              }

              // Ensure all text is visible
              if (displayedResponse !== fullResponse) {
                displayedResponse = fullResponse
                setMessages(prev => {
                  const newMessages = [...prev]
                  newMessages[newMessages.length - 1] = {
                    role: 'assistant',
                    content: fullResponse
                  }
                  return newMessages
                })
              }

              setIsSpeaking(false)
              setJawOpen(0)
              setAnimationState('idle')
              resolve()
            },

            onError: (err) => {
              if (revealIntervalRef.current) {
                clearInterval(revealIntervalRef.current)
                revealIntervalRef.current = null
              }
              reject(err)
            }
          })
        })
      }

      // Stream and collect full LLM response
      for await (const chunk of streamOpenAI(userText, conversationHistory.current, currentPersonalityId.current)) {
        fullResponse += chunk
        // Don't update UI here - text will appear when audio plays
      }

      setIsStreaming(false)

      // Parse sentences
      const sentences = extractSentences(fullResponse)

      // Check for very long messages
      if (fullResponse.length > 2000) {
        console.warn('Message length exceeds 2000 characters. Synthesis may take longer.')
      }

      try {
        console.log('🔄 Synthesizing full response:', fullResponse.substring(0, 100) + '...')

        // Single TTS synthesis call
        const audioBuffer = await ttsClient.current.synthesizeToBuffer(
          fullResponse,
          { personality_id: currentPersonalityId.current }
        )

        // Calculate sentence timings based on audio duration
        const duration = audioBuffer.duration
        const sentenceTimings = calculateSentenceTimings(sentences, duration)

        console.log('✅ Audio synthesized. Duration:', duration.toFixed(2) + 's, sentences:', sentences.length)

        // Play audio with progressive sentence reveal
        await playWithProgressiveReveal(audioBuffer, sentenceTimings)

      } catch (synthError) {
        console.error('Synthesis error:', synthError)

        // Fallback: show all text immediately without audio
        displayedResponse = fullResponse
        setMessages(prev => {
          const newMessages = [...prev]
          newMessages[newMessages.length - 1] = {
            role: 'assistant',
            content: fullResponse
          }
          return newMessages
        })
        setAnimationState('idle')
      }

      // Add complete response to conversation history
      const assistantMessage = { role: 'assistant', content: fullResponse }
      conversationHistory.current.push(assistantMessage)

    } catch (err) {
      console.error('Conversation error:', err)
      setError(err.message || 'Failed to get response from AI')

      // Remove the temporary empty message on error
      setMessages(prev => prev.slice(0, -1))

      // Show error message
      setMessages(prev => [...prev, {
        role: 'error',
        content: 'Sorry, I encountered an error. Please try again.'
      }])

      setAnimationState('idle')
    } finally {
      setIsLoading(false)
    }
  }, [isLoading])

  const clearConversation = useCallback(() => {
    // Stop any ongoing speech
    ttsClient.current.stop()

    // Clear reveal interval if active
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current)
      revealIntervalRef.current = null
    }

    setMessages([])
    conversationHistory.current = []
    setError(null)
    setAnimationState('idle')
    setIsSpeaking(false)
    setJawOpen(0)
  }, [])

  const stopSpeaking = useCallback(() => {
    ttsClient.current.stop()

    // Clear reveal interval if active
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current)
      revealIntervalRef.current = null
    }

    setIsSpeaking(false)
    setJawOpen(0)
    setAnimationState('idle')
  }, [])

  return {
    messages,
    isLoading,
    isStreaming,
    isSpeaking,
    error,
    animationState,
    jawOpen,
    sendMessage,
    clearConversation,
    stopSpeaking
  }
}
