import os
import torch
import numpy as np
from typing import AsyncGenerator
import io
import wave
import copy


class VibeVoiceService:
    """
    Service wrapper for VibeVoice TTS model
    Handles model loading, inference, and audio generation
    """

    def __init__(self, model_path: str = "microsoft/VibeVoice-Realtime-0.5B", voice_cache_path: str = "voices/en-Carter_man.pt"):
        """
        Initialize VibeVoice service

        Args:
            model_path: HuggingFace model path or local path
            voice_cache_path: Path to default cached voice prompt file (.pt)
        """
        self.model_path = model_path
        self.default_voice_cache_path = voice_cache_path
        self.model = None
        self.processor = None
        self.cached_voice_prompts = {}  # Cache multiple voice prompts
        self.device = self._get_device()
        self._load_model()

    def _get_device(self) -> str:
        """Determine the best device to use (MPS for Mac M4, CUDA for NVIDIA, CPU fallback)"""
        if torch.backends.mps.is_available() and torch.backends.mps.is_built():
            return "mps"
        elif torch.cuda.is_available():
            return "cuda"
        else:
            return "cpu"

    def _load_model(self):
        """Load the VibeVoice model, processor, and cached voice prompt"""
        try:
            # Import VibeVoice modules
            from vibevoice.modular.modeling_vibevoice_streaming_inference import VibeVoiceStreamingForConditionalGenerationInference
            from vibevoice.processor.vibevoice_streaming_processor import VibeVoiceStreamingProcessor

            print(f"Loading VibeVoice model from {self.model_path}...")
            print(f"Using device: {self.device}")

            # Determine dtype and attention implementation based on device
            if self.device == "mps":
                load_dtype = torch.float32
                attn_impl = "sdpa"
                device_map = None  # Manual device placement for MPS
            elif self.device == "cuda":
                load_dtype = torch.bfloat16
                attn_impl = "flash_attention_2"
                device_map = "cuda"
            else:  # cpu
                load_dtype = torch.float32
                attn_impl = "sdpa"
                device_map = "cpu"

            # Load processor (use streaming processor for cached prompt workflow)
            self.processor = VibeVoiceStreamingProcessor.from_pretrained(self.model_path)

            # Load model with proper configuration
            self.model = VibeVoiceStreamingForConditionalGenerationInference.from_pretrained(
                self.model_path,
                torch_dtype=load_dtype,
                device_map=device_map,
                attn_implementation=attn_impl
            )

            # Move model to device if not using device_map
            if device_map is None:
                self.model = self.model.to(self.device)

            self.model.eval()

            # Set DDPM inference steps (for diffusion-based audio generation)
            # Reduced to 3 steps for faster synthesis (trade-off: slightly lower quality but much faster)
            self.model.set_ddpm_inference_steps(num_steps=3)

            # Load default cached voice prompt
            print(f"Loading default voice cache from {self.default_voice_cache_path}...")
            target_device = self.device if self.device != "cpu" else "cpu"
            default_voice = torch.load(
                self.default_voice_cache_path,
                map_location=target_device,
                weights_only=False
            )
            self.cached_voice_prompts[self.default_voice_cache_path] = default_voice

            print(f"✅ Model and voice cache loaded successfully on {self.device}")

        except ImportError as e:
            print(f"❌ Failed to import VibeVoice modules: {e}")
            print("Make sure VibeVoice is installed: pip install git+https://github.com/microsoft/VibeVoice.git")
            raise
        except Exception as e:
            print(f"❌ Failed to load model: {e}")
            import traceback
            traceback.print_exc()
            raise

    def is_ready(self) -> bool:
        """Check if the service is ready to generate speech"""
        return self.model is not None and self.processor is not None

    def _load_voice_cache(self, voice_cache_path: str):
        """
        Load a voice cache file if not already loaded

        Args:
            voice_cache_path: Path to the voice cache file

        Returns:
            The loaded voice prompt tensor
        """
        if voice_cache_path not in self.cached_voice_prompts:
            try:
                print(f"Loading voice cache from {voice_cache_path}...")
                target_device = self.device if self.device != "cpu" else "cpu"
                voice_prompt = torch.load(
                    voice_cache_path,
                    map_location=target_device,
                    weights_only=False
                )
                self.cached_voice_prompts[voice_cache_path] = voice_prompt
                print(f"✅ Voice cache loaded: {voice_cache_path}")
            except Exception as e:
                print(f"⚠️ Failed to load voice cache {voice_cache_path}: {e}")
                print(f"   Falling back to default voice")
                return self.cached_voice_prompts[self.default_voice_cache_path]

        return self.cached_voice_prompts[voice_cache_path]

    async def synthesize(self, text: str, speaker_name: str = "Carter", voice_cache_path: str = None) -> bytes:
        """
        Synthesize speech from text using cached voice prompt

        Args:
            text: Input text to convert to speech
            speaker_name: Speaker voice to use
            voice_cache_path: Path to voice cache file (uses default if None)

        Returns:
            Audio data as bytes (WAV format)
        """
        if not self.is_ready():
            raise RuntimeError("Model not loaded")

        # Load the appropriate voice cache
        if voice_cache_path is None:
            voice_cache_path = self.default_voice_cache_path
        cached_voice_prompt = self._load_voice_cache(voice_cache_path)

        try:
            with torch.no_grad():
                # Process input text with cached voice prompt
                inputs = self.processor.process_input_with_cached_prompt(
                    text=text.strip(),
                    cached_prompt=cached_voice_prompt,
                    padding=True,
                    return_tensors="pt",
                    return_attention_mask=True,
                )

                # Move tensors to device
                for k, v in inputs.items():
                    if torch.is_tensor(v):
                        inputs[k] = v.to(self.device)

                # Generate audio with cached voice conditioning
                outputs = self.model.generate(
                    **inputs,
                    max_new_tokens=None,
                    cfg_scale=1.2,  # Reduced CFG scale for faster inference (was 1.5)
                    tokenizer=self.processor.tokenizer,
                    generation_config={'do_sample': False},
                    verbose=False,
                    all_prefilled_outputs=copy.deepcopy(cached_voice_prompt)
                )

                # Extract audio from outputs
                if hasattr(outputs, 'speech_outputs') and outputs.speech_outputs[0] is not None:
                    audio_tensor = outputs.speech_outputs[0]
                else:
                    raise RuntimeError("No audio output generated")

                # Convert to numpy
                if isinstance(audio_tensor, torch.Tensor):
                    audio_array = audio_tensor.cpu().numpy()
                else:
                    audio_array = np.array(audio_tensor)

                # Convert to WAV format
                audio_bytes = self._array_to_wav(audio_array, sample_rate=24000)

                return audio_bytes

        except Exception as e:
            print(f"❌ Error during synthesis: {e}")
            import traceback
            traceback.print_exc()
            raise

    async def stream_synthesize(
        self, text: str, speaker_name: str = "Carter", voice_cache_path: str = None
    ) -> AsyncGenerator[bytes, None]:
        """
        Stream speech generation in real-time

        Args:
            text: Input text to convert to speech
            speaker_name: Speaker voice to use
            voice_cache_path: Path to voice cache file (uses default if None)

        Yields:
            Audio chunks as bytes
        """
        # Load the appropriate voice cache
        if voice_cache_path is None:
            voice_cache_path = self.default_voice_cache_path
        cached_voice_prompt = self._load_voice_cache(voice_cache_path)
        if not self.is_ready():
            raise RuntimeError("Model not loaded")

        try:
            with torch.no_grad():
                # Process input text with speaker
                formatted_text = f"{speaker_name}: {text}"
                inputs = self.processor(text=formatted_text, return_tensors="pt")

                # Move inputs to device
                if isinstance(inputs, dict):
                    inputs = {k: v.to(self.device) if isinstance(v, torch.Tensor) else v
                             for k, v in inputs.items()}

                # Stream audio generation
                # Note: Actual streaming API may differ
                for audio_chunk in self.model.stream_generate(**inputs):
                    # Convert chunk to numpy array
                    if isinstance(audio_chunk, torch.Tensor):
                        chunk_array = audio_chunk.cpu().numpy()
                    else:
                        chunk_array = np.array(audio_chunk)

                    # Convert to WAV format chunk
                    chunk_bytes = self._array_to_wav(chunk_array)
                    yield chunk_bytes

        except Exception as e:
            print(f"❌ Error during streaming synthesis: {e}")
            import traceback
            traceback.print_exc()
            raise

    def _array_to_wav(self, audio_array: np.ndarray, sample_rate: int = 24000) -> bytes:
        """
        Convert numpy array to WAV format bytes

        Args:
            audio_array: Audio data as numpy array
            sample_rate: Sample rate in Hz

        Returns:
            WAV audio as bytes
        """
        # Ensure audio is in correct format
        if audio_array.ndim > 1:
            audio_array = audio_array.squeeze()

        # Normalize to int16 range
        audio_array = np.clip(audio_array, -1.0, 1.0)
        audio_int16 = (audio_array * 32767).astype(np.int16)

        # Create WAV file in memory
        buffer = io.BytesIO()
        with wave.open(buffer, 'wb') as wav_file:
            wav_file.setnchannels(1)  # Mono
            wav_file.setsampwidth(2)  # 16-bit
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_int16.tobytes())

        return buffer.getvalue()
