import { TAMANOS } from './catalogo';
import { distancia, generaGalaxia, plazasRobot, Universo } from './galaxia';

/** Desde este día, quien entra empieza con ventaja: la era I aprendida y los primeros edificios hechos. */
export const DIA_TARDE = 4;
/** Luceros para quien invita y para quien llega, y a cuántos amigos se les da en una temporada. */
export const LUCEROS_INVITA = 5, MAX_INVITADOS = 5;
/** Lo que se cuenta al aterrizar por primera vez. `de`: plaza de quien invitó. */
export interface Bienvenida { dia: number; de: number | null; tarde: boolean }
/** Lo que trae el carguero de quien invita. Crece con la temporada, porque todo cuesta más. */
export const regaloDe = (dia: number): { cosecha: number; cristal: number; saber: number } => ({ cosecha: 400 + 60 * dia, cristal: 400 + 60 * dia, saber: 60 + 15 * dia });
/** Minutos que tarda en llegar. Pocos: es lo primero que se ve. */
export const VIAJE_REGALO = 12;
/** Nivel de los primeros edificios de quien llega tarde. */
export const nivelTarde = (dia: number): number => (dia < 12 ? 2 : 3);

/** Plazas en el orden en que se ofrecen. Con invitación, de la más cercana a quien invita a la más lejana; primero las vacías y después las de los robots. */
export function ordenPlazas(u: Universo, de: number | null): number[] {
  const n = TAMANOS[u.tamano].plazas, l = Array.from({ length: n }, (_, i) => i), robots = plazasRobot(u); if (de !== null && de >= 0 && de < n) { const g = generaGalaxia(u.semilla, u.tamano).natales; l.sort((a, b) => distancia(g[a], g[de]) - distancia(g[b], g[de]) || a - b); } return [...l.filter((i) => !robots.has(i)), ...l.filter((i) => robots.has(i))];
}
/** Dirección para invitar: el código y, detrás, la plaza de quien invita. */
export const enlaceDe = (web: string, codigo: string, plaza: number): string => `${web}/u/${codigo}?de=${plaza}`;
/** Plaza de quien invita, si el texto es un enlace que la lleva. */
export function quienInvita(texto: string): number | null { const m = /[?&]de=(\d{1,2})(?:&|$|\s)/.exec(texto.trim()); return m ? Number(m[1]) : null; }
