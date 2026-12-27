/** Qué ha cambiado en cada versión, de lo más nuevo a lo más antiguo. Los textos están en los idiomas: `nv.<id>`, `nv.<id>.d` y `nv.<id>.<n>`. */
export type Cambio = 'nuevo' | 'mejora' | 'arreglo';
/** Sitio del juego que se abre desde una novedad. */
export type Atajo = 'expediciones' | 'rutas' | 'crear' | 'tutorial' | 'encargos' | 'saber' | 'registro' | 'reliquias' | 'faro';
export interface Parche { readonly id: string; /** Antes de la 0.9.1 no había número de versión. */ readonly v?: string; readonly dia: string; readonly img: string; readonly cambios: readonly Cambio[]; readonly va?: Atajo }
/** Al subir la versión en package.json hay que contar aquí qué trae: lo comprueba una prueba. */
export const PARCHES: readonly Parche[] = [
  { id: 'camino', v: '0.9.10', dia: '2026-12-27', img: 'novedades/camino.jpg', cambios: ['mejora', 'arreglo', 'arreglo', 'arreglo'], va: 'saber' },
  { id: 'llegada', v: '0.9.9', dia: '2026-12-27', img: 'llegada/saluda.jpg', cambios: ['nuevo', 'nuevo', 'nuevo'] },
  { id: 'faro', v: '0.9.8', dia: '2026-12-27', img: 'faro/carta.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'nuevo'], va: 'faro' },
  { id: 'reliquias', v: '0.9.7', dia: '2026-12-27', img: 'reliquias/puerta.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'mejora'], va: 'reliquias' },
  { id: 'registro', v: '0.9.6', dia: '2026-12-27', img: 'novedades/registro.jpg', cambios: ['nuevo', 'nuevo', 'mejora'], va: 'registro' },
  { id: 'novedades', v: '0.9.5', dia: '2026-12-26', img: 'novedades/novedades.jpg', cambios: ['nuevo', 'mejora'] },
  { id: 'expediciones', v: '0.9.4', dia: '2026-12-26', img: 'expediciones/murmullo.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'nuevo'], va: 'expediciones' },
  { id: 'rutas', v: '0.9.3', dia: '2026-12-26', img: 'novedades/rutas.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'mejora'], va: 'rutas' },
  { id: 'robots', v: '0.9.2', dia: '2026-12-26', img: 'novedades/robots.jpg', cambios: ['nuevo', 'mejora'], va: 'crear' },
  { id: 'tutorial', v: '0.9.1', dia: '2026-12-25', img: 'novedades/tutorial.jpg', cambios: ['nuevo', 'nuevo', 'mejora', 'mejora'], va: 'tutorial' },
  { id: 'encargos', dia: '2026-12-25', img: 'novedades/encargos.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'nuevo'], va: 'encargos' },
  { id: 'doctrinas', dia: '2026-12-24', img: 'doctrinas/jardin.jpg', cambios: ['nuevo', 'nuevo', 'nuevo'], va: 'saber' },
  { id: 'combates', dia: '2026-12-24', img: 'novedades/combates.jpg', cambios: ['nuevo', 'nuevo', 'nuevo', 'nuevo', 'mejora'] },
  { id: 'mundo', dia: '2026-12-24', img: 'novedades/mundo.jpg', cambios: ['nuevo', 'nuevo', 'mejora', 'mejora', 'arreglo'] },
];
/** Lo último que conocía quien ya jugaba cuando se estrenó esta página. */
export const YA_VISTO = 'tutorial';
/** Las que faltan por ver desde la última vez. */
export function sinVer(vista: string | undefined): readonly Parche[] { const i = PARCHES.findIndex((p) => p.id === (vista ?? YA_VISTO)); return PARCHES.slice(0, Math.max(0, i)); }
