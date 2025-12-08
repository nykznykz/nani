import { useEffect, useRef } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { getPersonality } from '../config/personalities'

function Avatar({ animationState = 'idle', jawOpen = 0, personalityId = 'carter', onLoad }) {
  const group = useRef()
  const sceneRef = useRef() // Direct reference to the avatar scene
  const jawRef = useRef(null)
  const headRef = useRef(null)
  const spineRef = useRef(null)
  const meshesRef = useRef([]) // Reference to ALL meshes with morph targets
  const basePosition = useRef({ x: 0, y: 0, z: 0 })
  const baseRotation = useRef({ x: 0, y: 0, z: 0 })
  const baseCaptured = useRef(false) // Flag to prevent repeated capture logs

  // Get personality configuration
  const personality = getPersonality(personalityId)
  const avatarPath = personality.avatar_path

  // Try to load avatar, fall back to placeholder if not found
  let gltf = null
  let animations = null

  try {
    const loaded = useGLTF(avatarPath)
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
    console.log(`Avatar not found at ${avatarPath}, showing placeholder`)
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

    // Capture base position/rotation on first frame (only once)
    if (group.current && !baseCaptured.current) {
      basePosition.current = {
        x: group.current.position.x,
        y: group.current.position.y,
        z: group.current.position.z
      }
      baseRotation.current = {
        x: group.current.rotation.x,
        y: group.current.rotation.y,
        z: group.current.rotation.z
      }
      baseCaptured.current = true
      console.log('📍 Base position captured:', basePosition.current)
    }

    // Debug: Log state every 5 seconds (reduced for cleaner console)
    if (Math.floor(time) % 5 === 0 && time % 1 < 0.1) {
      console.log('🎭 State:', animationState, 'Jaw:', jawOpen.toFixed(2))
    }

    // Animate mouth using morph targets (blend shapes) on ALL meshes
    if (meshesRef.current.length > 0 && jawOpen > 0) {
      // Common mouth-open morph target names for ReadyPlayerMe
      const mouthOpenNames = ['mouthOpen', 'jawOpen', 'mouth_open', 'JawOpen', 'viseme_aa', 'viseme_PP']

      // Apply to ALL meshes (head, teeth, eyes, etc.)
      for (const mesh of meshesRef.current) {
        const morphTargetDict = mesh.morphTargetDictionary

        for (const name of mouthOpenNames) {
          if (morphTargetDict && morphTargetDict[name] !== undefined) {
            const index = morphTargetDict[name]
            // High amplification for visibility
            const targetValue = Math.min(jawOpen * 10, 1) // 10x amplification, clamp to 0-1
            mesh.morphTargetInfluences[index] += (targetValue - mesh.morphTargetInfluences[index]) * 0.5

            break
          }
        }
      }
    } else if (jawRef.current && jawOpen > 0) {
      // Fallback: Use bone rotation if no morph targets available
      const targetRotation = jawOpen * 1.5
      jawRef.current.rotation.x += (targetRotation - jawRef.current.rotation.x) * 0.3

      if (Math.floor(time) % 2 === 0 && time % 1 < 0.1) {
        console.log('💬 Jaw bone:', jawRef.current.name, 'Rotation:', jawRef.current.rotation.x.toFixed(3))
      }
    }

    // REMOVED: Group-level animation that was causing entire body to sway
    // Now we only animate specific bones below

    // Spine breathing animation (idle only)
    if (animationState === 'idle' && spineRef.current) {
      const breathe = Math.sin(time * 0.8) * 0.015
      spineRef.current.position.y = breathe
      // Subtle spine rotation for natural breathing
      spineRef.current.rotation.x = Math.sin(time * 0.8) * 0.01
    }

    // Head animations - isolated from body
    if (headRef.current) {
      if (animationState === 'idle') {
        // Gentle idle head movements
        headRef.current.rotation.y = Math.sin(time * 0.3) * 0.08
        headRef.current.rotation.z = Math.cos(time * 0.5) * 0.04
        headRef.current.rotation.x = Math.sin(time * 0.4) * 0.02
      } else if (animationState === 'speaking') {
        // Subtle head movements when speaking (more natural than idle)
        headRef.current.rotation.y = Math.sin(time * 1.5) * 0.04
        headRef.current.rotation.z = Math.cos(time * 2) * 0.02
        headRef.current.rotation.x = Math.sin(time * 1.8) * 0.015
      }
    }
  })

  // Find and store bone references and mesh with morph targets
  useEffect(() => {
    if (gltf?.scene) {
      console.log('🔍 Searching for avatar bones and morph targets...')

      // Helper to recursively search for bones
      const findBone = (object, searchNames) => {
        for (const name of searchNames) {
          const bone = object.getObjectByName(name)
          if (bone) return bone
        }
        return null
      }

      // Find ALL meshes with morph targets (for facial expressions)
      const meshesWithMorphs = []
      gltf.scene.traverse((child) => {
        if (child.isMesh && child.morphTargetDictionary && child.morphTargetInfluences) {
          meshesWithMorphs.push(child)
          console.log('✅ Mesh with morph targets found:', child.name)
          console.log('   Available morph targets:', Object.keys(child.morphTargetDictionary))
          console.log('   Morph target influences:', child.morphTargetInfluences)
        }

        // Log all bones for debugging
        if (child.isBone || child.type === 'Bone') {
          console.log('   Bone found:', child.name)
        }
      })

      // Store ALL meshes with morph targets
      if (meshesWithMorphs.length > 0) {
        meshesRef.current = meshesWithMorphs
        console.log('📝 Using meshes for animation:', meshesWithMorphs.map(m => m.name).join(', '))
        console.log('📝 Total meshes with morphs:', meshesWithMorphs.length)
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
    }
  }, [gltf])

  // Show placeholder if avatar not loaded
  if (!gltf) {
    return <PlaceholderAvatar />
  }

  return (
    <group ref={group} rotation={[0, Math.PI, 0]}>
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

// Preload avatars if they exist (optional, improves load time)
try {
  useGLTF.preload('/models/avatar.glb')
  useGLTF.preload('/models/avatar-emma.glb')
} catch (e) {
  // Ignore if files don't exist
}

export default Avatar
