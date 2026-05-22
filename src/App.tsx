import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Layers,
  Volume2,
  Cpu,
  BookOpen,
  Play,
  Copy,
  Check,
  Zap,
  RotateCcw,
  ArrowRight,
  Compass,
} from "lucide-react";

import { TextureConfig, SoundConfig, SoundType, TextureType, SkyboxConfig, SkyboxType } from "./types";
import TextureCanvas from "./components/TextureCanvas";
import SkyboxCanvas from "./components/SkyboxCanvas";
import AIPanel from "./components/AIPanel";
import {
  playProceduralSound,
  defaultSoundPresets,
  getGodotAudioCode,
} from "./utils/audioSynth";

export default function App() {
  const [activeSection, setActiveSection] = useState<"textures" | "skybox" | "audio" | "ai" | "guide">("textures");

  // State for active texture configuration
  const [textureConfig, setTextureConfig] = useState<TextureConfig>({
    type: "beach-ball",
    primaryColor: "#f97316", // Orange
    secondaryColor: "#3b82f6", // Blue
    accentColor: "#eab308", // Yellow
    tiling: 2,
    noiseAmount: 30,
    reflectivity: 70,
  });

  // State for active skybox configuration
  const [skyboxConfig, setSkyboxConfig] = useState<SkyboxConfig>({
    type: "classic-clouds",
    topColor: "#0284c7", // light sky blue
    horizonColor: "#bae6fd", // sky mist
    bottomColor: "#0f172a", // deep slate bottom view
    elementCount: 15,
    gridDensity: 2,
  });

  // State for active sound synthesis configuration
  const [activeSoundType, setActiveSoundType] = useState<SoundType>("ball-bounce");
  const [soundConfig, setSoundConfig] = useState<SoundConfig>({
    ...defaultSoundPresets["ball-bounce"],
  });

  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Quick helper to load preset parameters for textures
  const loadTexturePreset = (type: TextureType) => {
    switch (type) {
      case "beach-ball":
        setTextureConfig({
          type,
          primaryColor: "#e11d48", // Rose Red
          secondaryColor: "#eab308", // Yellow
          accentColor: "#2563eb", // Royal Blue
          tiling: 2,
          noiseAmount: 10,
          reflectivity: 85,
        });
        break;
      case "checkerboard":
        setTextureConfig({
          type,
          primaryColor: "#0f172a", // Dark gray
          secondaryColor: "#cbd5e1", // Light Gray
          accentColor: "#f97316",
          tiling: 3,
          noiseAmount: 15,
          reflectivity: 40,
        });
        break;
      case "magma":
        setTextureConfig({
          type,
          primaryColor: "#f97316", // Orange lava
          secondaryColor: "#18181b", // Dark basalt
          accentColor: "#f43f5e", // Hot spot pink/red
          tiling: 2,
          noiseAmount: 60,
          reflectivity: 65,
        });
        break;
      case "ice":
        setTextureConfig({
          type,
          primaryColor: "#38bdf8", // Sky blue ice
          secondaryColor: "#0891b2", // Dark cyan glaze
          accentColor: "#e0f2fe", // Glare highlight
          tiling: 2,
          noiseAmount: 40,
          reflectivity: 90,
        });
        break;
      case "metal":
        setTextureConfig({
          type,
          primaryColor: "#475569", // Slate metal
          secondaryColor: "#0f172a", // Dark plate
          accentColor: "#eab308", // Yellow warning
          tiling: 4,
          noiseAmount: 70,
          reflectivity: 50,
        });
        break;
    }
  };

  const loadSkyboxPreset = (type: SkyboxType) => {
    switch (type) {
      case "classic-clouds":
        setSkyboxConfig({
          type,
          topColor: "#0284c7",
          horizonColor: "#bae6fd",
          bottomColor: "#0f172a",
          elementCount: 15,
          gridDensity: 3,
        });
        break;
      case "cosmic-space":
        setSkyboxConfig({
          type,
          topColor: "#0f051d",
          horizonColor: "#2e1065",
          bottomColor: "#020005",
          elementCount: 25,
          gridDensity: 0,
        });
        break;
      case "sunset-dream":
        setSkyboxConfig({
          type,
          topColor: "#701a75",
          horizonColor: "#f43f5e",
          bottomColor: "#0c0a0f",
          elementCount: 10,
          gridDensity: 4,
        });
        break;
      case "deep-abyss":
        setSkyboxConfig({
          type,
          topColor: "#083344",
          horizonColor: "#155e75",
          bottomColor: "#0c4a6e",
          elementCount: 20,
          gridDensity: 1,
        });
        break;
      case "inferno-lava":
        setSkyboxConfig({
          type,
          topColor: "#1a0505",
          horizonColor: "#7f1d1d",
          bottomColor: "#000000",
          elementCount: 30,
          gridDensity: 0,
        });
        break;
    }
  };

  // Quick helper for sound presets trigger
  const handleSoundPresetSelect = (type: SoundType) => {
    setActiveSoundType(type);
    setSoundConfig({ ...defaultSoundPresets[type] });
  };

  const handlePlaySound = () => {
    playProceduralSound(soundConfig);
  };

  const handleCopyGodotAudioCode = () => {
    const code = getGodotAudioCode(activeSoundType, soundConfig);
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Visual background ambient blobs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-900/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-cyan-900/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
        {/* Header Ribbon */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8 pb-6 border-b border-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 shadow-inner">
              <span className="text-xl font-bold font-mono tracking-tighter text-white animate-spin-slow">◎</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white font-mono">Kula Godot Lab</h1>
                <span className="text-[10px] bg-indigo-505 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded font-mono font-medium">
                  V4.X SDK
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Asset, texture, skybox e audio pronti all'uso per giochi di biglie gravitazionali in Godot Engine.
              </p>
            </div>
          </div>

          {/* Core Navigation Bars */}
          <nav className="flex flex-wrap gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
            <button
              id="tab-textures"
              onClick={() => setActiveSection("textures")}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSection === "textures"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Dipingi Texture</span>
            </button>
            <button
              id="tab-skybox"
              onClick={() => setActiveSection("skybox")}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSection === "skybox"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Atmosfere Skybox</span>
            </button>
            <button
              id="tab-audio"
              onClick={() => setActiveSection("audio")}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSection === "audio"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Sintetizzatore SFX</span>
            </button>
            <button
              id="tab-ai"
              onClick={() => setActiveSection("ai")}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSection === "ai"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>IA Script & Shader</span>
            </button>
            <button
              id="tab-guide"
              onClick={() => setActiveSection("guide")}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSection === "guide"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Guida Meccaniche</span>
            </button>
          </nav>
        </header>

        {/* Content Box */}
        <main className="flex-1 flex flex-col justify-start">
          <AnimatePresence mode="wait">
            {activeSection === "textures" && (
              <motion.div
                key="textures-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Texture Preset bar */}
                <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900/80 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400 mr-2">Presets Grafici Kula's:</span>
                  <button
                    onClick={() => loadTexturePreset("beach-ball")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      textureConfig.type === "beach-ball"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    ⚽ Spherical Beach-Ball
                  </button>
                  <button
                    onClick={() => loadTexturePreset("checkerboard")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      textureConfig.type === "checkerboard"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🏁 Checkerboard Normal
                  </button>
                  <button
                    onClick={() => loadTexturePreset("magma")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      textureConfig.type === "magma"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🔥 Magma/Fire Cube
                  </button>
                  <button
                    onClick={() => loadTexturePreset("ice")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      textureConfig.type === "ice"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    ❄️ Translucent Ice
                  </button>
                  <button
                    onClick={() => loadTexturePreset("metal")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      textureConfig.type === "metal"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    ⚙️ Industry Warn Plate
                  </button>
                </div>

                {/* Sub-component editor canvas 3D wrap */}
                <TextureCanvas config={textureConfig} onChange={(cfg) => setTextureConfig(cfg)} />
              </motion.div>
            )}

            {activeSection === "skybox" && (
              <motion.div
                key="skybox-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Skybox Preset bar */}
                <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900/80 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400 mr-2 font-bold text-cyan-400">Atmosfere Iconiche di Kula World:</span>
                  <button
                    onClick={() => loadSkyboxPreset("classic-clouds")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      skyboxConfig.type === "classic-clouds"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    ☁️ Classic Clouds
                  </button>
                  <button
                    onClick={() => loadSkyboxPreset("cosmic-space")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      skyboxConfig.type === "cosmic-space"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🌌 Cosmic Space
                  </button>
                  <button
                    onClick={() => loadSkyboxPreset("sunset-dream")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      skyboxConfig.type === "sunset-dream"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🌅 Sunset Dream
                  </button>
                  <button
                    onClick={() => loadSkyboxPreset("deep-abyss")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      skyboxConfig.type === "deep-abyss"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🌊 Deep Abyss
                  </button>
                  <button
                    onClick={() => loadSkyboxPreset("inferno-lava")}
                    className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs transition-all ${
                      skyboxConfig.type === "inferno-lava"
                        ? "bg-indigo-600 text-slate-100 font-medium"
                        : "bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    🌋 Inferno Lava
                  </button>
                </div>

                <SkyboxCanvas config={skyboxConfig} onChange={(cfg) => setSkyboxConfig(cfg)} />
              </motion.div>
            )}

            {activeSection === "audio" && (
              <motion.div
                key="audio-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {/* Synthesis Controls (Left) */}
                <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Volume2 className="w-5 h-5 text-indigo-400" />
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                        Modellatore Onde Acustiche
                      </h3>
                    </div>

                    {/* Presets List */}
                    <div className="space-y-1.5 mb-5 select-none">
                      <span className="block text-[10px] font-mono text-slate-500 mb-2">Preset d'onda</span>
                      {(Object.keys(defaultSoundPresets) as SoundType[]).map((type) => (
                        <button
                          key={type}
                          onClick={() => handleSoundPresetSelect(type)}
                          className={`cursor-pointer w-full text-left px-3 py-2 text-xs rounded-xl border flex items-center justify-between transition-all ${
                            activeSoundType === type
                              ? "bg-indigo-600/10 border-indigo-500/80 text-cyan-400"
                              : "bg-slate-950/45 border-slate-900 text-slate-400 hover:border-slate-800"
                          }`}
                        >
                          <span className="capitalize">{type.replace("-", " ")}</span>
                          <span className="text-[10px] bg-slate-950 text-slate-500 px-1.5 py-0.5 rounded font-mono">
                            {defaultSoundPresets[type].rootFreq}Hz
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* Sliders Block */}
                    <div className="space-y-3 pt-3 border-t border-slate-800">
                      <span className="block text-[10px] font-mono text-slate-500 mb-1">Dettagli Sintesi</span>

                      <div>
                        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                          <span>Frequenza Base</span>
                          <span className="text-cyan-400">{soundConfig.rootFreq.toFixed(0)} Hz</span>
                        </div>
                        <input
                          type="range"
                          min="50"
                          max="1200"
                          step="10"
                          value={soundConfig.rootFreq}
                          onChange={(e) => setSoundConfig({ ...soundConfig, rootFreq: parseFloat(e.target.value) })}
                          className="w-full accent-cyan-500 h-1 bg-slate-950 rounded"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                          <span>Durata Inviluppo</span>
                          <span className="text-cyan-400">{soundConfig.duration.toFixed(2)}s</span>
                        </div>
                        <input
                          type="range"
                          min="0.1"
                          max="2.5"
                          step="0.05"
                          value={soundConfig.duration}
                          onChange={(e) => setSoundConfig({ ...soundConfig, duration: parseFloat(e.target.value) })}
                          className="w-full accent-cyan-500 h-1 bg-slate-950 rounded"
                        />
                      </div>

                      {activeSoundType === "ball-rolling" || activeSoundType === "gravity-shift" ? (
                        <div>
                          <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                            <span>Velocità LFO / Sweep</span>
                            <span className="text-cyan-400">{soundConfig.modSpeed} Hz</span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="20"
                            step="1"
                            value={soundConfig.modSpeed}
                            onChange={(e) => setSoundConfig({ ...soundConfig, modSpeed: parseInt(e.target.value) })}
                            className="w-full accent-cyan-500 h-1 bg-slate-950 rounded"
                          />
                        </div>
                      ) : null}

                      <div>
                        <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                          <span>Taglio Filtro (Lowpass)</span>
                          <span className="text-cyan-400">{soundConfig.cutoff} Hz</span>
                        </div>
                        <input
                          type="range"
                          min="100"
                          max="4000"
                          step="50"
                          value={soundConfig.cutoff}
                          onChange={(e) => setSoundConfig({ ...soundConfig, cutoff: parseInt(e.target.value) })}
                          className="w-full accent-cyan-500 h-1 bg-slate-950 rounded"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Play Button */}
                  <button
                    onClick={handlePlaySound}
                    className="cursor-pointer w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-slate-100 font-semibold py-3 px-4 rounded-xl shadow-lg shadow-indigo-500/10 active:scale-98 transition-all text-xs uppercase"
                  >
                    <Play className="w-4 h-4 fill-current text-white" />
                    Ascolta Campione
                  </button>
                </div>

                {/* Exporter (Right) */}
                <div className="lg:col-span-8 border border-slate-800 rounded-2xl bg-slate-950/90 overflow-hidden flex flex-col justify-between">
                  <div className="flex justify-between items-center px-5 py-3 bg-slate-950 border-b border-slate-900">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-100">Crea in Godot 4:</span>
                      <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-mono">
                        Sintetizzatore AudioStream
                      </span>
                    </div>

                    <button
                      onClick={handleCopyGodotAudioCode}
                      className="cursor-pointer flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 px-3 py-1.5 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all font-mono"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-green-400" />
                          <span className="text-green-400">Copiato!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copia Codice Godot</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Scrollable instructions & scripting */}
                  <div className="flex-1 p-5 font-mono text-[11px] text-slate-300 leading-relaxed overflow-auto max-h-[380px]">
                    <pre className="whitespace-pre-wrap select-text">
                      {getGodotAudioCode(activeSoundType, soundConfig)}
                    </pre>
                  </div>

                  {/* Guide bottom tab bar */}
                  <div className="bg-slate-950/40 px-5 py-3 border-t border-slate-900 text-[10px] text-slate-400 leading-relaxed">
                    <strong>Come usarlo:</strong> In Godot 4, imposta il tipo di ruscello sonoro in 
                    <em> AudioStreamGenerator</em> con mix_rate di 44100Hz o 24000Hz, collega questo script al nodo 
                    AudioStreamPlayer3D e invoca il trigger associativo per generare l'audio a costo zero di memoria!
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === "ai" && (
              <motion.div
                key="ai-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <AIPanel />
              </motion.div>
            )}

            {activeSection === "guide" && (
              <motion.div
                key="guide-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {/* Gravity Mechanics Breakdown */}
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Zap className="w-5 h-5" />
                    <h3 className="text-sm font-semibold uppercase tracking-wider">
                      La Gravità di Kula World
                    </h3>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Kula World è un gioco di labirinti 3D sospesi nel vuoto. La particolarità sta nel fatto che
                    la sfera risente della gravità locale a seconda della faccia del blocco su cui cammina. Quando
                    la biglia rotola sopra un bordo curvo di collegamento continuo, l'orientamento di gravità del
                    mondo ruota di <strong>90 gradi</strong> in quella direzione.
                  </p>

                  <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800/60 text-xs text-slate-400 leading-relaxed space-y-2">
                    <p className="font-semibold text-slate-300">Gli step di implementazione in Godot:</p>
                    <ol className="list-decimal list-inside space-y-1.5 font-mono text-[10px]">
                      <li>
                        Definisci un vettore direzionale <code className="text-indigo-400">up_vector</code> di default{" "}
                        <em>(0, 1, 0)</em> sul player.
                      </li>
                      <li>
                        Al contatto con i cambi-faccia (triggerati da collider curvi o rilevatori di bordo), applica
                        una rotazione di slerp della camera rispetto al nuovo asse della faccia.
                      </li>
                      <li>
                        Usa la formula <code className="text-indigo-400">gravity_force = -up_vector * amplitude</code>{" "}
                        anziché affidarti al modulo di fisica di default rigido di Godot.
                      </li>
                    </ol>
                  </div>
                </div>

                {/* GridMap Building Instructions */}
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Layers className="w-5 h-5" />
                    <h3 className="text-sm font-semibold uppercase tracking-wider">
                      Disegnare Livelli con la griglia
                    </h3>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Per ricreare la tipica griglia di blocchi ortogonali del capolavoro PS1, lo strumento nativo
                    migliore in Godot 4 è la <strong>GridMap3D</strong> (equivalente ai TileMap 2D, ma in 3D).
                  </p>

                  <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800/60 text-xs text-slate-400 leading-relaxed space-y-2">
                    <p className="font-semibold text-slate-300">Flusso di Lavoro Consigliato:</p>
                    <ul className="list-disc list-inside space-y-1.5 font-mono text-[10px]">
                      <li>
                        Usa le texture generate nella tab <strong>Dipingi Texture</strong> per creare un catalogo
                        di <strong>Materiali 3D</strong> (StandardMaterial3D).
                      </li>
                      <li>
                        Crea una MeshLibrary contenente i tuoi cubi elementari (Cubo standard, Cubo di magma, Cubo
                        scivoloso con attrito zero).
                      </li>
                      <li>
                        Assegna un oggetto <em>StaticBody3D</em> con relativo <em>BoxCollisionShape3D</em> ai cubi
                        per consentire alle biglie di rimbalzare e rilevare la faglia.
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Footer Credits */}
        <footer className="mt-12 pt-6 border-t border-slate-900 pb-4 text-center">
          <p className="text-[10px] font-mono text-slate-600 leading-relaxed">
            Strumento di sviluppo sperimentale per l'integrazione di shader e sintesi sonora in Godot Engine 4.x.
            <br />
            Creato nel sandbox dell'AI Studio con tecnologia di generazione basata sui modelli Gemini.
          </p>
        </footer>
      </div>
    </div>
  );
}
