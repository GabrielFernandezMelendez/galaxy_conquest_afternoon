/**
 * Luceros: la moneda con la que se termina una obra al momento. De momento solo se ganan jugando.
 * A propósito no sirven para viajes, estudios ni combates: quien tenga más no gana por eso.
 */
export const LUCEROS = { /** Por acabar el tutorial, una sola vez. */ tutorial: 20, /** Por completar los primeros pasos de un universo. */ pasos: 10, /** Por recoger los tres encargos de un día. */ dia: 5 } as const;
/** Minutos de juego que cubre cada lucero. En el ritmo rápido son más, porque ahí un minuto de juego pasa en dos segundos. */
const CUBRE = { tranquilo: 10, rapido: 60 } as const;
/** Lo que cuesta terminar ya una obra a la que le quedan `min` minutos de juego. Baja sola según avanza la obra. */
export const precio = (min: number, ritmo: number): number => Math.max(1, Math.ceil(min / (ritmo > 1 ? CUBRE.rapido : CUBRE.tranquilo)));
