import React, { useRef, useEffect, useState } from "react";
import { SkyboxConfig, SkyboxType } from "../types";
import { Download, RefreshCw, Layers, Compass, Image, Eye } from "lucide-react";

interface SkyboxCanvasProps {
  config: SkyboxConfig;
  onChange: (newConfig: SkyboxConfig) => void;
}

export default function SkyboxCanvas({ config, onChange }: SkyboxCanvasProps) {
  const panRef = useRef<HTMLCanvasElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [pitch, setPitch] = useState<number>(0);
  const [yaw, setYaw] = useState<number>(0);
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [copiedShader, setCopiedShader] = useState<boolean>(false);

  // Panorama dimensions (w=1024, h=512 for smooth equirectangular layout)
  const drawPanorama = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);

    // Three stop vertical gradient mimicking a deep atmospheric bowl
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0, config.topColor);
    baseGrad.addColorStop(0.5, config.horizonColor);
    baseGrad.addColorStop(1, config.bottomColor);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw procedural layers based on the selected theme
    switch (config.type) {
      case "classic-clouds": {
        // Pixel or round stylish clouds
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        
        // Let's seed generator nodes so they don't fluctuate on redraw
        const skySeed = 42;
        let randomVal = skySeed;
        const pseudoRandom = () => {
          const x = Math.sin(randomVal++) * 10000;
          return x - Math.floor(x);
        };

        for (let i = 0; i < config.elementCount; i++) {
          const cx = pseudoRandom() * w;
          const cy = h * 0.15 + pseudoRandom() * h * 0.35;
          const size = 30 + pseudoRandom() * 45;

          // Draw compound retro puffy clouds
          ctx.beginPath();
          ctx.arc(cx, cy, size, 0, Math.PI * 2);
          ctx.arc(cx - size * 0.6, cy + size * 0.1, size * 0.7, 0, Math.PI * 2);
          ctx.arc(cx + size * 0.6, cy + size * 0.1, size * 0.7, 0, Math.PI * 2);
          ctx.arc(cx - size * 1.1, cy + size * 0.2, size * 0.5, 0, Math.PI * 2);
          ctx.arc(cx + size * 1.1, cy + size * 0.2, size * 0.5, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fill();

          // Subtle shadow on cloud borders
          ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
          ctx.beginPath();
          ctx.arc(cx, cy + 4, size, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        }

        // Draw distant retro mountains silhouettes at the center line
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.55);
        for (let x = 0; x <= w; x += 30) {
          const wave = Math.sin(x * 0.05) * 12 + Math.cos(x * 0.02) * 8;
          ctx.lineTo(x, h * 0.55 + wave);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case "cosmic-space": {
        // Deep stars & nebula clusters
        const seedValue = 137;
        let currentSeed = seedValue;
        const pseudoRand = () => {
          const x = Math.sin(currentSeed++) * 10000;
          return x - Math.floor(x);
        };

        // Nebula atmospheric glows
        for (let g = 0; g < 4; g++) {
          const gx = pseudoRand() * w;
          const gy = pseudoRand() * h;
          const rad = 150 + pseudoRand() * 200;
          const radGrad = ctx.createRadialGradient(gx, gy, 10, gx, gy, rad);
          radGrad.addColorStop(0, "rgba(168, 85, 247, 0.35)"); // purple bloom
          radGrad.addColorStop(0.5, "rgba(6, 182, 212, 0.15)"); // cyan halo
          radGrad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = radGrad;
          ctx.beginPath();
          ctx.arc(gx, gy, rad, 0, Math.PI * 2);
          ctx.fill();
        }

        // Hard white hyper-bright stars
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < config.elementCount * 2.5; i++) {
          const sx = pseudoRand() * w;
          const sy = pseudoRand() * h * 0.85; // don't fill bottom
          const alpha = 0.3 + pseudoRand() * 0.7;
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
          const starSize = pseudoRand() * 2.2 + 0.8;
          ctx.fillRect(sx, sy, starSize, starSize);

          // Draw rare glowing cross stars
          if (pseudoRand() > 0.96) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(sx - 6, sy);
            ctx.lineTo(sx + 6, sy);
            ctx.moveTo(sx, sy - 6);
            ctx.lineTo(sx, sy + 6);
            ctx.stroke();
          }
        }
        break;
      }

      case "sunset-dream": {
        // Retrowave / Synthwave styled sunset sky
        const stripY = h * 0.52;
        const stripHeight = h * 0.48;

        // Giant sun setting in the middle of standard horizon
        const sunX = w / 2;
        const sunY = h * 0.55;
        const sunRadius = 110;

        const sunGrad = ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY);
        sunGrad.addColorStop(0, "#facc15"); // Golden yellow core
        sunGrad.addColorStop(1, "#f43f5e"); // Hot fuchsia horizon
        ctx.fillStyle = sunGrad;

        ctx.beginPath();
        ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
        ctx.fill();

        // Slice lines (Synthwave sunset grid cuts)
        ctx.fillStyle = config.bottomColor;
        for (let y = sunY - sunRadius; y < sunY; y += 14) {
          const pct = (y - (sunY - sunRadius)) / sunRadius;
          const slot = Math.max(1, pct * 9);
          ctx.fillRect(sunX - sunRadius - 10, y, sunRadius * 2 + 20, slot);
        }

        // Draw glowing horizontal perspective lines on the floor bottom
        ctx.strokeStyle = "rgba(244, 63, 94, 0.4)";
        ctx.lineWidth = 1;
        for (let y = stripY; y < h; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        break;
      }

      case "deep-abyss": {
        // Underwater visual sky with bubbles and light shafts
        const bubbleSeed = 88;
        let randomVal = bubbleSeed;
        const prand = () => {
          const x = Math.sin(randomVal++) * 10000;
          return x - Math.floor(x);
        };

        // Light shafts penetrating downward
        ctx.fillStyle = "rgba(224, 242, 254, 0.08)";
        for (let s = 0; s < 6; s++) {
          const sx = prand() * w;
          ctx.beginPath();
          ctx.moveTo(sx - 40, 0);
          ctx.lineTo(sx + 40, 0);
          ctx.lineTo(sx + 150 + prand() * 100, h);
          ctx.lineTo(sx - 50, h);
          ctx.closePath();
          ctx.fill();
        }

        // Translucent floating bubbles
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < config.elementCount * 1.5; i++) {
          const bx = prand() * w;
          const by = prand() * h * 0.95;
          const brad = 6 + prand() * 12;

          ctx.beginPath();
          ctx.arc(bx, by, brad, 0, Math.PI * 2);
          ctx.stroke();

          // Highlight dot inside bubble
          ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
          ctx.beginPath();
          ctx.arc(bx - brad * 0.3, by - brad * 0.3, brad * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case "inferno-lava": {
        // Demonic hell atmosphere with rising magma chunks
        const hellSeed = 666;
        let randomVal = hellSeed;
        const prand = () => {
          const x = Math.sin(randomVal++) * 10000;
          return x - Math.floor(x);
        };

        // Distant silhouettes of fiery mountains
        ctx.fillStyle = "rgba(244, 63, 94, 0.08)";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.55);
        for (let x = 0; x <= w; x += 40) {
          ctx.lineTo(x, h * 0.55 - prand() * h * 0.15);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Rising ash / sparks
        for (let i = 0; i < config.elementCount * 2; i++) {
          const ax = prand() * w;
          const ay = prand() * h * 0.95;
          const asize = 2 + prand() * 6;
          
          // Magma sparks are bright orange/yellow
          ctx.fillStyle = prand() > 0.5 ? "#f97316" : "#f43f5e";
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(prand() * Math.PI);
          ctx.fillRect(-asize / 2, -asize / 2, asize, asize * 1.5);
          ctx.restore();
        }
        break;
      }
    }

    // Always draw Grid Overlay on the horizon/sphere wrapper to give the sense of 3D depth of Kula World
    if (config.gridDensity > 0) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      const divs = config.gridDensity * 4;
      for (let i = 0; i <= divs; i++) {
        const xCoord = (i / divs) * w;
        ctx.beginPath();
        ctx.moveTo(xCoord, 0);
        ctx.lineTo(xCoord, h);
        ctx.stroke();

        const yCoord = (i / divs) * h;
        ctx.beginPath();
        ctx.moveTo(0, yCoord);
        ctx.lineTo(w, yCoord);
        ctx.stroke();
      }
    }
  };

  // Render a panoramic looking direction viewport (creates a true 3D spatial dome simulation)
  const renderInteractive3D = () => {
    const rawCanvas = panRef.current;
    const previewCanvas = previewRef.current;
    if (!rawCanvas || !previewCanvas) return;

    const rawCtx = rawCanvas.getContext("2d");
    const previewCtx = previewCanvas.getContext("2d");
    if (!rawCtx || !previewCtx) return;

    const pw = previewCanvas.width;
    const ph = previewCanvas.height;

    // Redraw flat panoramic panorama image
    drawPanorama(rawCtx, rawCanvas.width, rawCanvas.height);

    // Render interactive dynamic look-around
    const previewData = previewCtx.createImageData(pw, ph);
    const rawData = rawCtx.getImageData(0, 0, rawCanvas.width, rawCanvas.height);
    const rw = rawCanvas.width;
    const rh = rawCanvas.height;

    // Simulated camera viewing parameters: Field of View = 90 degrees
    const fovRad = Math.PI / 2;
    const halfW = pw / 2;
    const halfH = ph / 2;

    for (let y = 0; y < ph; y++) {
      const screenY = (y - halfH) / halfH; // scaled to [-1, 1]
      
      for (let x = 0; x < pw; x++) {
        const screenX = (x - halfW) / halfW; // scaled to [-1, 1]

        // Map screen pixels to 3D ray direction vectors
        // Rotate ray based on camera yaw (horizontal rotation) and pitch (vertical view)
        const rayX = screenX;
        const rayY = screenY;
        const rayZ = 1.0;

        // Apply pitch (around X axis)
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        let rx1 = rayX;
        let ry1 = rayY * cosP - rayZ * sinP;
        let rz1 = rayY * sinP + rayZ * cosP;

        // Apply yaw (around Y axis)
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        let rx2 = rx1 * cosY + rz1 * sinY;
        let ry2 = ry1;
        let rz2 = -rx1 * sinY + rz1 * cosY;

        // Normalize 3D ray to unit sphere coordinates (Spherical Map Mapping)
        const length = Math.sqrt(rx2 * rx2 + ry2 * ry2 + rz2 * rz2);
        const nx = rx2 / length;
        const ny = ry2 / length;
        const nz = rz2 / length;

        // Map back into Flat Equirectangular coordinates (u, v)
        const phi = Math.atan2(nz, nx); // -PI to PI
        const theta = Math.asin(ny); // -PI/2 to PI/2

        let u = (phi + Math.PI) / (2 * Math.PI);
        let v = (theta + Math.PI / 2) / Math.PI;

        // Smooth boundaries wrapping
        u = Math.min(Math.max(u, 0), 0.999);
        v = Math.min(Math.max(v, 0), 0.999);

        const tx = Math.floor(u * rw);
        const ty = Math.floor(v * rh);
        const sourceIdx = (ty * rw + tx) * 4;

        const targetIdx = (y * pw + x) * 4;
        previewData.data[targetIdx] = rawData.data[sourceIdx];
        previewData.data[targetIdx + 1] = rawData.data[sourceIdx + 1];
        previewData.data[targetIdx + 2] = rawData.data[sourceIdx + 2];
        previewData.data[targetIdx + 3] = 255;
      }
    }

    previewCtx.putImageData(previewData, 0, 0);

    // Optional cross-hair to direct user
    previewCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    previewCtx.lineWidth = 1;
    previewCtx.beginPath();
    previewCtx.moveTo(pw / 2 - 8, ph / 2);
    previewCtx.lineTo(pw / 2 + 8, ph / 2);
    previewCtx.moveTo(pw / 2, ph / 2 - 8);
    previewCtx.lineTo(pw / 2, ph / 2 + 8);
    previewCtx.stroke();
  };

  // Continuous loop trigger matching rotation sequence
  useEffect(() => {
    let frameId: number;

    const tick = () => {
      if (isRotating) {
        setYaw((prev) => (prev + 0.005) % (Math.PI * 2));
      }
    };

    frameId = requestAnimationFrame(tick);
    renderInteractive3D();

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [yaw, pitch, isRotating, config]);

  // Triggers downloading the flat equirectangular sky map
  const handleDownloadMap = () => {
    const rawCanvas = panRef.current;
    if (!rawCanvas) return;
    const link = document.createElement("a");
    link.download = `kula_skybox_${config.type}.png`;
    link.href = rawCanvas.toDataURL("image/png");
    link.click();
  };

  const godotSkyboxRecipe = `# --- GODOT 4 EQUIRECTANGULAR SKYBOX SETUP ---
# 1. Scarica la mappa della texture panoramica (PNG) usando il pulsante qui sotto.
# 2. Nel tuo albero di scena Godot, crea un nodo WorldEnvironment.
# 3. Nelle proprietà del nodo, crea un nuovo Environment.
# 4. Imposta 'Background > Mode' = "Sky".
# 5. Nel campo Sky, crea un nuovo Sky, e imposta il suo 'Sky Material' come 'PanoramaSkyMaterial'.
# 6. Trascina la texture PNG appena scaricata dentro la proprietà 'Panorama' del PanoramaSkyMaterial.
#
# --- CODICE GDSCRIPT PER RUOTARE IL CIELO CON LA GRAVITÀ ---
# Ruotare la Skybox simula l'interazione psichedelica delle gravità di Kula World!

extends WorldEnvironment

@export var rotation_speed: float = 0.5
var target_rotation: Basis = Basis.IDENTITY

func _process(delta):
\t# Ruota gradualmente il background 3D in coordinazione della gravità reale
\t# Questo script allinea l'asse cardinale del panorama all'orientamento del livello
\tvar current_sky_rotation = environment.sky_rotation
\tvar spherical_step = current_sky_rotation.slerp(Vector3(0, target_rotation.get_euler().y, 0), rotation_speed * delta)
\tenvironment.sky_rotation = spherical_step`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-900/60 backdrop-blur border border-slate-800 p-6 rounded-2xl shadow-xl">
      {/* Dynamic viewing portal */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-950/60 rounded-xl border border-slate-800/80">
        <div className="flex items-center justify-between w-full mb-3 px-1">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <Compass className="w-4 h-4" />
            <span>PORTALE SFERICO 360°</span>
          </div>
          <button
            onClick={() => setIsRotating(!isRotating)}
            className="cursor-pointer px-2 py-0.5 rounded text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono transition-all"
          >
            {isRotating ? "Sospendi Orbita" : "Abilita Orbita"}
          </button>
        </div>

        {/* 360 preview window */}
        <div className="relative w-64 h-64 bg-slate-950 rounded-2xl overflow-hidden border border-slate-800/60 shadow-xl group cursor-move">
          <canvas
            ref={previewRef}
            width={256}
            height={256}
            className="w-full h-full object-cover"
            onMouseDown={(e) => {
              const startX = e.clientX;
              const startY = e.clientY;
              const startYaw = yaw;
              const startPitch = pitch;

              const onMouseMove = (moveEv: MouseEvent) => {
                const dx = moveEv.clientX - startX;
                const dy = moveEv.clientY - startY;
                setYaw(startYaw - dx * 0.01);
                setPitch(Math.min(Math.max(startPitch + dy * 0.01, -Math.PI / 2.5), Math.PI / 2.5));
              };

              const onMouseUp = () => {
                window.removeEventListener("mousemove", onMouseMove);
                window.removeEventListener("mouseup", onMouseUp);
              };

              window.addEventListener("mousemove", onMouseMove);
              window.addEventListener("mouseup", onMouseUp);
            }}
          />
          <div className="absolute bottom-2 left-2 pointer-events-none bg-slate-950/90 border border-slate-800 px-2 py-1 rounded text-[9px] font-mono text-slate-400 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye className="w-3 h-3 text-cyan-400" />
            <span>Trascina per orientare lo sguardo</span>
          </div>
        </div>

        {/* Flat panorama strip bar layout */}
        <div className="w-full mt-4 space-y-1.5">
          <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-widest text-left">PROIEZIONE PANORAMICA PIANA</span>
          <div className="w-full h-12 bg-slate-950 rounded-lg overflow-hidden border border-slate-800/60">
            <canvas ref={panRef} width={512} height={256} className="w-full h-full object-stretch" />
          </div>
        </div>
      </div>

      {/* Control sliders and options */}
      <div className="lg:col-span-7 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Image className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
              Parametri Atmosfera Skybox
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Cielo Superiore</label>
              <div className="flex gap-1.5 items-center bg-slate-950 p-1.5 rounded-lg border border-slate-850">
                <input
                  type="color"
                  value={config.topColor}
                  onChange={(e) => onChange({ ...config, topColor: e.target.value })}
                  className="w-6 h-6 p-0 bg-transparent border-0 cursor-pointer rounded-md overflow-hidden"
                />
                <span className="text-[10px] font-mono select-all uppercase">{config.topColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Colori Orizzonte</label>
              <div className="flex gap-1.5 items-center bg-slate-950 p-1.5 rounded-lg border border-slate-850">
                <input
                  type="color"
                  value={config.horizonColor}
                  onChange={(e) => onChange({ ...config, horizonColor: e.target.value })}
                  className="w-6 h-6 p-0 bg-transparent border-0 cursor-pointer rounded-md overflow-hidden"
                />
                <span className="text-[10px] font-mono select-all uppercase">{config.horizonColor}</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1">Abisso Inferiore</label>
              <div className="flex gap-1.5 items-center bg-slate-950 p-1.5 rounded-lg border border-slate-850">
                <input
                  type="color"
                  value={config.bottomColor}
                  onChange={(e) => onChange({ ...config, bottomColor: e.target.value })}
                  className="w-6 h-6 p-0 bg-transparent border-0 cursor-pointer rounded-md overflow-hidden"
                />
                <span className="text-[10px] font-mono select-all uppercase">{config.bottomColor}</span>
              </div>
            </div>
          </div>

          {/* Config elements sliders */}
          <div className="space-y-3 pt-2">
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Concentrazione Elementi (Nuvole / Stelle / Bolle)</span>
                <span className="text-cyan-400 font-bold">{config.elementCount} elementi</span>
              </div>
              <input
                type="range"
                min="5"
                max="50"
                step="5"
                value={config.elementCount}
                onChange={(e) => onChange({ ...config, elementCount: parseInt(e.target.value) })}
                className="w-full accent-cyan-500 h-1 bg-slate-850 rounded"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Griglia Prospettica (Sfondo Wireframe)</span>
                <span className="text-cyan-400 font-bold">
                  {config.gridDensity === 0 ? "Disattivata" : `${config.gridDensity}x${config.gridDensity}`}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="1"
                value={config.gridDensity}
                onChange={(e) => onChange({ ...config, gridDensity: parseInt(e.target.value) })}
                className="w-full accent-cyan-500 h-1 bg-slate-850 rounded"
              />
            </div>
          </div>

          {/* Godot 4 setup info */}
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-850 text-[10px] text-slate-400 font-mono space-y-1.5 max-h-36 overflow-auto">
            <span className="block font-bold text-slate-200 uppercase">Ricetta Integrazione Godot</span>
            <pre className="whitespace-pre-wrap leading-relaxed select-text">{godotSkyboxRecipe}</pre>
          </div>
        </div>

        {/* Buttons layout */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800/65 mt-4">
          <button
            onClick={handleDownloadMap}
            className="cursor-pointer flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 active:scale-98 text-slate-100 font-medium py-2.5 px-4 rounded-xl shadow-lg transition-all text-xs uppercase"
          >
            <Download className="w-4 h-4" />
            Scarica Mappa Panorama (PNG)
          </button>
          
          <button
            onClick={() => {
              navigator.clipboard.writeText(godotSkyboxRecipe);
              setCopiedShader(true);
              setTimeout(() => setCopiedShader(false), 2000);
            }}
            className="cursor-pointer flex items-center justify-center gap-2 border border-slate-800 hover:border-slate-700 bg-slate-950/80 hover:bg-slate-900 text-slate-300 font-medium py-2.5 px-4 rounded-xl transition-all text-xs"
          >
            {copiedShader ? "Copiato!" : "Copia Ricetta WorldEnvironment"}
          </button>
        </div>
      </div>
    </div>
  );
}
