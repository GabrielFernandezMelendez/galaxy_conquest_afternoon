import { DIAS_TEMPORADA, Oficio, TAMANOS, Tamano, TIPOS, TipoPlaneta } from './catalogo';

/** Datos que comparten todos los jugadores de un universo. Con la semilla, cada dispositivo genera el mismo mapa. */
export interface Universo { codigo: string; nombre: string; tamano: Tamano; bots: boolean; abierto: boolean; ritmo: number; semilla: number; creado: number; creador: string; edicion?: number; /** Cuántos vecinos robot hay. Los universos de antes no lo dicen: `bots` los ponía todos o ninguno. */ robots?: number }
export interface Planeta { id: number; x: number; y: number; h: number; t: number; n: string; tipo: TipoPlaneta; de: number; natal: boolean; reservado: boolean; esp: Oficio | null; inf: { de: number; v: number } | null; va: boolean }
/** Colonias de los vecinos robot: calendario fijo por semilla, para que todos vean lo mismo sin servidor. */
export interface Asentamiento { plaza: number; planeta: number; t: number }
export interface Galaxia { planetas: Planeta[]; natales: Planeta[]; agenda: Asentamiento[]; radio: number }

export type Azar = () => number;
export function creaAzar(semilla: number): Azar {
  let a = semilla | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const distancia = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Con 1 irían a ritmo constante. Cuanto más alto, antes salen. */
const PRISA_ROBOT = 2;
const SILABAS = [['Bru', 'Mel', 'Tor', 'Ani', 'Pel', 'Oli', 'Sun', 'Kel', 'Mar', 'Fil', 'Nub', 'Cor', 'Lum', 'Zar', 'Tam'], ['ma', 'do', 'ri', 'na', 'lo', 'be', 'ti', 'sa'], ['', '', 'ra', 'nia', 'lia', 'dor', 'mar', 'to']];

/** Los robots se expanden como una persona: deprisa los primeros días y cada vez más despacio. No cambia el orden, así que cada uno se queda con los mismos planetas. */
const pronto = (t: number): number => { const fin = DIAS_TEMPORADA * 0.9 * 1440; return Math.round(fin * (t / fin) ** PRISA_ROBOT); };
export function generaGalaxia(semilla: number, tamano: Tamano): Galaxia {
  const azar = creaAzar(semilla), elige = <T>(l: readonly T[]): T => l[Math.floor(azar() * l.length)];
  const { plazas, planetas: total } = TAMANOS[tamano], radio = Math.sqrt(total / Math.PI), planetas: Planeta[] = [], nombres = new Set<string>(), tipos = Object.keys(TIPOS) as TipoPlaneta[];
  while (planetas.length < total) {
    const a = azar() * 2 * Math.PI, r = radio * Math.sqrt(azar()), pos = { x: r * Math.cos(a), y: r * Math.sin(a) };
    if (planetas.some((q) => distancia(pos, q) < 0.62)) continue;
    let n = ''; do n = elige(SILABAS[0]) + elige(SILABAS[1]) + elige(SILABAS[2]); while (nombres.has(n) && azar() < 0.98);
    nombres.add(n);
    planetas.push({ ...pos, id: planetas.length, n, tipo: elige(tipos), h: (azar() - 0.5) * 0.5, t: 0.13 + azar() * 0.08, de: -1, natal: false, reservado: false, esp: null, inf: null, va: false });
  }
  // Planetas natales lo más separados posible; después se ordenan por cercanía al primero, para que los amigos nazcan juntos
  const natales = [planetas.reduce((m, p) => (Math.abs(Math.hypot(p.x, p.y) - radio * 0.4) < Math.abs(Math.hypot(m.x, m.y) - radio * 0.4) ? p : m))];
  while (natales.length < plazas) {
    let mejor = planetas[0], d = -1;
    for (const p of planetas) { const c = Math.min(...natales.map((h) => distancia(p, h))); if (c > d) { d = c; mejor = p; } }
    natales.push(mejor);
  }
  const primero = natales[0];
  natales.sort((a, b) => distancia(a, primero) - distancia(b, primero));
  natales.forEach((p, i) => { p.t = 0.27; if (!i) p.tipo = 'bosque'; });
  // Calendario de los robots: cada uno funda de 3 a 8 colonias. Primero se reparten por toda la temporada y después `pronto` las adelanta
  const ocupados = new Set(natales.map((p) => p.id)), mios = natales.map((p) => [p]), citas: { plaza: number; t: number }[] = [], agenda: Asentamiento[] = [];
  for (let k = 1; k < plazas; k++) { const n = 3 + Math.floor(azar() * 6); for (let i = 0; i < n; i++) citas.push({ plaza: k, t: Math.round(((i + 0.25 + azar() * 0.9) / n) * DIAS_TEMPORADA * 0.9 * 1440) }); }
  for (const c of citas.sort((a, b) => a.t - b.t)) {
    const libre = planetas.filter((p) => !ocupados.has(p.id)).map((p) => ({ p, d: Math.min(...mios[c.plaza].map((m) => distancia(m, p))) })).sort((a, b) => a.d - b.d)[0];
    if (!libre || libre.d > 5) continue;
    ocupados.add(libre.p.id); mios[c.plaza].push(libre.p); agenda.push({ plaza: c.plaza, planeta: libre.p.id, t: pronto(c.t) });
  }
  return { planetas, natales, agenda, radio };
}

/** Vecinos robot que caben: todas las plazas menos la de quien crea el universo. */
export const maxRobots = (tamano: Tamano): number => TAMANOS[tamano].plazas - 1;
/** Plazas de los robots. Van repartidas por la lista, que está ordenada por cercanía: con pocos, siempre hay uno cerca y quedan huecos al lado para los amigos. */
export function plazasRobot(u: Pick<Universo, 'tamano' | 'bots' | 'robots'>): ReadonlySet<number> {
  const m = maxRobots(u.tamano), n = Math.min(m, Math.max(0, u.robots ?? (u.bots ? m : 0))); return new Set(Array.from({ length: n }, (_, i) => 1 + Math.floor((i * m) / n)));
}
/** Plaza para quien entra: la primera vacía y, si no quedan, la de un robot, que se marcha. -1 si está lleno de personas. Con `orden`, la primera libre de esa lista. */
export function plazaLibre(u: Pick<Universo, 'tamano' | 'bots' | 'robots'>, usadas: ReadonlySet<number>, orden?: readonly number[]): number {
  if (orden) return orden.find((i) => !usadas.has(i)) ?? -1;
  const robots = plazasRobot(u), libres = Array.from({ length: TAMANOS[u.tamano].plazas }, (_, i) => i).filter((i) => !usadas.has(i)); return libres.find((i) => !robots.has(i)) ?? libres[0] ?? -1;
}

const PALABRAS = ['LUNA', 'NOVA', 'VEGA', 'SOL', 'ORION', 'COMETA', 'ATLAS', 'HALO', 'LIRA', 'POLAR'], LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const nuevoCodigo = (azar: Azar): string => `${PALABRAS[Math.floor(azar() * PALABRAS.length)]}-${Array.from({ length: 5 }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('')}`;
/** Acepta el código escrito a mano o el enlace completo que lleva el QR. */
export function limpiaCodigo(texto: string): string { const m = /([A-Za-z]{3,6})[-\s]?([A-Za-z0-9]{5})\s*$/.exec(texto.trim().replace(/\?.*$/, '').replace(/\/$/, '')); return m ? `${m[1]}-${m[2]}`.toUpperCase() : ''; }
