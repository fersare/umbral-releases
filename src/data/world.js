// ═══════════════════════════════════════════════════════════
// DATOS DEL MUNDO: ROMANCE, ENEMIGOS, ZONAS, TIEMPO/CLIMA Y ECOS
// ═══════════════════════════════════════════════════════════

const ROMANCE_STAGES = [
  { id:'stranger',  label:'Desconocido', minAff:0,   hearts:0 },
  { id:'friend',    label:'Amigo/a',     minAff:15,  hearts:1 },
  { id:'crush',     label:'Interés',     minAff:35,  hearts:2 },
  { id:'lover',     label:'Amante',      minAff:55,  hearts:3 },
  { id:'partner',   label:'Pareja',      minAff:75,  hearts:4 },
  { id:'married',   label:'Cónyuge',     minAff:90,  hearts:5 },
];

const ENEMY_PATTERNS = {
  // Default pattern for any enemy
  default: {
    attacks: [
      { name:'Ataque', weight:60, dmgMult:1.0, type:'phys' },
      { name:'Golpe fuerte', weight:25, dmgMult:1.6, type:'phys', chargeMsg:'⚠ El enemigo tensa sus músculos...' },
      { name:'Defensa', weight:15, dmgMult:0, type:'defend', selfHeal:0.05 },
    ],
    element: 'phys',
    weakness: null,
  },
  fire: {
    attacks: [
      { name:'Llamarada', weight:45, dmgMult:1.2, type:'fire' },
      { name:'Infierno', weight:20, dmgMult:2.2, type:'fire', chargeMsg:'⚠ ¡Llamas se acumulan peligrosamente!' },
      { name:'Bola de fuego', weight:25, dmgMult:1.5, type:'fire' },
      { name:'Guardia ígnea', weight:10, dmgMult:0, type:'defend', selfHeal:0.08 },
    ],
    element: 'fire', weakness: 'ice',
  },
  ice: {
    attacks: [
      { name:'Estaca de hielo', weight:45, dmgMult:1.3, type:'ice' },
      { name:'Ventisca', weight:20, dmgMult:2.0, type:'ice', chargeMsg:'⚠ El aire se congela a tu alrededor...' },
      { name:'Toque gélido', weight:25, dmgMult:1.1, type:'ice', effect:'slow' },
      { name:'Coraza de escarcha', weight:10, dmgMult:0, type:'defend', selfHeal:0.1 },
    ],
    element: 'ice', weakness: 'fire',
  },
  dark: {
    attacks: [
      { name:'Rayo sombrío', weight:40, dmgMult:1.4, type:'dark' },
      { name:'Vacío devorador', weight:15, dmgMult:2.5, type:'dark', chargeMsg:'⚠ ¡La oscuridad se expande sin control!' },
      { name:'Maldición', weight:25, dmgMult:0.8, type:'dark', effect:'curse' },
      { name:'Drenar vida', weight:20, dmgMult:1.0, type:'dark', selfHeal:0.15 },
    ],
    element: 'dark', weakness: 'holy',
  },
  holy: {
    attacks: [
      { name:'Luz sagrada', weight:45, dmgMult:1.3, type:'holy' },
      { name:'Juicio divino', weight:15, dmgMult:2.3, type:'holy', chargeMsg:'⚠ Una energía celestial se concentra...' },
      { name:'Purificación', weight:20, dmgMult:1.0, type:'holy', effect:'dispel' },
      { name:'Bendición', weight:20, dmgMult:0, type:'defend', selfHeal:0.12 },
    ],
    element: 'holy', weakness: 'dark',
  },
  beast: {
    attacks: [
      { name:'Mordisco', weight:40, dmgMult:1.2, type:'phys' },
      { name:'Embestida brutal', weight:25, dmgMult:1.8, type:'phys', chargeMsg:'⚠ La bestia retrocede, preparando una carga...' },
      { name:'Zarpazo doble', weight:25, dmgMult:0.7, type:'phys', hits:2 },
      { name:'Aullido', weight:10, dmgMult:0, type:'buff', selfBuff:0.2 },
    ],
    element: 'phys', weakness: 'fire',
  },
};

const FALLBACK_ZONES = {
  zona_inicio:    { name:'Zona de Inicio',    x:50, y:60, color:'#9b72cf', icon:'🌀', connections:['ciudad_central','camino_norte'], desc:'Donde comenzó tu historia en este mundo.' },
  ciudad_central: { name:'Ciudad Central',    x:50, y:78, color:'#5dade2', icon:'🏙️', connections:['zona_inicio','mercado','templo'], desc:'El corazón del reino.' },
  camino_norte:   { name:'Camino Norte',      x:50, y:38, color:'#886644', icon:'🛤️', connections:['zona_inicio','ruinas','cima'], desc:'El camino hacia lo desconocido.' },
  mercado:        { name:'Mercado',           x:28, y:72, color:'#cc8844', icon:'🏪', connections:['ciudad_central'], desc:'Donde se intercambia información y recursos.' },
  templo:         { name:'Templo',            x:72, y:72, color:'#d4af37', icon:'🏛️', connections:['ciudad_central','ruinas'], desc:'El centro espiritual del mundo.' },
  ruinas:         { name:'Ruinas',            x:25, y:45, color:'#aa8855', icon:'🏚️', connections:['camino_norte','templo','abismo'], desc:'Los restos de lo que fue.' },
  cima:           { name:'La Cima',           x:72, y:22, color:'#6666cc', icon:'⛰️', connections:['camino_norte','destino_final'], desc:'El lugar más alto y peligroso.' },
  abismo:         { name:'El Abismo',         x:15, y:25, color:'#440044', icon:'🕳️', connections:['ruinas'], desc:'Donde van las verdades que nadie quiere ver.' },
  destino_final:  { name:'Destino Final',     x:50, y:5,  color:'#ff4444', icon:'🎯', connections:['cima'], desc:'El punto de convergencia de todo.' },
};


const REZERO_ZONES = {
  capital_lugunica:   { name:'Capital Real de Lugunica',  x:50, y:58, color:'#5dade2', icon:'🏙️', connections:['mansion_roswaal','carretera_lifaus','barrios_bajos','castillo_lugunica'], desc:'La capital del Reino de Lugunica.' },
  barrios_bajos:      { name:'Barrios Bajos',             x:35, y:72, color:'#8e44ad', icon:'🏘️', connections:['capital_lugunica'], desc:'Donde Subaru llegó por primera vez.' },
  mansion_roswaal:    { name:'Mansión de Roswaal',        x:25, y:38, color:'#9b72cf', icon:'🏰', connections:['capital_lugunica','bosque_elior','santuario_kremaldy'], desc:'La mansión donde viven Emilia, Rem y Ram.' },
  bosque_elior:       { name:'Bosque de Elior',           x:12, y:25, color:'#27ae60', icon:'🌲', connections:['mansion_roswaal'], desc:'El bosque donde duerme algo antiguo.' },
  santuario_kremaldy: { name:'El Santuario',              x:18, y:15, color:'#d4af37', icon:'⛩️', connections:['mansion_roswaal'], desc:'El lugar donde el tiempo se detiene.' },
  carretera_lifaus:   { name:'Carretera Lifaus',          x:65, y:45, color:'#7f8c8d', icon:'🛤️', connections:['capital_lugunica','ciudad_priestella'], desc:'El camino entre la capital y Priestella.' },
  ciudad_priestella:  { name:'Ciudad Priestella',        x:82, y:30, color:'#2980b9', icon:'🌊', connections:['carretera_lifaus'], desc:'La ciudad acuática del oeste.' },
  castillo_lugunica:  { name:'Castillo Real',            x:52, y:45, color:'#f39c12', icon:'👑', connections:['capital_lugunica'], desc:'La sede del poder del reino.' },
};

const TIME_CYCLE = ['amanecer','dia','atardecer','noche'];
const TIME_ICONS = { amanecer:'🌅', dia:'☀️', atardecer:'🌇', noche:'🌙' };
const TIME_LABELS = { amanecer:'Amanecer', dia:'Día', atardecer:'Atardecer', noche:'Noche' };
const WEATHER_ICONS = { despejado:'☀️', lluvia:'🌧️', tormenta:'⛈️', niebla:'🌫️', nieve:'❄️' };
const WEATHER_LABELS = { despejado:'Despejado', lluvia:'Lluvia', tormenta:'Tormenta', niebla:'Niebla', nieve:'Nieve' };


const ECO_PERSONALITIES = {
  kael:  { name:'Kael',     icon:'⚔️', color:'#c0392b', voice:'directa, sin adornos, guerrero', trigger:'combate o peligro físico' },
  lira:  { name:'Lira',     icon:'🔮', color:'#9b72cf', voice:'analítica, un poco fría, intelectual', trigger:'magia o conocimiento' },
  sael:  { name:'Sael',     icon:'🕯️', color:'#44bbff', voice:'infantil, miedosa pero valiente', trigger:'oscuridad o soledad' },
  vorn:  { name:'Vorn',     icon:'🩸', color:'#ff6600', voice:'furiosa, resentida, exige justicia', trigger:'traición o injusticia' },
  sera:  { name:'Sera',     icon:'🕊️', color:'#44ff88', voice:'diplomática, calma incluso en crisis', trigger:'conflicto social o negociación' },
  sexto: { name:'El Sexto', icon:'👁️', color:'#d4af37', voice:'es un espejo — repite lo que el jugador piensa pero al revés', trigger:'duda moral o decisión difícil' },
};

export { ROMANCE_STAGES, ENEMY_PATTERNS, FALLBACK_ZONES, REZERO_ZONES, TIME_CYCLE, TIME_ICONS, TIME_LABELS, WEATHER_ICONS, WEATHER_LABELS, ECO_PERSONALITIES };

