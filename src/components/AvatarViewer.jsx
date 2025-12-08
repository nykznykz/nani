import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import { Suspense, useState, useEffect } from 'react'
import Avatar from './Avatar'

function AvatarViewer({ animationState = 'idle', jawOpen = 0, personalityId = 'carter' }) {
  const [avatarLoaded, setAvatarLoaded] = useState(false)
  const [key, setKey] = useState(0)

  // Force re-render when personality changes
  useEffect(() => {
    setKey(prevKey => prevKey + 1)
    setAvatarLoaded(false)
  }, [personalityId])

  return (
    <div className="avatar-viewer">
      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[0, 1.5, 2.5]} fov={45} />

        {/* Lighting - vibrant and atmospheric */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[5, 5, 5]}
          intensity={0.8}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        {/* Key light - front facing for good visibility */}
        <pointLight position={[0, 1.5, 2]} intensity={0.6} color="#ffffff" />
        {/* Colored rim lights for atmosphere */}
        <pointLight position={[-3, 2, -2]} intensity={0.8} color="#667eea" />
        <pointLight position={[3, 2, -2]} intensity={0.8} color="#f093fb" />
        {/* Subtle floor lighting */}
        <pointLight position={[0, 0.5, 0]} intensity={0.3} color="#4facfe" />

        {/* Ground - subtle gradient to complement background */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 10]} />
          <meshStandardMaterial
            color="#2d1b3d"
            metalness={0.3}
            roughness={0.7}
            opacity={0.8}
            transparent
          />
        </mesh>

        {/* Avatar or Placeholder */}
        <Suspense fallback={<Placeholder />}>
          <Avatar
            key={key}
            animationState={animationState}
            jawOpen={jawOpen}
            personalityId={personalityId}
            onLoad={() => setAvatarLoaded(true)}
          />
        </Suspense>

        {/* Camera Controls */}
        <OrbitControls
          enablePan={false}
          minDistance={1.5}
          maxDistance={4}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 2.2}
          target={[0, 1.5, 0]}
        />
      </Canvas>

      {/* Instructions overlay */}
      {!avatarLoaded && (
        <div className="avatar-instructions">
          <p><strong>No avatar loaded</strong></p>
          <p>1. Create an avatar at <a href="https://readyplayer.me/" target="_blank" rel="noopener noreferrer">readyplayer.me</a></p>
          <p>2. Download as GLB</p>
          <p>3. Save to: <code>public/models/avatar.glb</code></p>
        </div>
      )}
    </div>
  )
}

// Simple placeholder while avatar loads
function Placeholder() {
  return (
    <mesh position={[0, 1.5, 0]} castShadow>
      <sphereGeometry args={[0.3, 32, 32]} />
      <meshStandardMaterial
        color="#f093fb"
        emissive="#667eea"
        emissiveIntensity={0.3}
        metalness={0.5}
        roughness={0.2}
      />
    </mesh>
  )
}

export default AvatarViewer
