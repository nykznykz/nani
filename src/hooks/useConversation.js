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
      let sentenceBuffer = ''
      const sentenceQueue = [] // Queue of text sentences
      const audioQueue = [] // Queue of synthesized audio buffers
      const sentenceTextQueue = [] // Queue of sentence text for display
      let isStreamingDone = false
      let isPlayingAudio = false
      let isSynthesizing = false

      setIsStreaming(true)

      // Create a temporary assistant message that we'll update
      const tempMessage = { role: 'assistant', content: '' }
      setMessages(prev => [...prev, tempMessage])

      // Function to extract complete sentences
      const extractSentences = (text) => {
        const sentences = []
        // Match sentences ending with . ! ? followed by space or end of string
        const sentenceRegex = /[^.!?]+[.!?]+/g
        const matches = text.match(sentenceRegex)

        if (matches) {
          sentences.push(...matches.map(s => s.trim()))
          // Update buffer to remaining text
          const lastMatch = matches[matches.length - 1]
          const lastIndex = text.lastIndexOf(lastMatch) + lastMatch.length
          return { sentences, remainder: text.slice(lastIndex).trim() }
        }

        return { sentences: [], remainder: text }
      }

      // Function to synthesize next sentence in background
      const synthesizeNext = async () => {
        if (isSynthesizing || sentenceQueue.length === 0) return

        isSynthesizing = true
        const sentence = sentenceQueue.shift()
        const sentenceText = sentenceTextQueue.shift() // Get corresponding display text

        if (sentence.trim()) {
          try {
            console.log('🔄 Pre-fetching audio for:', sentence.substring(0, 50) + '...')

            // Synthesize and get audio buffer (not playing yet)
            const audioBuffer = await ttsClient.current.synthesizeToBuffer(sentence, {
              personality_id: currentPersonalityId.current
            })

            audioQueue.push({ buffer: audioBuffer, text: sentenceText })
            console.log('✅ Audio buffered. Queue size:', audioQueue.length)

            // Start playing if not already
            if (!isPlayingAudio) {
              playAudioQueue()
            }
          } catch (err) {
            console.error('Synthesis error:', err)
          }
        }

        isSynthesizing = false

        // Continue synthesizing next sentences
        if (sentenceQueue.length > 0) {
          synthesizeNext()
        } else if (isStreamingDone && audioQueue.length === 0) {
          // All done
          setIsSpeaking(false)
          setJawOpen(0)
          setAnimationState('idle')
        }
      }

      // Function to play audio from queue
      const playAudioQueue = async () => {
        if (isPlayingAudio) return
        isPlayingAudio = true

        while (audioQueue.length > 0 || !isStreamingDone || isSynthesizing) {
          // Wait for audio if queue is empty but more is coming
          if (audioQueue.length === 0) {
            await new Promise(resolve => setTimeout(resolve, 100))
            continue
          }

          const { buffer: audioBuffer, text: sentenceText } = audioQueue.shift()

          try {
            console.log('🎤 Playing audio. Remaining in queue:', audioQueue.length)

            // Reveal the sentence text when audio starts
            displayedResponse += (displayedResponse ? ' ' : '') + sentenceText

            // Update UI with new sentence
            setMessages(prev => {
              const newMessages = [...prev]
              newMessages[newMessages.length - 1] = {
                role: 'assistant',
                content: displayedResponse
              }
              return newMessages
            })

            await ttsClient.current.playAudioBuffer(audioBuffer, {
              onStart: () => {
                setAnimationState('speaking')
                setIsSpeaking(true)
              },
              onVolumeChange: (volume) => {
                setJawOpen(volume)
              }
            })
          } catch (err) {
            console.error('Playback error:', err)
          }
        }

        isPlayingAudio = false
        setIsSpeaking(false)
        setJawOpen(0)
        setAnimationState('idle')
        console.log('✅ Playback complete')
      }

      // Stream and process text (build full response in background)
      for await (const chunk of streamOpenAI(userText, conversationHistory.current, currentPersonalityId.current)) {
        fullResponse += chunk
        sentenceBuffer += chunk

        // Don't update UI here - sentences will appear when audio plays

        // Check for complete sentences
        const { sentences, remainder } = extractSentences(sentenceBuffer)
        if (sentences.length > 0) {
          sentenceQueue.push(...sentences)
          sentenceTextQueue.push(...sentences) // Store text for display
          sentenceBuffer = remainder

          // Start synthesizing if not already
          if (!isSynthesizing) {
            synthesizeNext()
          }
        }
      }

      setIsStreaming(false)
      isStreamingDone = true

      // Process any remaining text in buffer as final sentence
      if (sentenceBuffer.trim()) {
        sentenceQueue.push(sentenceBuffer.trim())
        sentenceTextQueue.push(sentenceBuffer.trim())
        if (!isSynthesizing) {
          synthesizeNext()
        }
      }

      // Wait for all synthesis and playback to complete
      while (sentenceQueue.length > 0 || isSynthesizing || audioQueue.length > 0 || isPlayingAudio) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }

      // Ensure all text is displayed (in case of any errors)
      if (displayedResponse !== fullResponse) {
        displayedResponse = fullResponse
        setMessages(prev => {
          const newMessages = [...prev]
          newMessages[newMessages.length - 1] = {
            role: 'assistant',
            content: displayedResponse
          }
          return newMessages
        })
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

    setMessages([])
    conversationHistory.current = []
    setError(null)
    setAnimationState('idle')
    setIsSpeaking(false)
    setJawOpen(0)
  }, [])

  const stopSpeaking = useCallback(() => {
    ttsClient.current.stop()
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
