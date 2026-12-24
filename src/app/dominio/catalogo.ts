// Catálogo del juego: todo lo que se ajusta para equilibrar está aquí. Los textos viven en ui/idiomas.
export type Recurso = 'cosecha' | 'cristal' | 'saber' | 'influencia';
export type TipoPlaneta = 'bosque' | 'oceano' | 'arena' | 'hielo' | 'brasa' | 'bruma';
export type Oficio = 'cultivo' | 'mineria' | 'ciencia' | 'puerto';
export type Defensa = 'laser' | 'escudo' | 'misiles' | 'hangar';
export type Edificio = 'hogar' | 'huerto' | 'mina' | 'lab' | 'puerto' | 'embajada' | Defensa;
export type IdCaza = 'centella' | 'guardian' | 'martillo' | 'aurora';
export type IdNave = 'capsula' | 'lanzadera' | 'carguero' | 'crucero' | 'arca';
export type Coste = readonly [cosecha: number, cristal: number];

export interface Nave { readonly id: IdNave; readonly alcance: number; readonly min: number; readonly coste: Coste; readonly bodega: number; readonly plazas: number; readonly saber?: string }
/** `alcance` en saltos, `min` en minutos de juego por salto y `plazas` para llevar naves de combate. */
export const NAVES: readonly Nave[] = [
  { id: 'capsula', alcance: 3, min: 20, coste: [60, 40], bodega: 40, plazas: 6 },
  { id: 'lanzadera', alcance: 6, min: 15, coste: [180, 140], bodega: 120, plazas: 12, saber: 'v2' },
  { id: 'carguero', alcance: 10, min: 12, coste: [1400, 1200], bodega: 500, plazas: 20, saber: 'v3' },
  { id: 'crucero', alcance: 16, min: 10, coste: [14000, 12000], bodega: 900, plazas: 32, saber: 'v4' },
  { id: 'arca', alcance: 28, min: 8, coste: [120000, 110000], bodega: 2400, plazas: 60, saber: 'v5' },
];
export const EDIFICIOS: Readonly<Record<Edificio, Coste>> = { hogar: [90, 60], huerto: [50, 70], mina: [80, 40], lab: [120, 130], puerto: [200, 220], embajada: [160, 160], laser: [140, 180], escudo: [160, 240], misiles: [220, 260], hangar: [200, 200] };
export const PRODUCCION: readonly Edificio[] = ['hogar', 'huerto', 'mina', 'lab', 'puerto', 'embajada'];
export const DEFENSAS: readonly Defensa[] = ['laser', 'escudo', 'misiles', 'hangar'];
/** Parcelas de una colonia (el planeta natal tiene 12) y parte de lo que rinden allí los edificios. */
export const PARCELAS_COLONIA = 6;
export const RINDE_COLONIA = 0.5;
export const NIVEL_MAX = 5;
/** Minutos de juego que tarda cada nivel (del 1 al 5) y obras que caben a la vez. */
export const MINUTOS_OBRA: readonly number[] = [2, 20, 90, 360, 1440];
export const MAX_OBRAS = 2;
/** Producción por minuto y nivel de cada edificio. */
export const PRODUCE = { huerto: 2, mina: 1.6, lab: 0.6, embajada: 0.2, trato: 1 } as const;
/** Cuánto se encarece cada nivel de edificio y cada colonia nueva. */
export const SUBIDA = { edificio: 3.1, colonia: 1.42 } as const;
export const TIPOS: Readonly<Record<TipoPlaneta, Oficio>> = { bosque: 'cultivo', oceano: 'puerto', arena: 'mineria', hielo: 'ciencia', brasa: 'mineria', bruma: 'ciencia' };
export const OFICIOS: Readonly<Record<Oficio, { recurso: Recurso; valor: number }>> = {
  cultivo: { recurso: 'cosecha', valor: 3 }, mineria: { recurso: 'cristal', valor: 2.5 }, ciencia: { recurso: 'saber', valor: 1 }, puerto: { recurso: 'influencia', valor: 0.4 },
};
export const RECURSOS: readonly Recurso[] = ['cosecha', 'cristal', 'saber', 'influencia'];

export interface Saber { readonly id: string; readonly rama: number; readonly col: number; readonly coste: number; readonly min: number; readonly req: readonly string[] }
const s = (id: string, rama: number, col: number, coste: number, min: number, ...req: string[]): Saber => ({ id, rama, col, coste, min, req });
export const SABERES: readonly Saber[] = [
  s('h1', 0, 0, 40, 20), s('h2', 0, 1, 270, 120, 'h1'), s('h3', 0, 2, 2100, 600, 'h2'), s('h4', 0, 3, 24000, 2700, 'h3'), s('h5', 0, 4, 220000, 10080, 'h4'),
  s('v1', 1, 0, 20, 5), s('v2', 1, 1, 180, 90, 'v1'), s('v3', 1, 2, 2400, 750, 'v2'), s('v4', 1, 3, 29000, 3240, 'v3', 'c3'), s('v5', 1, 4, 290000, 12600, 'v4'),
  s('c1', 2, 0, 60, 30), s('c2', 2, 1, 300, 120, 'c1'), s('c3', 2, 2, 2200, 600, 'c2'), s('c4', 2, 3, 26000, 2700, 'c3'), s('c5', 2, 4, 250000, 11200, 'c4'),
  s('n1', 3, 0, 40, 15), s('n2', 3, 1, 150, 80, 'n1'), s('n3', 3, 2, 2000, 600, 'n2'), s('n4', 3, 3, 22000, 2700, 'n3'), s('n5', 3, 4, 210000, 9800, 'n4', 'h4'),
];

export const DIAS_TEMPORADA = 42;
export const MAX_INCURSIONES = 3;
/** Cada colonia convencida encarece las siguientes misiones: sin ese freno, bastaba con insistir para quedarse el mapa. */
export const COSTE_INFLUENCIA = 20;
export const SUBE_INFLUENCIA = 2;
export const EMPUJE_INFLUENCIA = 34;
export const MINUTOS_NOCTURNO = 480;
/** Producción máxima que se acumula con el juego cerrado, en horas reales. */
export const HORAS_AUSENTE = 12;
export const RECUERDO_MAX = 20;
export type Tamano = 'pequeno' | 'grande';
export const TAMANOS: Readonly<Record<Tamano, { plazas: number; planetas: number }>> = { pequeno: { plazas: 12, planetas: 120 }, grande: { plazas: 60, planetas: 600 } };
export const COLORES = ['#ff7d5c', '#5cc8c0', '#ffd77a', '#e58fc0', '#8fd07a', '#79aef0', '#f2a65a', '#b99cf0', '#e2616f', '#4fb58d', '#c9d95f', '#7fd4ee', '#d98a6a'];
export const BOTS = 'Lúa,Teo,Marta,Nico,Iria,Bruno,Kenji,Sabela,Olmo,Noa,Dario,Vega,Pau,Jimena,Xoel,Inés,Rocco,Aiko,Hugo,Carme,Leo,Uxía,Milo,Greta,Aitor,Sira,Enzo,Nerea,Otto,Lía,Izan,Maia,Saúl,Elba,Unai,Zoe,Gael,Alma,Ivo,Candela,Roi,Dafne,Eloy,Mina,Joel,Runa,Telmo,Ona,Axel,Brisa,Cael,Dalia,Efrén,Frida,Gonzalo,Hana,Ibai,Julia,Kai,Yago'.split(',');

// ---- Combate
export interface Caza { readonly id: IdCaza; readonly plazas: number; readonly fuerza: number; readonly ataque: number; readonly vida: number; readonly coste: Coste; readonly min: number }
/** Naves de combate. `fuerza` es la cifra que ve el jugador; `ataque` y `vida` son los que usa la batalla. */
export const CAZAS: readonly Caza[] = [
  { id: 'centella', plazas: 1, fuerza: 10, ataque: 7, vida: 15, coste: [60, 90], min: 8 },
  { id: 'guardian', plazas: 3, fuerza: 30, ataque: 15, vida: 62, coste: [160, 260], min: 25 },
  { id: 'martillo', plazas: 4, fuerza: 45, ataque: 36, vida: 42, coste: [260, 360], min: 40 },
  { id: 'aurora', plazas: 2, fuerza: 20, ataque: 8, vida: 26, coste: [180, 200], min: 20 },
];
/** Por nivel de torre. El escudo no dispara: absorbe daño antes que nadie. */
export const TORRES = { laser: { fuerza: 25, ataque: 15, vida: 40 }, escudo: { fuerza: 40, ataque: 0, vida: 95 }, misiles: { fuerza: 40, ataque: 26, vida: 45 } } as const;
export const PLAZAS_HANGAR = 10;
export const MAX_ASTILLERO = 5;
/** Lo que se pierde como mucho en una derrota y lo que tardan en repararse las naves tocadas, en minutos de juego. */
export const BOTIN = 0.15;
export const MINUTOS_TALLER = 40;
/** Tras una batalla, nadie puede atacar ese planeta durante un día. */
export const PROTECCION = 1440;
/** Un bando se retira al perder esta parte de sus fuerzas. A veces no llega a tiempo, cae entero y sus naves no vuelven. */
export const RETIRADA = 0.7;
export const SIN_RETORNO = 0.25;
/** Lo que dura una batalla, en segundos reales: depende de cuántas fuerzas hay y de lo igualadas que estén. La media ronda los dos minutos. */
export const SEGUNDOS = { min: 40, max: 240, base: 22, ronda: 9.6, tamano: 14 } as const;
/** Segundos reales que se espera a que cuente la batalla quien ataca. Después la publica quien defiende. */
export const GRACIA = 5;

// ---- Pactos
export const ESPERA_VISITA = 720;
export const AVISO_RUPTURA = 1440;
export const PACTOS_ALIANZA = 5;
export const PACTO = { min: 5, max: 50, paso: 5, defecto: 20, devuelve: 30, coste: 10 } as const;
export const MAX_ACTOS = 80;
