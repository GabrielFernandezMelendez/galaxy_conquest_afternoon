import { LUCEROS } from '../../dominio/luceros';
import { creaEscuadra, fuerza } from '../../dominio/combate';
import type { Edificio } from '../../dominio/catalogo';
import type { Encargo } from '../../dominio/encargos';
import { creaAzar, Planeta } from '../../dominio/galaxia';
import type { Partida } from '../../dominio/partida';

/** Lo que hace falta saber de la pantalla para dar un paso por hecho. La interfaz lo rellena varias veces por segundo. */
export interface Pantalla {
  vista: string; sitio: number | null; planeta: Planeta | null; charla: number | null; cine: boolean; encargos: boolean; /** Radianes que se ha girado el planeta desde que empezó el paso. */ giro: number; /** Segundos en este paso. */ segundos: number;
  /** ¿Se ve algo que cumpla este selector? */ hay(selector: string): boolean;
}
/** Lo que un paso puede pedirle al juego. */
export interface Mandos { p: Partida; presta(n: number): void; adelanta(min: number): void }

/**
 * Un paso del tutorial guiado. Sus textos son `gu.<id>`.
 * Con `hecho`, hay que hacer algo y se pasa solo al cumplirse. Sin él, es una explicación con el botón «Siguiente».
 */
export interface PasoGuia {
  readonly id: string;
  /** Dónde señalar, de lo más concreto a lo más general, con el texto que dice qué tocar. */ readonly ve?: readonly (readonly [donde: string, pista: string])[];
  readonly hecho?: (p: Partida, v: Pantalla) => boolean;
  /** Lo que se prepara al entrar. */ readonly antes?: (m: Mandos) => void;
  /** Lo que se repite mientras dura, para que en la práctica nada tarde más de unos segundos. */ readonly sigue?: (m: Mandos) => void;
  /** Lo que pasa al pulsar «Siguiente». */ readonly alSeguir?: (m: Mandos) => void;
  /** Vista en la que tiene que empezar. Cierra lo que haya abierto. */ readonly vista?: 'planeta' | 'galaxia';
  /** Datos para el texto. */ readonly datos?: (p: Partida) => Record<string, string | number>;
  /** Se puede tocar toda la pantalla, no solo lo señalado. */ readonly libre?: boolean;
}
export interface Capitulo { readonly id: string; readonly icono: string; /** Segundos que se tarda, leyendo con calma. */ readonly dura: number; readonly prepara: (p: Partida) => void; readonly pasos: readonly PasoGuia[] }

type Sitio = readonly [Edificio, number] | null;
/** Parcelas del planeta de prácticas en cada momento. */
const INICIO: readonly Sitio[] = [['puerto', 1], ['hogar', 1], ['huerto', 1], null, ['mina', 1]];
const CON_LAB: readonly Sitio[] = [['puerto', 1], ['hogar', 1], ['huerto', 2], ['lab', 1], ['mina', 1]];
const ARMADO: readonly Sitio[] = [['puerto', 1], ['hogar', 2], ['huerto', 2], ['lab', 1], ['mina', 2], ['hangar', 2]];
const BASE = ['v1', 'c1', 'n1'], ESCUADRA = { centella: 6, guardian: 2, martillo: 1 };
/** Lo que se pide en el capítulo de los encargos: uno ya cumplido, para recoger su premio. */
const ENCARGOS: readonly Encargo[] = [
  { de: 'mei', tarea: 'sube', que: 'huerto', nv: 2, pide: 1, va: 1, premio: { cristal: 120 }, cobrado: false }, { de: 'tila', tarea: 'funda', que: 'oceano', pide: 1, va: 0, premio: { cosecha: 150, influencia: 5 }, cobrado: false }, { de: 'odo', tarea: 'sube', que: 'torre', pide: 1, va: 0, premio: { cristal: 120 }, cobrado: false },
];
const mina = (p: Partida, e: Edificio) => p.sitios.some((s) => s.e === e || s.obra?.e === e), libre = (x: Planeta | null) => !!x && x.de < 0, ajeno = (x: Planeta | null) => !!x && x.de > 0;
const rapido = (min: number) => (m: Mandos) => m.p.apura(min);
/** Vecino que admite pactos más cercano: con él se practica todo lo que tiene que ver con otros jugadores. */
export const vecino = (p: Partida): Planeta => p.planetas.filter((q) => q.de > 0 && !q.natal && p.admite(q)).sort((a, b) => p.lejos(a) - p.lejos(b))[0];
const conVecino = (p: Partida) => { const q = vecino(p); return { n: p.jug[q.de].n, p: q.n }; };

/** Ocho lecciones que se pueden seguir de un tirón o por separado: cada una coloca la partida en su punto de partida. */
export const CAPITULOS: readonly Capitulo[] = [
  { id: 'planeta', icono: 'planeta', dura: 40, prepara: (p) => p.monta({ sitios: INICIO, res: [230, 240, 20, 10] }), pasos: [
    { id: 'hola', vista: 'planeta' },
    { id: 'gira', libre: true, hecho: (_, v) => v.giro > 0.4 },
    { id: 'recursos', vista: 'planeta', ve: [['[data-g=res]', '']] },
    { id: 'produce', ve: [['[data-g=pin-huerto]', '']] },
  ] },
  { id: 'construir', icono: 'casco', dura: 60, prepara: (p) => p.monta({ sitios: INICIO, res: [230, 240, 20, 10] }), pasos: [
    { id: 'lab', vista: 'planeta', ve: [['[data-g=ed-lab]:not(:disabled)', 'ma.lab'], ['[data-g=t-prod][aria-pressed=false]', 'ma.prod'], ['.pin.v', 'ma.parcela']], hecho: (p) => mina(p, 'lab') },
    { id: 'obra', ve: [['[data-g=obra]', ''], ['gc-panel aside', '']] },
    // Falta un poco de cristal a propósito: es la primera duda de casi todo el mundo
    { id: 'mejora', vista: 'planeta', antes: ({ p }) => { const c = p.costeEdificio('huerto', 1); p.res.cosecha = c[0] + 60; p.res.cristal = c[1] - 7; }, ve: [['[data-g=mejora]:not(:disabled)', 'ma.mejora'], ['[data-g=mejora]', 'ma.falta'], ['[data-g=pin-huerto].e', 'ma.huerto']], hecho: (p) => !!p.sitios[2].obra || p.sitios[2].nv > 1 },
    { id: 'acelera', antes: (m) => m.presta(5), ve: [['[data-g=acelera]:not(:disabled)', 'ma.acelera'], ['.pin.obra', 'ma.enobra']], hecho: (p) => p.sitios[2].nv > 1 },
    { id: 'luceros', ve: [['gc-panel aside', '']], datos: () => ({ a: LUCEROS.dia, b: LUCEROS.tutorial }) },
  ] },
  { id: 'viajar', icono: 'flota', dura: 75, prepara: (p) => p.monta({ sitios: CON_LAB, res: [420, 400, 20, 10] }), pasos: [
    { id: 'galaxia', vista: 'planeta', ve: [['[data-g=nav-galaxia]', 'ma.galaxia']], hecho: (_, v) => v.vista === 'galaxia' },
    { id: 'libre', ve: [['@libre', 'ma.libre']], hecho: (_, v) => libre(v.planeta) },
    { id: 'oficio', ve: [['[data-g=oficio]', '']] },
    { id: 'lanza', ve: [['[data-g=lanza]:not(:disabled)', 'ma.lanza'], ['@libre', 'ma.libre']], hecho: (p) => p.misVuelos().length > 0 },
    { id: 'vuela', vista: 'galaxia', antes: rapido(6), ve: [['.ran button:not(.no)', '']], hecho: (p) => p.mios().length > 1 },
    { id: 'aterriza', ve: [['[data-g=entra]', 'ma.entra'], ['@colonia', 'ma.colonia'], ['[data-g=nav-galaxia]', 'ma.galaxia']], hecho: (p, v) => v.vista === 'planeta' && p.mundo !== p.natal && p.mundo.de === 0 },
    { id: 'colonia', antes: ({ p }) => { p.res.cosecha = Math.max(p.res.cosecha, 260); p.res.cristal = Math.max(p.res.cristal, 260); }, ve: [['@colono [data-g=opcion]:not(:disabled)', 'ma.elige'], ['@colono .pin.v', 'ma.parcela']], hecho: (p) => p.mundo !== p.natal && p.parcelas.some((s) => s.obra || s.e) },
  ] },
  { id: 'saber', icono: 'constelacion', dura: 60, prepara: (p) => p.monta({ sitios: CON_LAB, res: [400, 400, 90, 10], colonias: 1 }), pasos: [
    { id: 'arbol', vista: 'planeta', ve: [['[data-g=nav-saber]', 'ma.navsaber']], hecho: (_, v) => v.vista === 'saber' },
    { id: 'estudia', ve: [['[data-g=estudia]:not(:disabled)', 'ma.estudia'], ['[data-g=saber-ya]', 'ma.saber']], hecho: (p) => !!p.estudio },
    { id: 'eras', ve: [['[data-g=pide]', '']] },
    { id: 'doctrinas', antes: ({ p }) => { p.era = 2; p.cambio++; }, ve: [['[data-g=doctrinas]', 'ma.doctrinas']], hecho: (p, v) => v.hay('gc-doctrinas') || !!p.doctrina },
    { id: 'elige', ve: [['[data-g=doctrina]', 'ma.doctrina']], libre: true, hecho: (p) => !!p.doctrina },
  ] },
  { id: 'vecinos', icono: 'vecinos', dura: 80, prepara: (p) => p.monta({ sitios: CON_LAB, res: [500, 500, 60, 60], tec: [...BASE, 'n2', 'v2'], colonias: 1, naves: { lanzadera: 1 } }), pasos: [
    { id: 'vecino', vista: 'galaxia', ve: [['@pacto', 'ma.suyo']], hecho: (_, v) => ajeno(v.planeta), datos: conVecino },
    { id: 'como', ve: [['[data-g=como]', '']] },
    { id: 'visita', ve: [['[data-g=lanza]:not(:disabled)', 'ma.visita'], ['@pacto', 'ma.suyo']], hecho: (p) => p.misVuelos().length > 0, datos: conVecino },
    { id: 'acoge', vista: 'galaxia', antes: rapido(5), ve: [['.ran button:not(.no)', '']], hecho: (p) => p.jug[vecino(p).de].rel > 0, datos: conVecino },
    { id: 'habla', ve: [['[data-g=habla]', 'ma.habla'], ['@pacto', 'ma.suyo'], ['[data-g=nav-galaxia]', 'ma.galaxia']], hecho: (_, v) => v.charla !== null, datos: conVecino },
    { id: 'pacto', antes: ({ p }) => { p.res.influencia = Math.max(p.res.influencia, 40); }, sigue: rapido(0.4), ve: [['[data-g=envia-pacto]:not(:disabled)', 'ma.enviapacto'], ['[data-g=pacto]', 'ma.pacto'], ['gc-charla section', 'ma.espera']], hecho: (p) => p.pactosCon(p.jug[vecino(p).de]).length > 0, datos: conVecino },
    { id: 'alianza', vista: 'galaxia' },
  ] },
  { id: 'combate', icono: 'escudo', dura: 85, prepara: (p) => p.monta({ sitios: ARMADO, res: [700, 700, 60, 40], tec: [...BASE, 'v2'], colonias: 1, naves: { lanzadera: 1 }, cazas: ESCUADRA }), pasos: [
    { id: 'torre', vista: 'planeta', ve: [['[data-g=ed-laser]:not(:disabled)', 'ma.laser'], ['[data-g=t-def][aria-pressed=false]', 'ma.def'], ['.pin.v', 'ma.parcela']], hecho: (p) => mina(p, 'laser') },
    { id: 'amenaza', vista: 'planeta', antes: ({ p }) => { p.apura(2); p.asalta(p.jug[vecino(p).de], p.natal, creaEscuadra(5, creaAzar(4)), 7); }, ve: [['.toca .malo', '']], hecho: (p) => !!p.combateEn(p.natal), datos: (p) => ({ ...conVecino(p), f: fuerza(p.amenazas()[0]?.escuadra ?? {}) }) },
    { id: 'directo', ve: [['gc-asedio gc-bandos', '']] },
    { id: 'cine', ve: [['[data-g=cine]', 'ma.cine']], hecho: (p, v) => v.cine || !p.combateEn(p.natal) },
    // Con lo explicado basta: «Siguiente» salta al final del combate
    { id: 'retirada', alSeguir: ({ p, adelanta }) => { const b = p.combateEn(p.natal); if (b) adelanta(p.finDe(b) - p.t + 0.05); } },
    { id: 'resultado', ve: [['[data-g=cierra-batalla]', 'ma.cierra']], hecho: (p, v) => v.segundos > 1.5 && !p.combateEn(p.natal) && !v.hay('gc-desenlace') },
    { id: 'atacar', vista: 'galaxia', ve: [['[data-g=mi-asalto][aria-pressed=false]', 'ma.pelear'], ['@pacto', 'ma.suyo']], hecho: (_, v) => v.hay('[data-g=mi-asalto][aria-pressed=true]'), datos: conVecino },
    { id: 'fuerza', ve: [['[data-g=fuerza]', '']] },
  ] },
  { id: 'dia', icono: 'regalo', dura: 40, prepara: (p) => p.monta({ sitios: ARMADO, res: [500, 500, 60, 40], colonias: 1, encargos: ENCARGOS }), pasos: [
    { id: 'encargos', vista: 'planeta', ve: [['[data-g=encargos]', 'ma.encargos']], hecho: (_, v) => v.encargos },
    { id: 'recoge', ve: [['[data-g=recoge]', 'ma.recoge']], hecho: (p) => p.encargos.some((x) => x.cobrado) },
    { id: 'adorno', ve: [['[data-g=premio-dia]', '']], datos: () => ({ a: LUCEROS.dia }) },
    { id: 'descanso', vista: 'planeta', ve: [['[data-g=ajustes]', '']] },
  ] },
  { id: 'temporada', icono: 'liga', dura: 35, prepara: (p) => p.monta({ sitios: ARMADO, res: [500, 500, 60, 40], colonias: 3 }), pasos: [
    { id: 'liga', vista: 'planeta', ve: [['[data-g=nav-liga]', 'ma.liga']], hecho: (_, v) => v.vista === 'liga' },
    { id: 'gana', ve: [['[data-g=yo]', '']] },
    { id: 'invita', ve: [['[data-g=compartir]', '']] },
    { id: 'fin' },
  ] },
];
/** Minutos que se le anuncian a quien va a empezar. */
export const MINUTOS_TUTORIAL = Math.round(CAPITULOS.reduce((a, c) => a + c.dura, 0) / 60);
