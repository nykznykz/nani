"""
Example: Integrating VibeVoice with Multiple Personalities

This example demonstrates how to use the voice samples with different
AI personalities in your application.
"""

from voice_manager import VoiceManager


def example_1_basic_usage():
    """Example 1: Basic usage with VoiceManager"""
    print("=== Example 1: Basic Usage ===\n")

    manager = VoiceManager()

    # Get voice for a specific personality
    professional_voice = manager.get_voice_for_personality("professional")
    print(f"Professional personality voice: {professional_voice}")

    casual_voice = manager.get_voice_for_personality("casual")
    print(f"Casual personality voice: {casual_voice}")

    # List all available voices
    print("\nAvailable voices:")
    for voice in manager.list_voices():
        info = manager.get_voice_info(voice)
        print(f"  - {voice}: {info['description']}")


def example_2_multi_personality_conversation():
    """Example 2: Multi-personality conversation with different voices"""
    print("\n\n=== Example 2: Multi-Personality Conversation ===\n")

    manager = VoiceManager()

    # Define personalities for a conversation
    personalities = {
        "mentor": {"personality": "professional", "voice": None},
        "buddy": {"personality": "casual", "voice": None},
        "motivator": {"personality": "energetic", "voice": None},
    }

    # Assign voices
    for name, config in personalities.items():
        config["voice"] = manager.get_voice_for_personality(config["personality"])

    # Create conversation script
    conversation = [
        ("mentor", "Let me guide you through this problem step by step."),
        ("buddy", "Hey, don't worry! We'll figure this out together."),
        ("motivator", "You've got this! Let's tackle it with energy!"),
    ]

    # Format for VibeVoice
    script_lines = []
    voice_samples = []
    speaker_map = {}

    for i, (persona_name, _) in enumerate(personalities.items()):
        speaker_map[persona_name] = i
        voice_samples.append(personalities[persona_name]["voice"])

    print("Script:")
    for persona, text in conversation:
        speaker_id = speaker_map[persona]
        script_lines.append(f"Speaker {speaker_id}: {text}")
        print(f"  {persona} (Speaker {speaker_id}): {text}")

    script = "\\n".join(script_lines)

    print("\nVoice samples assigned:")
    for i, (persona, config) in enumerate(personalities.items()):
        voice_file = config["voice"].split("/")[-1]
        print(f"  Speaker {i} ({persona}): {voice_file}")

    return script, voice_samples


def example_3_with_vibevoice():
    """Example 3: Complete integration with VibeVoice processor"""
    print("\n\n=== Example 3: Integration with VibeVoice ===\n")

    try:
        from vibevoice import VibeVoiceProcessor
        import torch

        manager = VoiceManager()

        # Define conversation with personalities
        conversation_data = {
            "personalities": ["professional", "supportive", "casual"],
            "script": [
                "Welcome to this session. Let's discuss your goals today.",
                "I'm here to support you every step of the way.",
                "Hey, this is going to be fun! Let's get started!"
            ]
        }

        # Get voice samples for each personality
        voice_samples = [
            manager.get_voice_for_personality(p)
            for p in conversation_data["personalities"]
        ]

        # Build script
        script_lines = []
        for i, text in enumerate(conversation_data["script"]):
            script_lines.append(f"Speaker {i}: {text}")

        script = "\\n".join(script_lines)

        print("Script:")
        print(script)

        print("\\nVoice samples:")
        for i, (personality, voice_path) in enumerate(
            zip(conversation_data["personalities"], voice_samples)
        ):
            voice_file = voice_path.split("/")[-1]
            print(f"  Speaker {i} ({personality}): {voice_file}")

        # Load processor and generate
        # processor = VibeVoiceProcessor.from_pretrained("microsoft/VibeVoice-Streaming")
        # inputs = processor(
        #     text=script,
        #     voice_samples=voice_samples,
        #     return_tensors="pt"
        # )
        #
        # # Generate speech with model
        # model = ... # Load your VibeVoice model
        # with torch.no_grad():
        #     output = model.generate(**inputs)
        #
        # # Save output
        # processor.save_audio(output, "multi_personality_conversation.wav")

        print("\\n(Uncomment the code above to actually generate speech)")

    except ImportError:
        print("VibeVoice not installed. This is just a demonstration.")


def example_4_gender_preference():
    """Example 4: Select voices with gender preference"""
    print("\n\n=== Example 4: Gender Preference ===\n")

    manager = VoiceManager()

    # Get professional voice with gender preference
    male_professional = manager.get_voice_for_personality(
        "professional", gender_preference="male"
    )
    female_professional = manager.get_voice_for_personality(
        "professional", gender_preference="female"
    )

    print(f"Male professional voice: {male_professional.split('/')[-1]}")
    print(f"Female professional voice: {female_professional.split('/')[-1]}")

    # Create a balanced conversation with mixed genders
    personalities = ["professional", "supportive"]
    genders = ["male", "female"]

    print("\\nBalanced conversation:")
    for personality, gender in zip(personalities, genders):
        voice = manager.get_voice_for_personality(personality, gender_preference=gender)
        voice_file = voice.split("/")[-1]
        print(f"  {personality} ({gender}): {voice_file}")


def example_5_api_integration():
    """Example 5: Integration with REST API"""
    print("\n\n=== Example 5: API Integration Pattern ===\n")

    print("""
    # In your FastAPI/Flask app:

    from voice_manager import get_voice_manager

    @app.post("/generate-speech")
    async def generate_speech(request: SpeechRequest):
        manager = get_voice_manager()

        # Map personality to voice
        voice_path = manager.get_voice_for_personality(
            request.personality,
            gender_preference=request.gender
        )

        # Generate speech with VibeVoice
        processor = VibeVoiceProcessor.from_pretrained("microsoft/VibeVoice-Streaming")
        inputs = processor(
            text=request.text,
            voice_samples=[voice_path],
            return_tensors="pt"
        )

        # ... generate and return audio

    # Example request:
    {
        "personality": "professional",
        "gender": "female",
        "text": "Hello, how can I help you today?"
    }
    """)


if __name__ == "__main__":
    # Run all examples
    example_1_basic_usage()
    example_2_multi_personality_conversation()
    example_3_with_vibevoice()
    example_4_gender_preference()
    example_5_api_integration()

    print("\\n" + "="*50)
    print("Integration examples completed!")
    print("="*50)
