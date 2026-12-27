import { Edificio, Recurso } from './catalogo';

/**
 * Estrategias de la temporada. A la era II se llega produciendo y entonces se elige una doctrina, que cierra su contraria.
 * En las eras II y III hay parejas de mejoras y solo cabe una de cada dos. Se puede sumar una segunda doctrina, solo con sus mejoras de la era II.
 */
export type Era = 1 | 2 | 3 | 4;
export type IdDoctrina = 'forja' | 'jardin' | 'exodo' | 'concordia';
export type Meta = Recurso | 'saberes' | 'planetas' | 'batallas' | 'convencidas';
export type Exigencia = Partial<Record<Meta, number>>;
/** `saberes`: pareja de la era II, pareja de la era III y remate de la era IV. `pide`: lo que exige para entrar en las eras III y IV, además del saber. */
export interface Doctrina { readonly id: IdDoctrina; readonly contra: IdDoctrina; readonly saberes: readonly [string, string, string, string, string]; readonly pide: { readonly 3: Exigencia; readonly 4: Exigencia } }
export const DOCTRINAS: Readonly<Record<IdDoctrina, Doctrina>> = {
  forja: { id: 'forja', contra: 'concordia', saberes: ['f1', 'f2', 'f3', 'f4', 'f5'], pide: { 3: { cristal: 150, batallas: 2 }, 4: { cristal: 360, batallas: 6 } } },
  jardin: { id: 'jardin', contra: 'exodo', saberes: ['h2', 'h3', 'j3', 'h4', 'h5'], pide: { 3: { cosecha: 190 }, 4: { cosecha: 480 } } },
  exodo: { id: 'exodo', contra: 'jardin', saberes: ['c4', 'x2', 'c3', 'c5', 'v5'], pide: { 3: { cosecha: 130, planetas: 24 }, 4: { cosecha: 360, planetas: 32 } } },
  concordia: { id: 'concordia', contra: 'forja', saberes: ['k1', 'k2', 'n5', 'n3', 'k5'], pide: { 3: { influencia: 12, convencidas: 2 }, 4: { influencia: 32, convencidas: 6 } } },
};
export const IDS_DOCTRINA = Object.keys(DOCTRINAS) as IdDoctrina[];
/** Lo que piden a todos: por minuto de juego. `saberes` cuenta los de la era I. */
export const PIDE_ERA: Readonly<Record<2 | 3 | 4, Exigencia>> = { 2: { saberes: 4, cosecha: 15, cristal: 10 }, 3: { saber: 50 }, 4: { saber: 120 } };
/** Cada era pide menos cuanto más tarde es, para que nadie se quede atascado: desde qué día baja, cuánto cada día y hasta dónde. */
export const ALIVIO = { desde: { 2: 1, 3: 7, 4: 16 }, baja: 0.07, suelo: 0.25 } as const;
export const alivio = (era: 2 | 3 | 4, dia: number): number => Math.max(ALIVIO.suelo, 1 - ALIVIO.baja * Math.max(0, dia - ALIVIO.desde[era]));
export const doctrinaDe = (saber: string): IdDoctrina | null => IDS_DOCTRINA.find((d) => DOCTRINAS[d].saberes.includes(saber)) ?? null;
/** La otra mejora de la pareja, o cadena vacía si no tiene. */
export function pareja(saber: string): string { const d = doctrinaDe(saber); if (!d) return ''; const l = DOCTRINAS[d].saberes, i = l.indexOf(saber); return i < 4 ? l[i ^ 1] : ''; }

/** Ventajas e inconvenientes de cada doctrina y de sus mejoras. Todo lo que se ajusta para equilibrar está aquí. */
export const EFECTO = {
  forja: { caza: 0.8, cabida: 1.2 }, jardin: { natal: 1.25, colonia: 0.5 }, exodo: { incursiones: 4, torres: 0.8, subida: 1.36, subidaIV: 1.3 }, concordia: { empuje: 50, subeInfluencia: 1.42 },
  gobernadores: 2, asalto: 0.7, planchas: 1.1, corsarios: 2, obras: 3, aduana: 0.5, portales: 0.7, rutas: 1.3, festival: 1.5, mediacion: 1.25, visita: 16, escudoComun: 3, solNatal: 2, solPlanetas: 9, alianzas: 2, chispa: 0.6,
} as const;
/** Cuántas veces se puede cambiar de doctrina, siempre antes de la era III. */
export const CAMBIOS_DOCTRINA = 1;

/** Lo que se ha conseguido en la temporada. Sirve para encender las chispas. */
export interface Logros { gana: number; ganaNatal: number; defiende: number; ganadas: number; funda: number; lejos: number; viajes: number; nivel: Partial<Record<Edificio, number>>; altos: number; llenas: number; mundos: number; biomas: number; vecinos: number; pactos: number; general: number }
/** Reto de cada mejora: lo que se lleva y lo que hace falta. Cumplirlo la abarata para siempre. */
export const CHISPAS: Readonly<Record<string, (l: Logros) => readonly [number, number]>> = {
  f1: (l) => [l.gana, 1], f2: (l) => [l.defiende, 1], f3: (l) => [l.ganaNatal, 1], f4: (l) => [l.ganadas, 3], f5: (l) => [l.gana, 6],
  h2: (l) => [l.nivel.huerto ?? 0, 3], h3: (l) => [l.nivel.mina ?? 0, 3], j3: (l) => [l.altos, 6], h4: (l) => [l.llenas, 12], h5: (l) => [Math.max(0, ...Object.values(l.nivel)), 5],
  c4: (l) => [l.funda, 5], x2: (l) => [l.mundos, 3], c3: (l) => [l.biomas, 4], c5: (l) => [l.viajes, 3], v5: (l) => [Math.floor(l.lejos), 7],
  k1: (l) => [l.vecinos, 3], k2: (l) => [l.pactos, 1], n5: (l) => [l.nivel.embajada ?? 0, 3], n3: (l) => [l.pactos, 3], k5: (l) => [l.general, 1],
};
