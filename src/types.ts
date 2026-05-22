export type TextureType = "beach-ball" | "checkerboard" | "magma" | "ice" | "metal";

export interface TextureConfig {
  type: TextureType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tiling: number; // 1 to 10
  noiseAmount: number; // 0 to 100
  reflectivity: number; // 0 to 100
  customDetails?: string;
}

export type SoundType = "ball-rolling" | "ball-bounce" | "key-collect" | "gravity-shift" | "level-complete" | "spike-hit";

export interface SoundConfig {
  type: SoundType;
  rootFreq: number; // Hz
  duration: number; // seconds
  modSpeed: number; // Hz
  cutoff: number; // Hz
  resonance: number; // Q
}

export type SkyboxType = "classic-clouds" | "cosmic-space" | "sunset-dream" | "deep-abyss" | "inferno-lava";

export interface SkyboxConfig {
  type: SkyboxType;
  topColor: string;
  bottomColor: string;
  horizonColor: string;
  elementCount: number;
  gridDensity: number;
}

export interface AIPromptRequest {
  type: string;
  category: "script" | "shader" | "audio";
  details: string;
}
