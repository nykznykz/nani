import { useEffect, useRef } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'

function Avatar({ animationState = 'idle', jawOpen = 0, onLoad }) {
  const group = useRef()
  const sceneRef = useRef() // Direct reference to the avatar scene
  const jawRef = useRef(null)
  const headRef = useRef(null)
  const spineRef = useRef(null)

  // Try to load avatar, fall back to placeholder if not found
  let gltf = null
  let animations = null

  try {
    const loaded = useGLTF('/models/avatar.glb')
    gltf = loaded
    animations = loaded.animations

    // Store reference to the scene
    useEffect(() => {
      if (gltf?.scene) {
        sceneRef.current = gltf.scene
      }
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

  // Idle breathing animation and jaw movement
  useFrame((state) => {
    const time = state.clock.elapsedTime

    // Debug: Log state every 2 seconds
    if (Math.floor(time) % 2 === 0 && time % 1 < 0.1) {
      console.log('🎭 State:', animationState, 'Jaw:', jawOpen.toFixed(2), 'Scene exists:', !!sceneRef.current)
    }

    // Animate jaw based on audio volume
    if (jawRef.current && jawOpen > 0) {
      const targetRotation = jawOpen * 0.5
      jawRef.current.rotation.x += (targetRotation - jawRef.current.rotation.x) * 0.3
      console.log('💬 Jaw moving:', jawOpen.toFixed(2))
    }

    // Animate the actual scene (not just the wrapper group)
    if (sceneRef.current) {
      if (animationState === 'idle') {
        // Breathing animation - much more visible
        const breathe = Math.sin(time * 0.8) * 0.05
        sceneRef.current.position.y = breathe

        // Subtle sway
        sceneRef.current.rotation.y = Math.sin(time * 0.3) * 0.05
        sceneRef.current.rotation.z = Math.cos(time * 0.5) * 0.02
      } else if (animationState === 'speaking') {
        // More visible movement when speaking
        const speak = Math.sin(time * 2) * 0.02
        sceneRef.current.position.y = speak
        sceneRef.current.rotation.y = Math.sin(time * 3) * 0.03
      }
    }

    // Try bone-level animations as well (if bones are found)
    if (animationState === 'idle' && spineRef.current) {
      const breathe = Math.sin(time * 0.8) * 0.02
      spineRef.current.position.y = breathe
    }

    if (animationState === 'idle' && headRef.current) {
      headRef.current.rotation.y = Math.sin(time * 0.3) * 0.1
      headRef.current.rotation.z = Math.cos(time * 0.5) * 0.05
    }
  })

  // Find and store bone references
  useEffect(() => {
    if (gltf?.scene) {
      console.log('🔍 Searching for avatar bones...')

      // Helper to recursively search for bones
      const findBone = (object, searchNames) => {
        for (const name of searchNames) {
          const bone = object.getObjectByName(name)
          if (bone) return bone
        }
        return null
      }

      // Search for jaw bone (ReadyPlayer.me uses specific naming)
      const jawBone = findBone(gltf.scene, [
        'Jaw',
        'jaw',
        'CC_Base_JawRoot',
        'jawRoot',
        'JawRoot',
        'Head_end'
      ])

      if (jawBone) {
        jawRef.current = jawBone
        console.log('✅ Jaw bone found:', jawBone.name)
      } else {
        console.log('⚠️ No jaw bone found - trying head instead')
        // Use head as fallback
        const headBone = findBone(gltf.scene, [
          'Head',
          'head',
          'CC_Base_Head',
          'mixamorigHead'
        ])
        if (headBone) {
          jawRef.current = headBone
          console.log('✅ Using head bone for jaw movement:', headBone.name)
        }
      }

      // Find head bone for idle animations
      const headBone = findBone(gltf.scene, [
        'Head',
        'head',
        'CC_Base_Head',
        'mixamorigHead'
      ])

      if (headBone) {
        headRef.current = headBone
        console.log('✅ Head bone found:', headBone.name)
      }

      // Find spine for breathing animation
      const spineBone = findBone(gltf.scene, [
        'Spine',
        'spine',
        'Spine1',
        'CC_Base_Spine01',
        'mixamorigSpine'
      ])

      if (spineBone) {
        spineRef.current = spineBone
        console.log('✅ Spine bone found:', spineBone.name)
      }

      // Log all bone names for debugging
      gltf.scene.traverse((child) => {
        if (child.isBone || child.type === 'Bone') {
          console.log('Bone found:', child.name)
        }
      })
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
