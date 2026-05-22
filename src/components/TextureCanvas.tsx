import React, { useRef, useEffect, useState } from "react";
import { TextureConfig, TextureType } from "../types";
import { Download, RefreshCw, Layers, Sparkles } from "lucide-react";

interface TextureCanvasProps {
  config: TextureConfig;
  onChange: (newConfig: TextureConfig) => void;
}

export default function TextureCanvas({ config, onChange }: TextureCanvasProps) {
  const textureRef = useRef<HTMLCanvasElement | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [rotation, setRotation] = useState<number>(0);
  const [isRotating, setIsRotating] = useState<boolean>(true);

  // Generate the actual flat texture map (512x512 pixel scale)
  const drawFlatTexture = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h);

    switch (config.type) {
      case "beach-ball": {
        // Beach Ball slice patterns (longitudinal stripes)
        // We divide the 512px plane into 8 vertical vertical stripes
        const numStripes = 8;
        const stripeWidth = w / numStripes;
        const colors = [
          config.primaryColor,
          "#ffffff",
          config.secondaryColor,
          "#ffffff",
          config.accentColor,
          "#ffffff",
          config.primaryColor,
          "#ffffff",
        ];

        for (let i = 0; i < numStripes; i++) {
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(i * stripeWidth, 0, stripeWidth, h);

          // Dark divider lines
          ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
          ctx.fillRect((i + 1) * stripeWidth - 2, 0, 4, h);
        }

        // Add a subtle horizontal center grip or seam
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.fillRect(0, h / 2 - 10, w, 20);
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.fillRect(0, h / 2 - 2, w, 4);
        break;
      }

      case "checkerboard": {
        // Standard tiled modular flooring
        const divisions = config.tiling * 2;
        const sizeX = w / divisions;
        const sizeY = h / divisions;

        for (let y = 0; y < divisions; y++) {
          for (let x = 0; x < divisions; x++) {
            const isAlt = (x + y) % 2 === 0;
            ctx.fillStyle = isAlt ? config.primaryColor : config.secondaryColor;
            ctx.fillRect(x * sizeX, y * sizeY, sizeX, sizeY);

            // Grid lines
            ctx.strokeStyle = "rgba(0, 0, 0, 0.15)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x * sizeX, y * sizeY, sizeX, sizeY);
          }
        }
        break;
      }

      case "magma": {
        // Procedural lava rock texture
        // Gradient base of lava
        const gradient = ctx.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, config.primaryColor); // Core lava orange-red
        gradient.addColorStop(0.5, config.accentColor); // Burning yellow
        gradient.addColorStop(1, config.primaryColor);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);

        // Craggy basalt rock platelets
        ctx.fillStyle = config.secondaryColor; // Charcoal black
        ctx.strokeStyle = config.primaryColor;
        ctx.lineWidth = 3;

        // Draw cracked rocks using Voronoi-like polygon points
        const cols = 5;
        const rows = 5;
        const cellW = w / cols;
        const cellH = h / rows;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            // Random offset node points to simulate rocky cracks
            const px = c * cellW;
            const py = r * cellH;

            ctx.beginPath();
            ctx.moveTo(px + 4, py + 4);
            ctx.lineTo(px + cellW - 6, py + 8);
            ctx.lineTo(px + cellW - 4, py + cellH - 6);
            ctx.lineTo(px + 8, py + cellH - 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        // Add a bit of fine noise/grit
        ctx.fillStyle = "rgba(0,0,0,0.1)";
        for (let i = 0; i < config.noiseAmount * 15; i++) {
          const rx = Math.random() * w;
          const ry = Math.random() * h;
          const size = Math.random() * 4 + 1;
          ctx.fillRect(rx, ry, size, size);
        }
        break;
      }

      case "ice": {
        // Translucent ice shards
        const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
        baseGrad.addColorStop(0, config.primaryColor); // Cold light blue
        baseGrad.addColorStop(1, config.secondaryColor); // Darker cyan frost
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, w, h);

        // Draw crystal fracture lines
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2;
        const fractures = [
          [0, h * 0.2, w, h * 0.8],
          [w * 0.3, 0, w * 0.7, h],
          [0, h * 0.7, w * 0.4, 0],
          [w * 0.5, h, w, h * 0.1],
        ];
        fractures.forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          // Add a middle bend for organic glass look
          const mx = (x1 + x2) / 2 + (Math.random() * 20 - 10);
          const my = (y1 + y2) / 2 + (Math.random() * 20 - 10);
          ctx.lineTo(mx, my);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        });

        // Frost crystals / speckles
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
        for (let i = 0; i < config.noiseAmount * 10; i++) {
          const rx = Math.random() * w;
          const ry = Math.random() * h;
          const size = Math.random() * 6 + 2;
          ctx.beginPath();
          ctx.arc(rx, ry, size / 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Frost borders
        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
        ctx.lineWidth = 12;
        ctx.strokeRect(0, 0, w, h);
        break;
      }

      case "metal": {
        // Metallic tech plates
        ctx.fillStyle = config.primaryColor; // Silver Gray
        ctx.fillRect(0, 0, w, h);

        // Panel segments with shadows
        ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, w - 8, h - 8);

        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, w - 16, h - 16);

        // Warning retro stripes inside block if accent color is visible
        if (config.accentColor) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(w * 0.2, h * 0.2, w * 0.6, h * 0.6);
          ctx.clip();
          
          ctx.fillStyle = config.accentColor; // Yellow
          ctx.fillRect(0, 0, w, h);

          // Diagonal dark stripes (black hazard line)
          ctx.fillStyle = config.secondaryColor; // Charcoal
          const stripeWidth = 30;
          for (let i = -w; i < w * 2; i += stripeWidth * 2) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + stripeWidth, 0);
            ctx.lineTo(i + stripeWidth - h, h);
            ctx.lineTo(i - h, h);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Rust or steel corrosion noise
        ctx.fillStyle = "rgba(60, 45, 30, 0.15)"; // Brown spots
        for (let i = 0; i < config.noiseAmount * 12; i++) {
          const rx = Math.random() * w;
          const ry = Math.random() * h;
          const size = Math.random() * 8 + 2;
          ctx.fillRect(rx, ry, size, size);
        }

        // Bolt rivets in the corners
        const cornerOffset = 24;
        const corners = [
          [cornerOffset, cornerOffset],
          [w - cornerOffset, cornerOffset],
          [cornerOffset, h - cornerOffset],
          [w - cornerOffset, h - cornerOffset],
        ];

        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        corners.forEach(([cx, cy]) => {
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
          ctx.beginPath();
          ctx.arc(cx - 3, cy - 3, 4, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        });
        break;
      }
    }
  };

  // Build the 3D rotating preview canvas using math wrapping
  // This creates a highly immersive visual effect
  const render3DPreview = () => {
    const rawCanvas = textureRef.current;
    const previewCanvas = previewRef.current;
    if (!rawCanvas || !previewCanvas) return;

    const rawCtx = rawCanvas.getContext("2d");
    const previewCtx = previewCanvas.getContext("2d");
    if (!rawCtx || !previewCtx) return;

    const pw = previewCanvas.width;
    const ph = previewCanvas.height;

    // Clear preview
    previewCtx.clearRect(0, 0, pw, ph);

    // Render texture into storage canvas first
    drawFlatTexture(rawCtx, rawCanvas.width, rawCanvas.height);

    const radius = pw / 2 - 10;
    const centerX = pw / 2;
    const centerY = ph / 2;

    const imgData = rawCtx.getImageData(0, 0, rawCanvas.width, rawCanvas.height);
    const tw = imgData.width;
    const th = imgData.height;

    // Let's draw a beautiful 3D shape using a sphere raytracer/mapper!
    if (config.type === "beach-ball") {
      // SPHERE MAPPER
      const targetData = previewCtx.createImageData(pw, ph);

      for (let y = 0; y < ph; y++) {
        // Relative Y coordinate from center
        const dy = y - centerY;
        if (Math.abs(dy) > radius) continue;

        // X span at this level of the circle
        const xSpan = Math.sqrt(radius * radius - dy * dy);

        for (let x = Math.floor(centerX - xSpan); x <= Math.floor(centerX + xSpan); x++) {
          const dx = x - centerX;

          // Spherical normalization
          const nx = dx / radius;
          const ny = dy / radius;
          const nz = Math.sqrt(1.0 - nx * nx - ny * ny);

          // Rotate around the Y axis
          const cosR = Math.cos(rotation);
          const sinR = Math.sin(rotation);

          // Original 3D point on unit sphere
          const rx = nx * cosR - nz * sinR;
          const rz = nx * sinR + nz * cosR;
          const ry = ny;

          // Map unit sphere point to spherical coordinates (longitude/latitude)
          // u -> longitude (0 to 1), v -> latitude (0 to 1)
          const phi = Math.atan2(rz, rx); // -PI to PI
          const theta = Math.asin(ry); // -PI/2 to PI/2

          let u = (phi + Math.PI) / (2 * Math.PI);
          let v = (theta + Math.PI / 2) / Math.PI;

          // Ensure boundaries are fine
          u = Math.min(Math.max(u, 0), 0.999);
          v = Math.min(Math.max(v, 0), 0.999);

          // Read color from texture coordinates
          const tx = Math.floor(u * tw);
          const ty = Math.floor(v * th);
          const tIdx = (ty * tw + tx) * 4;

          // Lambertian diffuse lighting + specular point
          // Light source comes from top-left front: L = (-0.5, -0.5, 0.707)
          const lx = -0.5;
          const ly = -0.5;
          const lz = 0.707;
          let diffuse = nx * lx + ny * ly + nz * lz;
          diffuse = Math.max(diffuse, 0.15) * 0.85 + 0.15; // wrap lighting

          // Specular reflection (Phong approximation)
          // R = 2 * N * (N . L) - L, Shiny spot
          const dotNL = nx * lx + ny * ly + nz * lz;
          const rx_light = 2 * nx * dotNL - lx;
          const ry_light = 2 * ny * dotNL - ly;
          const rz_light = 2 * nz * dotNL - lz;
          // Viewer vector is towards +Z: V = (0, 0, 1)
          const specCos = Math.max(rz_light, 0);
          const specular = Math.pow(specCos, 24) * (config.reflectivity / 100);

          const r = Math.min(Math.floor(imgData.data[tIdx] * diffuse + specular * 255), 255);
          const g = Math.min(Math.floor(imgData.data[tIdx + 1] * diffuse + specular * 255), 255);
          const b = Math.min(Math.floor(imgData.data[tIdx + 2] * diffuse + specular * 255), 255);

          const targetIdx = (y * pw + x) * 4;
          targetData.data[targetIdx] = r;
          targetData.data[targetIdx + 1] = g;
          targetData.data[targetIdx + 2] = b;
          targetData.data[targetIdx + 3] = 255;
        }
      }
      previewCtx.putImageData(targetData, 0, 0);

      // Add a nice outer drop shadow rings / borders
      previewCtx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      previewCtx.lineWidth = 2;
      previewCtx.beginPath();
      previewCtx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      previewCtx.stroke();
    } else {
      // BLOCK CUBE MAPPER (Isometric Orthographic Cube Projection)
      // To simulate gravity-shifting blocks of Kula World elegantly:
      // We render an isometric shaded 3D cube.
      const size = radius * 0.7; // size factor

      // Cube Face vertices projection
      // Center of cube: CX, CY
      const cx = centerX;
      const cy = centerY + 10;

      // Vertical rotation of the cube preview based on rotation angle
      const cosA = Math.cos(rotation * 0.4);
      const sinA = Math.sin(rotation * 0.4);

      // Define standard isometric axis vectors (projected to 2D)
      // Vector 1 (right): X-axis, V2 (down-left): Z-axis, V3 (down): Y-axis
      const vx_x = size * Math.cos(rotation);
      const vx_y = size * Math.sin(rotation) * 0.5;

      const vz_x = size * Math.cos(rotation + Math.PI / 2);
      const vz_y = size * Math.sin(rotation + Math.PI / 2) * 0.5;

      const vy_x = 0;
      const vy_y = size * 0.9;

      // Draw Top Face (uses primary texture)
      // Face shape: CX,CY -> CX+VX,CY+VX -> CX+VX+VZ,CY+VX+VZ -> CX+VZ,CY+VZ
      previewCtx.save();
      
      // We will fill with a clean pattern or shaded layout of the generated texture
      const pathTop = new Path2D();
      pathTop.moveTo(cx, cy - vy_y);
      pathTop.lineTo(cx + vx_x, cy - vy_y + vx_y);
      pathTop.lineTo(cx + vx_x + vz_x, cy - vy_y + vx_y + vz_y);
      pathTop.lineTo(cx + vz_x, cy - vy_y + vz_y);
      pathTop.closePath();
      
      // Top face clipping to draw seamless tiling pattern
      previewCtx.fillStyle = "rgba(255,255,255,0.05)";
      previewCtx.fill(pathTop);

      // Create a clipping zone for top texture mapping simulation
      previewCtx.save();
      previewCtx.clip(pathTop);
      // Top face lighting (bright, light from top)
      previewCtx.drawImage(rawCanvas, cx - size, cy - vy_y - size*0.5, size*2, size);
      previewCtx.fillStyle = "rgba(255, 255, 255, 0.15)"; // Highlight top
      previewCtx.fill(pathTop);
      previewCtx.restore();

      // Flat borders Top
      previewCtx.strokeStyle = "rgba(0,0,0,0.3)";
      previewCtx.lineWidth = 2;
      previewCtx.stroke(pathTop);

      // Left Face
      const pathLeft = new Path2D();
      pathLeft.moveTo(cx, cy - vy_y);
      pathLeft.lineTo(cx, cy);
      pathLeft.lineTo(cx + vz_x, cy + vz_y);
      pathLeft.lineTo(cx + vz_x, cy - vy_y + vz_y);
      pathLeft.closePath();

      previewCtx.save();
      previewCtx.clip(pathLeft);
      previewCtx.drawImage(rawCanvas, cx - size, cy - vy_y, size*2, size*1.5);
      previewCtx.fillStyle = "rgba(0, 0, 0, 0.25)"; // Left side is darker (shaded)
      previewCtx.fill(pathLeft);
      previewCtx.restore();
      previewCtx.stroke(pathLeft);

      // Right Face
      const pathRight = new Path2D();
      pathRight.moveTo(cx, cy - vy_y + vx_y + vz_x); // bottom right seam
      pathRight.moveTo(cx, cy);
      pathRight.lineTo(cx + vx_x, cy + vx_y);
      pathRight.lineTo(cx + vx_x, cy - vy_y + vx_y);
      pathRight.lineTo(cx, cy - vy_y);
      pathRight.closePath();

      // Complete correct right face
      const realRight = new Path2D();
      realRight.moveTo(cx, cy);
      realRight.lineTo(cx + vx_x, cy + vx_y);
      realRight.lineTo(cx + vx_x, cy - vy_y + vx_y);
      realRight.lineTo(cx, cy - vy_y);
      realRight.closePath();

      previewCtx.save();
      previewCtx.clip(realRight);
      previewCtx.drawImage(rawCanvas, cx, cy - vy_y, size*2, size*1.5);
      previewCtx.fillStyle = "rgba(0, 0, 0, 0.1)"; // Right side is medium shaded
      previewCtx.fill(realRight);
      previewCtx.restore();
      previewCtx.stroke(realRight);

      // Simple wire highlights for high-fidelity look
      previewCtx.restore();
    }
  };

  // Continuous animation cycle
  useEffect(() => {
    let animationFrameId: number;

    const tick = () => {
      if (isRotating) {
        setRotation((prev) => (prev + 0.015) % (Math.PI * 2));
      }
    };

    animationFrameId = requestAnimationFrame(tick);
    render3DPreview();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [rotation, isRotating, config]);

  // Handle manual download of flat texture sheet
  const handleDownload = () => {
    const rawCanvas = textureRef.current;
    if (!rawCanvas) return;

    // Trigger image attachment download
    const dataUrl = rawCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `kula_texture_${config.type}.png`;
    link.href = dataUrl;
    link.click();
  };

  const colors = [
    { name: "Beach Orange", hex: "#f97316" },
    { name: "Neon Yellow", hex: "#eab308" },
    { name: "Retro Turquoise", hex: "#06b6d4" },
    { name: "Lava Core Red", hex: "#ef4444" },
    { name: "Space Cobalt", hex: "#3b82f6" },
    { name: "Ice Cyan", hex: "#a5f3fc" },
    { name: "Charcoal Basalt", hex: "#1e293b" },
    { name: "Acid Green", hex: "#22c55e" },
    { name: "Metallic Slate", hex: "#64748b" },
    { name: "Steel Silver", hex: "#94a3b8" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-900/60 backdrop-blur border border-slate-800 p-6 rounded-2xl shadow-xl">
      {/* 3D Viewport Column */}
      <div className="md:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-950/60 rounded-xl border border-slate-800/80">
        <div className="flex items-center justify-between w-full mb-3 px-2">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>GODOT 3D PREVIEW MAP</span>
          </div>
          <button
            onClick={() => setIsRotating(!isRotating)}
            className={`cursor-pointer px-2.5 py-1 rounded text-[10px] font-mono transition-all ${
              isRotating
                ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                : "bg-slate-800 text-slate-400 border border-slate-700"
            }`}
          >
            {isRotating ? "Rotazione Attiva" : "Pausa Rotazione"}
          </button>
        </div>

        {/* 3D Canvas Box */}
        <div className="relative w-64 h-64 bg-slate-950 rounded-full flex items-center justify-center overflow-hidden border border-slate-800/60 shadow-inner">
          <div className="absolute inset-0 bg-radial from-transparent to-slate-950/90 pointer-events-none z-10" />
          <canvas
            ref={previewRef}
            width={260}
            height={260}
            className="w-64 h-64 z-0 relative cursor-grab active:cursor-grabbing"
          />
        </div>

        <p className="text-[11px] font-mono text-slate-500 mt-4 text-center leading-relaxed">
          {config.type === "beach-ball"
            ? "Mappatura sferica della biglia con luce speculare radiale."
            : "Assonometria isometrica del blocco griglia con ombreggiatura."}
        </p>
      </div>

      {/* Control Tools Column */}
      <div className="md:col-span-7 flex flex-col justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider">
              Parametri Textures Procedurali
            </h3>
          </div>

          <div className="space-y-4">
            {/* Color Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Colore Primario</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.primaryColor}
                    onChange={(e) => onChange({ ...config, primaryColor: e.target.value })}
                    className="w-9 h-9 p-0 bg-transparent border-0 cursor-pointer rounded-lg overflow-hidden"
                  />
                  <input
                    type="text"
                    value={config.primaryColor.toUpperCase()}
                    onChange={(e) => onChange({ ...config, primaryColor: e.target.value })}
                    className="flex-1 bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs rounded-lg px-2.5 py-1.5 focus:border-cyan-500/50 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Colore Secondario</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.secondaryColor}
                    onChange={(e) => onChange({ ...config, secondaryColor: e.target.value })}
                    className="w-9 h-9 p-0 bg-transparent border-0 cursor-pointer rounded-lg overflow-hidden"
                  />
                  <input
                    type="text"
                    value={config.secondaryColor.toUpperCase()}
                    onChange={(e) => onChange({ ...config, secondaryColor: e.target.value })}
                    className="flex-1 bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs rounded-lg px-2.5 py-1.5 focus:border-cyan-500/50 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Custom Preset Palette Shortcuts */}
            <div>
              <span className="block text-[10px] font-mono text-slate-500 mb-1.5">Campioni Rapidi</span>
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => onChange({ ...config, primaryColor: c.hex })}
                    className="cursor-pointer w-6 h-6 rounded-full border border-slate-950 hover:scale-110 active:scale-95 transition-all text-[0px]"
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Accent Color for specific decals */}
            {(config.type === "beach-ball" || config.type === "magma" || config.type === "metal") && (
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5">Colore di Accento / Decal</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={config.accentColor}
                    onChange={(e) => onChange({ ...config, accentColor: e.target.value })}
                    className="w-7 h-7 p-0 bg-transparent border-0 cursor-pointer rounded-lg overflow-hidden"
                  />
                  <input
                    type="text"
                    value={config.accentColor.toUpperCase()}
                    onChange={(e) => onChange({ ...config, accentColor: e.target.value })}
                    className="w-32 bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs rounded-lg px-2 py-1 focus:border-cyan-500/50 outline-none"
                  />
                </div>
              </div>
            )}

            {/* Sliders */}
            <div className="space-y-3 pt-2">
              {config.type === "checkerboard" && (
                <div>
                  <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                    <span>Ripetizione Tiling</span>
                    <span className="text-cyan-400">{config.tiling * 2}x{config.tiling * 2}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="6"
                    step="1"
                    value={config.tiling}
                    onChange={(e) => onChange({ ...config, tiling: parseInt(e.target.value) })}
                    className="w-full accent-cyan-500 h-1 bg-slate-850 rounded"
                  />
                </div>
              )}

              {(config.type === "magma" || config.type === "ice" || config.type === "metal") && (
                <div>
                  <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                    <span>Dettaglio Rumore / Erosione</span>
                    <span className="text-cyan-400">{config.noiseAmount}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="95"
                    step="5"
                    value={config.noiseAmount}
                    onChange={(e) => onChange({ ...config, noiseAmount: parseInt(e.target.value) })}
                    className="w-full accent-cyan-500 h-1 bg-slate-850 rounded"
                  />
                </div>
              )}

              {config.type === "beach-ball" && (
                <div>
                  <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                    <span>Lucentezza Sfera</span>
                    <span className="text-cyan-400">{config.reflectivity}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={config.reflectivity}
                    onChange={(e) => onChange({ ...config, reflectivity: parseInt(e.target.value) })}
                    className="w-full accent-cyan-500 h-1 bg-slate-850 rounded"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Button Segment */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-800/60">
          <button
            onClick={handleDownload}
            className="cursor-pointer flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 active:scale-98 text-slate-100 font-medium py-2.5 px-4 rounded-xl shadow-lg transition-all text-sm"
          >
            <Download className="w-4 h-4" />
            Scarica Mappa Texture (512x512)
          </button>
          
          <div className="text-[10px] font-mono text-slate-500 p-2 sm:max-w-[40%] text-center sm:text-left leading-tight bg-slate-950/40 rounded-lg">
            Importa il file PNG in Godot, crea un <strong>StandardMaterial3D</strong> e assegnalo ad Albedo Texture.
          </div>
        </div>
      </div>

      {/* Hidden Storage Canvas for export generation */}
      <canvas ref={textureRef} width={512} height={512} className="hidden" />
    </div>
  );
}
