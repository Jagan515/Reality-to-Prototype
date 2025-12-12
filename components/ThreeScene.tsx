import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Stage, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFExporter } from 'three-stdlib';
import { Download, Sliders } from 'lucide-react';
import { GeometricShape } from '../types';

interface ThreeSceneProps {
  shapes: GeometricShape[];
  textureImage?: string | null; // Passed for 2D plane rendering
}

// Procedural Texture Generator
const generateProceduralTexture = (type: string | undefined, color: string): THREE.Texture | null => {
  if (!type || type === 'none') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080'; // Neutral gray base
  ctx.fillRect(0, 0, 512, 512);

  if (type === 'noise' || type === 'pitted') {
    for (let i = 0; i < 50000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const shade = Math.floor(Math.random() * 255);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.1)`;
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (type === 'brushed') {
    for (let i = 0; i < 1000; i++) {
      const x = Math.random() * 512;
      ctx.fillStyle = `rgba(0,0,0,0.1)`;
      ctx.fillRect(x, 0, 1, 512);
      ctx.fillStyle = `rgba(255,255,255,0.1)`;
      ctx.fillRect(x + 2, 0, 1, 512);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

const RenderShape: React.FC<{ shape: GeometricShape; detailLevel: number; userTexture?: string | null }> = ({ shape, detailLevel, userTexture }) => {
  const { type, position, rotation, scale, color, args, material } = shape;
  const meshRef = useRef<THREE.Mesh>(null);
  const [loadedTexture, setLoadedTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (type === 'plane' && userTexture) {
       new THREE.TextureLoader().load(userTexture, (tex) => {
         tex.colorSpace = THREE.SRGBColorSpace;
         setLoadedTexture(tex);
       });
    }
  }, [type, userTexture]);
  
  // Add gentle float animation
  useFrame((state) => {
    if (meshRef.current && type !== 'plane') {
       // Float vertically on sine wave
       meshRef.current.position.y = (position[1] || 0) + Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  const meshProps = {
    position: position as [number, number, number],
    rotation: rotation as [number, number, number],
    scale: scale as [number, number, number],
  };

  const bumpMap = useMemo(() => generateProceduralTexture(material.textureType, color), [material.textureType, color]);

  const materialProps: any = {
    color: color,
    roughness: material.roughness,
    metalness: material.metalness,
    transparent: material.transparent,
    opacity: material.opacity ?? 1,
    bumpMap: bumpMap,
    bumpScale: material.bumpScale || 0.02,
    side: type === 'plane' ? THREE.DoubleSide : THREE.FrontSide
  };

  if (type === 'plane' && loadedTexture) {
      materialProps.map = loadedTexture;
      materialProps.color = '#ffffff'; // Reset color to white so texture shows true
  }

  const multiplier = detailLevel === 0 ? 0.5 : detailLevel === 2 ? 2 : 1;

  // Geometry Mapping with Dynamic Detail
  const getGeometry = () => {
    switch (type) {
      case 'box':
        return <boxGeometry args={args as [number, number, number] | undefined} />;
      case 'sphere':
        return <sphereGeometry args={[args?.[0] || 1, Math.floor(32 * multiplier), Math.floor(16 * multiplier)]} />;
      case 'cylinder':
        // args: radiusTop, radiusBottom, height, radialSegments
        return <cylinderGeometry args={[args?.[0], args?.[1], args?.[2], Math.floor((args?.[3] || 32) * multiplier)]} />;
      case 'cone':
         return <coneGeometry args={[args?.[0], args?.[1], Math.floor((args?.[2] || 32) * multiplier)]} />;
      case 'capsule':
         return <capsuleGeometry args={[args?.[0], args?.[1], Math.floor(4 * multiplier), Math.floor(8 * multiplier)]} />;
      case 'plane':
         return <planeGeometry args={[1, 1]} />; // Scale controls size
      default:
        return null;
    }
  };

  return (
    <mesh ref={meshRef} {...meshProps} castShadow receiveShadow>
      {getGeometry()}
      <meshStandardMaterial {...materialProps} />
    </mesh>
  );
};

export const ThreeScene: React.FC<ThreeSceneProps> = ({ shapes, textureImage }) => {
  const [detailLevel, setDetailLevel] = useState(1); // 0: Low, 1: Med, 2: High
  const sceneRef = useRef<THREE.Group>(null);

  const handleExport = () => {
    if (!sceneRef.current) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      sceneRef.current,
      (gltf) => {
        const output = JSON.stringify(gltf, null, 2);
        const blob = new Blob([output], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'prototype_model.gltf';
        link.click();
      },
      (error) => console.error('An error happened', error),
      {}
    );
  };

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-gray-900 to-black rounded-lg overflow-hidden shadow-2xl shadow-black/50 group">
      <Canvas shadows camera={{ position: [0, 2, 5], fov: 50 }} dpr={[1, 2]}>
        <Stage environment="city" intensity={0.6} adjustCamera={true}>
          <group ref={sceneRef}>
            {shapes.map((shape, index) => (
              <RenderShape 
                 key={`shape-${index}`} 
                 shape={shape} 
                 detailLevel={detailLevel} 
                 userTexture={textureImage}
              />
            ))}
          </group>
        </Stage>
        <Grid 
          renderOrder={-1} 
          position={[0, -0.1, 0]} 
          infiniteGrid 
          cellSize={0.6} 
          sectionSize={3} 
          fadeDistance={30} 
          sectionColor={"#00f0ff"} 
          cellColor={"#1c1c2e"} 
        />
        <OrbitControls makeDefault autoRotate autoRotateSpeed={0.5} />
      </Canvas>

      {/* Overlay Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2 items-end opacity-0 group-hover:opacity-100 transition-opacity duration-300">
         <div className="bg-black/80 backdrop-blur p-2 rounded-lg border border-cyber-700 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs text-cyber-text/70 uppercase font-mono">
                <Sliders className="w-3 h-3" /> Geometry Detail
            </div>
            <div className="flex gap-1">
               <button onClick={() => setDetailLevel(0)} className={`px-2 py-1 text-xs rounded ${detailLevel === 0 ? 'bg-cyber-accent text-black' : 'bg-cyber-800 text-white'}`}>Lo</button>
               <button onClick={() => setDetailLevel(1)} className={`px-2 py-1 text-xs rounded ${detailLevel === 1 ? 'bg-cyber-accent text-black' : 'bg-cyber-800 text-white'}`}>Med</button>
               <button onClick={() => setDetailLevel(2)} className={`px-2 py-1 text-xs rounded ${detailLevel === 2 ? 'bg-cyber-accent text-black' : 'bg-cyber-800 text-white'}`}>Hi</button>
            </div>
         </div>
         
         <button 
           onClick={handleExport}
           className="bg-cyber-secondary hover:bg-white hover:text-black text-white p-2 rounded-lg shadow-lg flex items-center gap-2 text-xs font-bold transition-all"
         >
            <Download className="w-4 h-4" /> Export GLTF
         </button>
      </div>
    </div>
  );
};