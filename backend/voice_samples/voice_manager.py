"""
Voice Manager for VibeVoice Personalities

This module provides utilities to manage and select voice samples
for different AI personalities.
"""

import json
import os
from pathlib import Path
from typing import Dict, List, Optional


class VoiceManager:
    """Manages voice samples for different personalities."""

    def __init__(self, voice_samples_dir: Optional[str] = None):
        """
        Initialize the VoiceManager.

        Args:
            voice_samples_dir: Path to the voice samples directory.
                              Defaults to the directory containing this file.
        """
        if voice_samples_dir is None:
            voice_samples_dir = Path(__file__).parent

        self.voice_samples_dir = Path(voice_samples_dir)
        self.config_path = self.voice_samples_dir / "voice_config.json"

        # Load configuration
        self.config = self._load_config()
        self.voices = self.config.get("voice_samples", {})

    def _load_config(self) -> Dict:
        """Load the voice configuration from JSON file."""
        if not self.config_path.exists():
            raise FileNotFoundError(
                f"Voice configuration not found at {self.config_path}"
            )

        with open(self.config_path, 'r') as f:
            return json.load(f)

    def get_voice_path(self, voice_name: str) -> str:
        """
        Get the full path to a voice sample file.

        Args:
            voice_name: Name of the voice (e.g., "carter", "emma")

        Returns:
            Full path to the voice file

        Raises:
            ValueError: If voice name is not found
        """
        voice_name_lower = voice_name.lower()

        if voice_name_lower not in self.voices:
            available = ", ".join(self.voices.keys())
            raise ValueError(
                f"Voice '{voice_name}' not found. "
                f"Available voices: {available}"
            )

        voice_file = self.voices[voice_name_lower]["file"]
        voice_path = self.voice_samples_dir / voice_file

        if not voice_path.exists():
            raise FileNotFoundError(f"Voice file not found: {voice_path}")

        return str(voice_path)

    def get_voices_for_personality(self, personality: str) -> List[str]:
        """
        Get suggested voice names for a given personality type.

        Args:
            personality: Personality type (e.g., "professional", "casual")

        Returns:
            List of voice names matching the personality
        """
        suggestions = self.config.get("personality_suggestions", {})
        return suggestions.get(personality.lower(), [])

    def get_voice_info(self, voice_name: str) -> Dict:
        """
        Get detailed information about a voice.

        Args:
            voice_name: Name of the voice

        Returns:
            Dictionary with voice information
        """
        voice_name_lower = voice_name.lower()

        if voice_name_lower not in self.voices:
            raise ValueError(f"Voice '{voice_name}' not found")

        return self.voices[voice_name_lower]

    def list_voices(self) -> List[str]:
        """
        Get list of all available voice names.

        Returns:
            List of voice names
        """
        return list(self.voices.keys())

    def get_personality_mapping(self) -> Dict[str, str]:
        """
        Get a recommended mapping of personalities to voices.

        Returns:
            Dictionary mapping personality types to voice names
        """
        return {
            "professional": "carter",
            "formal": "emma",
            "casual": "davis",
            "friendly": "davis",
            "energetic": "frank",
            "enthusiastic": "frank",
            "calm": "grace",
            "supportive": "grace",
            "soothing": "grace",
            "neutral": "mike",
            "balanced": "mike",
            "unique": "samuel",
            "mentor": "carter",
            "assistant": "emma",
        }

    def get_voice_for_personality(
        self,
        personality: str,
        gender_preference: Optional[str] = None
    ) -> str:
        """
        Get the recommended voice path for a personality type.

        Args:
            personality: Personality type
            gender_preference: Optional gender preference ("male" or "female")

        Returns:
            Full path to the recommended voice file
        """
        mapping = self.get_personality_mapping()
        suggested_voice = mapping.get(personality.lower(), "mike")

        # If gender preference specified, try to match it
        if gender_preference:
            voice_info = self.get_voice_info(suggested_voice)
            if voice_info["gender"] != gender_preference.lower():
                # Find alternative voice with same personality but different gender
                voices_for_personality = self.get_voices_for_personality(personality)
                for alt_voice in voices_for_personality:
                    alt_info = self.get_voice_info(alt_voice)
                    if alt_info["gender"] == gender_preference.lower():
                        suggested_voice = alt_voice
                        break

        return self.get_voice_path(suggested_voice)


# Example usage functions
def get_voices_for_personalities(personalities: List[str]) -> List[str]:
    """
    Get voice file paths for a list of personalities.

    Args:
        personalities: List of personality types

    Returns:
        List of voice file paths
    """
    manager = VoiceManager()
    return [manager.get_voice_for_personality(p) for p in personalities]


def create_personality_voice_dict() -> Dict[str, str]:
    """
    Create a dictionary mapping common personality types to voice paths.

    Returns:
        Dictionary with personality -> voice path mapping
    """
    manager = VoiceManager()
    personalities = [
        "professional", "casual", "energetic", "calm",
        "supportive", "neutral", "unique"
    ]

    return {
        personality: manager.get_voice_for_personality(personality)
        for personality in personalities
    }


# Module-level convenience instance
_default_manager = None

def get_voice_manager() -> VoiceManager:
    """Get the default VoiceManager instance."""
    global _default_manager
    if _default_manager is None:
        _default_manager = VoiceManager()
    return _default_manager


if __name__ == "__main__":
    # Test the module
    manager = VoiceManager()

    print("Available voices:")
    for voice in manager.list_voices():
        info = manager.get_voice_info(voice)
        print(f"  - {voice}: {info['description']} ({info['gender']})")

    print("\nPersonality mappings:")
    for personality, voice_path in create_personality_voice_dict().items():
        print(f"  - {personality}: {Path(voice_path).name}")
