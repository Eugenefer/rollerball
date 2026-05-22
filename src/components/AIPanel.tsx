import React, { useState } from "react";
import { Cpu, Copy, Check, Sparkles, Code, Play, AlertCircle } from "lucide-react";

export default function AIPanel() {
  const [activeTab, setActiveTab] = useState<"script" | "shader" | "sound">("script");
  const [selectedPreset, setSelectedPreset] = useState<string>("ball-controller");
  const [userPrompt, setUserPrompt] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [outputCode, setOutputCode] = useState<string>(`# Benvenuto nel generatore di codice di Kula Godot Lab!
# Seleziona una delle categorie qui sopra, personalizza le istruzioni e clicca su "Genera Asset con IA".`);
  const [copied, setCopied] = useState<boolean>(false);

  // Script presets
  const scriptPresets = [
    { id: "ball-controller", label: "Controller Biglia (Fisica e Movimento)", desc: "Spostamento su griglia 3D, rotazione fittizia e aggancio gravità." },
    { id: "camera-controller", label: "Inseguimento Camera 3D (Slerp 90°)", desc: "Insegue la sfera ruotando fluidamente alle spalle di 90 gradi." },
    { id: "crumbling-block", label: "Cella Instabile Crollante", desc: "Un blocco che trema e crolla poco dopo essere stato calpestato." },
  ];

  // Shader presets
  const shaderPresets = [
    { id: "beach-ball", label: "Shader Biglia da Spiaggia", desc: "Shader spaziale procedurale che disegna le strisce colorate senza texture." },
    { id: "magma", label: "Shader Magma Fluido", desc: "Effetto lava pulsante con rumore scorrevole per blocchi di fuoco." },
    { id: "ice", label: "Shader Ghiaccio Riflettente", desc: "Trasparenza, riflessione e rifrazione della luce interna." },
  ];

  // Sound presets with AI synthesis
  const soundPresets = [
    { id: "Rimbalzo Sfera", label: "Rimbalzo Biglia", desc: "Generatore analogico con discesa rapida di frequenza acustica." },
    { id: "Raccolta Chiave", label: "Raccolta Chiave/Gemma", desc: "Arpeggio scampanato retro con risonanza d'eco." },
    { id: "Cambio Gravità", label: "Warp Cambio Gravità", desc: "Filtro sweep ascendente per simboleggiare la torsione del mondo." },
  ];

  // Handle category shift
  const handleTabChange = (tab: "script" | "shader" | "sound") => {
    setActiveTab(tab);
    if (tab === "script") setSelectedPreset("ball-controller");
    else if (tab === "shader") setSelectedPreset("beach-ball");
    else setSelectedPreset("Rimbalzo Sfera");
  };

  // Run generation fetch to server
  const handleGenerate = async () => {
    setLoading(true);
    setCopied(false);
    setOutputCode("Generazione in corso da parte di Gemini... Attendere prego.");

    try {
      let response;
      if (activeTab === "script") {
        response = await fetch("/api/godot/generate-script", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: selectedPreset, details: userPrompt }),
        });
      } else if (activeTab === "shader") {
        response = await fetch("/api/godot/generate-shader", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: selectedPreset, details: userPrompt }),
        });
      } else {
        response = await fetch("/api/godot/generate-audio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ effectName: selectedPreset, details: userPrompt }),
        });
      }

      if (!response.ok) {
        throw new Error("Errore durante la connessione al server");
      }

      const data = await response.json();
      const codeValue = data.code || data.audioDescription;
      setOutputCode(codeValue || "# Nessun codice generato.");
    } catch (err: any) {
      console.error(err);
      setOutputCode(`# Errore di connessione a Gemini.\n# Controlla la tua console o assicurati che il server sia attivo.\n# Dettaglio errore: ${err?.message || "Impossibile contattare la rotta API"}`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(outputCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-900/60 backdrop-blur border border-slate-800 p-6 rounded-2xl shadow-xl">
      {/* Configuration Column (Left) */}
      <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
        <div>
          {/* Custom Tabs */}
          <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800/80 mb-4">
            <button
              onClick={() => handleTabChange("script")}
              className={`cursor-pointer flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "script"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/20 shadow-md font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              GDScript
            </button>
            <button
              onClick={() => handleTabChange("shader")}
              className={`cursor-pointer flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "shader"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/20 shadow-md font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Shaders (.gdshader)
            </button>
            <button
              onClick={() => handleTabChange("sound")}
              className={`cursor-pointer flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "sound"
                  ? "bg-slate-800 text-cyan-400 border border-cyan-500/20 shadow-md font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Fisica Audio IA
            </button>
          </div>

          {/* List Presets based on active tab */}
          <span className="block text-[10px] font-mono text-slate-500 mb-2 uppercase tracking-wider">Modelli Base Godot</span>
          <div className="space-y-2 mb-4">
            {activeTab === "script" &&
              scriptPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPreset(preset.id)}
                  className={`cursor-pointer w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    selectedPreset === preset.id
                      ? "bg-indigo-600/10 border-indigo-500 text-slate-100"
                      : "bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800 hover:bg-slate-950/80"
                  }`}
                >
                  <Code className={`w-4 h-4 mt-0.5 ${selectedPreset === preset.id ? "text-indigo-400" : "text-slate-500"}`} />
                  <div>
                    <h4 className="text-xs font-semibold">{preset.label}</h4>
                    <p className="text-[10px] text-slate-500 mt-1 lines-2 leading-relaxed">{preset.desc}</p>
                  </div>
                </button>
              ))}

            {activeTab === "shader" &&
              shaderPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPreset(preset.id)}
                  className={`cursor-pointer w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    selectedPreset === preset.id
                      ? "bg-cyan-600/10 border-cyan-500 text-slate-100"
                      : "bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800 hover:bg-slate-950/80"
                  }`}
                >
                  <Sparkles className={`w-4 h-4 mt-0.5 ${selectedPreset === preset.id ? "text-cyan-400" : "text-slate-500"}`} />
                  <div>
                    <h4 className="text-xs font-semibold">{preset.label}</h4>
                    <p className="text-[10px] text-slate-500 mt-1 lines-2 leading-relaxed">{preset.desc}</p>
                  </div>
                </button>
              ))}

            {activeTab === "sound" &&
              soundPresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedPreset(preset.id)}
                  className={`cursor-pointer w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    selectedPreset === preset.id
                      ? "bg-indigo-600/10 border-indigo-500 text-slate-100"
                      : "bg-slate-950/40 border-slate-900 text-slate-400 hover:border-slate-800 hover:bg-slate-950/80"
                  }`}
                >
                  <Cpu className={`w-4 h-4 mt-0.5 ${selectedPreset === preset.id ? "text-indigo-400" : "text-slate-500"}`} />
                  <div>
                    <h4 className="text-xs font-semibold">{preset.label}</h4>
                    <p className="text-[10px] text-slate-500 mt-1 lines-2 leading-relaxed">{preset.desc}</p>
                  </div>
                </button>
              ))}
          </div>

          {/* User Prompt input overlay */}
          <div className="space-y-2">
            <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider">
              Istruzioni Extra per Gemini (Opzionali)
            </span>
            <textarea
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Es: 'Aggiungi una forza centrifuga', 'Crea una versione retro vintage con pixelation' o 'Ottimizza lo shader per dispositivi mobili'..."
              className="w-full h-24 bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 outline-none leading-relaxed resize-none"
            />
          </div>
        </div>

        {/* Generate Trigger */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="cursor-pointer w-full flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600 hover:brightness-110 active:scale-98 text-slate-50 font-medium py-3 px-4 rounded-xl shadow-lg transition-all text-xs uppercase tracking-wider disabled:opacity-50"
        >
          <Cpu className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Generazione in corso..." : "Genera Codice con IA"}
        </button>
      </div>

      {/* Code Display Column (Right) */}
      <div className="lg:col-span-7 flex flex-col justify-between h-[500px] border border-slate-800 rounded-xl bg-slate-950/90 overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-950 border-b border-slate-900">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
            </div>
            <span className="text-[10px] font-mono text-slate-400 ml-2">
              {activeTab === "script" ? "GodotScript.gd" : activeTab === "shader" ? "BlockMaterial.gdshader" : "AudioSetup.txt"}
            </span>
          </div>

          <button
            onClick={copyToClipboard}
            className="cursor-pointer flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 px-2 py-1 rounded hover:bg-slate-800 transition-all font-mono"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-400" />
                <span className="text-green-400">Copiato!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copia Codice</span>
              </>
            )}
          </button>
        </div>

        {/* Code Content Editor */}
        <div className="flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-slate-300">
          <pre className="whitespace-pre-wrap select-text">{outputCode}</pre>
        </div>

        {/* Console status indicator */}
        <div className="bg-slate-950/80 px-4 py-2 border-t border-slate-900 border-dashed flex items-center gap-2 text-[10px] font-mono text-slate-500">
          <AlertCircle className="w-3.5 h-3.5 text-cyan-500" />
          <span>Copia questo codice e incollalo direttamente nel tuo editor di Godot 4.</span>
        </div>
      </div>
    </div>
  );
}
