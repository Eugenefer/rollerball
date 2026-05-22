import { SoundConfig, SoundType } from "../types";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

// Generate a procedural noise buffer (white noise)
function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const bufferSize = ctx.sampleRate * 2; // 2 seconds
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playProceduralSound(config: SoundConfig) {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    
    switch (config.type) {
      case "ball-bounce": {
        // Sine wave frequency sweep (pitch compression envelope)
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        osc.type = "sine";
        // Frequency sweep from rootFreq down to rootFreq * 0.3
        osc.frequency.setValueAtTime(config.rootFreq, now);
        osc.frequency.exponentialRampToValueAtTime(config.rootFreq * 0.25, now + config.duration);
        
        // Amplitude Envelope
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.5, now + 0.02); // quick attack
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration); // smooth decay
        
        // Lowpass resonance filter
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(config.cutoff, now);
        filter.Q.setValueAtTime(config.resonance, now);
        
        // Connect nodes
        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + config.duration);
        break;
      }
      
      case "key-collect": {
        // Retrospektive double bell chime
        const frequencies = [config.rootFreq, config.rootFreq * 1.5, config.rootFreq * 2.0];
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
        
        frequencies.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          // Delay each frequency slightly to create an arpeggio/chime feel
          const delay = idx * 0.06;
          osc.frequency.setValueAtTime(freq, now + delay);
          
          const oscGain = ctx.createGain();
          oscGain.gain.setValueAtTime(0, now);
          oscGain.gain.linearRampToValueAtTime(0.2 / frequencies.length, now + delay + 0.01);
          oscGain.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
          
          osc.connect(oscGain);
          oscGain.connect(gainNode);
          osc.start(now + delay);
          osc.stop(now + config.duration);
        });
        
        gainNode.connect(ctx.destination);
        break;
      }

      case "gravity-shift": {
        // Pitch shift sweep
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        osc.type = "triangle";
        osc.frequency.setValueAtTime(config.rootFreq, now);
        // Sweep up or down based on modSpeed (frequency warp)
        osc.frequency.exponentialRampToValueAtTime(config.rootFreq * (config.modSpeed > 4 ? 3.0 : 0.3), now + config.duration);
        
        // Apply filter sweep
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(config.cutoff, now);
        filter.frequency.exponentialRampToValueAtTime(config.cutoff * 2.5, now + config.duration);
        filter.Q.setValueAtTime(config.resonance, now);
        
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.4, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
        
        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(now);
        osc.stop(now + config.duration);
        break;
      }

      case "ball-rolling": {
        // Modulated Noise loop (rolling is sustained but triggered)
        const noiseNode = ctx.createBufferSource();
        noiseNode.buffer = createNoiseBuffer(ctx);
        noiseNode.loop = true;
        
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        // Lowpass filter frequency modulated by an LFO to simulate rolling bumps
        filter.frequency.setValueAtTime(config.cutoff, now);
        
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(config.modSpeed, now); // frequency of roll bumps
        lfoGain.gain.setValueAtTime(config.cutoff * 0.3, now); // depth of bumps
        
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
        
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        
        noiseNode.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        lfo.start(now);
        noiseNode.start(now);
        
        lfo.stop(now + config.duration);
        noiseNode.stop(now + config.duration);
        break;
      }

      case "level-complete": {
        // Quick major arpeggio cascade (retro coin layout)
        const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5 (based on rootFreq tuning)
        const scaleFactor = config.rootFreq / 261.63; // scale octave
        
        const mainGain = ctx.createGain();
        mainGain.gain.setValueAtTime(0.2, now);
        mainGain.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
        mainGain.connect(ctx.destination);
        
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq * scaleFactor, now + idx * 0.1);
          
          noteGain.gain.setValueAtTime(0, now);
          noteGain.gain.linearRampToValueAtTime(0.25, now + idx * 0.1 + 0.01);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.4);
          
          osc.connect(noteGain);
          noteGain.connect(mainGain);
          
          osc.start(now + idx * 0.1);
          osc.stop(now + config.duration);
        });
        break;
      }

      case "spike-hit": {
        // Explosive lowpass noise crackle
        const noiseNode = ctx.createBufferSource();
        noiseNode.buffer = createNoiseBuffer(ctx);
        
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(config.cutoff, now);
        filter.frequency.linearRampToValueAtTime(50, now + config.duration);
        
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.5, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + config.duration);
        
        noiseNode.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        noiseNode.start(now);
        noiseNode.stop(now + config.duration);
        break;
      }
    }
  } catch (err) {
    console.error("Audio Synthesis Error:", err);
  }
}

// Default settings for presets
export const defaultSoundPresets: Record<SoundType, SoundConfig> = {
  "ball-bounce": {
    type: "ball-bounce",
    rootFreq: 280,
    duration: 0.4,
    modSpeed: 5,
    cutoff: 800,
    resonance: 10
  },
  "key-collect": {
    type: "key-collect",
    rootFreq: 523.25, // C5
    duration: 1.2,
    modSpeed: 1,
    cutoff: 2000,
    resonance: 1
  },
  "gravity-shift": {
    type: "gravity-shift",
    rootFreq: 220, // A3
    duration: 0.6,
    modSpeed: 8, // sweeps upwards
    cutoff: 1200,
    resonance: 12
  },
  "ball-rolling": {
    type: "ball-rolling",
    rootFreq: 110,
    duration: 1.5,
    modSpeed: 12, // bump frequency
    cutoff: 250,
    resonance: 4
  },
  "level-complete": {
    type: "level-complete",
    rootFreq: 261.63, // C4 root
    duration: 1.5,
    modSpeed: 1,
    cutoff: 1500,
    resonance: 1
  },
  "spike-hit": {
    type: "spike-hit",
    rootFreq: 150,
    duration: 0.7,
    modSpeed: 4,
    cutoff: 400,
    resonance: 8
  }
};

// Return corresponding Godot 4 execution tips & GDScript procedural code
export function getGodotAudioCode(type: SoundType, config: SoundConfig): string {
  const root = config.rootFreq.toFixed(1);
  const dur = config.duration.toFixed(2);
  const cut = config.cutoff.toFixed(1);
  const q = config.resonance.toFixed(1);
  const speed = config.modSpeed.toFixed(1);

  switch (type) {
    case "ball-bounce":
      return `extends AudioStreamPlayer3D
# --- PROCEDURAL BOUNCE EFFECT (KULA STYLE) ---
# 1. Aggiungi un AudioStreamPlayer3D alla sfera.
# 2. Imposta l'AudioStream come 'AudioStreamGenerator'.
# 3. Assegna questo script all'AudioStreamPlayer3D e invoca 'play_bounce()' al contatto con il suolo.

var generator: AudioStreamGenerator
var playback: AudioStreamGeneratorPlayback
var sample_rate: float

func _ready():
\tgenerator = stream
\tif generator:
\t\tsample_rate = generator.mix_rate
\t\tplay() # Avvia l'ascolto continuo del generatore

func play_bounce():
\tplayback = get_stream_playback()
\tvar root_freq = ${root}
\tvar duration = ${dur}
\tvar total_samples = int(sample_rate * duration)
\t
\tvar hz = root_freq
\tvar phase = 0.0
\t
\tfor i in range(total_samples):
\t\tvar t = float(i) / sample_rate
\t\t# Inviluppo di frequenza discendente (frequenza cala nel tempo)
\t\thz = lerp(root_freq, root_freq * 0.25, t / duration)
\t\t
\t\t# Inviluppo di volume (ampiezza) con picco e decadimento esponenziale
\t\tvar amp = exp(-6.0 * t) * 0.6
\t\t
\t\tphase += hz / sample_rate
\t\tvar sample = sin(phase * TAU) * amp
\t\t
\t\tplayback.push_frame(Vector2(sample, sample))`;

    case "key-collect":
      return `extends AudioStreamPlayer
# --- PROCEDURAL KEY COLLECT CHIME (PENTATONIC Retro) ---
# Questo script genera una triade melodica a cascata con decadimento esponenziale.

var generator: AudioStreamGenerator
var playback: AudioStreamGeneratorPlayback
var sample_rate: float

func _ready():
\tgenerator = stream
\tif generator:
\t\tsample_rate = generator.mix_rate
\t\tplay()

func play_collect():
\tplayback = get_stream_playback()
\tvar root = ${root}
\tvar duration = ${dur}
\tvar delay_seconds = 0.06
\t
\tvar frequencies = [root, root * 1.5, root * 2.0]
\tvar total_samples = int(sample_rate * duration)
\t
\tfor i in range(total_samples):
\t\tvar t = float(i) / sample_rate
\t\tvar combined_sample = 0.0
\t\t
\t\t# Genera e somma le frequenze sfasate nel tempo
\t\tfor f_idx in range(frequencies.size()):
\t\t\tvar note_delay = f_idx * delay_seconds
\t\t\tif t >= note_delay:
\t\t\t\tvar relative_t = t - note_delay
\t\t\t\tvar freq = frequencies[f_idx]
\t\t\t\tvar amp = exp(-4.0 * relative_t) * 0.25
\t\t\t\tcombined_sample += sin(relative_t * freq * TAU) * amp
\t\t
\t\tplayback.push_frame(Vector2(combined_sample, combined_sample))`;

    case "gravity-shift":
      return `extends AudioStreamPlayer
# --- RETRO GRAVITY WARP SWEEP (Synthesizer Warp) ---
# Modulazione esponenziale di Pitch per simulare il salto della gravità di 90 gradi.

var generator: AudioStreamGenerator
var playback: AudioStreamGeneratorPlayback
var sample_rate: float

func _ready():
\tgenerator = stream
\tif generator:
\t\tsample_rate = generator.mix_rate
\t\tplay()

func play_warp():
\tplayback = get_stream_playback()
\tvar root = ${root}
\tvar duration = ${dur}
\tvar sweep_direction_up = ${config.modSpeed > 4 ? "true" : "false"}
\tvar total_samples = int(sample_rate * duration)
\tvar phase = 0.0
\t
\tfor i in range(total_samples):
\t\tvar t = float(i) / sample_rate
\t\t# Frequenza sale o scende
\t\tvar target_factor = 3.0 if sweep_direction_up else 0.3
\t\tvar hz = root * pow(target_factor, t / duration)
\t\t
\t\t# Inviluppo ADSR semplice
\t\tvar amp = 0.0
\t\tif t < 0.05:
\t\t\tamp = (t / 0.05) * 0.4
\t\telse:
\t\t\tamp = exp(-5.0 * (t - 0.05)) * 0.4
\t\t
\t\tphase += hz / sample_rate
\t\tvar sample = sin(phase * TAU) * amp
\t\t
\t\t# Aggiunta di un filtro elementare o risonanza armonica triangolare
\t\t# Fornisce una consistenza retro triangolare ruvida
\t\tvar tri_sample = (abs(fmod(phase + 0.25, 1.0) - 0.5) - 0.25) * 4.0 * amp
\t\tvar final_mix = (sample * 0.6) + (tri_sample * 0.4)
\t\t
\t\tplayback.push_frame(Vector2(final_mix, final_mix))`;

    case "ball-rolling":
      return `extends AudioStreamPlayer3D
# --- PROCEDURAL BALL ROLL (Sustained Low Noise) ---
# Simula lo scorrimento continuo della faglia sul marmo filtrando il rumore bianco con vibrazioni.

var generator: AudioStreamGenerator
var playback: AudioStreamGeneratorPlayback
var sample_rate: float
var is_rolling = false
var phase_lfo = 0.0

func _ready():
\tgenerator = stream
\tif generator:
\t\tsample_rate = generator.mix_rate
\t\tplay()

func update_rolling(velocity: float):
\tis_rolling = velocity > 0.1
\t# Modula l'ampiezza o pitch in base alla velocità reale della pallina

func _process(delta):
\tplayback = get_stream_playback()
\tif not playback or not is_rolling:
\t\treturn
\t\t
\t# Carica continuamente piccoli chunk di rumore filtrato
\twhile playback.get_frames_available() > 20:
\t\tphase_lfo += ${speed} / sample_rate
\t\t# Oscillazione del filtro di cutoff
\t\tvar current_cutoff = ${cut} + sin(phase_lfo * TAU) * 60.0
\t\t
\t\t# Genera rumore bianco
\t\tvar rand_val = (randf() * 2.0 - 1.0)
\t\t# Filtro passabasso IIR software elementare
\t\tvar RC = 1.0 / (current_cutoff * TAU)
\t\tvar dt = 1.0 / sample_rate
\t\tvar alpha = dt / (RC + dt)
\t\t
\t\t# Approssima la rotazione morbida
\t\tvar sample = rand_val * alpha * 0.2
\t\tplayback.push_frame(Vector2(sample, sample))`;

    default:
      return `# --- PROCEDURAL EFFECT FOR KULA WORLD ---
# Tipologia: ${type}
# Frequenza base: ${root} Hz
# Durata: ${dur} secondi
#
# Per ottenere suoni perfetti in Godot senza pesare sulla memoria,
# usa le capacità di AudioStreamGenerator di spingere frames procedurli a runtime.`;
  }
}
