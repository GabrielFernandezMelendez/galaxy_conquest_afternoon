import { IdDoctrina, IDS_DOCTRINA } from '../dominio/doctrinas';
import { IdReliquia, IDS_RELIQUIA } from '../dominio/reliquias';

/**
 * Comandos para la consola del navegador: `gc.ayuda()`.
 * Nunca tocan la partida real: abren `/?probar=...`, una partida local con su propio guardado y sin red (ver app.config.ts).
 */
export type Modo = 'recursos' | 'planetas' | 'batalla' | 'guerra' | 'doctrina' | 'tutorial' | 'pasos';
const MODOS: readonly Modo[] = ['recursos', 'planetas', 'batalla', 'guerra', 'doctrina', 'tutorial', 'pasos'], url = new URLSearchParams(location.search), pedido = url.get('probar') as Modo | null;
/** Modo de prueba abierto, o `null` en una partida normal. */
export const PRUEBA: Modo | null = pedido && MODOS.includes(pedido) ? pedido : null;
/** Fuerza pedida para la batalla, entre 2 y 60. */
export const medida = (v: unknown, defecto: number): number => { const n = Number(v); return v !== null && v !== undefined && Number.isFinite(n) ? Math.min(60, Math.max(2, Math.round(n))) : defecto; };
export const FUERZAS = { ataca: medida(url.get('ataca'), 26), defiende: medida(url.get('defiende'), 20) };

/** Doctrina pedida, aunque se escriba con tildes o mayúsculas. Si no se entiende, Forja. */
export const cual = (v: unknown): IdDoctrina => { const x = String(v ?? '').normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase(); return IDS_DOCTRINA.find((d) => d === x) ?? 'forja'; };
const antigua = (v: unknown): IdReliquia => IDS_RELIQUIA.find((r) => r === String(v ?? '').toLowerCase()) ?? 'puerta';
export const DOCTRINA = cual(url.get('cual'));

/** Lo que solo se puede hacer con la partida de prueba abierta. Lo pone el panel al arrancar. */
export interface Mandos { recursos(): void; planetas(): void; batalla(ataca?: number, defiende?: number): void; obras(): void; escuadra(): void; dia(): void; era(n: number): void; doctrina(d: IdDoctrina): void; guerra(): void; ataque(fuerza?: number): void; visita(): void; encargos(): void; adornos(): void; diario(): void; descanso(): void; siesta(): void; luceros(): void; rutas(): void; cambio(): void; expedicion(): void; registro(): void; faro(pisos: number): void; final(): void; llegada(): void; reliquias(): void; reliquia(id: IdReliquia): void }
let mandos: Mandos | null = null;
export const conecta = (m: Mandos): void => { mandos = m; };

const abre = (m: Modo, extra = ''): string => { location.assign(`/?probar=${m}${extra}`); return 'Abriendo una partida de prueba. La tuya no se toca.'; };
const dentro = (f: (m: Mandos) => void, hecho: string): string => { if (!mandos) return 'Esto necesita una partida de prueba. Escribe antes gc.recursos()'; f(mandos); return hecho; };
const AYUDA: [string, string][] = [
  ['gc.recursos()', 'Un millón de cada recurso, en la era II y sin doctrina elegida'], ['gc.doctrina("forja")', 'Era IV con esa doctrina aprendida. También jardin, exodo y concordia'], ['gc.era(3)', 'Pasa a la era que digas, de la 1 a la 4'], ['gc.planetas()', 'Tres colonias de biomas distintos'], ['gc.batalla()', 'Combate en vivo entre dos robots. Con fuerzas: gc.batalla(40, 20)'], ['gc.guerra()', 'Tres combates a la vez en la galaxia'], ['gc.tutorial()', 'Como la primera vez: pregunta por el tutorial guiado'], ['gc.pasos()', 'Partida nueva con los primeros pasos'],
  ['gc.luceros()', 'Cincuenta luceros más'], ['gc.expedicion()', 'Abre los destinos o adelanta la expedición en marcha'], ['gc.rutas()', 'Comercias con los vecinos cercanos y tienes sitio para tres rutas'], ['gc.reliquias()', 'Lleva la temporada al día 8, cuando se ven las reliquias'], ['gc.reliquia("puerta")', 'Descifra esa reliquia. También reloj, campana, semilla y espejo'], ['gc.faro()', 'Lleva la temporada al día 21, cuando empieza el Faro. Con pisos hechos: gc.faro(3)'], ['gc.final()', 'Salta a la última noche de la temporada'], ['gc.llegada()', 'Como si llegaras el día 20 con la invitación de un amigo'], ['gc.registro()', 'Llena el registro de la galaxia con un poco de todo'], ['gc.cambio()', 'Un robot te ofrece un cambio de recursos'], ['gc.obras()', 'Termina las obras y lo que estés estudiando'], ['gc.escuadra()', 'Hangar y naves de combate'], ['gc.ataque()', 'Un robot sale a pelear contra ti'], ['gc.visita()', 'Un robot viene de visita'], ['gc.encargos()', 'Cumple los tres encargos de hoy, a falta de recogerlos'], ['gc.adornos()', 'Los doce adornos'], ['gc.diario()', 'Como si volvieras tras ocho horas fuera'], ['gc.descanso()', 'Tu descanso empieza ahora mismo'], ['gc.siesta()', 'Descansan los robots: ataca a uno y verás la espera'], ['gc.dia()', 'Pasa un día de temporada'], ['gc.salir()', 'Vuelve a tu partida'],
];
const gc = {
  recursos: () => (mandos ? dentro((m) => m.recursos(), 'Recursos añadidos') : abre('recursos')),
  planetas: () => (mandos ? dentro((m) => m.planetas(), 'Tres colonias nuevas') : abre('planetas')),
  batalla: (ataca?: number, defiende?: number) => (mandos ? dentro((m) => m.batalla(ataca, defiende), 'Empieza la batalla') : abre('batalla', `&ataca=${medida(ataca, 26)}&defiende=${medida(defiende, 20)}`)),
  doctrina: (d?: string) => (mandos ? dentro((m) => m.doctrina(cual(d)), `Doctrina: ${cual(d)}`) : abre('doctrina', `&cual=${cual(d)}`)), era: (n?: number) => dentro((m) => m.era(Math.min(4, Math.max(1, Math.round(Number(n) || 2)))), 'Era cambiada'),
  tutorial: () => abre('tutorial'), pasos: () => abre('pasos'), luceros: () => dentro((m) => m.luceros(), 'Cincuenta luceros más'), expedicion: () => dentro((m) => m.expedicion(), 'Hecho'), reliquias: () => dentro((m) => m.reliquias(), 'Mira la galaxia'), reliquia: (r?: string) => dentro((m) => m.reliquia(antigua(r)), `Reliquia: ${antigua(r)}`), faro: (n?: number) => dentro((m) => m.faro(Math.min(5, Math.max(0, Math.round(Number(n) || 0)))), 'Mira la galaxia'), final: () => dentro((m) => m.final(), 'La última noche'), llegada: () => dentro((m) => m.llegada(), 'Aterrizando'), registro: () => dentro((m) => m.registro(), 'Mira la galaxia'), rutas: () => dentro((m) => m.rutas(), 'Ya comercias con los vecinos'), cambio: () => dentro((m) => m.cambio(), 'Mira la charla'),
  obras: () => dentro((m) => m.obras(), 'Obras y estudio terminados'), escuadra: () => dentro((m) => m.escuadra(), 'Escuadra lista'), dia: () => dentro((m) => m.dia(), 'Ha pasado un día'), guerra: () => (mandos ? dentro((m) => m.guerra(), 'Tres combates en marcha') : abre('guerra')), ataque: (f?: number) => dentro((m) => m.ataque(f), 'Un robot va de camino'), visita: () => dentro((m) => m.visita(), 'Un robot viene de visita'), diario: () => dentro((m) => m.diario(), 'Mira el diario'), descanso: () => dentro((m) => m.descanso(), 'Descansando'), siesta: () => dentro((m) => m.siesta(), 'Los robots descansan'), encargos: () => dentro((m) => m.encargos(), 'Encargos cumplidos'), adornos: () => dentro((m) => m.adornos(), 'Doce adornos en tu planeta'),
  salir: () => { location.assign('/'); return 'Volviendo a tu partida'; },
  ayuda: () => { console.table(Object.fromEntries(AYUDA.map(([k, v]) => [k, { 'Qué hace': v }]))); return PRUEBA ? 'Estás en una partida de prueba' : 'Estás en tu partida'; },
};
export const ponConsola = (): void => { (window as unknown as { gc: typeof gc }).gc = gc; };
