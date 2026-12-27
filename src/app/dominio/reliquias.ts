import { TAMANOS } from './catalogo';
import { creaAzar, distancia, Galaxia, Planeta, Universo } from './galaxia';

/**
 * Reliquias: cinco poderes que aparecen a mitad de temporada en planetas antiguos que nadie puede colonizar.
 * Se descifran por fases, pagando saber e influencia. Quien acaba primero se queda el planeta, y la reliquia es siempre de quien tenga su planeta.
 */
export const IDS_RELIQUIA = ['reloj', 'puerta', 'campana', 'semilla', 'espejo'] as const;
export type IdReliquia = (typeof IDS_RELIQUIA)[number];
export interface Reliquia { readonly planeta: number; readonly id: IdReliquia }

/** Día de la temporada en que se ven. */
export const DIA_RELIQUIAS = 8;
export const FASES = 6, MINUTOS_FASE = 720;
/** Lo menos que cuesta una fase, aunque se produzca poco. */
export const MINIMO_FASE = { saber: 400, influencia: 40 } as const;
/** Parte de lo gastado que se recupera si otro acaba antes o se deja a medias. */
export const DEVUELVE = 0.5;
/** Todo lo que hacen. `espejo` es la última era de la que se puede aprender algo ajeno. */
export const PODER = { obras: 1, viajes: 0.5, descanso: 4, edificios: 3, espejo: 3 } as const;

/** Lo que cada persona publica de lo que está descifrando: planeta, cuándo acaba cada fase pagada y, si ayuda a un aliado, su plaza. */
export interface Cripta { p: number; f: number[]; k?: number }
/** Alguien que va a por una reliquia, solo o con sus aliados. `fin`: cuándo suma las seis fases, si no paga más nadie. */
export interface Carrera { /** Plaza que se la quedaría. */ de: number; /** Plaza de quien empezó. */ jefe: number; plazas: number[]; f: number[]; fin: number }

/** Planetas antiguos: uno de cada clase por cada doce jugadores, lo más repartidos posible. Nunca los que los robots van a colonizar ni los dos libres más cercanos a cada planeta natal. */
export function colocaReliquias(g: Galaxia, u: Pick<Universo, 'tamano'>): Reliquia[] {
  const cuantas = IDS_RELIQUIA.length * Math.max(1, Math.round(TAMANOS[u.tamano].plazas / 12)), no = new Set([...g.agenda.map((a) => a.planeta), ...g.natales.map((n) => n.id)]), libres = g.planetas.filter((p) => !no.has(p.id));
  for (const n of g.natales) for (const p of [...libres].sort((a, b) => distancia(a, n) - distancia(b, n) || a.id - b.id).slice(0, 2)) no.add(p.id);
  const l = libres.filter((p) => !no.has(p.id)), van: Planeta[] = []; if (!l.length) return [];
  van.push(l.reduce((m, p) => (Math.hypot(p.x, p.y) < Math.hypot(m.x, m.y) ? p : m)));
  while (van.length < Math.min(cuantas, l.length)) { let mejor = l[0], d = -1; for (const p of l) { const c = Math.min(...van.map((q) => distancia(p, q))); if (c > d) { d = c; mejor = p; } } van.push(mejor); }
  return van.map((p, i) => ({ planeta: p.id, id: IDS_RELIQUIA[i % IDS_RELIQUIA.length] }));
}
/** Los robots también descifran. A cada reliquia va el más cercano que no tenga otra: empieza en su semana y tarda bastante más que una persona. Sale de la semilla. */
export function criptasRobot(l: readonly Reliquia[], g: Galaxia, u: Pick<Universo, 'semilla'>, robots: ReadonlySet<number>): Map<number, Carrera> {
  const azar = creaAzar(u.semilla ^ 0x5e11), ocupados = new Set<number>(), m = new Map<number, Carrera>();
  for (const r of l) {
    const ini = (DIA_RELIQUIAS - 1 + 0.4 + azar() * 5) * 1440, paso = MINUTOS_FASE * (1.5 + azar() * 1.2), p = g.planetas[r.planeta]; let k = -1, d = Infinity;
    for (const x of robots) { const e = distancia(g.natales[x], p); if (!ocupados.has(x) && e < d) { d = e; k = x; } } if (k < 0) continue;
    ocupados.add(k); const f = Array.from({ length: FASES }, (_, i) => Math.round(ini + paso * (i + 1))); m.set(r.planeta, { de: k, jefe: k, plazas: [k], f, fin: f[FASES - 1] });
  } return m;
}
/** Junta a quienes descifran lo mismo. Los aliados que se ayudan suman sus fases; si acaban, se la queda quien más haya puesto. */
export function carreras(planeta: number, l: readonly { plaza: number; c?: Cripta | null }[]): Carrera[] {
  const m = new Map<number, { t: number; plaza: number }[]>();
  for (const { plaza, c } of l) { if (!c || c.p !== planeta || !Array.isArray(c.f)) continue; const k = c.k ?? plaza; m.set(k, [...(m.get(k) ?? []), ...c.f.filter(Number.isFinite).map((t) => ({ t, plaza }))]); }
  return [...m].map(([jefe, v]) => {
    const f = v.sort((a, b) => a.t - b.t || a.plaza - b.plaza).slice(0, FASES), n = new Map<number, number>(); for (const x of f) n.set(x.plaza, (n.get(x.plaza) ?? 0) + 1);
    const de = [...n].sort((a, b) => b[1] - a[1] || Number(b[0] === jefe) - Number(a[0] === jefe) || a[0] - b[0])[0]?.[0] ?? jefe; return { de, jefe, plazas: [...n.keys()], f: f.map((x) => x.t), fin: f[FASES - 1]?.t ?? Infinity };
  });
}
/** Fases acabadas en un momento. */
export const hechas = (c: { f: readonly number[] }, t: number): number => c.f.filter((x) => x <= t).length;
