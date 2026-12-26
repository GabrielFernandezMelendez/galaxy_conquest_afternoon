import { IdNave, NAVES, Recurso } from './catalogo';
import { semilla } from './combate';
import { creaAzar } from './galaxia';

/**
 * Rutas y mercado. El mercado cambia unos recursos por otros, pero nunca los crea: un robot no paga más de lo justo.
 * La influencia no se compra ni se vende, y las eras piden producción, así que comprar no adelanta a nadie.
 */
export type Mercancia = Exclude<Recurso, 'influencia'>;
export const MERCANCIAS: readonly Mercancia[] = ['cosecha', 'cristal', 'saber'];
/** Lo que vale cada recurso, en cosecha. Sale de lo que rinde una colonia de cada oficio. */
export const VALE: Readonly<Record<Mercancia, number>> = { cosecha: 1, cristal: 1.2, saber: 3 };
/** Lo que dan por cada mercancía. Cada día hay una de cada: poco buscada, normal y muy buscada. */
export const PRECIOS = [0.8, 0.9, 1] as const;
/** Los planetas de oficio puerto venden de todo, pero se quedan una parte. */
export const COMISION_PUERTO = 0.9;
export const MAX_RUTAS = 3;
/** Una ruta nunca se lleva más de esta parte del almacén, para que no te deje sin nada con lo que construir. */
export const PARTE_ALMACEN = 0.5;
/** Con menos de esta parte de la bodega no sale: espera en el puerto a que haya más. */
export const CARGA_MINIMA = 0.5;
/** Un cambio entre vecinos puede alejarse de lo justo hasta aquí, por cualquiera de los dos lados. Impide regalar recursos a otra cuenta. */
export const MARGEN_CAMBIO = 0.2;
/** Minutos de juego que espera una oferta. Si nadie contesta, lo ofrecido vuelve al almacén. */
export const ESPERA_CAMBIO = 720;
/** Bodega más grande: tope de lo que se puede mover en un cambio. */
const BODEGA_MAX = Math.max(...NAVES.map((n) => n.bodega));

/** Un viaje de ida y vuelta. Lo que se trae se acuerda al salir: el precio de otro día no lo cambia. */
export interface Viaje { o: number; sale: number; llega: number; lleva: number; trae: number }
/** Sin `viaje`, la nave espera en el puerto a que haya carga. Con `cierra`, es su último viaje. `total` es lo que ha traído. */
export interface Ruta { id: number; nave: IdNave; planeta: number; da: Mercancia; trae: Mercancia; viaje?: Viaje; cierra?: boolean; total: number }
/** Cambio que he ofrecido. Lo ofrecido y la nave ya están apartados. Con `sale`, lo han aceptado y la nave va de camino. */
export interface Envio { id: string; plaza: number; planeta: number; nave: IdNave; da: Mercancia; v: number; pide: Mercancia; w: number; m: number; vence: number; sale?: number }
/** Mercancía de un cambio que he aceptado y que todavía no ha llegado. */
export interface Llegada { r: Mercancia; v: number; t: number; n: string }

export type Precios = Readonly<Record<Mercancia, number>>;
/** Precios de un día. Salen de la semilla: todos los jugadores ven los mismos. */
export function preciosDe(universo: number, dia: number): Precios {
  const azar = creaAzar(semilla(`${universo}.mercado.${dia}`)), l: number[] = [...PRECIOS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return { cosecha: l[0], cristal: l[1], saber: l[2] };
}
/** Cuánto se lleva y cuánto se trae con la bodega llena. Cuenta a la ida y a la vuelta: ninguna de las dos cargas puede pasarse. */
export function carga(bodega: number, da: Mercancia, trae: Mercancia, precio: number): { va: number; viene: number; k: number } { const k = (VALE[da] / VALE[trae]) * precio, va = Math.floor(Math.min(bodega, bodega / k)); return { va, viene: Math.round(va * k), k }; }

const esMercancia = (x: unknown): x is Mercancia => MERCANCIAS.includes(x as Mercancia), cantidad = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0 && x <= BODEGA_MAX;
/** Lo que sería un cambio justo por `v` unidades. */
export const justo = (da: Mercancia, v: number, pide: Mercancia): number => (v * VALE[da]) / VALE[pide];
export const minimo = (da: Mercancia, v: number, pide: Mercancia): number => Math.ceil(justo(da, v, pide) * (1 - MARGEN_CAMBIO) - 1e-9);
export const maximo = (da: Mercancia, v: number, pide: Mercancia): number => Math.floor(justo(da, v, pide) * (1 + MARGEN_CAMBIO) + 1e-9);
/** Un cambio que se puede hacer. También filtra lo que llega de fuera: si no cumple, es como si no existiera. */
export const valido = (da: unknown, v: unknown, pide: unknown, w: unknown): boolean => esMercancia(da) && esMercancia(pide) && da !== pide && cantidad(v) && cantidad(w) && w >= minimo(da, v, pide) && w <= maximo(da, v, pide);
