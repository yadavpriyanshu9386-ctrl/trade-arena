import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function FloatingMarketBlocks() {
  const groupRef = useRef();
  const ringRef = useRef();

  // 22 realistic 3D candlesticks (Body + High/Low Wick)
  const candles = useMemo(() => {
    return Array.from({ length: 22 }, (_, i) => {
      const bodyHeight = Math.random() * 1.35 + 0.45;
      return {
        id: i,
        position: [
          (Math.random() - 0.5) * 19,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 9 - 3,
        ],
        bodyScale: [0.22, bodyHeight, 0.22],
        wickScale: [0.035, bodyHeight + Math.random() * 0.9 + 0.35, 0.035],
        isOrange: i % 3 === 0,
        speed: Math.random() * 1.4 + 0.8,
      };
    });
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Smooth 3D mouse parallax tilt
      const targetX = state.pointer.x * 0.28;
      const targetY = state.pointer.y * 0.16;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetX, 0.05);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, -targetY, 0.05);
    }

    // Slow continuous 3D orbital ring rotation using delta (zero clock warning)
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.12;
      ringRef.current.rotation.x = 1.15 + Math.sin(performance.now() * 0.0005) * 0.08;
    }
  });

  return (
    <group ref={groupRef}>
      {/* 3D Candlestick Nodes (Body + Wick) */}
      {candles.map((c) => {
        const mainColor = c.isOrange ? '#F97316' : '#F472B6';
        return (
          <Float key={c.id} speed={c.speed} rotationIntensity={0.35} floatIntensity={1.25}>
            <group position={c.position}>
              {/* Candlestick Body */}
              <mesh scale={c.bodyScale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                  color={mainColor}
                  emissive={mainColor}
                  emissiveIntensity={0.5}
                  roughness={0.2}
                  metalness={0.85}
                  transparent
                  opacity={0.62}
                />
              </mesh>

              {/* High-Low Shadow Wick */}
              <mesh scale={c.wickScale}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                  color="#FBCFE8"
                  emissive={mainColor}
                  emissiveIntensity={0.35}
                  transparent
                  opacity={0.45}
                />
              </mesh>
            </group>
          </Float>
        );
      })}

      {/* Ambient 3D Orbital Market Ring */}
      <mesh ref={ringRef} position={[0, 0.2, -5.5]}>
        <torusGeometry args={[5.2, 0.025, 16, 100]} />
        <meshStandardMaterial
          color="#FB923C"
          emissive="#F97316"
          emissiveIntensity={0.65}
          transparent
          opacity={0.35}
        />
      </mesh>

      {/* Glowing 3D Perspective Floor Grid */}
      <gridHelper
        args={[44, 44, '#F472B6', '#1f1a24']}
        position={[0, -4.6, -2]}
        rotation={[0.12, 0, 0]}
      />
    </group>
  );
}

export default function Dynamic3DBackground() {
  return (
    <div className="fixed inset-0 -z-10 pointer-events-none bg-[#070709]">
      <Canvas
        camera={{ position: [0, 0, 8.2], fov: 55 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#070709']} />
        <fog attach="fog" args={['#070709', 6, 23]} />

        <ambientLight intensity={0.45} />
        <pointLight position={[6, 6, 6]} intensity={2.0} color="#F472B6" />
        <pointLight position={[-6, -4, 4]} intensity={1.7} color="#F97316" />

        <Sparkles
          count={95}
          scale={17}
          size={2.2}
          speed={0.4}
          color="#FBCFE8"
          opacity={0.5}
        />

        <FloatingMarketBlocks />
      </Canvas>
    </div>
  );
}