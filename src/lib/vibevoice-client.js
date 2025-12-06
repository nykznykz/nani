/**
 * VibeVoice TTS Client
 * Connects to the Python backend running VibeVoice for text-to-speech
 */

const API_BASE_URL = import.meta.env.VITE_TTS_API_URL || 'http://localhost:8000';

class VibeVoiceClient {
  constructor() {
    this.audioContext = null;
    this.currentSource = null;
    this.isPlaying = false;
    this.volumeCallback = null;
    this.analyser = null;
    this.animationFrameId = null;
  }

  /**
   * Initialize audio context (must be called after user interaction)
   */
  async initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
    }

    // Resume if suspended (browsers require user gesture)
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Check if the backend TTS service is available
   */
  async checkHealth() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('TTS service health check failed:', error);
      return { status: 'unavailable', error: error.message };
    }
  }

  /**
   * Synthesize speech from text and return AudioBuffer (no playback)
   * @param {string} text - Text to convert to speech
   * @param {Object} options - Configuration options
   * @returns {Promise<AudioBuffer>}
   */
  async synthesizeToBuffer(text, options = {}) {
    const { speakerName = 'Carter', personality_id = null } = options;

    try {
      // Initialize audio context
      await this.initAudioContext();

      // Make request to backend
      const response = await fetch(`${API_BASE_URL}/api/tts/synthesize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          speaker_name: speakerName,
          personality_id: personality_id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(`TTS request failed: ${errorData.detail || response.statusText}`);
      }

      // Get audio data as blob
      const audioBlob = await response.blob();

      // Convert blob to ArrayBuffer
      const arrayBuffer = await audioBlob.arrayBuffer();

      // Decode audio data
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

      return audioBuffer;

    } catch (error) {
      console.error('TTS synthesis error:', error);
      throw error;
    }
  }

  /**
   * Synthesize speech from text and play immediately
   * @param {string} text - Text to convert to speech
   * @param {Object} options - Configuration options
   * @returns {Promise<void>}
   */
  async synthesize(text, options = {}) {
    const {
      speakerName = 'Carter',
      personality_id = null,
      onVolumeChange = null,
      onStart = null,
      onEnd = null,
      onError = null,
    } = options;

    try {
      // Stop any ongoing playback
      this.stop();

      // Synthesize to buffer
      const audioBuffer = await this.synthesizeToBuffer(text, { speakerName, personality_id });

      // Play the audio
      await this.playAudioBuffer(audioBuffer, {
        onVolumeChange,
        onStart,
        onEnd,
        onError,
      });

    } catch (error) {
      console.error('TTS synthesis error:', error);
      if (onError) onError(error);
      throw error;
    }
  }

  /**
   * Play audio buffer with volume analysis
   */
  async playAudioBuffer(audioBuffer, callbacks = {}) {
    const { onVolumeChange, onStart, onEnd, onError } = callbacks;

    return new Promise((resolve, reject) => {
      try {
        // Create source
        this.currentSource = this.audioContext.createBufferSource();
        this.currentSource.buffer = audioBuffer;

        // Connect analyser for volume detection
        if (onVolumeChange) {
          this.currentSource.connect(this.analyser);
          this.analyser.connect(this.audioContext.destination);
          this.volumeCallback = onVolumeChange;
        } else {
          this.currentSource.connect(this.audioContext.destination);
        }

        // Set up event handlers
        this.currentSource.onended = () => {
          this.isPlaying = false;
          this.volumeCallback = null;

          if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
          }

          // Reset volume to 0
          if (onVolumeChange) {
            onVolumeChange(0);
          }

          if (onEnd) onEnd();
          resolve();
        };

        // Start playback and set playing flag BEFORE starting volume analysis
        this.isPlaying = true;
        this.currentSource.start(0);

        // Start volume analysis AFTER isPlaying is set
        if (onVolumeChange) {
          this.analyzeVolume();
        }

        if (onStart) onStart();

      } catch (error) {
        console.error('Audio playback error:', error);
        if (onError) onError(error);
        reject(error);
      }
    });
  }

  /**
   * Analyze audio volume in real-time for jaw animation
   */
  analyzeVolume() {
    if (!this.isPlaying || !this.volumeCallback || !this.analyser) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const analyze = () => {
      if (!this.isPlaying || !this.volumeCallback) return;

      this.analyser.getByteFrequencyData(dataArray);

      // Calculate average volume
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;

      // Normalize to 0-1 range
      const volume = average / 255;

      // Add some amplification for better visibility
      const amplifiedVolume = Math.min(volume * 2, 1);

      this.volumeCallback(amplifiedVolume);

      this.animationFrameId = requestAnimationFrame(analyze);
    };

    analyze();
  }

  /**
   * Stop current playback
   */
  stop() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch (e) {
        // Already stopped
      }
      this.currentSource = null;
    }

    this.isPlaying = false;
    this.volumeCallback = null;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Check if TTS is supported
   */
  static isSupported() {
    return !!(window.AudioContext || window.webkitAudioContext);
  }
}

// Export singleton instance
let vibeVoiceClientInstance = null;

export function getVibeVoiceClient() {
  if (!vibeVoiceClientInstance) {
    vibeVoiceClientInstance = new VibeVoiceClient();
  }
  return vibeVoiceClientInstance;
}

export default VibeVoiceClient;
