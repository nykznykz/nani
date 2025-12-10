/**
 * Personality configurations for the frontend
 * These are fetched from the backend but stored here as defaults
 */

export const DEFAULT_PERSONALITY = 'mentor'

// This will be populated from the backend API
export let personalities = [
  {
    id: 'mentor',
    name: 'Carter',
    avatar_path: '/avatars/carter.glb'
  },
  {
    id: 'buddy',
    name: 'Emma',
    avatar_path: '/avatars/emma.glb'
  }
]

/**
 * Fetch personalities from backend
 */
export async function fetchPersonalities() {
  try {
    const response = await fetch('http://localhost:8000/api/personalities')
    if (response.ok) {
      const data = await response.json()
      personalities = data
      return data
    }
  } catch (error) {
    console.warn('Failed to fetch personalities from backend, using defaults:', error)
  }
  return personalities
}

/**
 * Get personality by ID
 */
export function getPersonality(id) {
  return personalities.find(p => p.id === id) || personalities[0]
}
