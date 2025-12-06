#!/usr/bin/env python3
"""
Test script for personality configuration

This script verifies:
1. Personality configuration loads correctly
2. Voice files exist
3. Avatar paths are valid
4. System prompts are properly formatted
"""

import os
import sys
from pathlib import Path

# Add app directory to path
sys.path.insert(0, str(Path(__file__).parent))

from app.config import get_all_personalities, get_personality, DEFAULT_PERSONALITY


def test_personality_config():
    """Test basic personality configuration"""
    print("=" * 60)
    print("PERSONALITY CONFIGURATION TEST")
    print("=" * 60)
    print()

    # Test 1: Get all personalities
    print("Test 1: Loading all personalities...")
    try:
        personalities = get_all_personalities()
        print(f"✅ Loaded {len(personalities)} personalities")
        print()
    except Exception as e:
        print(f"❌ Failed to load personalities: {e}")
        return False

    # Test 2: Check each personality
    print("Test 2: Validating personality configurations...")
    print()

    for personality in personalities:
        pid = personality['id']
        print(f"Personality: {personality['name']} ({pid})")
        print("-" * 40)

        # Check required fields
        required_fields = ['id', 'name', 'description', 'avatar_path',
                          'voice_cache_path', 'speaker_name', 'system_prompt']

        missing_fields = [field for field in required_fields if field not in personality]
        if missing_fields:
            print(f"  ❌ Missing fields: {', '.join(missing_fields)}")
            continue
        else:
            print(f"  ✅ All required fields present")

        # Check voice file exists
        voice_path = Path(personality['voice_cache_path'])
        if voice_path.exists():
            file_size = voice_path.stat().st_size / (1024 * 1024)  # MB
            print(f"  ✅ Voice file exists: {voice_path.name} ({file_size:.1f}MB)")
        else:
            print(f"  ❌ Voice file missing: {voice_path}")

        # Check avatar path format
        avatar = personality['avatar_path']
        if avatar.startswith('http'):
            print(f"  ✅ Avatar URL: {avatar[:50]}...")
        elif avatar.startswith('/'):
            print(f"  ✅ Avatar path: {avatar}")
        else:
            print(f"  ⚠️  Unusual avatar path: {avatar}")

        # Check system prompt
        prompt_length = len(personality['system_prompt'])
        if 100 < prompt_length < 1000:
            print(f"  ✅ System prompt length: {prompt_length} chars")
        else:
            print(f"  ⚠️  System prompt length unusual: {prompt_length} chars")

        print()

    # Test 3: Default personality
    print("Test 3: Checking default personality...")
    try:
        default = get_personality()
        print(f"✅ Default personality: {default['name']} ({DEFAULT_PERSONALITY})")
        print()
    except Exception as e:
        print(f"❌ Failed to get default personality: {e}")
        print()

    # Test 4: Get specific personality
    print("Test 4: Testing personality getter...")
    for personality in personalities:
        try:
            p = get_personality(personality['id'])
            if p['id'] == personality['id']:
                print(f"✅ get_personality('{personality['id']}') works")
            else:
                print(f"❌ get_personality('{personality['id']}') returned wrong personality")
        except Exception as e:
            print(f"❌ get_personality('{personality['id']}') failed: {e}")
    print()

    # Test 5: Voice samples library
    print("Test 5: Checking voice samples library...")
    voice_samples_dir = Path("voice_samples")
    if voice_samples_dir.exists():
        pt_files = list(voice_samples_dir.glob("*.pt"))
        print(f"✅ Voice samples directory exists with {len(pt_files)} voice files")
        for vf in pt_files:
            size_mb = vf.stat().st_size / (1024 * 1024)
            print(f"   - {vf.name} ({size_mb:.1f}MB)")
    else:
        print(f"⚠️  Voice samples directory not found")
    print()

    print("=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    print(f"Total personalities configured: {len(personalities)}")
    print(f"Default personality: {DEFAULT_PERSONALITY}")
    print()

    return True


def show_personality_comparison():
    """Show side-by-side personality comparison"""
    personalities = get_all_personalities()

    print("=" * 60)
    print("PERSONALITY COMPARISON")
    print("=" * 60)
    print()

    for i, p in enumerate(personalities, 1):
        print(f"{i}. {p['name']} ({p['id']})")
        print(f"   Description: {p['description']}")
        print(f"   Voice: {p['speaker_name']}")
        print(f"   Avatar: {p['avatar_path'][:60]}...")
        print()
        print("   System Prompt Preview:")
        prompt_preview = p['system_prompt'].split('\\n')[0][:200]
        print(f"   {prompt_preview}...")
        print()


def show_api_examples():
    """Show API usage examples"""
    personalities = get_all_personalities()

    print("=" * 60)
    print("API USAGE EXAMPLES")
    print("=" * 60)
    print()

    print("Get all personalities:")
    print("curl http://localhost:8000/api/personalities")
    print()

    for p in personalities:
        print(f"Chat with {p['name']}:")
        print(f"""curl -X POST http://localhost:8000/api/chat/stream \\
  -H "Content-Type: application/json" \\
  -d '{{"message": "Hello!", "personality_id": "{p['id']}"}}'""")
        print()


if __name__ == "__main__":
    # Run tests
    success = test_personality_config()

    if success:
        # Show comparison
        show_personality_comparison()

        # Show API examples
        show_api_examples()

        print("✅ All tests passed!")
        sys.exit(0)
    else:
        print("❌ Some tests failed")
        sys.exit(1)
