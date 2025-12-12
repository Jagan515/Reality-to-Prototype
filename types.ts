export interface GeometricShape {
  id: string;
  type: 'box' | 'sphere' | 'cylinder' | 'cone' | 'capsule' | 'plane';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  args?: number[]; 
  color: string;
  material: {
    roughness: number;
    metalness: number;
    opacity?: number;
    transparent?: boolean;
    textureType?: 'none' | 'noise' | 'brushed' | 'pitted';
    bumpScale?: number;
  };
}

export interface UsageExample {
  title: string;
  description: string;
  code: string;
}

export interface ScannedObjectData {
  name: string;
  description: string;
  is2D: boolean;
  shapes: GeometricShape[];
  threeJsCode: string;
  explanation: string;
  usageExamples: UsageExample[];
}

export enum AppState {
  IDLE,
  CAMERA,
  MASKING,
  ANALYZING,
  RESULT,
  ERROR
}