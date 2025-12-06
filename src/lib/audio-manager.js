class AudioManager {
  constructor() {
    this.synth = window.speechSynthesis
    this.currentUtterance = null
    this.isSpeaking = false
    this.volumeCallback = null
    this.animationFrameId = null

    // Get available voices
    this.voices = []
    this.loadVoices()

    // Voice loading is async in some browsers
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => this.loadVoices()
    }
  }

  loadVoices() {
    this.voices = this.synth.getVoices()
    console.log(`Loaded ${this.voices.length} voices`)
  }

  // Get the best voice for natural speech
  getBestVoice() {
    // Prefer these voices in order
    const preferredVoiceNames = [
      'Samantha', // macOS high quality
      'Google US English', // Chrome
      'Microsoft David', // Windows
      'Alex', // macOS
    ]

    for (const name of preferredVoiceNames) {
      const voice = this.voices.find(v => v.name.includes(name))
      if (voice) return voice
    }

    // Fallback to first English voice
    const englishVoice = this.voices.find(v => v.lang.startsWith('en'))
    return englishVoice || this.voices[0]
  }

  // Simulate volume analysis for jaw animation
  // Since Web Speech API doesn't provide real-time audio data,
  // we'll use a simulated volume based on speech timing
  simulateVolume() {
    if (!this.isSpeaking || !this.volumeCallback) return

    // Simulate talking pattern with some randomness
    const time = Date.now() / 100
    const baseVolume = Math.sin(time) * 0.5 + 0.5 // Oscillate 0-1
    const randomness = Math.random() * 0.3
    const volume = Math.min(1, (baseVolume + randomness) * 0.8)

    this.volumeCallback(volume)

    this.animationFrameId = requestAnimationFrame(() => this.simulateVolume())
  }

  async speak(text, options = {}) {
    const {
      onVolumeChange = null,
      onStart = null,
      onEnd = null,
      onError = null,
      rate = 1.0,
      pitch = 1.0,
    } = options

    // Cancel any ongoing speech
    this.stop()

    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text)

      // Configure voice
      const voice = this.getBestVoice()
      if (voice) {
        utterance.voice = voice
      }

      utterance.rate = rate
      utterance.pitch = pitch
      utterance.volume = 1.0

      // Set up callbacks
      utterance.onstart = () => {
        this.isSpeaking = true
        this.volumeCallback = onVolumeChange

        if (onVolumeChange) {
          this.simulateVolume()
        }

        if (onStart) onStart()
      }

      utterance.onend = () => {
        this.isSpeaking = false
        this.volumeCallback = null

        if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId)
          this.animationFrameId = null
        }

        // Reset volume to 0
        if (onVolumeChange) {
          onVolumeChange(0)
        }

        if (onEnd) onEnd()
        resolve()
      }

      utterance.onerror = (event) => {
        this.isSpeaking = false
        this.volumeCallback = null

        if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId)
          this.animationFrameId = null
        }

        console.error('Speech synthesis error:', event)
        if (onError) onError(event)
        reject(event)
      }

      // Pause detection (some browsers pause speech)
      utterance.onpause = () => {
        console.warn('Speech paused')
      }

      utterance.onresume = () => {
        console.log('Speech resumed')
      }

      this.currentUtterance = utterance
      this.synth.speak(utterance)
    })
  }

  stop() {
    if (this.isSpeaking) {
      this.synth.cancel()
      this.isSpeaking = false
      this.volumeCallback = null

      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId)
        this.animationFrameId = null
      }
    }
  }

  pause() {
    if (this.isSpeaking) {
      this.synth.pause()
    }
  }

  resume() {
    if (this.synth.paused) {
      this.synth.resume()
    }
  }

  // Get list of available voices
  getVoices() {
    return this.voices
  }

  // Check if speech synthesis is supported
  static isSupported() {
    return 'speechSynthesis' in window
  }
}

// Export singleton instance
let audioManagerInstance = null

export function getAudioManager() {
  if (!audioManagerInstance) {
    audioManagerInstance = new AudioManager()
  }
  return audioManagerInstance
}

export default AudioManager
