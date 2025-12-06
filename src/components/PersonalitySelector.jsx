import { useState, useEffect } from 'react'
import { fetchPersonalities } from '../config/personalities'

function PersonalitySelector({ selectedPersonality, onPersonalityChange, disabled }) {
  const [personalities, setPersonalities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch personalities from backend
    fetchPersonalities().then((data) => {
      setPersonalities(data)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return <div className="personality-selector">Loading...</div>
  }

  return (
    <div className="personality-selector">
      <label htmlFor="personality-select">Personality: </label>
      <select
        id="personality-select"
        value={selectedPersonality}
        onChange={(e) => onPersonalityChange(e.target.value)}
        disabled={disabled}
      >
        {personalities.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  )
}

export default PersonalitySelector
