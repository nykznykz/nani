import { useEffect, useRef } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'

function Avatar({ animationState = 'idle', jawOpen = 0, onLoad }) {
  const group = useRef()
  const jawRef = useRef(null)

  // Try to load avatar, fall back to placeholder if not found
  let gltf = null
  let animations = null

  try {
    const loaded = useGLTF('/models/avatar.glb')
    gltf = loaded
    animations = loaded.animations

    // Notify parent that avatar loaded successfully
    useEffect(() => {
      if (onLoad) onLoad()
    }, [onLoad])
  } catch (error) {
    console.log('Avatar not found, showing placeholder')
    // Don't set state during render - just use the error in render logic below
  }

  // Animation system (if animations exist)
  const { actions, names } = animations ? useAnimations(animations, group) : { actions: {}, names: [] }

  // Switch animations based on state
  useEffect(() => {
    if (!actions || Object.keys(actions).length === 0) return

    // Try to find matching animation
    const animationName = names.find(name =>
      name.toLowerCase().includes(animationState.toLowerCase())
    ) || names[0] // Fallback to first animation

    if (animationName && actions[animationName]) {
      // Fade out current animation
      Object.values(actions).forEach(action => {
        if (action !== actions[animationName]) {
          action.fadeOut(0.5)
        }
      })

      // Fade in new animation
      actions[animationName].reset().fadeIn(0.5).play()

      return () => {
        actions[animationName]?.fadeOut(0.5)
      }
    }
  }, [animationState, actions, names])

  // Animate jaw based on audio volume (if jaw bone exists)
  useFrame(() => {
    if (jawRef.current) {
      // Smoothly interpolate jaw rotation
      const targetRotation = -jawOpen * 0.3 // Max 0.3 radians open
      jawRef.current.rotation.x += (targetRotation - jawRef.current.rotation.x) * 0.2
    }
  })

  // Find and store jaw bone reference
  useEffect(() => {
    if (gltf?.scene) {
      // Common jaw bone names in humanoid rigs
      const jawBone = gltf.scene.getObjectByName('Head') ||
                      gltf.scene.getObjectByName('head') ||
                      gltf.scene.getObjectByName('Jaw') ||
                      gltf.scene.getObjectByName('jaw')

      if (jawBone) {
        jawRef.current = jawBone
        console.log('Jaw bone found:', jawBone.name)
      } else {
        console.log('No jaw bone found in model')
      }
    }
  }, [gltf])

  // Show placeholder if avatar not loaded
  if (!gltf) {
    return <PlaceholderAvatar />
  }

  return (
    <group ref={group}>
      <primitive object={gltf.scene} castShadow receiveShadow />
    </group>
  )
}

// Placeholder avatar (simple humanoid shape)
function PlaceholderAvatar() {
  const groupRef = useRef()

  // Simple idle animation
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.05 + 1.5
    }
  })

  return (
    <group ref={groupRef} position={[0, 1.5, 0]}>
      {/* Head */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial color="#3b82f6" />
      </mesh>

      {/* Body */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.3, 0.5, 0.2]} />
        <meshStandardMaterial color="#3b82f6" />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.2, 0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.4, 0.1]} />
        <meshStandardMaterial color="#3b82f6" />
      </mesh>
      <mesh position={[0.2, 0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.4, 0.1]} />
        <meshStandardMaterial color="#3b82f6" />
      </mesh>

      {/* Legs */}
      <mesh position={[-0.1, -0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#2563eb" />
      </mesh>
      <mesh position={[0.1, -0.2, 0]} castShadow>
        <boxGeometry args={[0.1, 0.5, 0.1]} />
        <meshStandardMaterial color="#2563eb" />
      </mesh>
    </group>
  )
}

// Preload avatar if it exists (optional, improves load time)
try {
  useGLTF.preload('/models/avatar.glb')
} catch (e) {
  // Ignore if file doesn't exist
}

export default Avatar
