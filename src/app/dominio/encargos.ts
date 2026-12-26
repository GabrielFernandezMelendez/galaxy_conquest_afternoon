import type { Coste, Edificio, Recurso, TipoPlaneta } from './catalogo';
import type { Azar } from './galaxia';

/** Habitantes de tu planeta que piden cosas. `cuerpo` es el aspecto que llevan en la escena y `sitio` la parcela junto a la que pasean. */
export type IdVecino = 'tila' | 'mei' | 'cosmo' | 'odo' | 'pia';
export const HABITANTES: Readonly<Record<IdVecino, { cuerpo: number; sitio: number }>> = { tila: { cuerpo: 3, sitio: 3 }, mei: { cuerpo: 7, sitio: 2 }, cosmo: { cuerpo: 0, sitio: 0 }, odo: { cuerpo: 11, sitio: 4 }, pia: { cuerpo: 4, sitio: 6 } };

export type Tarea = 'funda' | 'sube' | 'visita' | 'viajes' | 'nave' | 'caza' | 'estudia' | 'charla';
/** `que` concreta la tarea: el edificio que hay que subir (o `torre`, cualquier defensa) o el tipo de planeta donde fundar. */
export interface Encargo { de: IdVecino; tarea: Tarea; que?: string; nv?: number; pide: number; va: number; premio: Partial<Record<Recurso, number>>; cobrado: boolean }
/** Algo que acaba de pasar en la partida y que puede contar para un encargo. */
export interface Suceso { tarea: Tarea; que?: string; nv?: number }

export const ENCARGOS_DIA = 3;
export const CAMBIOS_ENCARGO = 1;
/** Los premios son pequeños a propósito: unos minutos de lo que ya produces, con un mínimo para los primeros días. */
export const MINUTOS_PREMIO = 45;
const MINIMO: Readonly<Record<Recurso, number>> = { cosecha: 150, cristal: 120, saber: 40, influencia: 5 };

/** Adornos para el planeta, en el orden en que se consiguen. No dan ninguna ventaja y se conservan entre temporadas. */
export const ADORNOS = ['farolillos', 'fuente', 'columpio', 'telescopio', 'hoguera', 'molinillos', 'picnic', 'globo', 'estatua', 'estanque', 'tiovivo', 'noria'] as const;
export type IdAdorno = (typeof ADORNOS)[number];
/** Dónde está cada adorno: dirección desde el centro del planeta (longitud y latitud) y giro, en radianes. */
export interface Adorno { id: IdAdorno; lo: number; la: number; giro: number }
/** Sitio de cada adorno nada más conseguirlo: junto a las parcelas, donde el suelo es llano y no hay árboles. */
const SITIOS: Readonly<Record<IdAdorno, readonly [lo: number, la: number, giro: number]>> = {
  farolillos: [0.17, 0.19, 0.2], fuente: [-0.2, 0.36, 0], columpio: [0.24, 0.62, -0.5], telescopio: [0.18, 0.9, 0.6], hoguera: [-0.58, 0.02, 0], molinillos: [-0.26, 0.66, 0.3], picnic: [0.55, 0.24, 0.4], globo: [-0.6, 0.62, 0], estatua: [0.52, -0.1, -0.2], estanque: [-0.2, -0.22, 0], tiovivo: [0.62, 0.42, 0], noria: [-0.92, 0.3, 0.7],
};
export const estrena = (id: IdAdorno): Adorno => ({ id, lo: SITIOS[id][0], la: SITIOS[id][1], giro: SITIOS[id][2] });

/** Lo que hay que saber de la partida para pedir solo cosas que se pueden hacer hoy. */
export interface Situacion {
  /** Nivel más bajo de cada edificio del planeta natal que ahora mismo no está en obras. */ niveles: Partial<Record<Edificio, number>>; /** Queda alguna parcela libre en el natal. */ hueco: boolean;
  /** Tipos de planeta libre a los que se llega. */ biomas: readonly TipoPlaneta[]; colonia: Coste; /** Hay un vecino al alcance. */ vecino: boolean; /** Conoce ya a alguien con quien hablar. */ conocido: boolean;
  /** Coste de la nave de transporte más barata que puede hacer. */ nave: Coste; caza: Coste | null; /** Puede empezar a estudiar algo antes de que acabe el día. */ estudio: boolean; incursiones: number;
  /** Habitantes que están de expedición y hoy no piden nada. */ fuera: readonly IdVecino[]; coste(e: Edificio, nv: number): Coste; /** ¿Se podrá pagar hoy, con lo que hay y lo que se produce? */ alcanza(c: Coste): boolean; /** Producción por minuto. */ ritmo: Readonly<Record<Recurso, number>>;
}
type Pedido = Pick<Encargo, 'de' | 'tarea' | 'que' | 'nv' | 'pide'> & { da: Recurso[] };

/** Nombre corto de un encargo. Sirve para no repetirlo y para encontrar sus textos. */
export const clave = (x: { tarea: Tarea; que?: string }): string => (x.que ? `${x.tarea}.${x.que}` : x.tarea);
export const cumplido = (x: Encargo): boolean => x.va >= x.pide;
export const cuenta = (x: Encargo, s: Suceso): boolean => !x.cobrado && !cumplido(x) && x.tarea === s.tarea && (!x.que || x.que === s.que) && (s.nv ?? 0) >= (x.nv ?? 0);

/** Dos cifras y ceros: 183 pasa a 180 y 4 721 a 4 700. */
export const limpia = (v: number): number => { const k = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1); return Math.round(v / k) * k; };
const EDIFICIO: readonly [IdVecino, Edificio, Recurso][] = [['tila', 'hogar', 'cristal'], ['mei', 'huerto', 'cristal'], ['odo', 'mina', 'cosecha'], ['pia', 'lab', 'saber'], ['cosmo', 'puerto', 'cosecha'], ['pia', 'embajada', 'influencia']];
const TOPE_NIVEL = 4;

function posibles(s: Situacion): Pedido[] {
  const l: Pedido[] = [], pon = (de: IdVecino, tarea: Tarea, da: Recurso[], pide = 1, mas: Partial<Pedido> = {}) => l.push({ de, tarea, da, pide, ...mas });
  for (const [de, e, da] of EDIFICIO) { const nv = s.niveles[e]; if (nv === undefined ? s.hueco && s.alcanza(s.coste(e, 0)) : nv < TOPE_NIVEL && s.alcanza(s.coste(e, nv))) pon(de, 'sube', [da], 1, { que: e, nv: (nv ?? 0) + 1 }); }
  if (s.hueco && s.alcanza(s.coste('laser', 0))) pon('odo', 'sube', ['cristal'], 1, { que: 'torre' });
  if (s.alcanza(s.colonia)) for (const b of s.biomas) pon('tila', 'funda', ['cosecha', 'influencia'], 1, { que: b });
  if (s.vecino) pon('mei', 'visita', ['cristal']); if (s.conocido) pon('pia', 'charla', ['influencia']); if (s.estudio) pon('pia', 'estudia', ['saber']);
  if (s.vecino || s.biomas.length) pon('cosmo', 'viajes', ['saber'], Math.max(2, Math.min(3, s.incursiones - 1))); if (s.alcanza(s.nave)) pon('cosmo', 'nave', ['cristal']); if (s.caza && s.alcanza([s.caza[0] * 2, s.caza[1] * 2])) pon('odo', 'caza', ['cosecha'], 2);
  return l;
}
/** Elige `n` encargos, cada uno de un habitante distinto. `evita` son los que no conviene repetir y `ocupados` quienes ya piden algo. */
export function reparte(azar: Azar, s: Situacion, n = ENCARGOS_DIA, evita: ReadonlySet<string> = new Set(), ocupados: readonly IdVecino[] = []): Encargo[] {
  const todos = posibles(s).filter((x) => !s.fuera.includes(x.de)), usados = new Set<IdVecino>(ocupados), r: Encargo[] = [];
  while (r.length < n) {
    const libres = todos.filter((x) => !usados.has(x.de)), nuevos = libres.filter((x) => !evita.has(clave(x))), quien = [...new Set((nuevos.length ? nuevos : ocupados.length ? [] : libres).map((x) => x.de))]; if (!quien.length) break;
    // Primero quién y luego qué: así todos los habitantes piden cosas con la misma frecuencia
    const de = quien[Math.floor(azar() * quien.length)], suyos = (nuevos.length ? nuevos : libres).filter((x) => x.de === de), { da, ...x } = suyos[Math.floor(azar() * suyos.length)]; usados.add(de);
    r.push({ ...x, va: 0, cobrado: false, premio: Object.fromEntries(da.map((k) => [k, limpia(Math.max(MINIMO[k], s.ritmo[k] * MINUTOS_PREMIO))])) });
  }
  return r;
}
