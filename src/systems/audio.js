// ═══════════════════════════════════════════════════════════
// MOTOR DE MUSICA PROCEDURAL
// ═══════════════════════════════════════════════════════════

/**
 * Motor de música procedural. Genera música adaptativa por zona, hora, clima y estado del juego
 * usando WebAudio API con síntesis en tiempo real (oscillators, percusión FM, pads, bajos, melodía).
 * @type {{
 *   init: () => void,
 *   setState: (state: string, instant?: boolean) => void,
 *   setVolume: (v: number) => void,
 *   toggleMute: () => void,
 *   isMuted: () => boolean,
 *   sfx: (type: string) => void,
 *   updateAmbientMusic: (zone: string, time: string, weather: string) => void,
 *   startMenuMusic: () => void,
 *   stopMenuMusic: () => void,
 * }}
 */
export const Music = (() => {
  let ctx = null;
  let masterGain = null;
  let reverbNode = null;
  let reverbGain = null;
  let masterFilter = null;       // filtro LP para hora del día
  let weatherNodes = [];         // nodos de clima activos
  let thunderActive = false;     // flag para detener loop de truenos
  let currentState = null;
  let currentZone = null;
  let currentTime = 'dia';
  let currentWeather = 'despejado';
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let stepCount = 0;
  let padPhase = 0;
  let menuMelSeqIdx = 0;
  let initialized = false;
  let muted = false;
  let volumeLevel = 0.6;
  let timeBpmMult = 1.0;         // multiplicador BPM por hora

  // ── BPM INTERPOLATION ────────────────────────────────
  // El scheduler NUNCA se reinicia al cambiar de track.
  // Solo targetBpm cambia; currentBpm converge hacia él en cada paso.
  let currentBpm = 76;           // BPM actualmente en uso (interpolado)
  let targetBpm  = 76;           // BPM destino del nuevo track
  // Velocidad de convergencia: fracción del delta por paso (16ths)
  // 0.04 → ~25 pasos para llegar (≈ 4-8 compases según BPM)
  const BPM_LERP = 0.04;

  const LOOKAHEAD = 0.12;
  const INTERVAL   = 50;

  // ── MAPA ZONA → TRACK BASE ───────────────────────────
  const ZONE_TRACK = {
    altar_invocacion: 'altar',
    bosque_ceniza:    'forest',
    pueblo_velo:      'town',
    ruinas_antiguas:  'ruins',
    pantano_silente:  'swamp',
    torre_eco:        'tower',
    minas_profundas:  'dungeon',
    templo_olvidado:  'temple',
    valle_muertos:    'necro',
    cumbre_tormenta:  'summit',
    forja_dragon:     'forge',
    trono_umbral:     'throne',
  };

  // ── MODIFICADORES POR HORA ───────────────────────────
  const TIME_MODS = {
    amanecer: { bpmMult:0.82, volMult:0.72, reverbBonus:0.18, filterHz:2600, label:'🌅' },
    dia:      { bpmMult:1.00, volMult:1.00, reverbBonus:0.00, filterHz:9000, label:'☀️' },
    atardecer:{ bpmMult:0.91, volMult:0.88, reverbBonus:0.12, filterHz:2200, label:'🌇' },
    noche:    { bpmMult:0.70, volMult:0.80, reverbBonus:0.25, filterHz:750,  label:'🌙' },
  };

  // ── ESCALAS Y CONFIGURACIÓN POR ESTADO ──────────────
  const TRACKS = {

    // ══════════════════════════════════════════════
    // TRACKS AMBIENTALES POR ZONA (12 zonas)
    // ══════════════════════════════════════════════

    // ── ALTAR DE INVOCACIÓN — Ritual dorado, misterio arcano
    altar: {
      bpm: 54,
      scale: [146.83, 155.56, 174.61, 220.00, 233.08, 261.63, 311.13],
      chords: [
        [146.83, 174.61, 220.00, 293.66],  // Dm7
        [130.81, 155.56, 196.00, 261.63],  // Bbmaj7
        [146.83, 185.00, 246.94, 311.13],  // Dm+tritono
        [138.59, 174.61, 207.65, 277.18],  // Dbmaj7
      ],
      bassNotes: [73.42, 65.41, 73.42, 69.30],
      padType:'triangle', melType:'sine',
      padVol:0.042, melVol:0.068, bassVol:0.10, percVol:0.028,
      reverbAmt:0.82,
      percPat:[1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
      melPat: [1,0,0,0, 0,0,0,1, 0,0,0,0, 0,1,0,0],
      chordDiv:8, percFreq:82, percQ:0.5, percDur:0.18,
      melOctChance:0.22,
      melSequence: [
        // Frase A — pregunta ascendente (Dm solemne)
        220.00, null, null,   null,   261.63, null, 233.08, null,
        null,   null, 174.61, null,   null,   null, null,   null,
        // Frase B — respuesta descendente con eco largo
        311.13, null, 261.63, null,   220.00, null, null,   null,
        174.61, null, null,   null,   146.83, null, null,   null,
      ],
      melDur: 11.0,
      padOpts:  { filterHz:3800, filterQ:0.5, attack:0.18, release:0.6, detune:4, tremolo:3.2, chorus:6 },
      bassOpts: { filterHz:600,  filterQ:0.6, attack:0.12, release:0.5, detune:2 },
      melOpts:  { filterHz:4200, filterQ:0.4, attack:0.08 },
    },

    // ── BOSQUE DE CENIZA — Orgánico oscuro, susurros y sombras
    forest: {
      bpm: 68,
      scale: [220.00, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00],
      chords: [
        [110.00, 164.81, 220.00, 293.66],  // Am7
        [87.31,  130.81, 174.61, 261.63],  // Fmaj7
        [98.00,  146.83, 196.00, 261.63],  // Gmaj7
        [116.54, 174.61, 233.08, 293.66],  // Bb(add9)
      ],
      bassNotes: [110.00, 87.31, 98.00, 116.54],
      padType:'sine', melType:'triangle',
      padVol:0.040, melVol:0.062, bassVol:0.095, percVol:0.038,
      reverbAmt:0.68,
      percPat:[1,0,0,0, 0,0,1,0, 1,0,0,0, 0,1,0,0],
      melPat: [0,0,1,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
      chordDiv:8, percFreq:105, percQ:0.55, percDur:0.14,
      melOctChance:0.28,
      melSequence: [
        // Frase A — figura corta que gira (Am, orgánica)
        261.63, null, 293.66, 261.63, null,   null, null, null,
        220.00, null, null,   null,   null,   null, null, null,
        // Frase B — más aguda, leve tensión
        329.63, null, 293.66, null,   261.63, null, null, null,
        246.94, null, 220.00, null,   null,   null, null, null,
      ],
      melDur: 8.5,
      padOpts:  { filterHz:1800, filterQ:1.1, attack:0.10, release:0.4, detune:16, tremolo:2.8 },
      bassOpts: { filterHz:500,  filterQ:0.8, attack:0.08, release:0.4, detune:8 },
      melOpts:  { filterHz:2200, filterQ:0.7, attack:0.04 },
    },

    // ── PUEBLO DEL VELO — Cálido y animado, misterio suave
    town: {
      bpm: 94,
      scale: [196.00, 220.00, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00],  // Sol mixolidio
      chords: [
        [196.00, 246.94, 293.66],   // G
        [261.63, 329.63, 392.00],   // C
        [146.83, 185.00, 220.00],   // Dm
        [174.61, 220.00, 261.63],   // F
      ],
      bassNotes: [98.00, 130.81, 73.42, 87.31],
      padType:'triangle', melType:'triangle',
      padVol:0.052, melVol:0.085, bassVol:0.10, percVol:0.07,
      reverbAmt:0.30,
      percPat:[1,0,0,1, 0,0,1,0, 1,0,0,0, 1,0,1,0],
      melPat: [1,0,1,0, 0,1,0,0, 1,0,0,1, 0,0,1,0],
      chordDiv:4, percFreq:260, percQ:0.35, percDur:0.08,
      melOctChance:0.45,
      melSequence: [
        // Frase A — alegre, tercera + escala (G mixolidio)
        392.00, null, 329.63, null,   293.66, 261.63, null, null,
        246.94, null, 261.63, null,   null,   null,   null, null,
        // Frase B — variación con bordado inferior
        349.23, null, 329.63, 293.66, null,   261.63, null, null,
        220.00, null, null,   null,   null,   null,   null, null,
      ],
      melDur: 5.5,
      padOpts:  { filterHz:5500, filterQ:0.4, attack:0.04, release:0.2, detune:10, chorus:12 },
      bassOpts: { filterHz:800,  filterQ:0.5, attack:0.05, release:0.2, detune:5 },
      melOpts:  { filterHz:6000, filterQ:0.3, attack:0.02 },
    },

    // ── RUINAS ANTIGUAS — Arquitectura muerta, eco del pasado
    ruins: {
      bpm: 50,
      scale: [246.94, 261.63, 293.66, 311.13, 349.23, 369.99, 415.30],  // Si disminuido
      chords: [
        [246.94, 293.66, 369.99],   // Bm
        [164.81, 196.00, 246.94],   // Em
        [220.00, 261.63, 329.63],   // Am
        [146.83, 174.61, 220.00],   // Dm
      ],
      bassNotes: [61.74, 82.41, 55.00, 73.42],
      padType:'sawtooth', melType:'sine',
      padVol:0.038, melVol:0.06, bassVol:0.09, percVol:0.03,
      reverbAmt:0.82,
      percPat:[1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,1],
      melPat: [1,0,0,0, 0,0,1,0, 0,0,0,0, 1,0,0,0],
      chordDiv:8, percFreq:65, percQ:0.9, percDur:0.22,
      melOctChance:0.12,
      melSequence: [
        // Frase A — dos notas con eco (silencios amplios)
        311.13, null, null, null,   293.66, null, null, null,
        null,   null, null, null,   null,   null, null, null,
        // Frase B — una nota más baja, silencio total
        261.63, null, null, null,   246.94, null, null, null,
        null,   null, null, null,   null,   null, null, null,
      ],
      melDur: 13.0,
      padOpts:  { filterHz:800,  filterQ:1.4, attack:0.25, release:0.9, detune:3 },
      bassOpts: { filterHz:300,  filterQ:1.2, attack:0.20, release:0.8, detune:2 },
      melOpts:  { filterHz:1200, filterQ:0.9, attack:0.15 },
    },

    // ── PANTANO SILENTE — Drones disonantes, misterio lodoso
    swamp: {
      bpm: 42,
      scale: [138.59, 146.83, 164.81, 174.61, 196.00, 207.65, 233.08],  // Do# Locrio
      chords: [
        [138.59, 164.81, 196.00],   // C#m(b5)
        [164.81, 196.00, 246.94],   // Em
        [146.83, 174.61, 220.00],   // Dm
        [123.47, 155.56, 185.00],   // Bm
      ],
      bassNotes: [69.30, 82.41, 73.42, 61.74],
      padType:'sine', melType:'sine',
      padVol:0.065, melVol:0.045, bassVol:0.13, percVol:0.02,
      reverbAmt:0.88,
      percPat:[1,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
      melPat: [1,0,0,0, 0,0,0,0, 0,1,0,0, 0,0,0,0],
      chordDiv:16, percFreq:55, percQ:1.4, percDur:0.35,
      melOctChance:0.05,
      melSequence: [
        // Frase A — descenso cromático perturbador
        196.00, null, null, null,   null, null, null, null,
        174.61, null, null, null,   null, null, null, null,
        // Frase B — sigue descendiendo hacia el tritonos
        164.81, null, null, null,   null, null, null, null,
        146.83, null, null, null,   null, null, null, null,
      ],
      melDur: 16.0,
      padOpts:  { filterHz:600,  filterQ:2.2, attack:0.30, release:1.2, detune:6, tremolo:5.5 },
      bassOpts: { filterHz:220,  filterQ:2.0, attack:0.25, release:1.0, detune:4 },
      melOpts:  { filterHz:900,  filterQ:1.8, attack:0.20 },
    },

    // ── TORRE DEL ECO — Etéreo, modal, reverberante
    tower: {
      bpm: 72,
      scale: [164.81, 185.00, 196.00, 220.00, 246.94, 277.18, 293.66],
      chords: [
        [82.41,  123.47, 164.81, 220.00, 293.66],  // Em9
        [110.00, 164.81, 220.00, 293.66, 392.00],  // Am9
        [123.47, 185.00, 246.94, 329.63, 440.00],  // Bm9
        [130.81, 196.00, 261.63, 329.63, 392.00],  // Cmaj9
      ],
      bassNotes: [82.41, 110.00, 123.47, 130.81],
      padType:'sine', melType:'sine',
      padVol:0.030, melVol:0.072, bassVol:0.085, percVol:0.018,
      reverbAmt:0.94,
      percPat:[1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
      melPat: [0,0,0,1, 0,0,0,0, 0,0,0,1, 0,0,0,0],
      chordDiv:8, percFreq:540, percQ:0.22, percDur:0.12,
      melOctChance:0.60,
      melSequence: [
        // Frase A — 5as suspendidas (etéreo, flotante)
        293.66, null, null, null,   220.00, null, null, null,
        null,   null, null, null,   164.81, null, null, null,
        // Frase B — ascenso suave como humo
        196.00, null, 220.00, null,   246.94, null, null, null,
        277.18, null, null,   null,   null,   null, null, null,
      ],
      melDur: 12.0,
      padOpts:  { filterHz:5000, filterQ:0.3, attack:0.35, release:1.4, detune:2, tremolo:1.2, chorus:18 },
      bassOpts: { filterHz:700,  filterQ:0.4, attack:0.28, release:1.0, detune:1 },
      melOpts:  { filterHz:5500, filterQ:0.3, attack:0.25 },
    },

    // ── MINAS PROFUNDAS — Opresivo, metálico, cadencioso
    dungeon: {
      bpm: 66,
      scale: [196.00, 220.00, 233.08, 261.63, 293.66, 311.13, 370.00],  // Sol armónico menor
      chords: [
        [196.00, 233.08, 293.66],   // Gm
        [174.61, 207.65, 261.63],   // Fm
        [185.00, 220.00, 277.18],   // F#m
        [164.81, 196.00, 246.94],   // Em
      ],
      bassNotes: [98.00, 87.31, 92.50, 82.41],
      padType:'sawtooth', melType:'triangle',
      padVol:0.045, melVol:0.065, bassVol:0.14, percVol:0.14,
      reverbAmt:0.45,
      percPat:[1,0,1,0, 0,0,1,0, 1,0,0,1, 0,0,1,0],
      melPat: [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,0],
      chordDiv:8, percFreq:155, percQ:0.6, percDur:0.09,
      melOctChance:0.20,
      melSequence: [
        // Frase A — ostinato rítmico opresivo (Sol armónico menor)
        233.08, null, 261.63, null,   233.08, null, null, null,
        220.00, null, null,   null,   null,   null, null, null,
        // Frase B — bajada a la tónica con 7a mayor
        293.66, null, 261.63, null,   233.08, null, 196.00, null,
        null,   null, null,   null,   null,   null, null,   null,
      ],
      melDur: 7.5,
      padOpts:  { filterHz:1400, filterQ:1.8, attack:0.06, release:0.3, detune:14, chorus:7 },
      bassOpts: { filterHz:400,  filterQ:1.6, attack:0.04, release:0.3, detune:8 },
      melOpts:  { filterHz:1800, filterQ:1.4, attack:0.03 },
    },

    // ── TEMPLO OLVIDADO — Sagrado y abandonado, Lidia flotante
    temple: {
      bpm: 42,
      scale: [233.08, 261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 523.25],
      chords: [
        [116.54, 174.61, 233.08, 349.23],  // Bbmaj9
        [130.81, 196.00, 261.63, 392.00],  // Cmaj9
        [98.00,  146.83, 196.00, 293.66],  // Gm9
        [110.00, 164.81, 220.00, 329.63],  // Am9→A
      ],
      bassNotes: [116.54, 130.81, 98.00, 110.00],
      padType:'triangle', melType:'sine',
      padVol:0.038, melVol:0.058, bassVol:0.085, percVol:0.010,
      reverbAmt:0.95,
      percPat:[1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      melPat: [0,0,0,0, 1,0,0,0, 0,0,0,0, 0,0,1,0],
      chordDiv:8, percFreq:380, percQ:0.38, percDur:0.32,
      melOctChance:0.45,
      melSequence: [
        // Frase A — ascenso Lidio (el #4 da el color sagrado)
        261.63, null, null, null,   329.63, null, null, null,
        392.00, null, null, null,   null,   null, null, null,
        // Frase B — descenso suave, regreso a la tónica
        349.23, null, null, null,   293.66, null, null, null,
        261.63, null, null, null,   null,   null, null, null,
      ],
      melDur: 15.0,
      padOpts:  { filterHz:4500, filterQ:0.4, attack:0.22, release:1.1, detune:3, tremolo:1.8, chorus:8 },
      bassOpts: { filterHz:650,  filterQ:0.5, attack:0.18, release:0.9, detune:2 },
      melOpts:  { filterHz:5000, filterQ:0.3, attack:0.18 },
    },

    // ── VALLE DE LOS MUERTOS — Marcha fúnebre, Frigio oscuro
    necro: {
      bpm: 38,
      scale: [185.00, 196.00, 220.00, 246.94, 277.18, 293.66, 329.63],  // Fa# Frigio
      chords: [
        [185.00, 220.00, 277.18],   // F#m
        [164.81, 196.00, 246.94],   // Em
        [123.47, 155.56, 185.00],   // Bm
        [138.59, 174.61, 207.65],   // C#m
      ],
      bassNotes: [92.50, 82.41, 61.74, 69.30],
      padType:'sine', melType:'sine',
      padVol:0.055, melVol:0.058, bassVol:0.12, percVol:0.022,
      reverbAmt:0.88,
      percPat:[1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      melPat: [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      chordDiv:16, percFreq:48, percQ:1.5, percDur:0.45,
      melOctChance:0.05,
      melSequence: [
        // Frase A — marcha descendente (2 notas por paso)
        277.18, null, null, null,   246.94, null, null, null,
        220.00, null, null, null,   196.00, null, null, null,
        // Frase B — pausa, luego pregunta ascendente sin respuesta
        null,   null, null, null,   null,   null, null, null,
        220.00, null, null, null,   246.94, null, null, null,
      ],
      melDur: 18.0,
      padOpts:  { filterHz:500,  filterQ:0.9, attack:0.28, release:1.3, detune:3 },
      bassOpts: { filterHz:200,  filterQ:0.8, attack:0.22, release:1.0, detune:2 },
      melOpts:  { filterHz:700,  filterQ:0.7, attack:0.22 },
    },

    // ── CUMBRE DE LA TORMENTA — Vasto y frío, tono entero
    summit: {
      bpm: 52,
      scale: [155.56, 174.61, 207.65, 233.08, 277.18, 311.13, 369.99],  // Mib menor pentatónica
      chords: [
        [155.56, 196.00, 246.94],   // Ebm
        [174.61, 220.00, 277.18],   // F
        [138.59, 185.00, 233.08],   // Dbm
        [185.00, 233.08, 293.66],   // Gb
      ],
      bassNotes: [77.78, 87.31, 69.30, 92.50],
      padType:'sine', melType:'triangle',
      padVol:0.052, melVol:0.068, bassVol:0.10, percVol:0.03,
      reverbAmt:0.85,
      percPat:[1,0,0,0, 0,0,0,0, 0,1,0,0, 0,0,0,0],
      melPat: [0,0,0,0, 1,0,0,0, 0,0,0,0, 0,0,0,1],
      chordDiv:8, percFreq:170, percQ:0.3, percDur:0.20,
      melOctChance:0.60,
      melSequence: [
        // Frase A — nota larga, silencio, nota más aguda (horizonte)
        233.08, null, null, null,   null, null, null, null,
        311.13, null, null, null,   null, null, null, null,
        // Frase B — descenso lento y frío
        277.18, null, null, null,   null, null, null, null,
        207.65, null, null, null,   null, null, null, null,
      ],
      melDur: 14.0,
      padOpts:  { filterHz:4000, filterQ:0.4, attack:0.30, release:1.5, detune:20, tremolo:1.5, chorus:22 },
      bassOpts: { filterHz:600,  filterQ:0.5, attack:0.25, release:1.2, detune:10 },
      melOpts:  { filterHz:4500, filterQ:0.4, attack:0.22 },
    },

    // ── FORJA DEL DRAGÓN — Industrial y ardiente, Frigio dominante
    forge: {
      bpm: 112,
      scale: [146.83, 155.56, 185.00, 196.00, 220.00, 233.08, 261.63],
      chords: [
        [146.83, 185.00, 220.00],   // D
        [155.56, 185.00, 246.94],   // Eb
        [130.81, 155.56, 220.00],   // Bb
        [138.59, 174.61, 207.65],   // Db
      ],
      bassNotes: [73.42, 77.78, 65.41, 69.30],
      padType:'sawtooth', melType:'square',
      padVol:0.030, melVol:0.075, bassVol:0.15, percVol:0.20,
      reverbAmt:0.18,
      percPat:[1,0,1,1, 0,1,1,0, 1,1,0,1, 1,0,1,0],
      melPat: [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,0],
      chordDiv:4, percFreq:210, percQ:0.42, percDur:0.07,
      melOctChance:0.30,
      melSequence: [
        // Frase A — riff sincopado ardiente (Frigio dominante)
        220.00, 196.00, null,   185.00, null, null, 196.00, null,
        220.00, null,   null,   null,   null, null, null,   null,
        // Frase B — variación descendente agresiva
        233.08, null,   220.00, null,   196.00, 185.00, null, null,
        155.56, null,   null,   null,   null,   null,   null, null,
      ],
      melDur: 3.5,
      padOpts:  { filterHz:2200, filterQ:2.0, attack:0.02, release:0.15, detune:22 },
      bassOpts: { filterHz:900,  filterQ:1.8, attack:0.02, release:0.12, detune:12 },
      melOpts:  { filterHz:2800, filterQ:1.6, attack:0.01 },
    },

    // ── TRONO DEL UMBRAL — Jefe final, Locrio + cromatismo
    throne: {
      bpm: 84,
      scale: [220.00, 233.08, 261.63, 277.18, 311.13, 349.23, 392.00],
      chords: [
        [110.00, 164.81, 220.00, 311.13],  // Am(b5) voicing amplio
        [116.54, 174.61, 233.08, 329.63],  // Bbm
        [103.83, 155.56, 207.65, 293.66],  // Abm
        [98.00,  146.83, 196.00, 277.18],  // Gm
      ],
      bassNotes: [55.00, 58.27, 51.91, 49.00],
      padType:'triangle', melType:'square',
      padVol:0.035, melVol:0.088, bassVol:0.16, percVol:0.22,
      reverbAmt:0.32,
      percPat:[1,0,1,0, 1,1,0,1, 1,0,1,1, 0,1,0,1],
      melPat: [1,0,0,0, 1,0,0,0, 0,0,1,0, 0,0,1,0],
      chordDiv:4, percFreq:185, percQ:0.48, percDur:0.08,
      melOctChance:0.35,
      melSequence: [
        // Frase A — cromatismo descendente tenso (Am Locrio)
        392.00, null, null, null,   349.23, null, null, null,
        311.13, null, null, null,   277.18, null, null, null,
        // Frase B — salto de octava + resolución incompleta
        220.00, null, null, null,   261.63, null, 233.08, null,
        220.00, null, null, null,   null,   null, null,   null,
      ],
      melDur: 9.0,
      padOpts:  { filterHz:2800, filterQ:1.2, attack:0.12, release:0.7, detune:8, tremolo:2.0, chorus:14 },
      bassOpts: { filterHz:500,  filterQ:1.4, attack:0.10, release:0.6, detune:5 },
      melOpts:  { filterHz:3200, filterQ:1.0, attack:0.08 },
    },

    // ══════════════════════════════════════════════
    // TRACKS DE ESTADO ESPECIAL
    // ══════════════════════════════════════════════

    // ── CALMA / DESCANSO — La menor pentatónica · cálido y contemplativo
    calm: {
      bpm: 58,
      scale: [146.83, 174.61, 196.00, 220.00, 261.63, 293.66, 329.63, 349.23],
      chords: [
        [110.00, 146.83, 220.00, 293.66],  // Am7
        [98.00,  130.81, 196.00, 261.63],  // Gmaj
        [87.31,  116.54, 174.61, 233.08],  // Fmaj7
        [82.41,  110.00, 164.81, 220.00],  // Em7
      ],
      bassNotes: [55.00, 49.00, 43.65, 41.20],
      padType:'triangle', melType:'sine',
      padVol:0.042, melVol:0.065, bassVol:0.10, percVol:0.028,
      reverbAmt:0.76,
      percPat:[1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      melPat: [1,0,0,0, 0,0,0,0, 0,0,0,1, 0,0,0,0],
      chordDiv:8, percFreq:72, percQ:0.55, percDur:0.14,
      melOctChance:0.18,
      melSequence: [
        // Frase A — ascenso suave (Am pentatónica)
        196.00, null, null, null,   220.00, null, null, null,
        261.63, null, null, null,   null,   null, null, null,
        // Frase B — descenso melancólico
        220.00, null, null, null,   196.00, null, null, null,
        174.61, null, null, null,   null,   null, null, null,
      ],
      melDur: 11.0,
      padOpts:  { filterHz:3500, filterQ:0.5, attack:0.15, release:0.8, detune:5, tremolo:2.2, chorus:9 },
      bassOpts: { filterHz:600,  filterQ:0.6, attack:0.12, release:0.6, detune:3 },
      melOpts:  { filterHz:4000, filterQ:0.4, attack:0.10 },
    },

    // ── COMBATE — Frigio en D · Pads sine (fondo), melodía square (frente)
    //    La clave: padType=sine para que el acorde no suene como melodía
    combat: {
      bpm: 144,
      scale: [146.83, 155.56, 174.61, 196.00, 220.00, 233.08, 261.63, 293.66],
      chords: [
        [146.83, 185.00, 220.00],   // Dm
        [155.56, 185.00, 233.08],   // Eb/D
        [130.81, 155.56, 220.00],   // Bb/D
        [146.83, 174.61, 220.00],   // Dm (2ª inv)
      ],
      bassNotes: [73.42, 77.78, 65.41, 73.42],
      padType:'sine', melType:'square',
      padVol:0.025, melVol:0.09, bassVol:0.16, percVol:0.22,
      reverbAmt:0.20,
      percPat:[1,0,1,0, 0,1,0,0, 1,0,1,0, 0,1,1,0],
      melPat: [1,0,0,0, 0,0,1,0, 0,0,0,0, 1,0,0,0],
      chordDiv:4, percFreq:220, percQ:0.35, percDur:0.07,
      melOctChance:0.25,
      melSequence: [
        // Riff de combate — urgente, sincopado (Dm Frigio)
        220.00, null, 233.08, null,   196.00, null, null, null,
        174.61, null, null,   null,   null,   null, null, null,
        // Variación — sube la tensión
        261.63, null, 233.08, null,   220.00, null, 196.00, null,
        174.61, null, null,   null,   null,   null, null,   null,
      ],
      melDur: 2.2,
      padOpts:  { filterHz:3000, filterQ:0.6, attack:0.02, release:0.12, detune:18 },
      bassOpts: { filterHz:700,  filterQ:0.8, attack:0.02, release:0.10, detune:10 },
      melOpts:  { filterHz:3500, filterQ:0.5, attack:0.01 },
    },

    // ── COMBATE JEFE — Más denso, Locrio + cromático
    //    padType=triangle: brillante pero no compite con melodía square
    combat_boss: {
      bpm: 164,
      scale: [220.00, 233.08, 246.94, 261.63, 277.18, 293.66, 311.13, 329.63],
      chords: [
        [220.00, 261.63, 311.13],   // Am(b5)
        [233.08, 277.18, 329.63],   // Bbm
        [207.65, 246.94, 293.66],   // Abm
        [220.00, 246.94, 311.13],   // Am(b5) var
      ],
      bassNotes: [55.00, 58.27, 51.91, 55.00],
      padType:'triangle', melType:'square',
      padVol:0.032, melVol:0.10, bassVol:0.18, percVol:0.26,
      reverbAmt:0.15,
      percPat:[1,1,0,1, 1,0,1,1, 1,1,0,1, 1,0,1,1],
      melPat: [1,0,0,0, 1,0,0,0, 0,0,1,0, 0,0,1,0],
      chordDiv:4, percFreq:175, percQ:0.42, percDur:0.06,
      melOctChance:0.40,
      melSequence: [
        // Riff de jefe — cromatismo + salto agresivo
        311.13, null, 293.66, null,   277.18, 261.63, null, null,
        220.00, null, null,   null,   null,   null,   null, null,
        // Segunda frase — más alta, más urgente
        329.63, null, 311.13, null,   293.66, null, 277.18, null,
        246.94, null, null,   null,   null,   null, null,   null,
      ],
      melDur: 1.8,
      padOpts:  { filterHz:2500, filterQ:1.0, attack:0.02, release:0.10, detune:24 },
      bassOpts: { filterHz:500,  filterQ:1.2, attack:0.02, release:0.08, detune:14 },
      melOpts:  { filterHz:3000, filterQ:0.8, attack:0.01 },
    },

    // ── DRAMÁTICO — Tensión narrativa · Cm descendente · lento y opresivo
    dramatic: {
      bpm: 48,
      scale: [130.81, 155.56, 164.81, 196.00, 220.00, 261.63, 311.13, 349.23],
      chords: [
        [130.81, 155.56, 196.00, 261.63],  // Cm7
        [116.54, 138.59, 174.61, 233.08],  // Bbm7
        [98.00,  123.47, 155.56, 207.65],  // Gm7
        [87.31,  110.00, 138.59, 185.00],  // Fm7
      ],
      bassNotes: [65.41, 58.27, 49.00, 43.65],
      padType:'sine', melType:'triangle',
      padVol:0.048, melVol:0.072, bassVol:0.11, percVol:0.022,
      reverbAmt:0.82,
      percPat:[1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      melPat: [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,1,0],
      chordDiv:8, percFreq:58, percQ:0.9, percDur:0.25,
      melOctChance:0.08,
      melSequence: [
        // Frase A — descenso en Cm7, muy lento
        261.63, null, null, null,   null, null, null, null,
        220.00, null, null, null,   null, null, null, null,
        // Frase B — continúa, termina en tensión sin resolver
        196.00, null, null, null,   null, null, null, null,
        164.81, null, null, null,   null, null, null, null,
      ],
      melDur: 16.0,
      padOpts:  { filterHz:1200, filterQ:0.8, attack:0.25, release:1.0, detune:4, tremolo:2.5 },
      bassOpts: { filterHz:350,  filterQ:0.9, attack:0.20, release:0.9, detune:3 },
      melOpts:  { filterHz:1500, filterQ:0.7, attack:0.18 },
    },

    // ── MUERTE — Sepulcral · Am descendente · drones sine puros
    death: {
      bpm: 30,
      scale: [110.00, 116.54, 130.81, 123.47, 103.83, 98.00, 92.50],
      chords: [
        [110.00, 130.81, 155.56, 196.00],  // Am7
        [103.83, 123.47, 146.83, 185.00],  // Ab7
        [98.00,  116.54, 138.59, 174.61],  // Gm7
        [103.83, 123.47, 155.56, 196.00],  // Ab/Am
      ],
      bassNotes: [55.00, 51.91, 49.00, 51.91],
      padType:'sine', melType:'sine',
      padVol:0.038, melVol:0.048, bassVol:0.085, percVol:0.010,
      reverbAmt:0.92,
      percPat:[1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      melPat: [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      chordDiv:16, percFreq:48, percQ:1.4, percDur:0.50,
      melOctChance:0.0,
      melSequence: [
        // Una sola nota muy larga, silencio, otra más baja
        130.81, null, null, null,   null, null, null, null,
        null,   null, null, null,   null, null, null, null,
        123.47, null, null, null,   null, null, null, null,
        null,   null, null, null,   null, null, null, null,
      ],
      melDur: 22.0,
      padOpts:  { filterHz:400,  filterQ:0.6, attack:0.40, release:2.0, detune:2 },
      bassOpts: { filterHz:180,  filterQ:0.7, attack:0.35, release:1.8, detune:1 },
      melOpts:  { filterHz:600,  filterQ:0.5, attack:0.35 },
    },

    // ── MENÚ — inspirado en "Hide" (Dorian Concept · Yamaha CS01)
    //    Escala Dórica en A · Am→G→Fmaj7→Em · 76bpm
    //    Melodía determinística (motivo fijo, no aleatorio)
    //    Sine puro detunado = timbre CS01 · reverb largo · sin percusión
    menu: {
      bpm: 76,
      // A Dorian: A B C D E F# G
      scale: [110.00, 123.47, 130.81, 146.83, 164.81, 185.00, 196.00,
              220.00, 246.94, 261.63, 293.66, 329.63, 369.99, 392.00,
              440.00, 493.88, 523.25, 587.33, 659.25],
      chords: [
        [110.00, 164.81, 220.00, 293.66],  // Am7
        [98.00,  146.83, 196.00, 261.63],  // Gmaj
        [87.31,  130.81, 185.00, 261.63],  // Fmaj7
        [82.41,  123.47, 164.81, 246.94],  // Em
      ],
      bassNotes: [55.00, 49.00, 43.65, 41.20],
      padType:'sine', melType:'sine',
      padVol:0.020, melVol:0.000, bassVol:0.055, percVol:0.000,
      reverbAmt:0.93,
      percPat:[0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      melPat: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      chordDiv:16, percFreq:1800, percQ:8, percDur:0.04,
      melOctChance:0.0,
      // Secuencia fija tipo "Hide": motivo descendente en A Dórico
      // null = silencio (pausa expresiva)
      melSequence: [
        659.25, null, 587.33, 493.88,   // E5 — D5 B4  (frase 1)
        null,   440.00, null, 392.00,   //     A4    G4
        329.63, null, 293.66, null,     // E4    D4
        220.00, null, null,  null,      // A3  (reposo largo)
        493.88, null, 440.00, 369.99,   // B4    A4  F#4 (frase 2)
        329.63, null, 293.66, 246.94,   // E4    D4  B3
        220.00, null, null,  null,      // A3  (reposo)
        null,   null, 329.63, 369.99,  //          E4  F#4 (gancho)
      ],
      melDur: 9.5,  // multiplicador de stepLen para duración de nota
    },

    // ── VICTORIA — Fanfare ascendente (one-shot)
    victory: {
      bpm: 120,
      scale: [261.63, 329.63, 392.00, 523.25, 659.25],
      chords: [[261.63,329.63,392.00]],
      bassNotes:[130.81],
      padType:'triangle', melType:'triangle',
      padVol:0.08, melVol:0.14, bassVol:0.12, percVol:0.1,
      reverbAmt:0.5,
      percPat:[1,0,1,0,1,0,1,0,0,0,0,0,0,0,0,0],
      melPat: [1,0,0,1,0,0,1,0,1,0,0,0,0,0,0,0],
      chordDiv:8, percFreq:300, percQ:0.3, percDur:0.06,
      melOctChance:0.5,
      melSequence: [
        // Fanfare ascendente — do-mi-sol-do5 (C mayor, festivo)
        261.63, null, 329.63, null,   392.00, null, 523.25, null,
        659.25, null, null,   null,   null,   null, null,   null,
        // Reprise breve + silencio final
        392.00, null, 523.25, null,   659.25, null, null,   null,
        null,   null, null,   null,   null,   null, null,   null,
      ],
      melDur: 4.0,
      padOpts:  { filterHz:6000, filterQ:0.3, attack:0.03, release:0.2, detune:8, chorus:10 },
      bassOpts: { filterHz:1200, filterQ:0.4, attack:0.02, release:0.2, detune:5 },
      melOpts:  { filterHz:7000, filterQ:0.2, attack:0.02 },
    },
  };

  // ── INIT ────────────────────────────────────────────
  function init() {
    if (initialized) { if (ctx.state === 'suspended') ctx.resume(); return; }
    initialized = true;

    ctx = new (window.AudioContext || window.webkitAudioContext)();

    // Filtro maestro para hora del día
    masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 9000;
    masterFilter.Q.value = 0.7;
    masterFilter.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(masterFilter);

    // Reverb (impulso sintético)
    const dur = 3.8, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++)
        d[i] = (Math.random()*2-1) * Math.pow(1 - i/len, 1.8);
    }
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = buf;

    reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.5;
    reverbNode.connect(reverbGain);
    reverbGain.connect(masterFilter);
  }

  // ── PLAY NOTE — pad/bajo genérico con timbre configurable ──
  // opts: { filterHz, filterQ, filterType, attack, release, detune, tremolo }
  function playNote(freq, type, vol, t, dur, sendToReverb, opts) {
    if (!ctx) return;
    opts = opts || {};

    const osc  = ctx.createOscillator();
    const env  = ctx.createGain();
    const flt  = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.value = freq;
    // Detune: configurable por zona (0 = limpio, alto = más orgánico/rústico)
    const detuneRange = opts.detune !== undefined ? opts.detune : 8;
    osc.detune.value = (Math.random()-0.5) * detuneRange;

    // Filtro: configurable por zona
    flt.type = opts.filterType || 'lowpass';
    flt.frequency.value = opts.filterHz !== undefined ? opts.filterHz
      : (type === 'sawtooth' ? 1200 : type === 'square' ? 1800 : 4000);
    flt.Q.value = opts.filterQ !== undefined ? opts.filterQ : 0.8;

    // Envolvente ADSR simplificado
    const att = opts.attack !== undefined ? opts.attack : Math.min(0.06, dur*0.12);
    const rel = opts.release !== undefined ? opts.release : Math.min(0.35, dur*0.35);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + att);
    env.gain.setValueAtTime(vol, t + dur - rel);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    // Tremolo suave opcional (para strings/pad orgánico)
    if (opts.tremolo && opts.tremolo > 0) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = opts.tremolo;   // Hz de modulación
      lfoGain.gain.value  = vol * 0.12;     // profundidad: 12% del volumen
      lfo.connect(lfoGain);
      lfoGain.connect(env.gain);
      lfo.start(t); lfo.stop(t + dur + 0.1);
    }

    osc.connect(flt); flt.connect(env);
    env.connect(masterGain);
    if (sendToReverb) env.connect(reverbNode);

    // Segunda voz detuneada muy suave (chorus natural para pads)
    if (opts.chorus) {
      const osc2 = ctx.createOscillator();
      const env2 = ctx.createGain();
      osc2.type = type;
      osc2.frequency.value = freq;
      osc2.detune.value = opts.chorus;  // cents de separación
      env2.gain.setValueAtTime(0.0001, t);
      env2.gain.linearRampToValueAtTime(vol * 0.35, t + att);
      env2.gain.setValueAtTime(vol * 0.35, t + dur - rel);
      env2.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc2.connect(flt); flt.connect(env2);
      env2.connect(masterGain);
      if (sendToReverb) env2.connect(reverbNode);
      osc2.start(t); osc2.stop(t + dur + 0.05);
    }

    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // ── NOTA DE MELODÍA — afinación exacta, timbre configurable por zona
  function playMelNote(freq, type, vol, t, dur, sendToReverb, opts) {
    if (!ctx) return;
    opts = opts || {};

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const flt = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = 0;  // melodía: siempre afinación exacta

    flt.type = 'lowpass';
    flt.frequency.value = opts.filterHz !== undefined ? opts.filterHz
      : (type === 'square' ? 2200 : type === 'sawtooth' ? 1400 : 5000);
    flt.Q.value = opts.filterQ !== undefined ? opts.filterQ : 0.6;

    const att = opts.attack !== undefined ? opts.attack : Math.min(0.02, dur * 0.08);
    const rel = Math.min(0.28, dur * 0.32);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + att);
    env.gain.setValueAtTime(vol, t + dur - rel);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(flt); flt.connect(env);
    env.connect(masterGain);
    if (sendToReverb) env.connect(reverbNode);

    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // ── PERCUSIÓN (ruido filtrado) ───────────────────────
  function playPerc(freq, q, vol, t, dur) {
    if (!ctx) return;
    const bsz = Math.ceil(ctx.sampleRate * (dur + 0.05));
    const nb = ctx.createBuffer(1, bsz, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i=0;i<bsz;i++) d[i]=Math.random()*2-1;

    const src = ctx.createBufferSource();
    src.buffer = nb;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq;
    flt.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(env); env.connect(masterGain);
    src.start(t); src.stop(t + dur + 0.05);
  }

  // ── SFX ─────────────────────────────────────────────
  function sfx(type) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    if (type === 'attack') {
      playPerc(800, 0.5, 0.25, t, 0.05);
      playPerc(400, 0.3, 0.15, t+0.02, 0.06);
    } else if (type === 'magic') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f,i) => {
        playNote(f, 'sine', 0.1, t + i*0.04, 0.2, true);
      });
    } else if (type === 'heal') {
      [523.25, 659.25, 783.99].forEach((f,i) => {
        playNote(f, 'triangle', 0.08, t + i*0.07, 0.4, true);
      });
    } else if (type === 'hit') {
      playPerc(120, 0.8, 0.22, t, 0.08);
      playPerc(60,  1.2, 0.15, t+0.01, 0.12);
    } else if (type === 'crit') {
      playPerc(600, 0.4, 0.28, t, 0.04);
      playPerc(200, 0.5, 0.22, t+0.01, 0.1);
      playNote(1046.5, 'square', 0.07, t, 0.15, true);
    } else if (type === 'miss') {
      playPerc(200, 0.3, 0.08, t, 0.05);
    } else if (type === 'levelup') {
      [261.63,329.63,392.00,523.25,659.25,783.99].forEach((f,i) => {
        playNote(f, 'triangle', 0.14, t+i*0.08, 0.35, true);
      });
    } else if (type === 'item') {
      [880, 1108.73].forEach((f,i) => {
        playNote(f, 'sine', 0.09, t+i*0.06, 0.25, true);
      });
    } else if (type === 'save') {
      playNote(880, 'sine', 0.07, t, 0.15, false);
      playNote(1046.5, 'sine', 0.05, t+0.1, 0.15, false);
    }
  }

  // ── CAPAS DE CLIMA ───────────────────────────────────
  function stopWeatherNodes() {
    thunderActive = false;
    weatherNodes.forEach(n => {
      try { n.stop(); } catch(e) { console.warn('[audio] error al detener nodo de clima:', e); }
    });
    weatherNodes = [];
  }

  function startWeatherLayer(weather) {
    if (!ctx || muted || weather === 'despejado') return;
    const t = ctx.currentTime + 0.1;

    function makeRainLoop(vol, freqLo, freqHi, dur) {
      const schedule = () => {
        if (!ctx || muted) return;
        const bsz = Math.ceil(ctx.sampleRate * dur);
        const nb = ctx.createBuffer(2, bsz, ctx.sampleRate);
        for (let ch=0;ch<2;ch++) {
          const d = nb.getChannelData(ch);
          for (let i=0;i<bsz;i++) d[i]=Math.random()*2-1;
        }
        const src = ctx.createBufferSource();
        src.buffer = nb;
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'bandpass';
        lpf.frequency.value = (freqLo+freqHi)/2;
        lpf.Q.value = 0.4;
        const hpf = ctx.createBiquadFilter();
        hpf.type = 'highpass';
        hpf.frequency.value = freqLo;
        const env = ctx.createGain();
        env.gain.setValueAtTime(vol * 0.0001, ctx.currentTime);
        env.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.5);
        src.connect(lpf); lpf.connect(hpf); hpf.connect(env);
        env.connect(masterGain);
        src.start(ctx.currentTime);
        weatherNodes.push(src);
        src.onended = () => { schedule(); };
        src.stop(ctx.currentTime + dur);
      };
      schedule();
    }

    if (weather === 'lluvia') {
      makeRainLoop(0.14, 800, 5000, 4.0);
      makeRainLoop(0.07, 200, 800, 4.0);
    } else if (weather === 'tormenta') {
      makeRainLoop(0.22, 600, 6000, 3.0);
      makeRainLoop(0.12, 100, 600, 3.0);
      // Truenos aleatorios — controlados por flag para evitar acumulación
      thunderActive = true;
      const thunder = () => {
        if (!ctx || muted || !thunderActive) return;
        const delay = 4000 + Math.random() * 14000;
        setTimeout(() => {
          if (!ctx || muted || !thunderActive) return;
          const tc = ctx.currentTime;
          playPerc(45, 2.5, 0.35, tc, 1.8);
          playPerc(30, 1.8, 0.22, tc+0.05, 2.2);
          playPerc(25, 1.2, 0.14, tc+0.3, 3.0);
          thunder();
        }, delay);
      };
      thunder();
    } else if (weather === 'niebla') {
      makeRainLoop(0.04, 300, 1200, 5.0);
      // Filtro extra de niebla sobre el master
      if (masterFilter) {
        masterFilter.frequency.cancelScheduledValues(ctx.currentTime);
        masterFilter.frequency.linearRampToValueAtTime(650, ctx.currentTime + 2.0);
      }
    } else if (weather === 'nieve') {
      // Tintineos cristalinos de nieve
      const snowTinkle = () => {
        if (!ctx || muted) return;
        const delay = 800 + Math.random() * 3000;
        setTimeout(() => {
          if (!ctx || muted) return;
          const tc = ctx.currentTime;
          const freqs = [1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
          const f = freqs[Math.floor(Math.random() * freqs.length)];
          playNote(f, 'sine', 0.06 + Math.random()*0.04, tc, 0.3 + Math.random()*0.4, true);
          snowTinkle();
        }, delay);
      };
      snowTinkle();
      makeRainLoop(0.025, 2000, 8000, 4.5);
    }
  }

  // ── APLICAR MODIFICADOR DE HORA ───────────────────────
  function applyTimeMod(time) {
    if (!ctx) return;
    const mod = TIME_MODS[time] || TIME_MODS['dia'];
    timeBpmMult = mod.bpmMult;

    // Ajustar filtro maestro para hora del día
    // (pero solo si el clima no lo sobreescribió)
    if (currentWeather !== 'niebla' && masterFilter) {
      masterFilter.frequency.cancelScheduledValues(ctx.currentTime);
      masterFilter.frequency.linearRampToValueAtTime(mod.filterHz, ctx.currentTime + 2.5);
    }

    // Ajustar reverb por hora
    if (reverbGain) {
      const trk = TRACKS[currentState];
      if (trk) {
        const rev = Math.min(0.95, trk.reverbAmt + mod.reverbBonus);
        reverbGain.gain.cancelScheduledValues(ctx.currentTime);
        reverbGain.gain.linearRampToValueAtTime(rev * volumeLevel * mod.volMult * 0.55, ctx.currentTime + 2.0);
      }
    }

    // Ajustar volumen maestro por hora
    if (masterGain) {
      const mod2 = mod.volMult;
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(volumeLevel * mod2, ctx.currentTime + 2.0);
    }
  }

  // ── RESOLVER ESTADO AMBIENTAL POR ZONA + HORA + CLIMA ─
  function updateAmbientMusic(zone, time, weather) {
    if (!initialized) init();
    currentZone = zone;
    currentTime = time || 'dia';
    currentWeather = weather || 'despejado';

    // Si estamos en combate u otro estado especial, solo actualizar clima
    const specialStates = ['combat','combat_boss','dramatic','death','victory'];
    if (specialStates.includes(currentState)) {
      stopWeatherNodes();
      startWeatherLayer(currentWeather);
      return;
    }

    const baseTrack = ZONE_TRACK[zone] || 'calm';
    const isBoss = zone === 'trono_umbral';

    // Reiniciar clima
    stopWeatherNodes();

    // Transición suave al nuevo track
    setState(baseTrack, false);
    applyTimeMod(currentTime);

    setTimeout(() => {
      startWeatherLayer(currentWeather);
    }, 400);

    // Notificación musical (sutil)
    const mod = TIME_MODS[currentTime] || {};
    const label = mod.label || '';
    if (zone && zone !== currentZone) {
      showMusicLabel(TRACKS[baseTrack] ? `${label} ${zoneTrackName(baseTrack)}` : '');
    }
  }

  function zoneTrackName(track) {
    const names = {
      altar:'Altar de Invocación', forest:'Bosque de Ceniza',
      town:'Pueblo del Velo', ruins:'Ruinas Antiguas',
      swamp:'Pantano Silente', tower:'Torre del Eco',
      dungeon:'Minas Profundas', temple:'Templo Olvidado',
      necro:'Valle de los Muertos', summit:'Cumbre de la Tormenta',
      forge:'Forja del Dragón', throne:'Trono del Umbral',
      calm:'Campamento', combat:'Combate', dramatic:'Drama',
    };
    return names[track] || track;
  }

  function showMusicLabel(text) {
    // No-op si no hay elemento — puede añadirse al HTML
    const el = document.getElementById('music-label');
    if (!el || !text) return;
    el.textContent = `♪ ${text}`;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 3000);
  }

  // ── SCHEDULER ────────────────────────────────────────
  function scheduler() {
    // Resincronizar si el contexto estuvo suspendido y nextNoteTime quedó muy atrás
    if (ctx && ctx.state === 'running' && nextNoteTime < ctx.currentTime - 0.5) {
      nextNoteTime = ctx.currentTime + 0.05;
      stepCount = 0;
    }
    if (!ctx || !currentState || currentState === 'off') return;
    const trk = TRACKS[currentState];
    if (!trk) return;

    // — BPM INTERPOLATION —
    // targetBpm se actualiza en setState(); currentBpm converge hacia él suavemente.
    // Cada tick del scheduler (~50ms) avanzamos BPM_LERP fracción del delta.
    const rawTarget = trk.bpm * timeBpmMult;
    if (Math.abs(currentBpm - rawTarget) > 0.25) {
      currentBpm += (rawTarget - currentBpm) * BPM_LERP;
    } else {
      currentBpm = rawTarget;  // snap final para evitar arrastre infinito
    }

    const stepLen = 60 / currentBpm / 4;

    while (nextNoteTime < ctx.currentTime + LOOKAHEAD) {
      const step = stepCount % 16;
      scheduleStep(trk, nextNoteTime, step, stepLen);
      nextNoteTime += stepLen;
      stepCount++;
    }
  }

  function playCS01(freq, vol, t, dur) {
    // Sonido tipo Yamaha CS01: sine principal + sine detuneado +5ct
    // Attack lento (80ms), sustain largo, release suave — con reverb profundo
    if (!ctx || !freq) return;
    const detunes = [0, 5, -3];
    detunes.forEach((det, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = det;
      flt.type = 'lowpass';
      flt.frequency.value = 1400;
      flt.Q.value = 0.6;
      const vols = [vol, vol * 0.22, vol * 0.12];
      const att = 0.08;
      const rel = Math.min(0.9, dur * 0.4);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vols[i], t + att);
      env.gain.setValueAtTime(vols[i], t + dur - rel);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(flt); flt.connect(env);
      env.connect(masterGain);
      env.connect(reverbNode);
      osc.start(t); osc.stop(t + dur + 0.05);
    });
  }

  function scheduleStep(trk, t, step, stepLen) {
    const isCombat = currentState === 'combat' || currentState === 'combat_boss';

    // — PERCUSIÓN
    if (trk.percPat[step]) {
      playPerc(trk.percFreq, trk.percQ, trk.percVol, t, trk.percDur);
    }

    // — BOMBO en combat (pasos 0 y 8)
    if (isCombat && (step === 0 || step === 8)) {
      playPerc(52, 2.2, 0.28, t, 0.18);
      playPerc(38, 1.5, 0.18, t + 0.01, 0.22);
    }

    // — BAJO + PAD (cada chordDiv pasos)
    if (step % trk.chordDiv === 0) {
      const ci = Math.floor(step / trk.chordDiv) % 4;
      const bFreq = trk.bassNotes[ci] || trk.bassNotes[0];
      const bDur  = stepLen * trk.chordDiv * 0.88;

      // Bajo con timbre propio de la zona
      const bOpts = trk.bassOpts || {};
      playNote(bFreq, 'sine', trk.bassVol, t, bDur, true, bOpts);

      // — PAD / ACORDE con timbre de zona
      const chord = trk.chords[ci % trk.chords.length];
      const pDur  = stepLen * trk.chordDiv * 0.92;
      const pOpts = trk.padOpts || {};
      chord.forEach(f => {
        playNote(f, trk.padType, trk.padVol, t, pDur, true, pOpts);
        // Octava superior suave — solo en tracks ambientales lentos
        if (!isCombat && trk.reverbAmt > 0.5) {
          playNote(f * 2, trk.padType, trk.padVol * 0.22, t, pDur, true,
            { ...pOpts, chorus: undefined, tremolo: undefined });
        }
      });
      padPhase = (padPhase + 1) % 4;
    }

    // — MELODÍA: todos los tracks ahora usan melSequence (motivos fijos memorables)
    if (trk.melSequence) {
      // Avanzar la secuencia en cada paso par (cada corchea)
      if (step % 2 === 0) {
        const seq = trk.melSequence;
        const seqStep = menuMelSeqIdx % seq.length;
        const freq = seq[seqStep];
        menuMelSeqIdx++;

        if (freq !== null && freq !== undefined) {
          const noteDur = stepLen * (trk.melDur || 8);
          const isMenuTrack = currentState === 'menu';

          const mOpts = trk.melOpts || {};
          if (isMenuTrack) {
            // Menú: timbre CS01 especial (Yamaha sine detunado)
            playCS01(freq, 0.072, t, noteDur);
          } else if (isCombat) {
            // Combate: melodía seca y agresiva con timbre de zona
            playMelNote(freq, trk.melType, trk.melVol, t, noteDur, false, mOpts);
            playMelNote(freq, trk.melType, trk.melVol * 0.15, t + 0.012, noteDur * 0.88, true, mOpts);
          } else {
            // Ambientales: melodía con reverb y timbre de zona
            playMelNote(freq, trk.melType, trk.melVol, t, noteDur, true, mOpts);
            // Octava superior muy suave (solo en tracks lentos con alta melOctChance)
            if (trk.melOctChance > 0.3 && Math.random() < 0.25) {
              playMelNote(freq * 2, trk.melType, trk.melVol * 0.18, t + 0.02, noteDur * 0.7, true, mOpts);
            }
          }
        }
      }
    }
  }

  function startScheduler() {
    stopScheduler();
    if (!ctx) return;
    nextNoteTime = ctx.currentTime + 0.05;
    stepCount = 0; padPhase = 0; menuMelSeqIdx = 0;
    // Al (re)iniciar el scheduler, sincronizar currentBpm al track actual
    // para evitar el lerp desde 76 si ya estamos en otro BPM
    if (currentState && TRACKS[currentState]) {
      currentBpm = TRACKS[currentState].bpm * timeBpmMult;
    }
    schedulerTimer = setInterval(scheduler, INTERVAL);
  }

  function stopScheduler() {
    if (schedulerTimer) { clearInterval(schedulerTimer); schedulerTimer = null; }
  }

  // ── TRANSICIÓN DE ESTADO ─────────────────────────────
  function setState(newState, instant=false) {
    if (!initialized) init();
    if (ctx.state === 'suspended') ctx.resume();
    if (currentState === newState && newState !== 'victory') return;

    const prev = currentState;
    currentState = newState;

    if (muted) return;

    if (newState === 'off') {
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime+1.5);
      reverbGain.gain.linearRampToValueAtTime(0, ctx.currentTime+1.5);
      stopScheduler();
      return;
    }

    const trk = TRACKS[newState];
    if (!trk) return;

    const mod = TIME_MODS[currentTime] || TIME_MODS['dia'];
    const isAmbient = !['combat','combat_boss','dramatic','death','victory'].includes(newState);
    const volTarget = volumeLevel * (isAmbient ? mod.volMult : 1.0);

    // — FADE DURATION según tipo de transición —
    // Instante (menú, death): 0.1s
    // Combate: entrada rápida 0.4s, salida lenta 1.5s
    // Normal: 1.8s (ambient→ambient)
    const isToCombat   = newState === 'combat' || newState === 'combat_boss';
    const isFromCombat = prev === 'combat' || prev === 'combat_boss';
    const fadeDur = instant ? 0.1
      : isToCombat    ? 0.4
      : isFromCombat  ? 1.5
      : 1.8;

    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(volTarget, ctx.currentTime + fadeDur);
    reverbGain.gain.cancelScheduledValues(ctx.currentTime);
    const revAmt = Math.min(0.95, trk.reverbAmt + (isAmbient ? mod.reverbBonus : 0));
    reverbGain.gain.linearRampToValueAtTime(revAmt * volTarget * 0.55, ctx.currentTime + fadeDur);

    // — BPM TRANSITION —
    // Si NO hay scheduler activo → primera vez, arrancar con BPM exacto (sin lerp)
    // Si hay scheduler activo → solo cambiar currentState; el scheduler lerpea al nuevo BPM
    if (!schedulerTimer) {
      // Primera vez o tras stop: inicializar currentBpm al nuevo track directamente
      currentBpm = trk.bpm * timeBpmMult;
      startScheduler();
    } else {
      // Scheduler ya corriendo: no lo reiniciamos.
      // El lerp en scheduler() se encarga de la transición de tempo.
      // Sí reseteamos el índice de melodía para que el nuevo track empiece desde el inicio.
      menuMelSeqIdx = 0;
    }

    // Victory es un one-shot: toca y vuelve al estado de zona
    if (newState === 'victory') {
      if (!schedulerTimer) startScheduler();
      menuMelSeqIdx = 0;
      setTimeout(() => {
        if (currentState === 'victory') {
          const base = ZONE_TRACK[currentZone] || 'calm';
          setState(base);
          applyTimeMod(currentTime);
        }
      }, 4200);
      return;
    }
  }

  function setVolume(v) {
    volumeLevel = Math.max(0, Math.min(1, v));
    if (!masterGain) return;
    const mod = TIME_MODS[currentTime] || TIME_MODS['dia'];
    const isAmbient = !['combat','combat_boss','dramatic','death','victory'].includes(currentState);
    const target = muted ? 0 : volumeLevel * (isAmbient ? mod.volMult : 1.0);
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(target, ctx.currentTime+0.2);
  }

  function toggleMute() {
    muted = !muted;
    if (!masterGain) return;
    const mod = TIME_MODS[currentTime] || TIME_MODS['dia'];
    const isAmbient = !['combat','combat_boss','dramatic','death','victory'].includes(currentState);
    const target = muted ? 0 : volumeLevel * (isAmbient ? mod.volMult : 1.0);
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(target, ctx.currentTime+0.3);
    reverbGain.gain.cancelScheduledValues(ctx.currentTime);
    reverbGain.gain.linearRampToValueAtTime(muted?0:0.3, ctx.currentTime+0.3);
    if (!muted && ctx.state==='suspended') ctx.resume();
    if (muted) stopWeatherNodes();
    else startWeatherLayer(currentWeather);
    return muted;
  }

  function isMuted() { return muted; }

  // ── MENU MUSIC ───────────────────────────────────────
  let menuActive = false;

  function startMenuMusic() {
    if (menuActive) return;
    menuActive = true;
    // Usar init() unificado en lugar de duplicar la construcción del grafo
    if (!initialized) init();
    if (ctx.state === 'suspended') ctx.resume();
    setState('menu', true);
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(volumeLevel * 0.68, ctx.currentTime + 3.2);
  }

  function stopMenuMusic() {
    if (!menuActive) return;
    menuActive = false;
    if (!ctx) return;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.0);
    setTimeout(() => {
      if (schedulerTimer) { clearInterval(schedulerTimer); schedulerTimer = null; }
    }, 1100);
  }

  // ── MOBILE AUDIO RESILIENCE ─────────────────────────
  // 1. iOS unlock: resume ctx en cualquier gesto del usuario
  function _unlockOnGesture() {
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        // Relanzar scheduler si estaba activo y se cayó
        if (currentState && currentState !== 'off' && !schedulerTimer) {
          nextNoteTime = ctx.currentTime + 0.05;
          schedulerTimer = setInterval(scheduler, INTERVAL);
        }
      });
    }
  }

  // Los listeners siguientes solo tienen sentido en un entorno con AudioContext.
  if (typeof document !== 'undefined' && typeof window !== 'undefined' && typeof window.AudioContext !== 'undefined') {
    // Escuchar cualquier interacción para desbloquear
    ['touchstart','touchend','mousedown','keydown'].forEach(ev => {
      document.addEventListener(ev, _unlockOnGesture, { passive: true, once: false });
    });

    // 2. visibilitychange: pausar/reanudar limpiamente
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) {
        // Pantalla apagada o cambio de app — suspender contexto
        ctx.suspend();
        stopScheduler();
      } else {
        // Regreso — reanudar y resincronizar scheduler
        ctx.resume().then(() => {
          if (currentState && currentState !== 'off' && !muted) {
            // Resincronizar nextNoteTime con el tiempo actual real
            nextNoteTime = ctx.currentTime + 0.05;
            stepCount = 0;  // evitar salto de notas acumuladas
            if (!schedulerTimer) {
              schedulerTimer = setInterval(scheduler, INTERVAL);
            }
          }
        });
      }
    });

    // 3. pageshow/pagehide para bfcache en Safari móvil
    window.addEventListener('pagehide', () => {
      if (ctx) ctx.suspend();
      stopScheduler();
    });
    window.addEventListener('pageshow', (e) => {
      if (!ctx) return;
      ctx.resume().then(() => {
        if (currentState && currentState !== 'off' && !muted && !schedulerTimer) {
          nextNoteTime = ctx.currentTime + 0.05;
          stepCount = 0;
          schedulerTimer = setInterval(scheduler, INTERVAL);
        }
      });
    });

    // 4. watchdog: relanzar scheduler si murió por inactividad del sistema
    setInterval(() => {
      if (!ctx || !currentState || currentState === 'off' || muted) return;
      if (ctx.state === 'running' && !schedulerTimer) {
        // Scheduler murió sin que nadie lo note — relanzar
        nextNoteTime = ctx.currentTime + 0.05;
        stepCount = 0;
        schedulerTimer = setInterval(scheduler, INTERVAL);
      }
    }, 3000);
  }

  return {
    /** Inicializa el contexto WebAudio y el grafo de nodos (master gain, reverb, filtro LP). */
    init,
    /**
     * Cambia el estado musical y selecciona el track correspondiente.
     * @param {string} newState - Estado ('exploration', 'combat', 'combat_boss', 'victory', 'death', 'menu', 'off')
     * @param {boolean} [instant=false] - Transición inmediata sin fade
     */
    setState,
    /** @param {number} v - Volumen (0.0 - 1.0) */
    setVolume,
    /** Alterna silencio on/off */
    toggleMute,
    /** @returns {boolean} true si está silenciado */
    isMuted,
    /**
     * Reproduce un efecto de sonido.
     * @param {string} type - Tipo ('hit', 'crit', 'heal', 'magic', 'attack', 'parry', 'dodge')
     */
    sfx,
    /**
     * Actualiza la música ambiental según zona, hora y clima.
     * @param {string} zone - ID de la zona actual
     * @param {string} time - Hora del día ('amanecer', 'dia', 'atardecer', 'noche')
     * @param {string} weather - Clima ('despejado', 'lluvia', 'tormenta', 'nieve')
     */
    updateAmbientMusic,
    /** Inicia la música del menú principal (loop melódico). */
    startMenuMusic,
    /** Detiene la música del menú y restaura el estado anterior. */
    stopMenuMusic,
  };
})();