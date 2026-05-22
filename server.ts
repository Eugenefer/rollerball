import express, { Request, Response } from "express";
import path from "path";
import dns from "dns";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Ensure DNS lookup is fast and doesn't time out
dns.setDefaultResultOrder("ipv4first");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini API client lazily to prevent crash if key is missing on startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. Offline/mock suggestions will be used.");
      throw new Error("GEMINI_API_KEY is missing");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST endpoints for the Kula Godot AI Generator

// Helper function for querying Gemini
async function askGemini(systemInstruction: string, prompt: string): Promise<string> {
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });
    return response.text || "Nessuna risposta disponibile.";
  } catch (error: any) {
    console.error("Gemini query error:", error);
    // Return high-quality pre-coded fallbacks if API key is missing or invalid
    return `[ERRORE API: ${error?.message || "Impossibile connettersi a Gemini"}]\nPer utilizzare la generazione basata su IA in tempo reale, assicurati di aver configurato una chiave GEMINI_API_KEY valida nel pannello Settings > Secrets.\n\nEcco comunque un modello utile:\n\n# --- MODELLO DI RISERVA OFFLINE ---`;
  }
}

// 1. Script Generation (e.g., gravity-shifting ball character or camera controller in GDScript)
app.post("/api/godot/generate-script", async (req: Request, res: Response) => {
  const { type, details } = req.body;
  
  const systemInstruction = `Sei un programmatore esperto di gameplay di Godot Engine 4 (GDScript). 
Scrivi codice robusto, moderno (compatibile con Godot 4.x), ben commentato in italiano.
Utilizza solo nodi appropriati come CharacterBody3D, Camera3D, RigidBody3D o Area3D.
Spiega brevemente come posizionare i nodi nella scena di Godot.`;

  let prompt = "";
  if (type === "ball-controller") {
    prompt = `Scrivi uno script GDScript completo per un CharacterBody3D o un RigidBody3D che rappresenta la sfera di Kula World. 
Dettagli specifici richiesti dal programmatore: ${details || "Spostamento in un labirinto 3D con griglia, rotazione della sfera basata sulla direzione del rotolamento, e supporto base per la variazione locale della gravità."}
Includi:
- Controlli utente (movimento avanti/indietro, curve a 90 gradi).
- Fisica di rimbalzo o inerzia.
- Gestione della transizione di gravità (ad esempio, quando sale su una parete curva e la gravità cambia asse). Non usare calcoli overly-complex non necessari, preferisci una spiegazione chiara con vettori di gravità dinamici.`;
  } else if (type === "camera-controller") {
    prompt = `Scrivi uno script GDScript per un Camera3D di Godot 4 che segue la sfera di Kula World alle spalle.
Dettagli specifici richiesti: ${details || "Rotazione fluida di 90 gradi per allinearsi alla direzione della pallina quando gira ed sormonta i blocchi."}
Includi:
- Interpolazione fluida (lerp) per rotazione e posizione (camera slerp).
- Seguire la sfera tenendola al centro considerando l'orientamento della gravità corrente (Camera Up Vector deve concordare con la direzione antigiro della gravità).`;
  } else {
    prompt = `Scrivi uno script GDScript per Godot 4 utile per un puzzle game simile a Kula World.
Dettagli richiesti: ${details || "Un blocco instabile che crolla dopo 1 secondo quando calpestato dalla biglia."}`;
  }

  const result = await askGemini(systemInstruction, prompt);
  res.json({ code: result });
});

// 2. Shader Generation (magma, ice, glass, moving boost arrow, grid block)
app.post("/api/godot/generate-shader", async (req: Request, res: Response) => {
  const { type, details } = req.body;

  const systemInstruction = `Sei un esperto di shader grafici (GLSL / Godot Shaders v4) per il motore Godot 4.
Scrivi shader 3D (.gdshader) spaziali ad alte prestazioni, con parametri editabili (uniform) chiari e ben commentati in italiano.
Spiega quali texture o impostazioni di Material (ShaderMaterial) associare a questo shader.`;

  let prompt = "";
  if (type === "beach-ball") {
    prompt = `Crea uno shader spaziale Godot (.gdshader) per la sfera da spiaggia (la biglia di Kula World).
Dettagli: ${details || "Con strisce colorate alternate, bordi nitidi, finitura lucida (specular/roughness) ed effetti di riflessione."}
Usa formule matematiche procedurali nello shader per calcolare le strisce (ad esempio in base alle coordinate UV o sferiche) in modo da non richiedere texture esterne per funzionare!`;
  } else if (type === "magma") {
    prompt = `Crea uno shader spaziale 3D per un blocco di MAGMA o FUOCO instabile in Godot 4.
Dettagli: ${details || "Emissione pulsante, scorrimento di texture di rumore (noise scroll) per simulare la lava liquida e zone scure solide di roccia basaltica."}`;
  } else if (type === "ice") {
    prompt = `Crea uno shader spaziale 3D per un blocco di GHIACCIO scivoloso in Godot 4.
Dettagli: ${details || "Trasparenza (alpha), rifrazione della luce interna (depth distortion), riflessione speculare alta, e venature interne procedurali."}`;
  } else {
    prompt = `Crea uno shader Godot 4 per lo scenario o le celle di gioco.
Dettagli: ${details || "Una freccia direzionale a scorrimento (speed pad) o un portale psichedelico di fine livello."}`;
  }

  const result = await askGemini(systemInstruction, prompt);
  res.json({ code: result });
});

// 3. Audio & Synthesis parameter generation
app.post("/api/godot/generate-audio", async (req: Request, res: Response) => {
  const { effectName, details } = req.body;

  const systemInstruction = `Sei un sound designer di giochi retro e programmatore Godot 4.
Spiega dettagliatamente come programmare, generare sinteticamente o raccogliere il suono '${effectName}' per un clone di Kula World.
Includi:
1. Una spiegazione fisica ed estetica dell'effetto audio (ad esempio: frequenza, timbro, modulazione).
2. Un codice GDScript pratico per Godot 4 usando 'AudioStreamPlayer' e 'AudioStreamGenerator' per generare sinteticamente le onde sonore dell'effetto (es. onda sinusoidale con inviluppo di frequenza discendente per il rimbalzo).`;

  const prompt = `Fornisci la spiegazione e il codice Gdscript di sintesi per l'effetto acustico '${effectName}'.
Dettagli extra: ${details || "Suono arcade iconico dei videogiochi di fine anni 90."}`;

  const result = await askGemini(systemInstruction, prompt);
  res.json({ audioDescription: result });
});


// Configure Vite for UI hot reloading in dev mode, or static serving in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Kula Godot Lab Project] Running server on http://localhost:${PORT}`);
  });
}

startServer();
