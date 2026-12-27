import {
  BOTIN, BOTS, CAZAS, COLORES, COSTE_INFLUENCIA, Coste, DEFENSAS, DIAS_TEMPORADA, EDIFICIOS, Edificio, EMPUJE_INFLUENCIA, ESPERA_VISITA, GRACIA, GUARNICION, IdCaza, IdNave, MAX_ACTOS, MAX_ASTILLERO, MAX_INCURSIONES, MAX_OBRAS, MINUTOS_NOCTURNO, MINUTOS_OBRA, MINUTOS_TALLER,
  NAVES, Nave, NIVEL_MAX, OFICIOS, Oficio, PACTO, PACTOS_ALIANZA, PARCELAS_COLONIA, PLAZAS_HANGAR, PRODUCE, PROTECCION, Recurso, RECURSOS, RINDE_COLONIA, SABERES, Saber, saber, SUBE_INFLUENCIA, SUBIDA, TAMANOS, TIPOS,
} from './catalogo';
import { Batalla, CAZA, creaEscuadra, cuantas, Desenlace, Escuadra, junta, pelea, plazas, segundos, semilla, Temple, Torres } from './combate';
import { apunta, ciudadRobot, leeCiudad } from './ciudad';
import { alivio, CAMBIOS_DOCTRINA, CHISPAS, Doctrina, doctrinaDe, DOCTRINAS, EFECTO, Era, Exigencia, IdDoctrina, Logros, Meta, pareja, PIDE_ERA } from './doctrinas';
import { cambia as cambiaDescanso, Descanso, finDescanso } from './descanso';
import { Adorno, ADORNOS, CAMBIOS_ENCARGO, clave as claveEncargo, cuenta, cumplido, Encargo, estrena, IdAdorno, IdVecino, reparte as pideEncargos, Situacion, Suceso } from './encargos';
import { Acto, Cambio, Charla, ClaseActo, lee, Pacto, poda } from './diplomacia';
import { DESTINOS, Expedicion, IdDestino, IdHallazgo, mitad, Pareja, promete, resuelve, SUCESOS, Vuelta } from './expediciones';
import { LUCEROS, precio } from './luceros';
import { carreras, Carrera, colocaReliquias, Cripta, criptasRobot, DEVUELVE, DIA_RELIQUIAS, FASES, hechas as fasesHechas, IdReliquia, MINIMO_FASE, MINUTOS_FASE, PODER, Reliquia } from './reliquias';
import { apuntaEnvio, Aporte, DIA_FARO, enviosRobot, EstadoFaro, leeEnvios, levanta, MAPA_PISO, MINIMO_JORNADA, MINUTOS_JORNADA } from './faro';
import { Bienvenida, DIA_TARDE, LUCEROS_INVITA, MAX_INVITADOS, nivelTarde, regaloDe, VIAJE_REGALO } from './llegada';
import { ClaseGesta, Gesta, GESTAS, Hecho, HORAS_REGISTRO, leeGestas, reune } from './registro';
import { carga, CARGA_MINIMA, COMISION_PUERTO, Envio, ESPERA_CAMBIO, justo, Llegada, MAX_RUTAS, Mercancia, PARTE_ALMACEN, Precios, preciosDe, Ruta, valido } from './rutas';
import { Asentamiento, creaAzar, distancia, generaGalaxia, Planeta, plazasRobot, Universo } from './galaxia';

export type Mision = 'colonia' | 'visita' | 'influencia' | 'asalto';
/** Relación con un vecino: 0 sin contacto, 1 conocidos, 2 comercio, 3 con algún pacto, 4 alianza general. */
export type Relacion = 0 | 1 | 2 | 3 | 4;
export type Paso = 'lab' | 'mejora' | 'nave' | 'colonia' | 'pisa' | 'saber' | 'visita' | 'defensa';
/** Se estudia mientras la nave va de camino, para no quedarse esperando. */
export const PASOS: readonly Paso[] = ['lab', 'mejora', 'nave', 'saber', 'colonia', 'pisa', 'visita', 'defensa'];
/** Cada premio, con lo que sobra de antes, paga el paso siguiente: nadie se queda parado por falta de recursos (hay una prueba que lo comprueba). */
const PREMIOS: Record<Paso, Partial<Record<Recurso, number>>> = { lab: { cosecha: 60, cristal: 120, saber: 45 }, mejora: { cosecha: 90, cristal: 70 }, nave: { cristal: 80 }, colonia: { cosecha: 160, cristal: 80 }, pisa: { cosecha: 100, cristal: 100 }, saber: { influencia: 15 }, visita: { cosecha: 200, cristal: 200, saber: 60 }, defensa: { cosecha: 150, cristal: 250 } };

/** Dos apodos son el mismo si solo cambian mayúsculas, tildes, espacios o signos. */
export const claveApodo = (apodo: string): string => apodo.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().slice(0, 32);

export interface Jugador { id: number; plaza: number; uid: string | null; n: string; col: string; natal: Planeta; rel: Relacion; bot: boolean; vacio: boolean; tier: number }
/** `conq`: era de otro. `pel`: ganada peleando, así que deja una guarnición. */
export interface Reclamo { planeta: number; esp: Oficio; desde: number; conq: boolean; pel?: boolean }
export interface VueloGuardado { nave: IdNave; o: number; a: number; mision: Mision; sale: number; llega: number; vuelta: boolean; esp?: Oficio; escuadra?: Escuadra; saludo?: string; pago?: number; lucha?: string; ida?: number; espera?: number }
/** Con `lucha`, la escuadra está peleando sobre `a` hasta `llega`; `ida` guarda lo que tardó el viaje. Con `espera`, llegó en ese momento y aguarda en órbita a que su dueño acabe de descansar; `llega` es cuando se pelea. `quieto` espera a la red antes de resolverse. */
export interface Vuelo { id: number; de: number; nave: Nave; o: Planeta; a: Planeta; mision: Mision; sale: number; llega: number; vuelta: boolean; esp?: Oficio; oferta?: Relacion; escuadra?: Escuadra; saludo?: string; pago?: number; lucha?: string; ida?: number; espera?: number; quieto?: boolean }
/** `defensa` son las torres de cada planeta, `cazas` las naves que están en casa `almacen` una cifra redonda de lo que se puede saquear `mundos` lo construido en cada planeta, para que se pueda ir a ver, `temple` lo que su doctrina cambia en una batalla y `extra` los planetas de más que cuenta en la clasificación, `adornos` lo que ha ganado con sus encargos. */
export interface JugadorRed { uid: string; nick: string; plaza: number; reclamos: Reclamo[]; vuelos: VueloGuardado[]; defensa?: Record<string, Torres>; cazas?: Escuadra; almacen?: number; ritmo?: number[]; batallas?: Batalla[]; mundos?: Record<string, string>; temple?: [cazas: number, torres: number, botin: number]; extra?: number; adornos?: Adorno[]; descanso?: Descanso; /** Lo último que ha hecho, para el registro de la galaxia. */ gestas?: Gesta[]; /** La reliquia que está descifrando. */ cripta?: Cripta; /** Sus envíos al Faro. */ faro?: number[]; /** Minuto en que llegó al universo, si no fue al principio. */ nace?: number; /** Plazas de su alianza general. */ socios?: number[]; /** Plaza de quien le invitó. */ invita?: number }
/** Lo que llevo descifrado. `ayuda`: fases que ponen los robots aliados; `v`: las que ya se han contado. */
export interface MiCripta extends Cripta { ayuda: { plaza: number; t: number }[]; gasto: { saber: number; influencia: number }; v: number }
/** Lo que se han dicho dos personas: cada una escribe solo su mitad. */
export interface Dialogo { a: string; b: string; da?: Acto[]; db?: Acto[] }
interface Acta { r: Desenlace; dura: number }
export interface Taller { id: IdCaza; n: number; fin: number }
interface Respuesta { plaza: number; r: string; t: number }
/** Acuerdo entre dos personas: `nivel` es lo firmado y `propuesta` lo que `de` ha ofrecido (0 si nada). */
export interface Trato { a: string; b: string; nivel: Relacion; propuesta: Relacion; de: string }
/** Noticia sin texto: la interfaz la traduce con `clave` y `p`. */
export interface Noticia { t: number; clave: string; p: Record<string, string | number>; propia: boolean }
export interface Obra { e: Edificio; ini: number; fin: number }
/** Parcela. Mientras hay `obra`, el edificio sigue rindiendo con su nivel anterior. */
export interface Sitio { e: Edificio | null; nv: number; obra?: Obra }
export interface Oferta { plaza: number; tipo: Relacion; t: number }
/** Un punto concreto de la partida, para la de prácticas. Lo que no se dice queda como el primer día. */
export interface Montaje { sitios: readonly (readonly [Edificio, number] | null)[]; res: readonly [cosecha: number, cristal: number, saber: number, influencia: number]; tec?: readonly string[]; era?: Era; colonias?: number; naves?: Partial<Record<IdNave, number>>; cazas?: Escuadra; encargos?: readonly Encargo[] }
export interface Guardado {
  v: 1; t: number; res: Record<Recurso, number>; tec: string[]; estudio: { id: string; ini: number; fin: number } | null; naves: Record<IdNave, number>; sitios: Sitio[];
  reclamos: Reclamo[]; vuelos: VueloGuardado[]; rel: Record<number, Relacion>; inf: Record<number, number>; ofertas: Oferta[]; pendientes: Oferta[]; pasos: Paso[]; cronica: Noticia[]; proxOferta: number; convencidas?: number; era?: Era; doctrina?: IdDoctrina | null; segunda?: IdDoctrina | null; cambios?: number; chispas?: string[]; logros?: Partial<Logros>; encargos?: { dia: number; l: Encargo[]; cambios: number; ayer: string[]; premiado: boolean }; adornos?: Adorno[]; descanso?: Descanso | null; guia?: boolean; rutas?: Ruta[]; envios?: Envio[]; llegadas?: Llegada[]; nRuta?: number; expedicion?: Expedicion | null; vuelta?: Vuelta | null; hallazgos?: IdHallazgo[]; gestas?: Gesta[]; cripta?: MiCripta | null; prefiere?: number | null; prestado?: string | null; senales?: boolean; estrena?: number | null; faro?: number[]; nace?: number; pisos?: number; visto?: boolean; sabeFaro?: boolean; invita?: number | null; bienvenida?: Bienvenida | null; regalo?: boolean;
  mundos?: Record<number, Sitio[]>; cazas?: Escuadra; astillero?: { id: IdCaza; fin: number }[]; taller?: Taller[]; batallas?: Batalla[]; asedios?: Batalla[]; vistas?: string[]; dicho?: Record<string, Acto[]>; oido?: Record<number, Acto[]>; hechos?: string[]; leido?: Record<string, number>; respuestas?: Respuesta[]; nActo?: number; proxAsalto?: number; amenazas?: (VueloGuardado & { plaza: number })[]; red?: { h: JugadorRed[]; d: Dialogo[] };
}

/** Una temporada vista por un jugador. TypeScript puro: ni pantalla, ni red, ni reloj del sistema. El tiempo va en minutos de juego. */
export class Partida {
  readonly planetas: Planeta[]; readonly radio: number; jug: Jugador[] = [];
  t = 0; cambio = 1; vuelos: Vuelo[] = []; cronica: Noticia[] = []; avisos: Noticia[] = []; ofertas: Oferta[] = []; pendientes: Oferta[] = [];
  res: Record<Recurso, number> = { cosecha: 230, cristal: 240, saber: 20, influencia: 10 };
  tec = new Set<string>(['v1', 'c1', 'n1']); estudio: { saber: Saber; ini: number; fin: number } | null = null;
  naves: Record<IdNave, number> = { capsula: 1, lanzadera: 0, carguero: 0, crucero: 0, arca: 0 };
  sitios: Sitio[] = (['puerto', 'hogar', 'huerto', null, 'mina', null, null, null, null, null, null, null] as (Edificio | null)[]).map((e) => ({ e, nv: e ? 1 : 0 }));
  era: Era = 1; doctrina: IdDoctrina | null = null; segunda: IdDoctrina | null = null; cambios = CAMBIOS_DOCTRINA; chispas = new Set<string>();
  /** Lo que solo se puede contar cuando ocurre. El resto de logros se mira en la partida. */
  private hechas = { gana: 0, ganaNatal: 0, defiende: 0, funda: 0, lejos: 0, viajes: 0, general: 0 }; private revisado = -1;
  /** Lo que piden hoy los habitantes del planeta natal. */
  encargos: Encargo[] = []; cambiosEncargo = CAMBIOS_ENCARGO; private diaEncargos = 0; private ayer: string[] = []; private premiado = false;
  /** Horas de descanso: nadie puede pelear conmigo ni yo con nadie. */ descanso: Descanso | null = null;
  adornos: Adorno[] = []; /** Adorno recién ganado, hasta que la interfaz lo celebra. */ fiesta: { id: IdAdorno | null; premio: Partial<Record<Recurso, number>>; luceros: number } | null = null;
  /** Cargueros que van y vienen solos, cambios ofrecidos y mercancía que me traen. */ rutas: Ruta[] = []; envios: Envio[] = []; llegadas: Llegada[] = []; private nRuta = 1;
  /** Naves de rutas y cambios, para dibujarlas en la galaxia. No gastan incursiones. */ trafico: Vuelo[] = [];
  /** Dos habitantes fuera del mapa, lo que trajeron la última vez (hasta que se mira) y los hallazgos de la vitrina. */ expedicion: Expedicion | null = null; vuelta: Vuelta | null = null; hallazgos: IdHallazgo[] = [];
  /** Lo que cuento en el registro de la galaxia. */ private gestas: Gesta[] = []; private libro: { k: string; l: Hecho[] } = { k: '', l: [] };
  /** Mis envíos al Faro, como se publican. */ private envioFaro: number[] = []; /** Minuto en que llegué a este universo. */ nace = 0; private readonly obreros: readonly Aporte[]; private pisosContados = 0; private obra: { k: string; e: EstadoFaro } | null = null; /** Ya he visto cómo acabó la temporada. */ vistoFinal = false; /** Ya sé que se levanta un Faro. */ sabeFaro = false;
  /** Plaza de quien me invitó. */ private invita: number | null = null; /** Lo que hay que contar al aterrizar por primera vez. */ bienvenida: Bienvenida | null = null; /** El carguero de quien me invitó viene de camino. */ private regalo = false;
  /** Planetas antiguos de esta galaxia, con la reliquia de cada uno. */ readonly reliquias: readonly Reliquia[]; private readonly reliquiaDe: ReadonlyMap<number, IdReliquia>; private readonly rivales: ReadonlyMap<number, Carrera>; private proxReliquia = Infinity;
  /** La que estoy descifrando. */ cripta: MiCripta | null = null; /** Planeta de la reliquia que uso, si tengo más de una. */ private prefiere: number | null = null; /** La que me da su poder ahora. */ reliquia: Reliquia | null = null; /** Saber aprendido con el Espejo. */ prestado: string | null = null; /** Ya he visto el aviso de las señales. */ senales = false; /** Planeta de la que acabo de conseguir y aún no he celebrado. */ estrena: number | null = null;
  /** Luceros recién ganados. La aplicación los pasa al monedero, que es de quien juega y no de la partida. */ luceros = 0;
  /** Enseñar los primeros pasos en este universo. Se apaga al acabarlos o si se ocultan. */ guia = true;
  /** Colonias ganadas por influencia en esta temporada. */
  convencidas = 0;
  pasos = new Set<Paso>(); reclamos: Reclamo[] = []; pulso: Planeta | null = null;
  /** Planeta que se está viendo de cerca. Solo se construye si es mío. */
  mundo!: Planeta; private mundos: Record<number, Sitio[]> = {};
  cazas: Escuadra = {}; astillero: { id: IdCaza; fin: number }[] = []; taller: Taller[] = [];
  /** Mis batallas (las que lanzo y las que me lanzan los robots) y las que otras personas han librado contra mí. */
  batallas: Batalla[] = []; porVer: Batalla[] = [];
  /** Batallas que se libran ahora mismo en cualquier planeta del universo. */
  combates: Batalla[] = []; /** Batallas de mentira para las herramientas de prueba. */ ensayos: Batalla[] = [];
  /** Batallas en las que otra persona me ataca y que aún no han terminado. */
  private asedios: Batalla[] = []; private readonly actas = new WeakMap<Batalla, Acta>(); private readonly fantasmas = new Map<string, Batalla>(); private claveCombates = ''; private fresco = false; private ficha: JugadorRed | null = null; private readonly abierta: number;
  /** Vecinos con los que he hablado y a los que la red todavía no ha mandado lo último. */
  readonly sucios = new Set<number>();
  private vistas: string[] = []; private dicho: Record<string, Acto[]> = {}; private oido: Record<number, Acto[]> = {}; private hechos = new Set<string>(); private leido: Record<string, number> = {}; private respuestas: Respuesta[] = []; private nActo = 1; private proxAsalto = Infinity; private dialogos: Dialogo[] = [];
  private rel: Record<number, Relacion> = {}; private inf: Record<number, number> = {}; private humanos: JugadorRed[] = []; private tratos: Trato[] = [];
  private readonly natales: Planeta[]; private readonly robots: ReadonlySet<number>; private readonly agenda: Asentamiento[]; private proxAgenda = 0; private proxBot = 0; private proxOferta = 180; private seq = 1;

  constructor(readonly universo: Universo, readonly yo: { uid: string; nick: string; plaza: number }, guardado: Guardado | null = null, private readonly recuerdo = 0, private readonly azar: () => number = Math.random) {
    const g = generaGalaxia(universo.semilla, universo.tamano);
    this.planetas = g.planetas; this.natales = g.natales; this.robots = plazasRobot(universo); this.agenda = g.agenda; this.radio = g.radio; this.reliquias = colocaReliquias(g, universo); this.reliquiaDe = new Map(this.reliquias.map((r) => [r.planeta, r.id])); this.obreros = enviosRobot(universo, this.robots).sort((a, b) => a.t - b.t); this.rivales = criptasRobot(this.reliquias, g, universo, this.robots);
    if (guardado) this.carga(guardado); else this.siembraVecinos();
    this.abierta = this.t; this.reparte(); this.mundo = this.natal; if (guardado) this.recuperaAmenazas(guardado);
  }

  /** Hora del día en el planeta (0 a 24). `amanece` es la hora a la que empezó el universo. */
  amanece = 9;
  /** Hora de luz en el planeta. En ritmo rápido un día de temporada dura 48 s: la luz va doce veces más lenta para que el sol no dé vueltas sin parar. */
  get hora(): number { return (this.t / 60 / (this.universo.ritmo > 1 ? 12 : 1) + this.amanece) % 24; }

  // ---- Consultas
  get terminada(): boolean { return this.t >= DIAS_TEMPORADA * 1440; }
  get dia(): number { return Math.min(DIAS_TEMPORADA, Math.floor(this.t / 1440) + 1); }
  get natal(): Planeta { return this.jug[0].natal; }
  mios(): Planeta[] { return this.planetas.filter((p) => p.de === 0); }
  misVuelos(): Vuelo[] { return this.vuelos.filter((v) => v.de === 0); }
  /** Planetas de más en la clasificación: el Sol artificial hace que el natal cuente como diez. */
  private extra(j: Jugador): number { return j.id === 0 ? (this.tec.has('h5') ? EFECTO.solPlanetas : 0) : (this.humano(j.plaza)?.extra ?? 0); }
  dominio(id = 0): number { return ((this.planetas.filter((p) => p.de === id).length + this.extra(this.jug[id])) / this.planetas.length) * 100 + this.pisosDe(this.jug[id].plaza) * MAPA_PISO; }
  alianza(): Jugador[] { return this.jug.filter((j) => j.id === 0 || j.rel === 4); }
  clasificacion(): { j: Jugador; v: number }[] { const c = new Map<number, number>(); for (const p of this.planetas) if (p.de >= 0) c.set(p.de, (c.get(p.de) ?? 0) + 1); return this.jug.filter((j) => !j.vacio).map((j) => ({ j, v: (((c.get(j.id) ?? 0) + this.extra(j)) / this.planetas.length) * 100 + this.pisosDe(j.plaza) * MAPA_PISO })).sort((a, b) => b.v - a.v || a.j.id - b.j.id); }
  lejos(p: Planeta, de = 0): number { return Math.min(...this.planetas.filter((m) => m.de === de).map((m) => distancia(m, p))); }
  /** Parcelas de un planeta mío: 12 en el natal y 6 en cada colonia. */
  sitiosDe(p: Planeta): Sitio[] { return p === this.natal ? this.sitios : p.de !== 0 ? this.ajenos(p) : (this.mundos[p.id] ??= Array.from({ length: PARCELAS_COLONIA }, () => ({ e: null, nv: 0 }))); }
  /** Parcelas del planeta que se está pisando. */
  get parcelas(): Sitio[] { return this.mundo ? this.sitiosDe(this.mundo) : this.sitios; }
  /** Se acerca a cualquier planeta, sea de quien sea. */
  mira(p: Planeta): void { this.mundo = p; this.cambio++; }
  /** Aterriza en un planeta mío. */
  pisa(p: Planeta): boolean { if (p.de !== 0) return false; this.mira(p); return true; }
  private vistaAjena: { k: string; l: Sitio[] } = { k: '', l: [] };
  /** Lo construido en el planeta de otro. Las personas lo publican; el de los robots sale de la semilla y del día. */
  private ajenos(p: Planeta): Sitio[] {
    const j = p.de > 0 ? this.jug[p.de] : null, h = j && this.humano(j.plaza), txt = h?.mundos?.[p.id] ?? '', k = [p.id, p.de, this.dia, !!h, txt, JSON.stringify(h?.defensa?.[p.id] ?? '')].join(); if (this.vistaAjena.k === k) return this.vistaAjena.l;
    const n = p.natal ? this.sitios.length : PARCELAS_COLONIA, l = !j ? [] : h?.mundos ? leeCiudad(txt, n) : ciudadRobot(n, this.defensaDe(p), this.dia, creaAzar(semilla(`${this.universo.semilla}.c${p.id}`)), !h); this.vistaAjena = { k, l }; return l;
  }
  private colonias(): Sitio[] { return Object.values(this.mundos).flat(); }
  private todas(): Sitio[] { return [...this.sitios, ...this.colonias()]; }
  /** Niveles de un edificio. En las colonias rinden la mitad; en el natal, más si lo mejora el Jardín. */
  nivel(e: Edificio): number { const n = (l: Sitio[]) => l.reduce((a, x) => a + (x.e === e ? x.nv : 0), 0); return n(this.sitios) * (e in PRODUCE ? (this.doctrina === 'jardin' ? EFECTO.jardin.natal : 1) * (this.tec.has('h5') ? EFECTO.solNatal : 1) : 1) + RINDE_COLONIA * n(this.colonias()); }
  libres(id: IdNave): number { return this.naves[id] - this.misVuelos().filter((v) => v.nave.id === id).length - this.rutas.filter((r) => r.nave === id).length - this.envios.filter((e) => e.nave === id).length - Number(this.expedicion?.nave === id); }
  tieneNave(n: Nave): boolean { return !n.saber || this.tec.has(n.saber); }
  minutos(n: Nave, d: number, m?: Mision): number { return Math.max(2, d * n.min * Math.max(0.5, 1 - 0.04 * this.nivel('puerto')) * (this.tec.has('c5') ? EFECTO.portales : 1) * (this.tiene('puerta') ? PODER.viajes : 1) * (m === 'asalto' && this.tec.has('f1') ? EFECTO.asalto : 1)); }
  /** El primer viaje y la primera visita son muy cortos, para que se vea enseguida qué pasa al llegar. */
  duracion(n: Nave, p: Planeta, lento = false, mision?: Mision): number { if (!this.pasos.has('nave')) return 6; const m = this.minutos(n, this.lejos(p), mision); if (mision === 'visita' && !this.pasos.has('visita')) return Math.min(10, m); return lento ? Math.max(MINUTOS_NOCTURNO, m) : m; }
  /** Éxodo frena lo que se encarece cada colonia: un descuento fijo no se notaría, porque el precio crece muy deprisa. */
  costeColonia(lento = false): Coste { const x = this.doctrina === 'exodo', k = (x ? (this.era > 3 ? EFECTO.exodo.subidaIV : EFECTO.exodo.subida) : SUBIDA.colonia) ** (this.mios().length - 1) * (lento ? 0.5 : 1) * (this.tec.has('c4') ? EFECTO.aduana : 1) * (this.doctrina === 'jardin' ? EFECTO.jardin.colonia : 1); return [Math.round(90 * k), Math.round(70 * k)]; }
  costeInfluencia(): number { return Math.round(COSTE_INFLUENCIA * (this.doctrina === 'concordia' ? EFECTO.concordia.subeInfluencia : SUBE_INFLUENCIA) ** this.convencidas); }
  maxObras(): number { return (this.tec.has('j3') ? EFECTO.obras : MAX_OBRAS) + (this.tiene('reloj') ? PODER.obras : 0); }
  maxIncursiones(): number { return this.doctrina === 'exodo' ? EFECTO.exodo.incursiones : MAX_INCURSIONES; }
  /** Influencia que se gana cuando te acogen en una visita. */
  porVisita(): number { return this.tec.has('k1') ? EFECTO.visita : 8; }
  /** Lo que suma cada misión de influencia, en tanto por ciento. */
  empuje(): number { return this.doctrina === 'concordia' ? EFECTO.concordia.empuje : EMPUJE_INFLUENCIA; }
  costeEdificio(e: Edificio, nv: number): Coste { const c = EDIFICIOS[e]; return [Math.round(c[0] * SUBIDA.edificio ** nv), Math.round(c[1] * SUBIDA.edificio ** nv)]; }
  obras(): number { return this.todas().filter((s) => s.obra).length; }
  /** Motivo por el que no se puede construir o mejorar en una parcela, o cadena vacía. */
  pegaObra(i: number, e: Edificio): string { const s = this.parcelas[i]; return this.mundo.de !== 0 || !s || s.obra || s.nv >= NIVEL_MAX || (s.e && s.e !== e) ? 'pega.obra' : this.obras() >= this.maxObras() ? 'pega.obras' : this.puedePagar(this.costeEdificio(e, s.nv)) ? '' : 'pega.recursos'; }
  puedePagar(c: Coste): boolean { return this.res.cosecha >= c[0] && this.res.cristal >= c[1]; }
  /** Lo que falta para pagar algo y en cuántos minutos de juego se tendrá. Es infinito si falta algo que no se produce. */
  falta(c: Coste): { cosecha: number; cristal: number; min: number } { const r = this.ritmo(), a = Math.max(0, c[0] - this.res.cosecha), b = Math.max(0, c[1] - this.res.cristal), t = (v: number, k: number) => (v ? (k > 0 ? v / k : Infinity) : 0); return { cosecha: Math.ceil(a), cristal: Math.ceil(b), min: Math.max(t(a, r.cosecha), t(b, r.cristal)) }; }
  /** Luceros que cuesta terminar ya la obra de una parcela, o 0 si no hay obra. */
  precioObra(i: number): number { const o = this.parcelas[i]?.obra; return o && this.mundo.de === 0 ? precio(o.fin - this.t, this.universo.ritmo) : 0; }
  /** Termina una obra al momento. Quien llama ya ha cobrado los luceros. */
  acelera(i: number): boolean { const o = this.parcelas[i]?.obra; if (!o || this.mundo.de !== 0) return false; o.fin = this.t; this.ocurre(true); return true; }
  /** Lo que producen mis planetas, antes de repartir nada con nadie. */
  ritmoPropio(): Record<Recurso, number> {
    const T = (id: string, v: number) => (this.tec.has(id) ? v : 1), g = (1 + 0.06 * this.nivel('hogar')) * T('h4', 1.15) * (1 + this.recuerdo / 100), h = g, c = g * T('c3', EFECTO.rutas);
    const r: Record<Recurso, number> = { cosecha: PRODUCE.huerto * this.nivel('huerto') * T('h1', 1.1) * T('h2', 1.2) * h, cristal: PRODUCE.mina * this.nivel('mina') * T('h3', 1.25) * h, saber: PRODUCE.lab * this.nivel('lab') * h, influencia: PRODUCE.embajada * this.nivel('embajada') * h };
    for (const p of this.mios()) if (!p.natal && p.esp) { const o = OFICIOS[p.esp]; r[o.recurso] += o.valor * (TIPOS[p.tipo] === p.esp ? 1.5 : 1) * c; }
    r.cosecha += PRODUCE.trato * this.jug.filter((j) => j.id && j.rel >= 2).length; r.influencia = (r.influencia + 0.05) * T('n5', EFECTO.festival); return r;
  }
  /** Lo que recibo de verdad: mis planetas, menos lo que cedo, más lo que me toca de los pactos. */
  ritmo(): Record<Recurso, number> {
    const r = this.ritmoPropio();
    for (const j of this.jug) if (j.id && j.rel === 3) for (const x of this.pactosCon(j)) { const p = this.planetas[x.p], o = OFICIOS[p.esp ?? TIPOS[p.tipo]], v = this.rinde(p) * (x.v / 100); r[o.recurso] = Math.max(0, r[o.recurso] + (p.de === 0 ? -v : v * (this.tec.has('n3') ? EFECTO.mediacion : 1))); }
    const socios = this.jug.filter((j) => j.id && j.rel === 4).map((j) => this.ritmoDe(j)); if (socios.length) RECURSOS.forEach((k, i) => { r[k] = socios.reduce((a, s) => a + s[i], r[k]) / (socios.length + 1); }); return r;
  }
  /** Producción de una colonia según su oficio. Es la base de los pactos, igual para los dos. */
  rinde(p: Planeta): number { const e = p.esp ?? TIPOS[p.tipo]; return OFICIOS[e].valor * (TIPOS[p.tipo] === e ? 1.5 : 1); }
  ritmoDe(j: Jugador): number[] { const h = this.humanos.find((x) => x.plaza === j.plaza); if (h) return h.ritmo ?? [0, 0, 0, 0]; const n = 1 + this.planetas.filter((p) => p.de === j.id).length, k = n * (1 + j.tier * 0.4); return [4 * k, 3.4 * k, 1.1 * k, 0.3 * k]; }
  /** Motivo por el que no se puede enviar la misión, como clave de texto, o cadena vacía si se puede. */
  pega(p: Planeta, m: Mision, n: Nave, lento = false, esc: Escuadra = {}): string {
    if (this.terminada) return 'pega.fin';
    if (this.misVuelos().length >= this.maxIncursiones()) return 'pega.tres';
    if (this.lejos(p) > n.alcance) return 'pega.lejos';
    if (this.libres(n.id) < 1) return 'pega.nave';
    if (m === 'colonia') return p.de >= 0 || p.va || p.reservado ? 'pega.ocupado' : this.puedePagar(this.costeColonia(lento)) ? '' : 'pega.recursos';
    if (m === 'asalto') { const x = (this.doctrina === 'concordia' ? 'pega.concordia' : '') || this.pegaAsalto(p) || (this.descansa() ? 'pega.descansas' : '') || (this.defendiendo() ? 'pega.enpelea' : ''); return x || (cuantas(esc) < 1 ? 'pega.escuadra' : plazas(esc) > this.cabida(n) ? 'pega.plazas' : CAZAS.some((c) => (esc[c.id] ?? 0) > this.encasa(c.id)) ? 'pega.cazas' : ''); }
    return m === 'influencia' && this.res.influencia < this.costeInfluencia() ? 'pega.influencia' : '';
  }
  /** Acuerdo de comercio, si se puede proponer ya; si no, 0. Los pactos y la alianza van por la charla. */
  siguiente(j: Jugador): Relacion { const s = (j.rel + 1) as Relacion; return j.vacio || j.rel !== 1 || !this.tec.has('n2') ? 0 : s; }
  esperando(j: Jugador): boolean { return this.pendientes.some((o) => o.plaza === j.plaza) || this.tratos.some((x) => x.propuesta > x.nivel && x.de === this.yo.uid && (x.a === j.uid || x.b === j.uid)); }

  // ---- Acciones del jugador
  construye(i: number, e: Edificio): boolean {
    if (this.pegaObra(i, e)) return false; const s = this.parcelas[i], mejora = s.nv > 0;
    this.gasta(this.costeEdificio(e, s.nv)); s.obra = { e, ini: this.t, fin: this.t + MINUTOS_OBRA[s.nv] }; this.cambio++; if (e === 'lab') this.cumple('lab'); if (mejora) this.cumple('mejora'); if (this.mundo !== this.natal) this.cumple('pisa'); if ((DEFENSAS as readonly Edificio[]).includes(e)) this.cumple('defensa'); return true;
  }
  nuevaNave(n: Nave): boolean { if (!this.tieneNave(n) || !this.puedePagar(n.coste)) return false; this.gasta(n.coste); this.naves[n.id]++; this.di('n.nave', { nave: n.id }, true); this.suceso({ tarea: 'nave' }); return true; }
  envia(p: Planeta, mision: Mision, nave: Nave, esp: Oficio, lento = false, extra: { escuadra?: Escuadra; saludo?: string } = {}): string {
    const pega = this.pega(p, mision, nave, lento, extra.escuadra); if (pega) return pega;
    const min = this.duracion(nave, p, lento, mision), { pisa, pelea: llega } = mision === 'asalto' ? this.previsto(p, min) : { pisa: this.t + min, pelea: this.t + min }, pago = mision === 'influencia' ? this.costeInfluencia() : 0; if (mision === 'colonia') { this.gasta(this.costeColonia(lento)); p.va = true; } this.res.influencia -= pago;
    this.vuelos.push({ id: this.seq++, de: 0, nave, o: this.origen(p), a: p, mision, sale: this.t, llega, ...(llega > pisa ? { espera: pisa } : {}), vuelta: false, esp, ...(pago ? { pago } : {}), ...(mision === 'asalto' ? { escuadra: junta({}, extra.escuadra ?? {}) } : {}), ...(mision === 'visita' && extra.saludo?.trim() ? { saludo: extra.saludo.trim().slice(0, 140) } : {}) });
    this.hechas.viajes = Math.max(this.hechas.viajes, this.misVuelos().length); this.cambio++; this.di('n.despega', { nave: nave.id, planeta: p.n }); this.cumple('nave'); this.suceso({ tarea: 'viajes' }); return '';
  }
  estudia(x: Saber): string {
    if (this.tec.has(x.id)) return ''; const m = this.pegaSaber(x); if (m) return m; if (this.porEspejo(x)) this.prestado = x.id;
    this.res.saber -= this.costeSaber(x); this.estudio = { saber: x, ini: this.t, fin: this.t + x.min }; this.cumple('saber'); this.suceso({ tarea: 'estudia' }); return '';
  }
  // ---- Rutas y mercado
  /** Lo que dan hoy por cada mercancía. */
  precios(): Precios { return preciosDe(this.universo.semilla, this.dia); }
  /** Lo que vende un planeta según su oficio, o `null` si vende de todo. */
  vende(p: Planeta): Mercancia | null { const r = OFICIOS[p.esp ?? TIPOS[p.tipo]].recurso; return r === 'influencia' ? null : r; }
  /** Rutas que caben: tantas como el nivel del espaciopuerto del planeta natal. */
  maxRutas(): number { return Math.min(MAX_RUTAS, Math.max(0, ...this.sitios.map((s) => (s.e === 'puerto' ? s.nv : 0)))); }
  rutasLibres(): number { return Math.max(0, this.maxRutas() - this.rutas.length - this.envios.length); }
  /** Planetas de vecinos con los que comercio que venden algo, del más cercano al más lejano. */
  mercado(trae: Mercancia): Planeta[] { return this.planetas.filter((p) => p.de > 0 && this.jug[p.de].rel >= 2 && [null, trae].includes(this.vende(p))).sort((a, b) => this.lejos(a) - this.lejos(b)); }
  /** Lo que movería hoy cada viaje de una ruta y lo que tarda en ir y volver. */
  cuentaRuta(p: Planeta, da: Mercancia, trae: Mercancia, n: Nave): { va: number; viene: number; k: number; min: number } { return { ...carga(n.bodega, da, trae, this.precios()[da] * (this.vende(p) ? 1 : COMISION_PUERTO)), min: 2 * this.minutos(n, this.lejos(p)) }; }
  private vetoRuta(p: Planeta, trae: Mercancia, n: Nave): string { return p.de <= 0 || this.jug[p.de].rel < 2 ? 'pega.comercio' : ![null, trae].includes(this.vende(p)) ? 'pega.novende' : this.lejos(p) > n.alcance ? 'pega.lejos' : ''; }
  pegaRuta(p: Planeta, da: Mercancia, trae: Mercancia, n: Nave): string { return this.terminada ? 'pega.fin' : this.rutasLibres() < 1 ? 'pega.rutas' : da === trae ? 'pega.novende' : this.vetoRuta(p, trae, n) || (this.libres(n.id) < 1 ? 'pega.nave' : ''); }
  abreRuta(p: Planeta, da: Mercancia, trae: Mercancia, n: Nave): string { const m = this.pegaRuta(p, da, trae, n); if (m) return m; this.rutas.push({ id: this.nRuta++, nave: n.id, planeta: p.id, da, trae, total: 0 }); this.mueveRutas(); this.dibujaTrafico(); this.cambio++; return ''; }
  /** Cierra una ruta. Si la nave va de camino, acaba el viaje y entonces queda libre; si se pide otra vez, sigue. */
  cierraRuta(id: number): void { const r = this.rutas.find((x) => x.id === id); if (!r) return; if (r.viaje) r.cierra = !r.cierra; else this.rutas = this.rutas.filter((x) => x !== r); this.cambio++; this.dibujaTrafico(); }
  /** Lo que tiene que haber en el almacén para que salga una ruta que espera. */
  esperaRuta(r: Ruta): number { const n = NAVES.find((x) => x.id === r.nave) as Nave; return Math.ceil(this.cuentaRuta(this.planetas[r.planeta], r.da, r.trae, n).va * CARGA_MINIMA) / PARTE_ALMACEN; }
  private mueveRutas(): void {
    for (const r of [...this.rutas]) {
      const p = this.planetas[r.planeta], n = NAVES.find((x) => x.id === r.nave) as Nave; if (r.viaje && r.viaje.llega <= this.t) { this.res[r.trae] += r.viaje.trae; r.total += r.viaje.trae; delete r.viaje; this.cambio++; } if (r.viaje) continue;
      const cae = r.cierra ? '' : this.vetoRuta(p, r.trae, n); if (r.cierra || cae || this.terminada) { this.rutas = this.rutas.filter((x) => x !== r); this.cambio++; if (cae) this.di('n.ruta.fin', { planeta: p.n }, true); continue; }
      const x = this.cuentaRuta(p, r.da, r.trae, n), lleva = Math.floor(Math.min(x.va, this.res[r.da] * PARTE_ALMACEN)); if (lleva < Math.ceil(x.va * CARGA_MINIMA)) continue;
      this.res[r.da] -= lleva; r.viaje = { o: this.origen(p).id, sale: this.t, llega: this.t + x.min, lleva, trae: Math.round(lleva * x.k) }; this.cambio++;
    }
    for (const e of [...this.envios]) {
      if (e.sale !== undefined ? e.sale + 2 * e.m <= this.t : this.t > e.vence + this.universo.ritmo * 2) { this.envios = this.envios.filter((x) => x !== e); this.cambio++; const n = this.enPlaza(e.plaza)?.n ?? ''; if (e.sale !== undefined) { this.res[e.pide] += e.w; this.di('n.cambio.llega', { n, v: e.w, recurso: e.pide }, true); } else { this.res[e.da] += e.v; this.hechos.add(e.id + ':dev'); this.di('n.cambio.caduca', { n, v: e.v, recurso: e.da }, true); } }
    }
    for (const x of this.llegadas.filter((y) => y.t <= this.t)) { this.llegadas.splice(this.llegadas.indexOf(x), 1); this.res[x.r] += x.v; this.cambio++; this.di('n.cambio.recibe', { n: x.n, v: x.v, recurso: x.r }, true); }
  }
  // ---- Expediciones
  /** La cápsula es muy pequeña para salir del mapa. */
  pegaExpedicion(d: IdDestino, van: readonly IdVecino[], n: Nave | undefined): string { return this.t + DESTINOS[d].min > DIAS_TEMPORADA * 1440 ? 'pega.tardeexpe' : this.expedicion ? 'pega.expedicion' : new Set(van).size !== 2 ? 'pega.pareja2' : !n || n.id === 'capsula' ? 'pega.capsula' : this.libres(n.id) < 1 ? 'pega.nave' : ''; }
  /** Naves con las que se puede salir, de la que menos carga a la que más: la grande hace más falta en casa. */
  navesExpedicion(): Nave[] { return NAVES.filter((n) => n.id !== 'capsula' && this.libres(n.id) > 0); }
  promete(d: IdDestino): Partial<Record<Recurso, number>> { return promete(d, this.ritmoPropio()); }
  lanzaExpedicion(d: IdDestino, van: Pareja, n: Nave): string {
    const m = this.pegaExpedicion(d, van, n); if (m) return m; this.expedicion = { d, van: [...van], nave: n.id, sale: this.t, llega: this.t + DESTINOS[d].min, premio: this.promete(d), suceso: Math.floor(this.azar() * SUCESOS), dado: this.azar(), azar: this.azar() };
    this.vuelta = null; this.cambio++; this.di('n.expe.sale', { destino: d }); this.dibujaTrafico(); return '';
  }
  /** Ha pasado algo a mitad de camino y todavía no se ha elegido qué hacer. */
  decidiendo(): boolean { const e = this.expedicion; return !!e && e.arriesga === undefined && this.t >= mitad(e); }
  decide(arriesga: boolean): void { if (this.decidiendo() && this.expedicion) { this.expedicion.arriesga = arriesga; this.cambio++; } }
  private mueveExpedicion(): void {
    const e = this.expedicion; if (!e) return; if (this.t >= e.llega) {
      const v = resuelve(e, this.hallazgos); this.expedicion = null; this.vuelta = v; for (const k in v.premio) this.res[k as Recurso] += v.premio[k as Recurso] ?? 0; if (v.hallazgo) this.hallazgos = [...this.hallazgos, v.hallazgo]; this.luceros += v.luceros; this.cambio++; this.di('n.expe.vuelve', { destino: e.d }, true); if (v.hallazgo) this.gesta('hallazgo', { v: v.hallazgo });
    } else if (!e.avisado && this.t >= mitad(e)) { e.avisado = true; if (e.arriesga === undefined) this.di('n.expe.suceso', { destino: e.d }, true); this.cambio++; }
  }
  /** Naves que se ven en el mapa: a la ida van cargadas hacia el vecino y a la vuelta, hacia casa. */
  private dibujaTrafico(): void {
    const l: Vuelo[] = [], pon = (id: number, nave: IdNave, o: Planeta, a: Planeta, sale: number, m: number) => { const vuelta = this.t >= sale + m, k = vuelta ? 1 : 0; l.push({ id: 1e9 + id * 1e4 + o.id * 2 + k, de: 0, nave: NAVES.find((x) => x.id === nave) as Nave, o: vuelta ? a : o, a: vuelta ? o : a, mision: 'visita', sale: sale + k * m, llega: sale + (1 + k) * m, vuelta }); };
    for (const r of this.rutas) if (r.viaje) pon(r.id, r.nave, this.planetas[r.viaje.o], this.planetas[r.planeta], r.viaje.sale, (r.viaje.llega - r.viaje.sale) / 2);
    this.envios.forEach((e, i) => { if (e.sale !== undefined) pon(9e4 + i, e.nave, this.origen(this.planetas[e.planeta]), this.planetas[e.planeta], e.sale, e.m); });
    // El carguero de bienvenida lo ven quien lo recibe y quien invitó
    const padrino = this.regalo ? this.enPlaza(this.invita ?? -1) : null; if (padrino) l.push({ id: 6e9, de: padrino.id, nave: NAVES[2], o: padrino.natal, a: this.natal, mision: 'visita', sale: this.nace, llega: this.nace + VIAJE_REGALO, vuelta: false });
    for (const h of this.humanos) if (h.invita === this.yo.plaza && h.nace && this.t < h.nace + VIAJE_REGALO) l.push({ id: 6e9 + 1 + h.plaza, de: 0, nave: NAVES[2], o: this.natal, a: this.natales[h.plaza], mision: 'visita', sale: h.nace, llega: h.nace + VIAJE_REGALO, vuelta: false });
    // La expedición solo se ve al salir del mapa y al volver a entrar
    const e = this.expedicion; if (e) { const m = Math.min(40, (e.llega - e.sale) * 0.15), vuelve = this.t > e.llega - m, g = { escarcha: 0.9, murmullo: 2.9, dormida: 5 }[e.d], borde = { ...this.natal, id: -1, x: Math.cos(g) * (this.radio + 2.5), y: Math.sin(g) * (this.radio + 2.5), h: 1.2, natal: false }; if (this.t < e.sale + m || vuelve) l.push({ id: 5e9 + Number(vuelve), de: 0, nave: NAVES.find((x) => x.id === e.nave) as Nave, o: vuelve ? borde : this.natal, a: vuelve ? this.natal : borde, mision: 'visita', sale: vuelve ? e.llega - m : e.sale, llega: vuelve ? e.llega : e.sale + m, vuelta: vuelve }); }
    this.trafico = l;
  }
  /** Lo que lleva una nave de una ruta o de un cambio en este momento. */
  cargaDe(v: Vuelo): { r: Mercancia; v: number } | null { const r = this.rutas.find((x) => x.viaje && Math.floor((v.id - 1e9) / 1e4) === x.id), e = r ? null : this.envios[Math.floor((v.id - 1e9) / 1e4) - 9e4]; return r?.viaje ? (v.vuelta ? { r: r.trae, v: r.viaje.trae } : { r: r.da, v: r.viaje.lleva }) : e ? (v.vuelta ? { r: e.pide, v: e.w } : { r: e.da, v: e.v }) : null; }
  // Cambios con un vecino. Cada uno solo toca su almacén: quien ofrece aparta lo suyo al ofrecerlo y quien acepta paga al aceptar
  /** Planeta de un vecino al que se llega antes. */
  private puertaDe(j: Jugador): Planeta { return this.planetas.filter((p) => p.de === j.id).sort((a, b) => this.lejos(a) - this.lejos(b))[0] ?? j.natal; }
  tardaCambio(j: Jugador, n: Nave): number { return Math.round(this.minutos(n, this.lejos(this.puertaDe(j)))); }
  pegaCambio(j: Jugador, da: Mercancia, v: number, pide: Mercancia, w: number, n: Nave): string {
    return this.terminada ? 'pega.fin' : j.rel < 2 ? 'pega.comercio' : this.envios.some((e) => e.plaza === j.plaza && e.sale === undefined) ? 'pega.yaofreces' : this.rutasLibres() < 1 ? 'pega.rutas' : this.libres(n.id) < 1 ? 'pega.nave' : this.lejos(this.puertaDe(j)) > n.alcance ? 'pega.lejos' : v > n.bodega || w > n.bodega ? 'pega.nocabe' : !valido(da, v, pide, w) ? 'pega.injusto' : this.res[da] < v ? 'pega.recursos' : '';
  }
  ofreceCambio(j: Jugador, da: Mercancia, v: number, pide: Mercancia, w: number, n: Nave): string {
    const pega = this.pegaCambio(j, da, v, pide, w, n); if (pega) return pega; const m = Math.max(1, this.tardaCambio(j, n)); this.res[da] -= v; const a = this.acto(j, 'cambio', { da, v, pide, w, m });
    this.envios.push({ id: a.id, plaza: j.plaza, planeta: this.puertaDe(j).id, nave: n.id, da, v, pide, w, m, vence: a.t + ESPERA_CAMBIO }); if (j.bot) this.espera(j, a.id); this.cambio++; return '';
  }
  /** Ofertas de cambio que me han hecho y que esperan respuesta. */
  cambiosDe(j: Jugador): Cambio[] { return this.charla(j).cambios.filter((x) => x.de === 1 && x.estado === 'espera'); }
  contestaCambio(j: Jugador, id: string, si: boolean): string {
    const x = this.cambiosDe(j).find((y) => y.id === id); if (!x) return 'pega.yano'; if (si && this.res[x.pide] < x.w) return 'pega.recursos'; this.acto(j, si ? 'si' : 'no', { r: id });
    if (si) { this.res[x.pide] -= x.w; this.llegadas.push({ r: x.da, v: x.v, t: this.t + x.m, n: j.n }); } this.cambio++; return '';
  }
  /** Pone al día mis ofertas con lo que ha contestado el otro. */
  private cierraCambios(j: Jugador, c: Charla, una: (id: string) => boolean): void {
    for (const x of c.cambios) {
      if (x.de === 1) { if (x.estado === 'espera' && una(x.id)) this.di('n.cambio.pide', { n: j.n, v: x.v, recurso: x.da, w: x.w, otro: x.pide }, true); continue; } if (x.estado !== 'si' && x.estado !== 'no') continue; const e = this.envios.find((y) => y.id === x.id);
      if (e && e.sale === undefined) { if (x.estado === 'si') { e.sale = Math.max(x.cuando, x.t); this.di('n.cambio.si', { n: j.n }, true); } else { this.envios = this.envios.filter((y) => y !== e); this.res[e.da] += e.v; this.di('n.cambio.no', { n: j.n, v: e.v, recurso: e.da }, true); } this.cambio++; }
      // Aceptó a tiempo, pero me enteré cuando lo ofrecido ya había vuelto: el cambio vale igual
      else if (!e && x.estado === 'si' && this.hechos.has(x.id + ':dev') && una(x.id + ':tarde')) { this.res[x.da] = Math.max(0, this.res[x.da] - x.v); this.res[x.pide] += x.w; this.di('n.cambio.llega', { n: j.n, v: x.w, recurso: x.pide }, true); }
    }
  }
  // ---- Eras y doctrinas
  /** Lo que hace falta para la era siguiente, o `null` si no hay más o falta elegir doctrina. Cada día pide un poco menos: `dia` permite mirar mañana. */
  exige(era: Era = Math.min(4, this.era + 1) as Era, dia = this.dia): { meta: Meta; tiene: number; pide: number }[] | null {
    if (this.era > 3 || era < 2) return null; const d = this.doctrina && DOCTRINAS[this.doctrina]; if (era > 2 && !d) return null;
    const x: Exigencia = { ...PIDE_ERA[era as 2 | 3 | 4], ...(era > 2 && d ? d.pide[era as 3 | 4] : {}) }, r = this.ritmo(), k = alivio(era as 2 | 3 | 4, dia), tiene = (m: Meta) => (m === 'saberes' ? SABERES.filter((s) => s.era === 1 && this.tec.has(s.id)).length : m === 'planetas' ? this.mios().length : m === 'batallas' ? this.hechas.gana : m === 'convencidas' ? this.convencidas : r[m]);
    return (Object.entries(x) as [Meta, number][]).map(([meta, pide]) => ({ meta, tiene: tiene(meta), pide: meta === 'saberes' ? pide : Math.ceil(pide * k - 1e-9) }));
  }
  private pasaDeEra(): void { const l = this.exige(); if (!l?.every((x) => x.tiene >= x.pide)) return; this.era++; this.cambio++; this.di('n.era.' + this.era, {}, true); this.gesta('era', { v: this.era }); }
  /** Mejoras que ya no caben: las de doctrinas que no son mías, las de eras que la segunda no alcanza y la otra de cada pareja. Se devuelve lo que costaron. */
  private depura(): void {
    const vale = (id: string) => { const d = doctrinaDe(id); return !d || id === this.prestado || d === this.doctrina || (d === this.segunda && saber(id).era === 2); }, suelta = (id: string) => { this.res.saber += saber(id).coste; };
    for (const id of [...this.tec]) if (!vale(id) || (pareja(id) && this.tec.has(pareja(id)) && id > pareja(id) && id !== this.prestado && pareja(id) !== this.prestado)) { this.tec.delete(id); suelta(id); }
    if (this.estudio && !vale(this.estudio.saber.id)) { suelta(this.estudio.saber.id); this.estudio = null; } this.cambio++;
  }
  /** Se puede elegir al llegar a la era II y cambiar una vez antes de la era III. */
  pegaDoctrina(d: IdDoctrina): string { return this.era < 2 ? 'pega.era2' : this.doctrina === d ? 'pega.yaes' : !this.doctrina ? '' : this.era > 2 ? 'pega.tarde' : this.cambios < 1 ? 'pega.sincambios' : ''; }
  eligeDoctrina(d: IdDoctrina): string { const m = this.pegaDoctrina(d); if (m) return m; if (this.doctrina) this.cambios--; this.doctrina = d; if (this.segunda === d || this.segunda === DOCTRINAS[d].contra) this.segunda = null; this.depura(); this.di('n.doctrina', { doctrina: d }, true); this.gesta('doctrina', { v: d }); return ''; }
  pegaSegunda(d: IdDoctrina): string { const m = this.doctrina; return !m ? 'pega.era2' : d === m ? 'pega.yaes' : d === DOCTRINAS[m].contra ? 'pega.contraria' : this.segunda ? 'pega.dos' : ''; }
  eligeSegunda(d: IdDoctrina): string { const m = this.pegaSegunda(d); if (m) return m; this.segunda = d; this.cambio++; this.di('n.segunda', { doctrina: d }, true); return ''; }
  /** Motivo por el que una mejora está cerrada, o cadena vacía. No mira si alcanza el saber. */
  cierre(x: Saber): string { const m = this.cierreDe(x); return m && this.porEspejo(x, m) ? '' : m; }
  /** El Espejo abre un solo saber de una doctrina que no es la mía. */
  porEspejo(x: Saber, m = this.cierreDe(x)): boolean { const d = doctrinaDe(x.id); return !!m && !!d && d !== this.doctrina && this.tiene('espejo') && x.era <= Math.min(PODER.espejo, this.era) && (!this.prestado || this.prestado === x.id) && ['pega.contraria', 'pega.dos', 'pega.segunda', 'pega.soloII', 'pega.pareja'].includes(m); }
  private cierreDe(x: Saber): string {
    const d = doctrinaDe(x.id), o = pareja(x.id); if (d) { if (!this.doctrina) return 'pega.doctrina'; if (d === DOCTRINAS[this.doctrina].contra) return 'pega.contraria'; if (d !== this.doctrina && d !== this.segunda) return this.segunda ? 'pega.dos' : 'pega.segunda'; if (d === this.segunda && x.era > 2) return 'pega.soloII'; if (o && (this.tec.has(o) || this.estudio?.saber.id === o)) return 'pega.pareja'; }
    else if (x.id === 'n4' && this.doctrina === 'forja') return 'pega.forja'; if (x.era > this.era) return 'pega.era' + x.era;
    // Cada escalón de la doctrina se apoya en el anterior
    if (d && x.era > 2) { const l = DOCTRINAS[d].saberes, antes = x.era === 3 ? l.slice(0, 2) : l.slice(2, 4); if (!antes.some((id) => this.tec.has(id))) return 'pega.antes'; } return '';
  }
  pegaSaber(x: Saber): string { return this.cierre(x) || (this.estudio ? 'pega.estudio' : this.res.saber < this.costeSaber(x) ? 'pega.saber' : ''); }
  costeSaber(x: Saber): number { return Math.round(x.coste * (this.chispas.has(x.id) ? EFECTO.chispa : 1)); }
  logros(): Logros {
    const nivel: Partial<Record<Edificio, number>> = {}, l = this.todas(); for (const s of l) if (s.e) nivel[s.e] = Math.max(nivel[s.e] ?? 0, s.nv); const col = this.mios().filter((p) => !p.natal), pactos = this.jug.reduce((a, j) => a + (j.id && j.rel >= 3 ? this.pactosCon(j).length : 0), 0);
    return { ...this.hechas, ganadas: this.reclamos.filter((r) => r.pel).length, nivel, altos: l.filter((s) => s.nv >= 3).length, llenas: this.sitios.filter((s) => s.nv).length, mundos: Object.values(this.mundos).filter((x) => x.some((s) => s.nv)).length, biomas: new Set(col.map((p) => p.tipo)).size, vecinos: this.jug.filter((j) => j.id && j.rel).length, pactos };
  }
  /** Enciende las chispas que se acaben de cumplir. Solo avisa de las que sirven para algo. */
  private revisa(): void { const l = this.logros(); for (const id in CHISPAS) { if (this.chispas.has(id) || this.tec.has(id)) continue; const [n, m] = CHISPAS[id](l); if (n < m) continue; this.chispas.add(id); const d = doctrinaDe(id); if (d && (d === this.doctrina || d === this.segunda) && !['pega.pareja', 'pega.soloII'].includes(this.cierre(saber(id)))) this.di('n.chispa', { saber: id }, true); } }
  /** Formas de subir la producción de un recurso, con lo que daría cada una. */
  consejos(r: Recurso): { id: 'obra' | 'oficio' | 'nivel' | 'funda' | 'barrio'; n: number; mas: number }[] {
    const e = (Object.keys(PRODUCE) as (keyof typeof PRODUCE)[]).find((k) => k !== 'trato' && ({ huerto: 'cosecha', mina: 'cristal', lab: 'saber', embajada: 'influencia' } as const)[k] === r) as Edificio, of = (Object.keys(OFICIOS) as Oficio[]).find((o) => OFICIOS[o].recurso === r) as Oficio;
    const antes = this.ritmoPropio()[r], prueba = (f: () => () => void) => { const vuelve = f(), v = this.ritmoPropio()[r] - antes; vuelve(); return v; }, cambian = this.mios().filter((p) => !p.natal && p.esp !== of).sort((a, b) => Number(TIPOS[b.tipo] === of) - Number(TIPOS[a.tipo] === of)).slice(0, 4), suben = this.todas().filter((s) => s.e === e && s.nv < NIVEL_MAX && !s.obra).slice(0, 5), k = 1 + 0.06 * this.nivel('hogar');
    const sube = (l: Sitio[]) => prueba(() => { l.forEach((s) => s.nv++); return () => l.forEach((s) => s.nv--); }), hueco = [...this.sitios, ...this.mios().flatMap((p) => (p.natal ? [] : this.sitiosDe(p)))].find((s) => !s.e && !s.obra), barrio = this.sitios.filter((s) => s.e === 'hogar' && s.nv < NIVEL_MAX && !s.obra).slice(0, 1);
    return [{ id: 'oficio' as const, n: cambian.length, mas: this.tec.has('c2') ? prueba(() => { const l = cambian.map((p) => p.esp); cambian.forEach((p) => { p.esp = of; }); return () => cambian.forEach((p, i) => { p.esp = l[i]; }); }) : 0 }, { id: 'nivel' as const, n: suben.length, mas: sube(suben) }, { id: 'obra' as const, n: hueco ? 1 : 0, mas: hueco ? prueba(() => { Object.assign(hueco, { e, nv: 1 }); return () => Object.assign(hueco, { e: null, nv: 0 }); }) : 0 }, { id: 'funda' as const, n: 2, mas: 2 * OFICIOS[of].valor * 1.5 * k }, { id: 'barrio' as const, n: 1, mas: sube(barrio) }].filter((x) => x.n && x.mas > 0.05);
  }
  get datosDoctrina(): Doctrina | null { return this.doctrina && DOCTRINAS[this.doctrina]; }
  cambiaOficio(p: Planeta, e: Oficio): void { const r = this.reclamos.find((x) => x.planeta === p.id); if (r && p.de === 0) { r.esp = e; p.esp = e; this.cambio++; } }
  responde(i: number, si: boolean): void {
    const o = this.ofertas.splice(i, 1)[0], j = o && this.enPlaza(o.plaza); if (!j) return;
    if (si) { this.sube(j, 2); this.di('n.trato', { n: j.n, tipo: o.tipo }, true); this.cambio++; }
  }
  /** Propone el siguiente acuerdo. Un robot contesta al rato; con una persona, la respuesta llega por la red. */
  propone(j: Jugador): Relacion { const s = this.siguiente(j), c = 10 * s; if (!s || this.res.influencia < c || this.esperando(j)) return 0; this.res.influencia -= c; if (j.bot) this.pendientes.push({ plaza: j.plaza, tipo: s, t: this.t + 25 + this.azar() * 50 }); return s; }

  // ---- Paso del tiempo
  /** Avanza hasta `hasta`. `produce` limita los minutos que generan recursos (tope con el juego cerrado). */
  avanza(hasta: number, produce = Infinity): void {
    const fin = Math.min(hasta, DIAS_TEMPORADA * 1440), vivo = fin - this.t < 120;
    while (this.t < fin) {
      let sig = fin; const ve = (x: number) => { if (x > this.t && x < sig) sig = x; }, r = this.ritmo();
      ve((Math.floor(this.t / 1440) + 1) * 1440); if (this.estudio) ve(this.estudio.fin); for (const s of this.todas()) if (s.obra) ve(s.obra.fin); if (this.astillero[0]) ve(this.astillero[0].fin); for (const x of this.taller) ve(x.fin); for (const x of this.respuestas) ve(x.t); for (const v of this.vuelos) if (!v.quieto) ve(v.llega); for (const b of this.asedios) ve(this.finDe(b)); for (const o of this.pendientes) ve(o.t); if (this.agenda[this.proxAgenda]) ve(this.agenda[this.proxAgenda].t);
      ve(this.proxReliquia); if (this.regalo) ve(this.nace + VIAJE_REGALO); for (const x of this.cripta?.f ?? []) ve(x); for (const x of this.cripta?.ayuda ?? []) ve(x.t);
      for (const x of this.rutas) if (x.viaje) ve(x.viaje.llega); else if (produce > 0 && r[x.da] > 0) ve(this.t + Math.max(0, this.esperaRuta(x) - this.res[x.da]) / r[x.da] + 1e-4); for (const e of this.envios) ve(e.sale !== undefined ? e.sale + 2 * e.m : e.vence + this.universo.ritmo * 2 + 1e-4); for (const x of this.llegadas) ve(x.t); if (this.expedicion) { ve(mitad(this.expedicion)); ve(this.expedicion.llega); }
      const dt = sig - this.t, d = Math.min(dt, produce); produce -= d; for (const k in r) this.res[k as Recurso] += r[k as Recurso] * d;
      this.t = sig; this.ocurre(vivo);
    }
    this.dibujaTrafico();
  }
  private ocurre(vivo: boolean): void {
    while (this.astillero[0]?.fin <= this.t) { const c = this.astillero.splice(0, 1)[0]; this.cazas[c.id] = (this.cazas[c.id] ?? 0) + 1; this.di('n.caza', { caza: c.id }, true); this.suceso({ tarea: 'caza' }); this.cambio++; }
    if (this.taller.some((x) => x.fin <= this.t)) { this.taller = this.taller.filter((x) => x.fin > this.t); this.di('n.taller', {}, true); this.cambio++; }
    for (const s of this.todas()) if (s.obra && s.obra.fin <= this.t) { s.e = s.obra.e; s.nv++; delete s.obra; this.di(s.nv === 1 ? 'n.obra' : 'n.mejora', { edificio: s.e, nv: s.nv }, true); this.suceso({ tarea: 'sube', que: s.e, nv: s.nv }); if ((DEFENSAS as readonly Edificio[]).includes(s.e)) this.suceso({ tarea: 'sube', que: 'torre' }); if (s.e === 'hangar' && this.proxAsalto === Infinity) this.proxAsalto = this.t + 1440; this.cambio++; }
    if (this.estudio && this.t >= this.estudio.fin) { this.tec.add(this.estudio.saber.id); this.di('n.saber', { saber: this.estudio.saber.id }, true); this.estudio = null; this.cambio++; }
    if (this.agenda[this.proxAgenda]?.t <= this.t || this.proxReliquia <= this.t) this.asigna(); this.mueveCripta(); this.miraFaro(); this.descarga();
    const ya = this.vuelos.filter((v) => v.llega <= this.t && !v.quieto); if (ya.length) { this.vuelos = this.vuelos.filter((v) => !ya.includes(v)); ya.forEach((v) => this.llega(v)); this.cambio++; }
    for (const o of this.pendientes.filter((x) => x.t <= this.t)) { const j = this.enPlaza(o.plaza); this.pendientes.splice(this.pendientes.indexOf(o), 1); if (!j) continue; if (this.azar() < 0.85) { this.sube(j, 2); this.di('n.trato', { n: j.n, tipo: o.tipo }, true); this.cambio++; } else this.di('n.luego', { n: j.n }, true); }
    for (const x of this.respuestas.filter((y) => y.t <= this.t)) { this.respuestas.splice(this.respuestas.indexOf(x), 1); this.contestaBot(x); }
    this.mueveRutas(); this.mueveExpedicion(); if (this.diaEncargos !== this.dia && !this.terminada) this.nuevoDia(); this.atiende(); this.vigila(); this.repasa(); if (this.revisado !== this.cambio) { this.revisa(); this.revisado = this.cambio; } this.pasaDeEra();
    if (!vivo) { this.proxBot = this.t; return; }
    while (this.proxBot <= this.t) { this.paseoBot(); this.proxBot += (90 / this.jug.length) * (0.6 + this.azar()); }
    if (this.t >= this.proxOferta) { this.proxOferta = this.t + 240 + this.azar() * 480; const c = this.jug.filter((j) => j.bot && j.rel < 4 && distancia(j.natal, this.natal) < 7 && !this.ofertas.some((o) => o.plaza === j.plaza)); if (c.length && this.ofertas.length < 3) { const j = c[Math.floor(this.azar() * c.length)]; this.lanzaBot(j, NAVES[2], this.natal, 'visita', 40, 2); } }
    if (this.t >= this.proxAsalto) { this.proxAsalto = this.t + 2880 + this.azar() * 4320; if (this.dia > 1) this.asaltaBot(); }
  }
  private llega(v: Vuelo): void {
    if (v.vuelta) return; const j = this.jug[v.de], p = v.a, o = p.de >= 0 ? this.jug[p.de] : null; if (v.mision === 'asalto') { this.llegaAsalto(v); return; }
    if (v.de === 0) {
      if (v.mision === 'colonia') { p.va = false; if (p.de < 0) { this.reclamos.push({ planeta: p.id, esp: v.esp ?? TIPOS[p.tipo], desde: v.llega, conq: false }); this.asigna(); this.pulso = p; this.hechas.funda++; this.hechas.lejos = Math.max(this.hechas.lejos, distancia(p, this.natal)); if (this.tec.has('x2') && p.de === 0) { const l = this.sitiosDe(p); l[0] = { e: ({ cultivo: 'huerto', mineria: 'mina', ciencia: 'lab', puerto: 'embajada' } as const)[p.esp ?? 'cultivo'], nv: 1 }; l[1] = { e: 'hogar', nv: 1 }; } if (this.tiene('semilla') && p.de === 0) this.siembra(p); this.di('n.colonia', { planeta: p.n }, true); if (p.de === 0) this.gesta('funda', { p: p.id }, v.llega); this.cumple('colonia'); this.suceso({ tarea: 'funda', que: p.tipo }); return; } this.res.cosecha += 60; this.res.cristal += 60; this.di('n.tarde', { planeta: p.n }, true); }
      else if (o?.id && v.mision === 'visita') { this.sube(o, 1); const a = this.acto(o, 'visita', { p: p.id }); if (v.saludo) this.acto(o, 'msg', { x: v.saludo }); if (o.bot) this.acogeBot(o, a.id, p); else this.di('n.llegada', { n: o.n, planeta: p.n }, true); this.cumple('visita'); this.suceso({ tarea: 'visita' }); }
      else if (o?.id && v.mision === 'influencia' && !p.natal && o.rel < 3) { const x = (this.inf[p.id] ?? 0) + this.empuje(); if (x >= 100) { delete this.inf[p.id]; this.reclamos = this.reclamos.filter((r) => r.planeta !== p.id); this.reclamos.push({ planeta: p.id, esp: p.esp ?? TIPOS[p.tipo], desde: v.llega, conq: true }); this.convencidas++; this.asigna(); this.pulso = p; this.di('n.conquista', { planeta: p.n }, true); this.gesta('convence', { p: p.id, o: o.plaza }, v.llega); } else { this.inf[p.id] = x; p.inf = { de: 0, v: x }; this.di('n.influencia', { planeta: p.n, v: x }, true); } }
    } else if (v.oferta && o?.id === 0) { this.sube(j, 1); this.actoBot(j, 'visita', { p: p.id }); this.actoBot(j, 'msg', { x: '#hola.' + Math.floor(this.azar() * 3) }); }
    this.vuelos.push({ ...v, id: this.seq++, o: p, a: v.o, vuelta: true, sale: v.llega, llega: v.llega + (v.llega - v.sale) });
  }
  private paseoBot(): void {
    const j = this.jug[Math.floor(this.azar() * this.jug.length)]; if (!j?.bot || this.vuelos.filter((v) => v.de === j.id).length >= 2) return;
    const n = NAVES[Math.min(j.tier, Math.floor((this.t / 1440) / 6))], c = this.planetas.filter((p) => p.de >= 0 && p.de !== j.id && distancia(p, j.natal) <= n.alcance + 1); if (!c.length) return;
    const p = c[Math.floor(this.azar() * c.length)]; this.lanzaBot(j, n, p, 'visita', Math.max(6, distancia(p, j.natal) * n.min));
  }
  private lanzaBot(j: Jugador, nave: Nave, a: Planeta, mision: Mision, min: number, oferta?: Relacion, escuadra?: Escuadra): void { const { pisa, pelea } = mision === 'asalto' ? this.previsto(a, min) : { pisa: this.t + min, pelea: this.t + min }; this.vuelos.push({ id: this.seq++, de: j.id, nave, o: j.natal, a, mision, sale: this.t, llega: pelea, ...(pelea > pisa ? { espera: pisa } : {}), vuelta: false, oferta, ...(escuadra ? { escuadra } : {}) }); this.cambio++; if (oferta) this.di('n.vienen', { n: j.n }); }

  // ---- Encargos de los habitantes
  private situacion(): Situacion {
    const niveles: Partial<Record<Edificio, number>> = {}; for (const s of this.sitios) if (s.e && !s.obra) niveles[s.e] = Math.min(niveles[s.e] ?? 9, s.nv); for (const s of this.sitios) if (s.obra && niveles[s.obra.e] === undefined) niveles[s.obra.e] = 9;
    const r = this.ritmoPropio(), alcance = Math.max(0, ...NAVES.filter((n) => this.naves[n.id]).map((n) => n.alcance)), cerca = this.planetas.filter((p) => p.de !== 0 && this.lejos(p) <= alcance), horas = 600;
    const barata = NAVES.filter((n) => this.tieneNave(n)).map((n) => n.coste)[0], hangar = this.plazasHangar() - this.plazasUsadas() - this.guarnicion() >= 2;
    return { niveles, hueco: this.sitios.some((s) => !s.e && !s.obra), biomas: [...new Set(cerca.filter((p) => p.de < 0 && !p.va && !p.reservado).map((p) => p.tipo))], colonia: this.costeColonia(), vecino: cerca.some((p) => p.de > 0), conocido: this.jug.some((j) => j.id && !j.vacio && j.rel > 0), nave: barata, caza: hangar ? this.costeCaza('centella') : null, fuera: this.expedicion?.van ?? [], incursiones: this.maxIncursiones(), ritmo: r,
      estudio: !this.estudio && SABERES.some((x) => !this.tec.has(x.id) && !this.cierre(x) && this.costeSaber(x) <= this.res.saber + r.saber * horas), coste: (e, nv) => this.costeEdificio(e, nv), alcanza: (c) => this.res.cosecha + r.cosecha * horas >= c[0] && this.res.cristal + r.cristal * horas >= c[1] };
  }
  private azarEncargos(extra = ''): () => number { return creaAzar(semilla(`${this.universo.semilla}.encargos.${this.yo.plaza}.${this.dia}${extra}`)); }
  /** Cambia el día: se cobra solo lo que quedó sin recoger y llegan tres encargos nuevos. */
  private nuevoDia(): void {
    if (this.dia === DIA_RELIQUIAS && this.reliquias.length) this.di('n.senales', { n: this.reliquias.length }, true); if (this.dia === DIA_FARO) this.di('n.empiezafaro', {}, true);
    this.encargos.forEach((_, i) => this.cobra(i)); this.ayer = this.encargos.map(claveEncargo); this.diaEncargos = this.dia; this.cambiosEncargo = CAMBIOS_ENCARGO; this.premiado = false;
    this.encargos = pideEncargos(this.azarEncargos(), this.situacion(), undefined, new Set(this.ayer)); this.cambio++;
  }
  private suceso(s: Suceso): void { for (const x of this.encargos) if (cuenta(x, s)) { x.va++; if (cumplido(x)) this.di('n.encargo', { habitante: x.de }, true); } }
  /** Recoge el premio de un encargo cumplido. Con los tres recogidos llega un adorno; si ya están los doce, influencia. */
  cobra(i: number): boolean {
    const x = this.encargos[i]; if (!x || x.cobrado || !cumplido(x)) return false; x.cobrado = true; for (const k in x.premio) this.res[k as Recurso] += x.premio[k as Recurso] ?? 0; this.cambio++;
    if (!this.premiado && this.encargos.length && this.encargos.every((y) => y.cobrado)) { this.premiado = true; const id = this.proximoAdorno(), premio: Partial<Record<Recurso, number>> = {}; for (const y of this.encargos) for (const k in y.premio) premio[k as Recurso] = (premio[k as Recurso] ?? 0) + (y.premio[k as Recurso] ?? 0); if (id) this.adornos = [...this.adornos, estrena(id)]; else { this.res.influencia += 12; premio.influencia = (premio.influencia ?? 0) + 12; } this.luceros += LUCEROS.dia; this.fiesta = { id, premio, luceros: LUCEROS.dia }; }
    return true;
  }
  proximoAdorno(): IdAdorno | null { return ADORNOS.find((id) => !this.adornos.some((a) => a.id === id)) ?? null; }
  /** Cambia un encargo sin cumplir por otro de un habitante que hoy no pida nada. */
  cambiaEncargo(i: number): boolean {
    const x = this.encargos[i]; if (!x || cumplido(x) || this.cambiosEncargo < 1) return false; const otros = this.encargos.filter((y) => y !== x), n = pideEncargos(this.azarEncargos('.otro'), this.situacion(), 1, new Set([...this.ayer, ...this.encargos.map(claveEncargo)]), otros.map((y) => y.de))[0] ?? pideEncargos(this.azarEncargos('.otro'), this.situacion(), 1, new Set(this.encargos.map(claveEncargo)), otros.map((y) => y.de))[0];
    if (!n) return false; this.encargos[i] = n; this.cambiosEncargo--; this.cambio++; return true;
  }
  mueveAdorno(id: IdAdorno, lo: number, la: number, giro: number): void { const v = (x: number) => Math.round(x * 1000) / 1000; this.adornos = this.adornos.map((a) => (a.id === id ? { id, lo: v(lo), la: v(la), giro: v(giro) } : a)); this.cambio++; }
  /** Adornos que hay en un planeta: solo los natales de las personas. */
  adornosDe(p: Planeta): readonly Adorno[] { if (!p.natal || p.de < 0) return []; return p.de === 0 ? this.adornos : (this.humano(this.jug[p.de].plaza)?.adornos ?? []).filter((a) => ADORNOS.includes(a.id)); }

  // ---- Partida de prácticas
  /** Coloca la partida en un punto concreto y apaga lo que los robots hacen por su cuenta. Solo para la partida de prácticas, donde no hay nadie más. */
  monta(x: Montaje): void {
    this.sitios = this.sitios.map((_, i) => { const s = x.sitios[i]; return s ? { e: s[0], nv: s[1] } : { e: null, nv: 0 }; }); RECURSOS.forEach((r, i) => { this.res[r] = x.res[i]; });
    this.tec = new Set(x.tec ?? ['v1', 'c1', 'n1']); this.estudio = null; this.era = x.era ?? 1; this.doctrina = this.segunda = null; this.cambios = CAMBIOS_DOCTRINA; this.chispas.clear(); this.naves = { capsula: 1, lanzadera: 0, carguero: 0, crucero: 0, arca: 0, ...x.naves };
    this.cazas = { ...x.cazas }; this.astillero = []; this.taller = []; this.batallas = []; this.porVer = []; this.asedios = []; this.ensayos = []; this.vuelos = this.vuelos.filter((v) => v.de && v.mision !== 'asalto'); for (const p of this.planetas) p.va = false;
    this.rel = {}; this.inf = {}; this.dicho = {}; this.oido = {}; this.leido = {}; this.hechos.clear(); this.respuestas = []; this.ofertas = []; this.pendientes = []; this.sucios.clear(); this.convencidas = 0;
    this.encargos = (x.encargos ?? []).map((y) => ({ ...y })); this.diaEncargos = this.dia; this.premiado = false; this.fiesta = null; this.descanso = null; this.guia = false; this.pasos = new Set(PASOS.filter((y) => y !== 'visita')); this.proxOferta = this.proxAsalto = Infinity; this.rutas = []; this.envios = []; this.llegadas = []; this.trafico = []; this.expedicion = null; this.vuelta = null; this.gestas = []; this.cripta = null; this.prefiere = null; this.prestado = null; this.senales = true; this.estrena = null; this.envioFaro = []; this.pisosContados = 0; this.bienvenida = null; this.regalo = false;
    this.reclamos = []; this.mundos = {}; this.asigna(); for (let i = 0; i < (x.colonias ?? 0); i++) { const p = this.planetas.filter((q) => q.de < 0 && !q.reservado).sort((a, b) => distancia(a, this.natal) - distancia(b, this.natal))[0]; this.reclamos.push({ planeta: p.id, esp: TIPOS[p.tipo], desde: this.t, conq: false }); this.asigna(); }
    for (const j of this.jug) if (j.id) j.rel = this.trata(j); this.avisos = []; this.mundo = this.natal; this.repasa(); this.cambio++;
  }
  /** Deja en `min` minutos, como mucho, lo que falta de obras, estudio, respuestas y viajes. Solo para la partida de prácticas. */
  apura(min: number): void { const f = this.t + min; for (const s of this.todas()) if (s.obra) s.obra.fin = Math.min(s.obra.fin, f); if (this.estudio) this.estudio.fin = Math.min(this.estudio.fin, f); for (const x of this.respuestas) x.t = Math.min(x.t, f); for (const v of this.vuelos) if (!v.de && !v.lucha) v.llega = Math.min(v.llega, f); }

  // ---- Descanso
  /** Descanso de los robots. No duermen: solo lo cambian las herramientas de prueba. */ siesta: Descanso | null = null;
  /** Mi descanso, con las horas de más de la Campana. */
  private miDescanso(): Descanso | null { return this.descanso && (this.tiene('campana') ? { ...this.descanso, mas: PODER.descanso } : this.descanso); }
  private descansoDe(j: Jugador | null | undefined): Descanso | null { return !j ? null : j.id === 0 ? this.miDescanso() : j.bot ? this.siesta : (this.humano(j.plaza)?.descanso ?? null); }
  /** Momento en que un jugador acaba de descansar, o 0 si está despierto. Los robots no duermen. */
  descansa(j: Jugador = this.jug[0], t = this.t): number { const f = finDescanso(this.descansoDe(j), this.universo, t); return f > t ? f : 0; }
  /** Cuándo llegaría una escuadra que saliera ahora y cuándo podría pelear. */
  previsto(p: Planeta, min: number): { pisa: number; pelea: number } { const pisa = this.t + min; return { pisa, pelea: finDescanso(this.descansoDe(p.de >= 0 ? this.jug[p.de] : null), this.universo, pisa) }; }
  /** Cambia la hora de descansar. `desde` es cuándo empieza a valer. */
  ponDescanso(m: number, desde: number): void { this.descanso = cambiaDescanso(this.descanso, m, this.t, desde); this.cambio++; }
  /** Acaba el descanso de hoy: ya puedo salir a pelear, y también pueden venir. Quien ya esperaba en órbita mantiene su hora. */
  despierta(): void { if (this.descanso && this.descansa()) { this.descanso = { ...this.descanso, corte: this.t }; this.cambio++; } }
  /** Si quien voy a atacar ha cambiado su descanso, mi escuadra se ajusta a él. */
  private ajustaEsperas(): void { for (const v of this.vuelos) { if (v.de || v.mision !== 'asalto' || v.vuelta || v.lucha || v.a.de <= 0) continue; const pisa = v.espera ?? v.llega, f = finDescanso(this.descansoDe(this.jug[v.a.de]), this.universo, pisa); if (f <= this.t || Math.abs(f - v.llega) < 0.01) continue; v.llega = f; if (f > pisa) v.espera = pisa; else delete v.espera; this.cambio++; } }

  // ---- Combate
  /** Niveles de torre de un planeta mío. */
  torres(p: Planeta): Torres { const l = p === this.natal ? this.sitios : (this.mundos[p.id] ?? []), n = (e: Edificio) => l.reduce((a, s) => a + (s.e === e ? s.nv : 0), 0); return { l: n('laser'), e: n('escudo') + (this.tec.has('k2') && this.pactoEn(p) ? EFECTO.escudoComun : 0), m: n('misiles') }; }
  plazasHangar(): number { return PLAZAS_HANGAR * this.todas().reduce((a, s) => a + (s.e === 'hangar' ? s.nv : 0), 0); }
  plazasUsadas(): number { return plazas(this.cazas) + this.astillero.reduce((a, c) => a + CAZA[c.id].plazas, 0); }
  /** Plazas que ocupan las guarniciones de las colonias ganadas peleando. */
  guarnicion(): number { return (this.tec.has('f4') ? EFECTO.gobernadores : GUARNICION) * this.reclamos.filter((r) => r.pel).length; }
  /** Si no caben todas, las naves más pequeñas se quedan guardando las colonias y no salen a pelear. */
  destacadas(): Escuadra { const n = this.guarnicion(); let q = Math.min(n, plazas(this.cazas) + n - this.plazasHangar()); const r: Escuadra = {}; for (const id of ['centella', 'aurora', 'guardian', 'martillo'] as const) while (q > 0 && (r[id] ?? 0) < (this.cazas[id] ?? 0)) { r[id] = (r[id] ?? 0) + 1; q -= CAZA[id].plazas; } return r; }
  enTaller(id: IdCaza): number { return this.taller.reduce((a, x) => a + (x.id === id ? x.n : 0), 0); }
  /** Naves de combate listas: ni volando ni en el taller. Defienden todos mis planetas. */
  encasa(id: IdCaza): number { return Math.max(0, (this.cazas[id] ?? 0) - this.enTaller(id) - this.misVuelos().reduce((a, v) => a + (v.escuadra?.[id] ?? 0), 0) - (this.destacadas()[id] ?? 0)); }
  escuadraEnCasa(): Escuadra { return junta({}, Object.fromEntries(CAZAS.map((c) => [c.id, this.encasa(c.id)]))); }
  /** Plazas para naves de combate en cada transporte: con la Forja caben más. */
  cabida(n: Nave): number { return Math.round(n.plazas * (this.doctrina === 'forja' ? EFECTO.forja.cabida : 1)); }
  costeCaza(id: IdCaza): Coste { const k = this.doctrina === 'forja' ? EFECTO.forja.caza : 1, c = CAZA[id].coste; return [Math.round(c[0] * k), Math.round(c[1] * k)]; }
  tieneCaza(id: IdCaza): boolean { const c = CAZA[id]; return !c.saber || this.tec.has(c.saber); }
  pegaCaza(id: IdCaza): string { const c = CAZA[id]; return !this.tieneCaza(id) ? 'pega.antes' : c.unica && ((this.cazas[id] ?? 0) || this.astillero.some((x) => x.id === id)) ? 'pega.unica' : !this.plazasHangar() ? 'pega.hangar' : this.plazasUsadas() + this.guarnicion() + c.plazas > this.plazasHangar() ? 'pega.sitio' : this.astillero.length >= MAX_ASTILLERO ? 'pega.astillero' : this.puedePagar(this.costeCaza(id)) ? '' : 'pega.recursos'; }
  fabrica(id: IdCaza): string { const m = this.pegaCaza(id); if (m) return m; const c = CAZA[id]; this.gasta(this.costeCaza(id)); this.astillero.push({ id, fin: (this.astillero.at(-1)?.fin ?? this.t) + c.min }); this.cambio++; return ''; }
  /** Defensa que se encontraría hoy quien atacara un planeta. */
  defensaDe(p: Planeta, d = this.dia): { def: Escuadra; torres: Torres } {
    if (p.de === 0) return { def: this.escuadraEnCasa(), torres: this.torres(p) }; const j = this.jug[p.de], h = j && this.humanos.find((x) => x.plaza === j.plaza); if (!j) return { def: {}, torres: { l: 0, e: 0, m: 0 } };
    if (h) return { def: h.cazas ?? {}, torres: h.defensa?.[p.id] ?? { l: 0, e: 0, m: 0 } };
    // Los robots se arman poco a poco. Sale de la semilla y del día: todos ven la misma defensa
    const azar = creaAzar(semilla(`${this.universo.semilla}.${p.id}`)), k = (p.natal ? 2 : 1) * (0.7 + azar() * 0.6); return { def: creaEscuadra(k * (2 + j.tier * 2 + d * 0.55), azar), torres: { l: Math.floor(k * (azar() + d / 9)), e: Math.floor(k * azar() * (0.4 + d / 14)), m: Math.floor(k * azar() * (d / 11)) } };
  }
  /** Minutos que le quedan de protección a un planeta tras su última batalla. */
  protegido(p: Planeta): number { let f = 0; for (const b of this.sabidas()) if (b.planeta === p.id) f = Math.max(f, b.t + PROTECCION - this.t); return f; }
  pegaAsalto(p: Planeta): string { const j = p.de > 0 ? this.jug[p.de] : null; return !j ? 'pega.suya' : j.rel === 4 || this.pactoEn(p) ? 'pega.pacto' : this.protegido(p) > 0 ? 'pega.protegido' : ''; }
  /** Media vuelta: la nave regresa desde donde esté. */
  retira(id: number): void { const v = this.vuelos.find((x) => x.id === id); if (!v || v.de || v.vuelta || v.lucha || v.quieto) return; const D = (v.espera ?? v.llega) - v.sale, k = Math.min(1, (this.t - v.sale) / D); if (v.mision === 'colonia') { v.a.va = false; const c = this.costeColonia(); this.res.cosecha += c[0]; this.res.cristal += c[1]; } if (v.mision === 'influencia') this.res.influencia += v.pago ?? COSTE_INFLUENCIA; [v.o, v.a] = [v.a, v.o]; v.vuelta = true; delete v.espera; v.sale = this.t - (1 - k) * D; v.llega = this.t + k * D; this.cambio++; this.di('n.media', { nave: v.nave.id }); }
  private humano(plaza: number): JugadorRed | undefined { return this.humanos.find((x) => x.plaza === plaza); }
  /** Acta de una batalla: el desenlace y los minutos de juego que dura. Se calcula una vez. */
  acta(b: Batalla): Acta { let a = this.actas.get(b); if (!a) { const r = pelea(b); this.actas.set(b, (a = { r, dura: (segundos(b, r) / 60) * this.universo.ritmo })); } return a; }
  finDe(b: Batalla): number { return b.t + this.acta(b).dura; }
  combateEn(p: Planeta): Batalla | undefined { return this.combates.find((b) => b.planeta === p.id); }
  /** Mientras me atacan, la escuadra está ocupada defendiendo. */
  defendiendo(): boolean { return this.combates.some((b) => b.contra === this.yo.plaza); }
  /** Reúne los datos de una batalla en el momento en que llega la escuadra. */
  private arma(plaza: number, p: Planeta, t: number, atq: Escuadra, ficha: JugadorRed | null = null): Batalla {
    const o = this.jug[p.de], h = o.id === 0 ? ficha : this.humano(o.plaza), dia = Math.floor(t / 1440) + 1, almacen = h ? (h.almacen ?? 0) : o.id === 0 ? redondo(Math.min(this.res.cosecha, this.res.cristal)) : 200 * (1 + o.tier) * (1 + dia / 4), d = ficha ? { def: ficha.cazas ?? {}, torres: ficha.defensa?.[p.id] ?? { l: 0, e: 0, m: 0 } } : this.defensaDe(p, dia);
    const a = this.templeDe(plaza), f = this.templeDe(o.plaza), temple: Temple = [a[0], f[0], f[1]];
    return { id: idBatalla(plaza, p.id, t), planeta: p.id, t, de: plaza, contra: o.plaza, atq, ...d, botin: Math.round(BOTIN * almacen * a[2]), v: 2, ...(temple.some((x) => x !== 1) ? { temple } : {}) };
  }
  /** Lo que la doctrina de un jugador cambia en una batalla: aguante de sus naves, de sus torres y botín. */
  templeDe(plaza: number): [number, number, number] { return plaza === this.yo.plaza ? [this.tec.has('f2') ? EFECTO.planchas : 1, this.doctrina === 'exodo' ? EFECTO.exodo.torres : 1, this.tec.has('f3') ? EFECTO.corsarios : 1] : (this.humano(plaza)?.temple ?? [1, 1, 1]); }
  /** El temple con el que se pelearía si yo atacara ese planeta. */
  templeContra(p: Planeta): Temple { const a = this.templeDe(this.yo.plaza), f = this.templeDe(this.jug[p.de]?.plaza ?? -1); return [a[0], f[0], f[1]]; }
  private llegaAsalto(v: Vuelo): void {
    if (v.lucha) { this.acabaAsalto(v); return; } const p = v.a, j = this.jug[v.de], o = p.de >= 0 ? this.jug[p.de] : null, id = idBatalla(j.plaza, p.id, v.llega);
    // Otra persona me ataca: la batalla empieza en este instante, esté o no conectada
    if (v.de && !j.bot) { if (p.de === 0 && !this.asaltoVetado(j, p) && !this.vistas.includes(id)) this.asedia(this.arma(j.plaza, p, v.llega, v.escuadra ?? {})); return; }
    // Contra una persona hay que saber antes qué ha publicado: si volvemos de estar fuera, se espera a la red
    if (!v.de && o && this.humano(o.plaza) && !this.fresco) { this.vuelos.push({ ...v, quieto: true }); return; }
    const contada = v.de ? undefined : this.sabida(id); if (!contada && (v.de ? p.de !== 0 || j.rel >= 2 : this.pegaAsalto(p))) { this.di(v.de ? 'n.desiste' : 'n.nada', { n: j.n, planeta: p.n }, true); this.vuelve(v, v.escuadra ?? {}, v.llega, (v.espera ?? v.llega) - v.sale); return; }
    const b = contada ?? this.arma(j.plaza, p, v.llega, v.escuadra ?? {}); this.anota(b); if (!v.de && o) { this.rel[o.plaza] = o.bot ? 0 : (Math.min(1, this.rel[o.plaza] ?? 0) as Relacion); o.rel = this.trata(o); }
    this.vuelos.push({ ...v, id: this.seq++, lucha: b.id, ida: (v.espera ?? v.llega) - v.sale, espera: undefined, sale: v.llega, llega: this.finDe(b) }); this.di(v.de ? 'n.combate.def' : 'n.combate.atq', { planeta: p.n, n: j.n }, true);
  }
  private vuelve(v: Vuelo, escuadra: Escuadra, sale: number, dura: number): void { const { lucha: _, ida: _i, quieto: _q, espera: _e, ...x } = v; this.vuelos.push({ ...x, id: this.seq++, o: v.a, a: v.o.de === v.de ? v.o : this.jug[v.de].natal, vuelta: true, escuadra, sale, llega: sale + dura }); }
  /** Termina la batalla de una escuadra mía o de un robot: se reparten las consecuencias y vuelve a casa lo que quede. */
  private acabaAsalto(v: Vuelo): void {
    const b = this.batallas.find((x) => x.id === v.lucha), p = v.a, ida = v.ida ?? 60; if (!b) { this.vuelve(v, v.escuadra ?? {}, v.llega, ida); return; }
    const { r } = this.acta(b), perdido = r.sinRetorno && r.gana === 1; if (v.de) { this.sufre(b); this.vuelve(v, junta(b.atq, r.bajas[0], -1), v.llega, ida); return; }
    this.muestra(b); if (perdido) this.cazas = junta(this.cazas, b.atq, -1); else this.repara(r.bajas[0]);
    if (r.gana === 0) { this.hechas.gana++; if (p.natal) this.hechas.ganaNatal++; this.res.cosecha += b.botin; this.res.cristal += b.botin; if (!p.natal) { this.reclamos = this.reclamos.filter((x) => x.planeta !== p.id); this.reclamos.push({ planeta: p.id, esp: p.esp ?? TIPOS[p.tipo], desde: v.llega, conq: true, pel: true }); this.asigna(); this.pulso = p; } }
    this.gesta(r.gana ? 'pierde' : p.natal ? 'saquea' : 'conquista', { p: p.id, o: b.contra }, this.finDe(b)); this.di(perdido ? 'n.arrasada' : r.gana ? 'n.derrota' : p.natal ? 'n.saqueo' : 'n.victoria', { planeta: p.n, n: this.enPlaza(b.contra)?.n ?? '', v: b.botin, b: b.id }, true); this.vuelve(v, junta(b.atq, r.bajas[0], -1), v.llega, ida);
  }
  /** Me han atacado: las naves tocadas van al taller (o se pierden, si no hubo retirada) y, si pierdo, se llevan parte del almacén. Una colonia la gana quien ataca; los robots solo saquean. */
  private sufre(b: Batalla): void {
    const { r } = this.acta(b), p = this.planetas[b.planeta], n = this.enPlaza(b.de)?.n ?? '', perdido = r.sinRetorno && !r.gana; this.vistas.push(b.id); this.muestra(b); if (perdido) this.cazas = junta(this.cazas, b.def, -1); else this.repara(r.bajas[1]);
    if (!r.gana) { this.res.cosecha = Math.max(0, this.res.cosecha - b.botin); this.res.cristal = Math.max(0, this.res.cristal - b.botin); }
    if (this.enPlaza(b.de)?.bot) this.gesta(r.gana ? 'pierde' : 'saquea', { p: p.id, o: this.yo.plaza, de: b.de }, this.finDe(b));
    if (r.gana) this.hechas.defiende++; this.di(r.gana ? 'n.defiendes' : 'n.saqueado', { planeta: p.n, n, v: b.botin, b: b.id }, true); if (perdido && cuantas(b.def)) this.di('n.sinescuadra', { planeta: p.n }, true); this.cambio++;
  }

  // ---- Batallas de otras personas. Quien ataca publica la suya; si no está conectado, la calculan los demás con lo que hay publicado
  private asaltoVetado(j: Jugador, p: Planeta): boolean { return j.rel === 4 || this.pactoEn(p)?.j === j || this.protegido(p) > 0; }
  /** Asaltos que ya han llegado y de los que quien ataca todavía no ha contado nada. */
  private llegados(h: JugadorRed): VueloGuardado[] { return h.vuelos.filter((v) => v.mision === 'asalto' && !v.vuelta && !v.lucha && v.llega <= this.t); }
  private asedia(b: Batalla): void { const i = this.asedios.findIndex((x) => x.id === b.id); if (i < 0) { this.asedios.push(b); if (this.finDe(b) > this.t) this.di('n.combate.def', { planeta: this.planetas[b.planeta].n, n: this.enPlaza(b.de)?.n ?? '' }, true); this.cambio++; } else this.asedios[i] = b; }
  private vigila(): void {
    if (this.fresco) for (const h of this.humanos) {
      const j = this.enPlaza(h.plaza), suyas = (h.batallas ?? []).filter((b) => b.de === h.plaza && b.contra === this.yo.plaza); if (!j) continue;
      for (const b of suyas) if (!this.vistas.includes(b.id) && this.asedios.find((x) => x.id === b.id) !== b) this.asedia(b);
      // Llegaron con el juego cerrado: cuenta la defensa que yo tenía publicada entonces
      for (const v of this.llegados(h)) { const p = this.planetas[v.a], id = idBatalla(h.plaza, v.a, v.llega); if (p.de === 0 && !this.vistas.includes(id) && !this.asedios.some((x) => x.id === id) && !this.asaltoVetado(j, p)) this.asedia(this.arma(h.plaza, p, v.llega, v.escuadra ?? {}, v.llega < this.abierta ? this.ficha : null)); }
      for (const b of this.asedios.filter((x) => x.de === h.plaza && !suyas.some((y) => y.id === x.id))) {
        // Si quien ataca está conectado y no lo cuenta, es que dio media vuelta. Si no está, la batalla la publico yo
        if (!h.vuelos.some((v) => v.mision === 'asalto' && !v.vuelta && v.a === b.planeta)) { this.asedios.splice(this.asedios.indexOf(b), 1); this.batallas = this.batallas.filter((x) => x.id !== b.id); this.cambio++; }
        else if (this.t > b.t + (GRACIA / 60) * this.universo.ritmo && !this.batallas.some((x) => x.id === b.id)) this.anota(b); }
    }
    for (const b of this.asedios.filter((x) => this.finDe(x) <= this.t)) { this.asedios.splice(this.asedios.indexOf(b), 1); this.sufre(b); this.asigna(); }
  }
  /** Todas las batallas que se conocen, sin repetir. Si hay dos versiones, vale la de quien ataca. */
  private sabidas(): Batalla[] {
    const m = new Map<string, Batalla>(), pon = (b: Batalla) => m.set(b.id, b), vivos = new Set<string>();
    for (const h of this.humanos) for (const v of this.llegados(h)) { const p = this.planetas[v.a], id = idBatalla(h.plaza, v.a, v.llega); if (p.de <= 0 || this.jug[p.de].plaza === h.plaza) { const f = this.fantasmas.get(id); if (f) { vivos.add(id); pon(f); } continue; } vivos.add(id); let f = this.fantasmas.get(id); if (!f) this.fantasmas.set(id, (f = this.arma(h.plaza, p, v.llega, v.escuadra ?? {}))); pon(f); }
    for (const id of this.fantasmas.keys()) if (!vivos.has(id)) this.fantasmas.delete(id);
    const hs = this.humanos, propia = (b: Batalla) => b.de === this.yo.plaza; for (const h of hs) for (const b of h.batallas ?? []) if (b.de !== h.plaza) pon(b); for (const b of [...this.batallas.filter((x) => !propia(x)), ...this.asedios]) pon(b); for (const h of hs) for (const b of h.batallas ?? []) if (b.de === h.plaza) pon(b); for (const b of [...this.batallas.filter(propia), ...this.ensayos]) pon(b); return [...m.values()];
  }
  private sabida(id: string): Batalla | undefined { return this.sabidas().find((b) => b.id === id); }
  /** Pone al día la lista de combates en marcha. Cuando uno acaba, el planeta puede haber cambiado de manos. */
  private repasa(): void { const l = this.sabidas().filter((b) => b.v && b.t <= this.t && this.finDe(b) > this.t), k = l.map((b) => b.id).join() + '|' + this.ganadas().map((x) => x.planeta).join(); this.combates = l; if (k === this.claveCombates) return; if (k.split('|')[1] !== this.claveCombates.split('|')[1]) this.asigna(); this.claveCombates = k; this.cambio++; }
  /** Colonias ganadas por alguien que aún no se ha conectado para apuntárselas. */
  private ganadas(): { planeta: number; esp: Oficio; desde: number; conq: boolean; de: number; u: string }[] {
    if (!this.humanos.some((h) => this.llegados(h).length)) return []; const l = this.sabidas();
    return this.humanos.flatMap((h) => this.llegados(h).flatMap((v) => { const b = l.find((x) => x.id === idBatalla(h.plaza, v.a, v.llega)), p = this.planetas[v.a]; return b && !this.acta(b).r.gana && this.finDe(b) <= this.t ? [{ planeta: v.a, esp: p.esp ?? TIPOS[p.tipo], desde: this.finDe(b), conq: true, de: this.indice(h.plaza), u: h.uid }] : []; }));
  }
  private muestra(b: Batalla): void { this.porVer.push(b); if (this.porVer.length > 3) this.porVer.shift(); }
  private anota(b: Batalla): void { this.batallas.push(b); if (this.batallas.length > 10) this.batallas.shift(); }
  private repara(e: Escuadra): void { for (const c of CAZAS) { const n = e[c.id]; if (n) this.taller.push({ id: c.id, n, fin: this.t + MINUTOS_TALLER }); } }
  /** Batallas que me afectan, de la más nueva a la más vieja. */
  historial(): Batalla[] { const l = [...this.batallas.filter((b) => !b.v || this.finDe(b) <= this.t), ...this.humanos.flatMap((h) => h.batallas ?? []).filter((b) => b.contra === this.yo.plaza && (!b.v || this.finDe(b) <= this.t))]; return [...new Map(l.map((b) => [b.id, b])).values()].sort((a, b) => b.t - a.t); }
  /** Una colonia ganada se puede devolver a cambio de un pacto: su dueño la recupera y cede una parte. */
  devuelve(p: Planeta, plaza: number): boolean { const j = this.enPlaza(plaza); if (!j || p.de !== 0 || p.natal) return false; this.reclamos = this.reclamos.filter((r) => r.planeta !== p.id); this.acto(j, 'devuelve', { p: p.id, v: PACTO.devuelve }); this.sube(j, 1); this.asigna(); this.aplicaTratos(); this.di('n.devuelta', { planeta: p.n, n: j.n }, true); return true; }
  private asaltaBot(): void {
    const c = this.jug.filter((j) => j.bot && j.rel < 2 && distancia(j.natal, this.natal) < 10); if (!c.length || this.vuelos.some((v) => v.de && v.mision === 'asalto')) return; const j = c[Math.floor(this.azar() * c.length)], mios = this.mios().filter((p) => this.protegido(p) <= 0); if (!mios.length) return;
    const p = mios[Math.floor(this.azar() * mios.length)], t = this.torres(p), e = creaEscuadra(2 + plazas(this.escuadraEnCasa()) * (0.5 + this.azar() * 0.55) + (t.l + t.e + t.m) * 1.6, this.azar); this.asalta(j, p, e, 90 + this.azar() * 90);
  }
  /** Un robot sale a pelear. Se avisa con tiempo para prepararse, pactar o esperar. */
  asalta(j: Jugador, p: Planeta, e: Escuadra, min: number): void { this.lanzaBot(j, NAVES[3], p, 'asalto', min, undefined, e); this.di('n.amenaza', { n: j.n, planeta: p.n }, true); }
  /** Un robot me ofrece un cambio al precio del día. */
  ofertaBot(j: Jugador): void { const l: Mercancia[] = ['cristal', 'cosecha', 'saber'], da = l[Math.floor(this.azar() * 3)], pide = l.filter((x) => x !== da)[Math.floor(this.azar() * 2)], v = da === 'saber' ? 60 : 180; this.actoBot(j, 'cambio', { da, v, pide, w: Math.round(justo(da, v, pide)), m: Math.max(1, this.tardaCambio(j, NAVES[2])) }, 0.05); this.atiende(); this.cambio++; }
  /** Un robot viene de visita. */
  visitaBot(j: Jugador, min = 6): void { this.lanzaBot(j, NAVES[2], this.natal, 'visita', min, 2); }
  amenazas(): Vuelo[] { return this.vuelos.filter((v) => v.de && v.mision === 'asalto' && !v.vuelta && !v.lucha && v.a.de === 0).sort((a, b) => a.llega - b.llega); }

  // ---- Charla, visitas y pactos
  /** Solo algunos planetas admiten pacto. Nunca los natales. */
  admite(p: Planeta): boolean { return !p.natal && ((p.id * 7919 + this.universo.semilla) >>> 0) % 5 < 2; }
  private clave(j: Jugador): string { return j.bot ? 'b' + j.plaza : (j.uid ?? 'b' + j.plaza); }
  private suyos(j: Jugador): readonly Acto[] { if (j.bot) return this.oido[j.plaza] ?? []; const d = this.dialogos.find((x) => (x.a === j.uid && x.b === this.yo.uid) || (x.b === j.uid && x.a === this.yo.uid)); return (d && (d.a === j.uid ? d.da : d.db)) ?? []; }
  misActos(j: Jugador): Acto[] { return this.dicho[this.clave(j)] ?? []; }
  charla(j: Jugador): Charla { return lee(this.misActos(j), this.suyos(j), this.t); }
  /** Pactos en vigor con un vecino. Dejan de contar si el planeta cambia de manos. */
  pactosCon(j: Jugador): Pacto[] { return this.charla(j).pactos.filter((x) => this.planetas[x.p] && (this.planetas[x.p].de === 0 || this.planetas[x.p].de === j.id)); }
  pactoEn(p: Planeta): { j: Jugador; x: Pacto } | null { for (const j of this.jug) if (j.id && j.rel >= 3) { const x = this.pactosCon(j).find((y) => y.p === p.id); if (x) return { j, x }; } return null; }
  /** Planetas sobre los que se puede hablar con un vecino: suyos o míos, que admitan pacto y no lo tengan ya. */
  pactables(j: Jugador): Planeta[] { const ya = new Set(this.pactosCon(j).map((x) => x.p)); return this.planetas.filter((p) => (p.de === 0 || p.de === j.id) && this.admite(p) && !ya.has(p.id) && !(p.de === 0 && this.pactoEn(p))); }
  sinLeer(j: Jugador): number { const l = this.leido[this.clave(j)] ?? -1; return this.suyos(j).filter((a) => a.t > l && a.k !== 'si' && a.k !== 'no').length; }
  marcaLeido(j: Jugador): void { this.leido[this.clave(j)] = Math.max(this.t, ...this.suyos(j).map((a) => a.t)); }
  escribe(j: Jugador, x: string): void { const t = x.trim().slice(0, 140); if (!t) return; this.acto(j, 'msg', { x: t }); this.suceso({ tarea: 'charla' }); if (j.bot) this.actoBot(j, 'msg', { x: '#charla.' + Math.floor(this.azar() * 5) }, 0.2); }
  /** Decide sobre una visita que ha aterrizado en un planeta mío. */
  recibeVisita(j: Jugador, id: string, k: 'acoge' | 'vete' | 'ataca'): void {
    this.acto(j, k, { r: id }); if (k === 'ataca') { this.res.cosecha += 60; this.res.cristal += 60; this.rel[j.plaza] = 0; if (j.bot) this.actoBot(j, 'msg', { x: '#dolido' }, 0.1); } else if (k === 'vete') { if (j.bot) this.actoBot(j, 'msg', { x: '#adios' }, 0.1); }
    else { this.sube(j, 1); if (j.bot) this.ofreceBot(j); } this.aplicaTratos(); this.cambio++;
  }
  pegaPacto(j: Jugador): string { return !this.tec.has('n2') ? 'pega.n2' : this.res.influencia < PACTO.coste ? 'pega.influencia' : j.rel === 4 ? 'pega.pacto' : ''; }
  ofrecePacto(j: Jugador, p: Planeta, v: number): string { const m = this.pegaPacto(j) || (this.pactables(j).includes(p) ? '' : 'pega.sinpacto'); if (m) return m; this.res.influencia -= PACTO.coste; const a = this.acto(j, 'pacto', { p: p.id, v: Math.min(PACTO.max, Math.max(PACTO.min, Math.round(v))) }); if (j.bot) this.espera(j, a.id); return ''; }
  /** Motivo por el que no se puede entrar en una alianza general, la proponga quien la proponga. */
  vetoGeneral(): string { return this.doctrina === 'forja' ? 'pega.forja' : this.jug.filter((x) => x.id && x.rel === 4).length >= (this.tec.has('k5') ? EFECTO.alianzas : 1) ? 'pega.unasola' : ''; }
  puedeAlianza(j: Jugador): string { return this.doctrina === 'forja' ? 'pega.forja' : this.pactosCon(j).length < PACTOS_ALIANZA ? 'pega.cinco' : !this.tec.has('n4') ? 'pega.n4' : this.vetoGeneral(); }
  ofreceAlianza(j: Jugador): string { const m = this.puedeAlianza(j); if (m) return m; const a = this.acto(j, 'alianza'); if (j.bot) this.espera(j, a.id); return ''; }
  contestaPropuesta(j: Jugador, id: string, si: boolean): void { if (si && this.charla(j).propuestaGeneral?.id === id && this.vetoGeneral()) return; this.acto(j, si ? 'si' : 'no', { r: id }); if (j.bot) this.actoBot(j, 'msg', { x: si ? '#bien' : '#nopasa' }, 0.1); this.aplicaTratos(); this.atiende(); this.cambio++; }
  rompe(j: Jugador, p?: Planeta): void { this.acto(j, p ? 'rompe' : 'sale', p ? { p: p.id } : {}); this.cambio++; }

  private trata(j: Jugador): Relacion { const g = this.charla(j).general; return g ? 4 : this.pactosCon(j).length ? 3 : (Math.min(2, this.rel[j.plaza] ?? 0) as Relacion); }
  private sube(j: Jugador, a: Relacion): void { this.rel[j.plaza] = Math.max(this.rel[j.plaza] ?? 0, a) as Relacion; if (a >= 2) this.ofertas = this.ofertas.filter((o) => o.plaza !== j.plaza); j.rel = this.trata(j); }
  private nuevoActo(plaza: number, k: ClaseActo, o: Partial<Acto>, dt = 0): Acto { return { id: `${plaza}.${this.nActo++}`, t: Math.round((this.t + dt) * 100) / 100, k, ...o }; }
  private acto(j: Jugador, k: ClaseActo, o: Partial<Acto> = {}): Acto { const a = this.nuevoActo(this.yo.plaza, k, o), c = this.clave(j); this.dicho[c] = poda([...(this.dicho[c] ?? []), a], MAX_ACTOS); this.sucios.add(j.plaza); return a; }
  private actoBot(j: Jugador, k: ClaseActo, o: Partial<Acto> = {}, dt = 0): Acto { const a = this.nuevoActo(j.plaza, k, o, dt); this.oido[j.plaza] = poda([...(this.oido[j.plaza] ?? []), a], MAX_ACTOS); return a; }
  private espera(j: Jugador, r: string): void { this.respuestas.push({ plaza: j.plaza, r, t: this.t + 8 + this.azar() * 20 }); }
  private acogeBot(j: Jugador, r: string, p: Planeta): void { const si = !this.pasos.has('visita') || this.azar() < 0.92; this.actoBot(j, si ? 'acoge' : 'vete', { r }, 0.1); this.actoBot(j, 'msg', { x: si ? '#acoge.' + Math.floor(this.azar() * 3) : '#vete' }, 0.2); if (si && this.admite(p) && !this.pactoEn(p)) this.actoBot(j, 'msg', { x: '#admite', p: p.id }, 0.3); }
  /** Un robot al que has acogido propone comercio y, si ya comerciáis, un pacto. */
  private ofreceBot(j: Jugador): void {
    if ((this.rel[j.plaza] ?? 0) < 2) { this.ofertas.unshift({ plaza: j.plaza, tipo: 2, t: this.t }); this.actoBot(j, 'msg', { x: '#comercio' }, 0.1); this.di('n.propone', { n: j.n, tipo: 2 }, true); return; }
    if (this.azar() < 0.4 && !this.cambiosDe(j).length) { this.ofertaBot(j); return; }
    const l = this.pactables(j).sort((a, b) => distancia(a, this.natal) - distancia(b, this.natal)), p = l[0]; if (p && this.tec.has('n2') && !this.charla(j).propuesta) this.actoBot(j, 'pacto', { p: p.id, v: 10 + 5 * Math.floor(this.azar() * 4) }, 0.2); else this.actoBot(j, 'msg', { x: '#gracias' }, 0.1);
  }
  private contestaBot(x: Respuesta): void {
    const j = this.enPlaza(x.plaza); if (!j?.bot) return; const c = this.charla(j), o = c.propuesta?.id === x.r ? c.propuesta : null, g = c.propuestaGeneral?.id === x.r, q = c.cambios.find((y) => y.id === x.r && y.estado === 'espera');
    // Un robot no acepta nada mejor para ti que el precio del día
    if (q) { const si = q.w <= justo(q.da, q.v, q.pide) * this.precios()[q.da] + 1e-9; this.actoBot(j, si ? 'si' : 'no', { r: x.r }); this.actoBot(j, 'msg', { x: si ? '#bien' : '#caro' }, 0.1); }
    else if (g) { this.actoBot(j, 'si', { r: x.r }); this.actoBot(j, 'msg', { x: '#alianza' }, 0.1); }
    // Si el planeta es suyo no cede más de un tercio; si es mío, pide al menos un 15 %
    else if (o?.p !== undefined && o.v !== undefined) { const suyo = this.planetas[o.p].de === j.id, bien = suyo ? o.v <= 25 || (o.v <= 35 && this.azar() < 0.5) : o.v >= 15; if (bien) { this.actoBot(j, 'si', { r: x.r }); this.actoBot(j, 'msg', { x: '#bien' }, 0.1); } else { this.actoBot(j, 'msg', { x: suyo ? '#mucho' : '#poco' }); this.actoBot(j, 'pacto', { p: o.p, v: suyo ? 20 : 20 }, 0.1); } }
    this.aplicaTratos(); this.cambio++;
  }
  /** Aplica una sola vez lo que la charla cambia en mi partida: regalos de una visita, avisos y planetas devueltos. */
  private atiende(): void {
    let toca = false; const una = (id: string) => { if (this.hechos.has(id)) return false; this.hechos.add(id); return (toca = true); };
    for (const j of this.jug) { if (!j.id || j.vacio || !(this.suyos(j).length || this.misActos(j).length)) continue; const c = this.charla(j), pn = (id?: number) => this.planetas[id ?? -1]?.n ?? '';
      for (const v of c.visitas) {
        if (v.de === 0 && v.estado !== 'espera' && una(v.id)) { if (v.estado === 'acoge') { const x = this.porVisita(); this.sube(j, 1); this.res.influencia += x; this.di('n.visita', { n: j.n, planeta: pn(v.p), v: x }, true); } else if (v.estado === 'vete') this.di('n.vete', { n: j.n }, true); else { this.res.cosecha = Math.max(0, this.res.cosecha - 60); this.res.cristal = Math.max(0, this.res.cristal - 60); this.rel[j.plaza] = 0; this.di('n.atacada', { n: j.n }, true); } }
        if (v.de === 1 && v.estado === 'espera' && una(v.id)) this.di('n.aterriza', { n: j.n, planeta: pn(v.p), id: v.id }, true); }
      this.cierraCambios(j, c, una); const o = c.propuesta; if (o?.de === 1 && una(o.id)) this.di('n.pide', { n: j.n, planeta: pn(o.p), v: o.v ?? 0 }, true); if (c.propuestaGeneral?.de === 1 && una(c.propuestaGeneral.id)) this.di('n.pidealianza', { n: j.n }, true);
      for (const x of c.pactos) if (una(x.id + ':ok')) this.di('n.pacto', { n: j.n, planeta: pn(x.p), v: x.v, mio: this.planetas[x.p]?.de === 0 ? 1 : 0 }, true), this.gesta('pacto', { o: j.plaza, p: x.p }, x.desde); if (c.general && una(c.general.id + ':ok')) this.hechas.general++, this.di('n.general', { n: j.n }, true), this.gesta('alianza', { o: j.plaza }, c.general.desde);
      // Quien ganó mi colonia me la devuelve
      for (const a of c.hilo) if (a.k === 'devuelve' && a.de === 1 && a.p !== undefined && una(a.id)) { const p = this.planetas[a.p]; this.reclamos.push({ planeta: a.p, esp: p.esp ?? TIPOS[p.tipo], desde: a.t, conq: true }); this.asigna(); this.di('n.recuperas', { planeta: p.n, n: j.n }, true); } }
    if (toca || this.jug.some((j) => j.id && j.rel !== this.trata(j))) { for (const j of this.jug) if (j.id) j.rel = this.trata(j); this.cambio++; }
  }
  visitasEnEspera(): { j: Jugador; id: string; p: Planeta; quedan: number }[] { return this.jug.flatMap((j) => (j.id && !j.vacio ? this.charla(j).visitas.filter((v) => v.de === 1 && v.estado === 'espera' && this.planetas[v.p]?.de === 0).map((v) => ({ j, id: v.id, p: this.planetas[v.p], quedan: v.t + ESPERA_VISITA - this.t })) : [])); }

  // ---- Reparto del mapa. Todos los dispositivos llegan al mismo resultado con los mismos reclamos
  enPlaza(plaza: number): Jugador | undefined { return this.jug.find((j) => j.plaza === plaza); }
  private indice(plaza: number): number { return plaza === this.yo.plaza ? 0 : plaza < this.yo.plaza ? plaza + 1 : plaza; }
  private reparte(): void {
    const lista: Jugador[] = [];
    this.natales.forEach((natal, plaza) => { const yo = plaza === this.yo.plaza, h = this.humanos.find((x) => x.plaza === plaza), bot = !yo && !h && this.robots.has(plaza), id = this.indice(plaza); lista[id] = { id, plaza, uid: yo ? this.yo.uid : (h?.uid ?? null), n: yo ? this.yo.nick : (h?.nick ?? BOTS[plaza % BOTS.length]), col: yo ? COLORES[0] : COLORES[1 + (plaza % 12)], natal, rel: this.rel[plaza] ?? 0, bot, vacio: !yo && !h && !bot, tier: (plaza * 7) % 3 }; });
    this.jug = lista; this.asigna(); this.aplicaTratos();
  }
  private asigna(): void {
    while (this.agenda[this.proxAgenda]?.t <= this.t) this.proxAgenda++; const ganadas = this.ganadas();
    const antes = new Set(this.reclamos.filter((r) => this.planetas[r.planeta].de === 0).map((r) => r.planeta));
    for (const p of this.planetas) { p.de = -1; p.natal = p.reservado = false; p.esp = null; p.inf = this.inf[p.id] ? { de: 0, v: this.inf[p.id] } : null; }
    for (const j of this.jug) { j.natal.natal = true; if (j.vacio) j.natal.reservado = true; else j.natal.de = j.id; }
    // Un robot nunca le quita a nadie un planeta que ya ha fundado, aunque su calendario diga que llegó antes
    const fundados = new Set([...this.reclamos, ...this.humanos.flatMap((h) => h.reclamos)].filter((r) => !r.conq && r.desde <= this.t + 5).map((r) => r.planeta));
    const todos = [...this.reclamos.map((r) => ({ ...r, de: 0, u: this.yo.uid })), ...this.humanos.flatMap((h) => h.reclamos.map((r) => ({ ...r, de: this.indice(h.plaza), u: h.uid }))), ...this.agenda.slice(0, this.proxAgenda).filter((a) => this.enPlaza(a.plaza)?.bot && !fundados.has(a.planeta)).map((a) => ({ planeta: a.planeta, esp: TIPOS[this.planetas[a.planeta].tipo], desde: a.t, conq: false, de: this.indice(a.plaza), u: '~' + a.plaza })), ...ganadas];
    todos.push(...this.descifradas()); todos.sort((a, b) => a.desde - b.desde || (a.u < b.u ? -1 : 1));
    for (const r of todos) { const p = this.planetas[r.planeta]; if (p && !p.natal && r.desde <= this.t + 5 && (r.conq || p.de < 0)) { p.de = r.de; p.esp = r.esp; } }
    for (const id of antes) if (this.planetas[id].de !== 0) this.di('n.perdida', { planeta: this.planetas[id].n, n: this.jug[this.planetas[id].de]?.n ?? '' }, true);
    // Los planetas antiguos no se colonizan: hay que descifrarlos
    for (const r of this.reliquias) { const p = this.planetas[r.planeta]; if (p.de < 0) p.reservado = true; }
    this.reclamos = this.reclamos.filter((r) => this.planetas[r.planeta].de === 0); for (const id of Object.keys(this.mundos)) if (this.planetas[+id].de !== 0) delete this.mundos[+id]; this.cambio++; this.cuidaReliquia();
  }

  // ---- Quien llega
  /** Primer aterrizaje en un universo que ya está en marcha. Con invitación llega un carguero con recursos; si la temporada va avanzada, además se sabe lo básico. */
  acoge(t: number, de: number | null = null): void {
    this.nace = t; this.avanza(t, 0); this.nace = this.t; this.cronica = []; this.avisos = []; this.di('n.hola', {}); const dia = this.dia, tarde = dia >= DIA_TARDE; this.invita = de === this.yo.plaza ? null : de; this.regalo = this.invita !== null; this.gestas = []; this.gesta('llega', this.invita !== null ? { o: this.invita } : {}); if (!tarde && !this.regalo) return;
    this.bienvenida = { dia, de: this.invita, tarde }; if (!tarde) return; for (const s of SABERES) if (s.era === 1 && !doctrinaDe(s.id)) this.tec.add(s.id);
    const n = nivelTarde(dia), pon = (e: Edificio, nv: number) => { const s = this.sitios.find((x) => x.e === e) ?? this.sitios.find((x) => !x.e); if (s) Object.assign(s, { e, nv: Math.max(s.nv, nv) }); }; for (const e of ['huerto', 'mina', 'hogar', 'lab', 'puerto'] as const) pon(e, n); pon('embajada', 1);
    // Los pasos que ya están hechos dan su premio y no se piden
    for (const x of ['lab', 'mejora', 'saber'] as const) { this.pasos.add(x); for (const k in PREMIOS[x]) this.res[k as Recurso] += PREMIOS[x][k as Recurso] ?? 0; }
  }
  /** Descarga el carguero de quien me invitó. */
  private descarga(): void { if (!this.regalo || this.t < this.nace + VIAJE_REGALO) return; this.regalo = false; const v = regaloDe(Math.min(DIAS_TEMPORADA, Math.floor(this.nace / 1440) + 1)); for (const k in v) this.res[k as 'saber'] += v[k as 'saber']; this.luceros += LUCEROS_INVITA; const j = this.enPlaza(this.invita ?? -1); this.di('n.regalo', { n: j && !j.bot ? j.n : '', a: v.cosecha, b: v.cristal, c: v.saber, l: LUCEROS_INVITA }, true); this.cambio++; }
  /** Luceros por cada amigo que entra con mi invitación, una vez por persona. */
  private agradece(): void { for (const h of this.humanos) { if (h.invita !== this.yo.plaza || this.hechos.has('inv:' + h.uid) || [...this.hechos].filter((x) => x.startsWith('inv:')).length >= MAX_INVITADOS) continue; this.hechos.add('inv:' + h.uid); this.luceros += LUCEROS_INVITA; this.di('n.invitado', { n: h.nick, l: LUCEROS_INVITA }, true); } }

  // ---- El Faro
  get hayFaro(): boolean { return this.dia >= DIA_FARO; }
  /** Cómo va el Faro ahora mismo. */
  faro(): EstadoFaro {
    let n = 0; while (this.obreros[n]?.t <= this.t) n++; const k = `${this.cambio}|${n}`; if (this.obra?.k === k) return this.obra.e;
    // Quien ocupa el sitio de un robot hereda lo que aquel puso antes
    const gente = [{ plaza: this.yo.plaza, nace: this.nace }, ...this.humanos.map((h) => ({ plaza: h.plaza, nace: h.nace ?? 0 }))], de = new Map(gente.map((x) => [x.plaza, x.nace])), envios = [...leeEnvios(this.envioFaro, this.yo.plaza), ...this.humanos.flatMap((h) => leeEnvios(h.faro, h.plaza)), ...this.obreros.slice(0, n).filter((x) => x.t < (de.get(x.plaza) ?? Infinity))];
    const e = levanta(envios, this.t, (t) => this.robots.size + gente.filter((x) => !this.robots.has(x.plaza) && x.nace <= t).length, this.parejas()); this.obra = { k, e }; return e;
  }
  /** Clasificación por equipos: quienes tienen alianza general suman juntos. */
  equipos(): { plazas: number[]; v: number; pisos: number }[] {
    const c = new Map(this.clasificacion().map((x) => [x.j.plaza, x.v])), va = new Map<number, number[]>(); for (const z of c.keys()) va.set(z, [z]);
    for (const [a, b] of this.parejas()) { const x = va.get(a), y = va.get(b); if (!x || !y || x === y) continue; x.push(...y); for (const z of y) va.set(z, x); }
    return [...new Set(va.values())].map((plazas) => ({ plazas: plazas.sort((a, b) => (c.get(b) ?? 0) - (c.get(a) ?? 0)), v: plazas.reduce((s, z) => s + (c.get(z) ?? 0), 0), pisos: plazas.reduce((s, z) => s + this.pisosDe(z), 0) })).sort((a, b) => b.v - a.v);
  }
  /** Parejas de aliados: las mías y las que publican los demás. */
  private parejas(): (readonly [number, number])[] { return [...this.alianza().filter((j) => j.id).map((j) => [this.yo.plaza, j.plaza] as const), ...this.humanos.flatMap((h) => (Array.isArray(h.socios) ? h.socios.slice(0, 3) : []).map((x) => [h.plaza, x] as const))]; }
  /** Pisos que se ha quedado un jugador. */
  pisosDe(plaza: number): number { return this.hayFaro ? this.faro().pisos.filter((p) => p.de === plaza).length : 0; }
  /** Lo que cuesta una jornada de un recurso: doce horas de lo que produzco. */
  jornada(r: Recurso): number { return Math.round(Math.max(MINIMO_JORNADA[r], this.ritmo()[r] * MINUTOS_JORNADA)); }
  /** Lo de hoy ya está mandado. */
  get yaMando(): boolean { const u = this.envioFaro.at(-1); return u !== undefined && Math.floor(u / 10 / 1440) + 1 === this.dia; }
  pegaFaro(l: readonly Recurso[]): string { return this.terminada ? 'pega.fin' : !this.hayFaro ? 'pega.sinfaro' : this.faro().encendido !== null ? 'pega.encendido' : this.yaMando ? 'pega.manana' : !l.length ? 'pega.nada' : l.some((r) => this.res[r] < this.jornada(r)) ? 'pega.recursos' : ''; }
  /** Manda lo de hoy: una jornada de cada recurso elegido. */
  llevaFaro(l: readonly Recurso[]): string { const m = this.pegaFaro(l); if (m) return m; for (const r of l) this.res[r] -= this.jornada(r); this.envioFaro = [...this.envioFaro, apuntaEnvio(this.t, l.length)]; this.cambio++; this.miraFaro(); return ''; }
  /** Avisa de cada piso que se acaba y de cuándo se enciende. */
  private miraFaro(): void {
    if (!this.hayFaro) return; const e = this.faro(); while (this.pisosContados < e.en) { const p = e.pisos[this.pisosContados++], j = this.enPlaza(p.de ?? -1); this.di(j?.id ? 'n.piso' : 'n.piso.mio', { piso: p.id, n: j?.n ?? '' }, true); this.cambio++; if (this.pisosContados === e.pisos.length && e.encendido !== null) this.di('n.faro', {}, true); }
  }

  // ---- Reliquias
  /** La reliquia de un planeta, o `undefined` si no es antiguo. */
  reliquiaEn(p: Planeta): IdReliquia | undefined { return this.reliquiaDe.get(p.id); }
  /** Las reliquias ya se ven. */
  get haySenales(): boolean { return this.dia >= DIA_RELIQUIAS && this.reliquias.length > 0; }
  tiene(id: IdReliquia): boolean { return this.reliquia?.id === id; }
  misReliquias(): Reliquia[] { return this.reliquias.filter((r) => this.planetas[r.planeta].de === 0); }
  /** Elige cuál usar cuando se tiene más de una: solo una da su poder. */
  usaReliquia(planeta: number): void { this.prefiere = planeta; this.cuidaReliquia(); this.cambio++; }
  private miCripta(): Cripta | null { const c = this.cripta; return c && { p: c.p, f: [...c.f, ...c.ayuda.map((x) => x.t)].sort((a, b) => a - b), ...(c.k !== undefined && c.k !== this.yo.plaza ? { k: c.k } : {}) }; }
  /** Quién va a por una reliquia, de quien acabará antes a quien va detrás. */
  carrerasDe(planeta: number): Carrera[] {
    const r = this.rivales.get(planeta), l = carreras(planeta, [{ plaza: this.yo.plaza, c: this.miCripta() }, ...this.humanos.map((h) => ({ plaza: h.plaza, c: h.cripta }))]); if (r && this.enPlaza(r.de)?.bot) l.push(r);
    return l.sort((a, b) => a.fin - b.fin || b.f.length - a.f.length || a.de - b.de);
  }
  /** Reliquias que ya ha descifrado alguien. De paso apunta cuándo acaba la siguiente. */
  private descifradas(): { planeta: number; esp: Oficio; desde: number; conq: boolean; de: number; u: string }[] {
    this.proxReliquia = Infinity; return this.reliquias.flatMap((r) => { const c = this.carrerasDe(r.planeta)[0]; if (!c || c.fin === Infinity) return []; if (c.fin > this.t) { this.proxReliquia = Math.min(this.proxReliquia, c.fin); return []; } const j = this.enPlaza(c.de); return j ? [{ planeta: r.planeta, esp: TIPOS[this.planetas[r.planeta].tipo], desde: c.fin, conq: false, de: j.id, u: j.uid ?? '~' + c.de }] : []; });
  }
  /** Lo que cuesta la fase siguiente: doce horas de lo que produzco ahora. */
  costeFase(): { saber: number; influencia: number } { const r = this.ritmo(); return { saber: Math.round(Math.max(MINIMO_FASE.saber, r.saber * MINUTOS_FASE)), influencia: Math.round(Math.max(MINIMO_FASE.influencia, r.influencia * MINUTOS_FASE)) }; }
  /** Fase que estoy pagando ahora, si hay una en marcha. */
  faseEnMarcha(): { ini: number; fin: number } | null { const f = this.cripta?.f.at(-1); return f !== undefined && f > this.t ? { ini: f - MINUTOS_FASE, fin: f } : null; }
  /** Qué número hace en el equipo la fase que acaba en ese momento. */
  faseNumero(fin: number): number { return Math.min(FASES, (this.cripta && this.carrerasDe(this.cripta.p).find((x) => x.plazas.includes(this.yo.plaza))?.f.filter((t) => t < fin).length || 0) + 1); }
  /** Fases que ha pagado una persona para esa reliquia, acabadas o no. */
  fasesDe(j: Jugador, planeta: number): number { const c = this.humano(j.plaza)?.cripta; return c?.p === planeta ? c.f.length : 0; }
  /** El aliado que ya va a por esa reliquia: si lo hay, mis fases se suman a las suyas. */
  socioEn(planeta: number): Carrera | null { const l = new Set(this.alianza().filter((j) => j.id && !j.bot).map((j) => j.plaza)); return this.carrerasDe(planeta).find((c) => l.has(c.jefe)) ?? null; }
  pegaFase(planeta: number): string {
    const p = this.planetas[planeta], c = this.costeFase(); return this.terminada ? 'pega.fin' : !this.haySenales ? 'pega.dormida' : p.de >= 0 ? 'pega.tarde.re' : this.misReliquias().length ? 'pega.unareliquia' : this.cripta && this.cripta.p !== planeta ? 'pega.otrareliquia' : this.faseEnMarcha() ? 'pega.fase' : this.carrerasDe(planeta).some((x) => x.plazas.includes(this.yo.plaza) && x.f.length >= FASES) ? 'pega.ultimafase' : this.res.saber < c.saber || this.res.influencia < c.influencia ? 'pega.pagafase' : '';
  }
  /** Paga y empieza una fase. */
  descifra(planeta: number): string {
    const m = this.pegaFase(planeta); if (m) return m; const c = this.costeFase(), s = this.socioEn(planeta), x = (this.cripta ??= { p: planeta, f: [], ...(s ? { k: s.jefe } : {}), ayuda: [], gasto: { saber: 0, influencia: 0 }, v: 0 });
    this.res.saber -= c.saber; this.res.influencia -= c.influencia; x.gasto.saber += c.saber; x.gasto.influencia += c.influencia; x.f = [...x.f, this.t + MINUTOS_FASE]; this.senales = true; this.asigna(); return '';
  }
  /** Un robot aliado ayuda una vez con cada reliquia: pone una fase entera. A una persona se le escribe. */
  pideAyuda(j: Jugador, texto = ''): boolean {
    const c = this.cripta; if (!c || j.rel !== 4) return false; if (!j.bot) { this.escribe(j, texto); return true; } if (c.ayuda.some((x) => x.plaza === j.plaza)) return false;
    c.ayuda = [...c.ayuda, { plaza: j.plaza, t: this.t + MINUTOS_FASE }]; this.actoBot(j, 'msg', { x: '#bien' }, 0.1); this.asigna(); return true;
  }
  /** Deja a medias la que se está descifrando. Se recupera la mitad de lo gastado. */
  abandona(): void { const c = this.cripta; if (!c) return; for (const k of ['saber', 'influencia'] as const) this.res[k] += Math.round(c.gasto[k] * DEVUELVE); this.cripta = null; this.asigna(); }
  /** Cuenta las fases que acaban y cierra la carrera cuando el planeta ya es de alguien. */
  private mueveCripta(): void {
    const c = this.cripta; if (!c) return; const id = this.reliquiaDe.get(c.p) as IdReliquia, m = this.miCripta() as Cripta, n = fasesHechas(m, this.t), p = this.planetas[c.p];
    if (p.de < 0) { if (n > c.v) { c.v = n; this.di('n.fase', { reliquia: id, n: fasesHechas(this.carrerasDe(c.p).find((x) => x.plazas.includes(this.yo.plaza)) ?? m, this.t) }, true); this.cambio++; } return; }
    const j = this.jug[p.de]; if (j.id && (j.rel === 4 || c.k === j.plaza)) { const h = this.humano(j.plaza); if (h && !h.reclamos.some((r) => r.planeta === c.p)) return; this.cripta = null; this.di('n.reliquia.aliado', { n: j.n, reliquia: id }, true); this.cambio++; return; }
    if (j.id) { const v = { saber: Math.round(c.gasto.saber * DEVUELVE), influencia: Math.round(c.gasto.influencia * DEVUELVE) }; this.abandona(); this.di('n.reliquia.tarde', { n: j.n, reliquia: id, v: v.saber, w: v.influencia }, true); return; }
    if (!this.reclamos.some((r) => r.planeta === c.p)) { const d = this.carrerasDe(c.p)[0]?.fin ?? this.t; this.reclamos.push({ planeta: c.p, esp: TIPOS[p.tipo], desde: d, conq: false }); this.gesta('reliquia', { p: c.p, v: id }, d); this.estrena = c.p; } this.cripta = null; this.pulso = p; this.asigna();
  }
  /** Mira qué reliquia uso después de cada cambio en el mapa. El saber del Espejo va y viene con él. */
  private cuidaReliquia(): void {
    const l = this.misReliquias(), antes = this.reliquia, a = l.find((r) => r.planeta === this.prefiere) ?? l.find((r) => r.planeta === antes?.planeta) ?? l[0] ?? null; this.reliquia = a;
    if (this.prestado) { const s = this.prestado; if (a?.id === 'espejo') { if (!this.tec.has(s) && this.estudio?.saber.id !== s) this.tec.add(s); } else { this.tec.delete(s); if (this.estudio?.saber.id === s) { this.res.saber += this.costeSaber(this.estudio.saber); this.estudio = null; this.prestado = null; } } }
    if (antes?.planeta === a?.planeta || !this.reliquiasListas) { this.reliquiasListas = true; return; } if (a && !l.some((r) => r.planeta === antes?.planeta)) this.di('n.reliquia', { reliquia: a.id, planeta: this.planetas[a.planeta].n }, true); if (antes && !l.some((r) => r.planeta === antes.planeta)) this.di('n.reliquia.pierde', { reliquia: antes.id }, true);
  }
  private reliquiasListas = false;
  /** Con la Primera Semilla, una colonia nace con tres edificios: el de su oficio, un hogar y otro que produce. */
  private siembra(p: Planeta): void { const l = this.sitiosDe(p), e = ({ cultivo: 'huerto', mineria: 'mina', ciencia: 'lab', puerto: 'embajada' } as const)[p.esp ?? 'cultivo']; l[0] = { e, nv: l[0].nv + 1 }; l[1] = { e: 'hogar', nv: 1 }; l[2] = { e: e === 'huerto' ? 'mina' : 'huerto', nv: 1 }; }

  // ---- Registro de la galaxia
  private gesta(k: ClaseGesta, x: Omit<Gesta, 't' | 'k'> = {}, t = this.t): void { this.gestas = [...this.gestas, { t, k, ...x }].slice(-GESTAS.guarda); this.cambio++; }
  /** Lo que ha pasado en la galaxia en los dos últimos días reales, de lo último a lo primero. Los combates en marcha van delante. */
  registro(): Hecho[] {
    const k = [this.cambio, this.hayFaro, this.combates.map((b) => b.id).join()].join('|'); if (this.libro.k === k) return this.libro.l; const l = [...leeGestas(this.gestas.slice(-GESTAS.guarda), this.yo.plaza, GESTAS.guarda), ...this.humanos.flatMap((h) => leeGestas(h.gestas, h.plaza))];
    for (const b of this.sabidas()) { const f = this.finDe(b), j = this.enPlaza(b.de); if (!b.v || f > this.t || this.ensayos.includes(b)) continue; l.push({ t: f, k: this.acta(b).r.gana ? 'pierde' : j?.bot || this.natales[b.contra]?.id === b.planeta ? 'saquea' : 'conquista', de: b.de, p: b.planeta, o: b.contra }); }
    const quitados = new Set(l.filter((h) => h.k === 'convence' || h.k === 'conquista').map((h) => h.p)); for (const [plaza, rs] of [[this.yo.plaza, this.reclamos] as const, ...this.humanos.map((h) => [h.plaza, h.reclamos] as const)]) for (const r of rs) l.push({ t: r.desde, k: r.pel ? 'conquista' : r.conq ? 'convence' : this.reliquiaDe.has(r.planeta) ? 'reliquia' : 'funda', de: plaza, p: r.planeta, v: this.reliquiaDe.get(r.planeta) });
    for (const x of this.descifradas()) l.push({ t: x.desde, k: 'reliquia', de: this.jug[x.de].plaza, p: x.planeta, v: this.reliquiaDe.get(x.planeta) });
    for (const a of this.agenda.slice(0, this.proxAgenda)) { const j = this.enPlaza(a.plaza); if (j?.bot && (this.planetas[a.planeta].de === j.id || quitados.has(a.planeta))) l.push({ t: a.t, k: 'funda', de: a.plaza, p: a.planeta }); }
    if (this.hayFaro) { const f = this.faro(); for (const p of f.pisos) if (p.fin !== undefined && p.de !== undefined) l.push({ t: p.fin, k: 'piso', de: p.de, v: p.id }); if (f.encendido !== null && f.enciende !== undefined) l.push({ t: f.encendido, k: 'faro', de: f.enciende }); }
    const vivos: Hecho[] = this.combates.map((b) => ({ t: b.t, k: 'pelea', de: b.de, p: b.planeta, o: b.contra })), hay = (z?: number) => z === undefined || !!this.enPlaza(z)?.n && !this.enPlaza(z)?.vacio;
    this.libro = { k, l: [...vivos, ...reune(l, this.t - HORAS_REGISTRO * 60 * this.universo.ritmo, this.t)].filter((h) => hay(h.de) && hay(h.o) && (h.p === undefined || !!this.planetas[h.p])) }; return this.libro.l;
  }

  // ---- Red
  /** Lo que ven de mí los demás. */
  publico(): JugadorRed { return { uid: this.yo.uid, nick: this.yo.nick, plaza: this.yo.plaza, reclamos: this.reclamos.map((r) => ({ ...r })), vuelos: this.misVuelos().map((v) => { const { saludo: _, ...x } = guardaVuelo(v); return x; }),
    defensa: Object.fromEntries(this.mios().map((p) => [p.id, this.torres(p)] as const).filter(([, t]) => t.l + t.e + t.m)), cazas: this.escuadraEnCasa(), almacen: redondo(Math.min(this.res.cosecha, this.res.cristal)), ritmo: RECURSOS.map(((r) => (k: Recurso) => Number(r[k].toPrecision(2)))(this.ritmoPropio())), batallas: this.batallas.slice(-4),
    mundos: Object.fromEntries(this.mios().map((p) => [p.id, apunta(p === this.natal ? this.sitios : (this.mundos[p.id] ?? []))] as const).filter(([, x]) => x)), ...(this.templeDe(this.yo.plaza).some((x) => x !== 1) ? { temple: this.templeDe(this.yo.plaza) } : {}), ...(this.tec.has('h5') ? { extra: EFECTO.solPlanetas } : {}), ...(this.adornos.length ? { adornos: this.adornos } : {}), ...(this.descanso ? { descanso: this.miDescanso() as Descanso } : {}), ...(this.gestas.length ? { gestas: this.gestas.slice(-GESTAS.publica) } : {}), ...(this.cripta ? { cripta: this.miCripta() as Cripta } : {}), ...(this.envioFaro.length ? { faro: this.envioFaro } : {}), ...(this.nace ? { nace: Math.round(this.nace) } : {}), ...(this.invita !== null ? { invita: this.invita } : {}), ...(this.alianza().length > 1 ? { socios: this.alianza().filter((j) => j.id).map((j) => j.plaza).slice(0, 3) } : {}) }; }
  recibe(humanos: JugadorRed[], tratos: Trato[], dialogos: Dialogo[] = this.dialogos): void {
    this.ficha ??= humanos.find((h) => h.uid === this.yo.uid) ?? null; this.fresco = true; const nuevos = humanos.filter((h) => h.uid !== this.yo.uid && h.plaza < TAMANOS[this.universo.tamano].plazas), sabia = new Set(this.humanos.map((h) => h.uid)); this.humanos = nuevos; this.dialogos = dialogos; this.tratos = tratos.filter((x) => x.a === this.yo.uid || x.b === this.yo.uid);
    const plazas = new Set(nuevos.map((h) => h.plaza)); this.ofertas = this.ofertas.filter((o) => !plazas.has(o.plaza)); this.pendientes = this.pendientes.filter((o) => !plazas.has(o.plaza));
    this.reparte(); this.vuelos = this.vuelos.filter((v) => v.de === 0 || this.jug[v.de]?.bot);
    for (const h of nuevos) { if (!sabia.has(h.uid)) this.di('n.nuevo', { n: h.nick }, true); for (const v of h.vuelos) if (v.llega > this.t) this.vuelos.push(this.leeVuelo(v, this.indice(h.plaza))); }
    const quietos = this.vuelos.filter((v) => v.quieto); this.vuelos = this.vuelos.filter((v) => !v.quieto); for (const { quieto: _, ...v } of quietos) this.llegaAsalto(v);
    this.ajustaEsperas(); this.vigila(); this.repasa(); this.atiende(); this.agradece(); this.cambio++;
  }
  private aplicaTratos(): void {
    for (const x of this.tratos) { const j = this.jug.find((y) => y.uid && y.id && (y.uid === x.a || y.uid === x.b)); if (!j) continue; const nv = Math.min(2, x.nivel) as Relacion; if (nv > (this.rel[j.plaza] ?? 0)) { this.di('n.trato', { n: j.n, tipo: nv }, true); this.rel[j.plaza] = nv; } }
    for (const j of this.jug) if (j.id) j.rel = this.trata(j);
  }
  /** Propuestas de otras personas que esperan mi respuesta. */
  tratosRecibidos(): { j: Jugador; tipo: Relacion }[] { return this.tratos.filter((x) => x.propuesta > x.nivel && x.de !== this.yo.uid).flatMap((x) => { const j = this.jug.find((y) => y.id && y.uid === x.de); return j ? [{ j, tipo: x.propuesta }] : []; }); }

  // ---- Guardado
  guarda(): Guardado { return { v: 1, t: this.t, res: { ...this.res }, tec: [...this.tec], estudio: this.estudio && { id: this.estudio.saber.id, ini: this.estudio.ini, fin: this.estudio.fin }, naves: { ...this.naves }, sitios: this.sitios.map((s) => ({ ...s })), reclamos: this.reclamos, vuelos: this.misVuelos().map(guardaVuelo), rel: this.rel, inf: this.inf, ofertas: this.ofertas, pendientes: this.pendientes, pasos: [...this.pasos], cronica: this.cronica, proxOferta: this.proxOferta, convencidas: this.convencidas, era: this.era, doctrina: this.doctrina, segunda: this.segunda, cambios: this.cambios, chispas: [...this.chispas], logros: { ...this.hechas }, encargos: { dia: this.diaEncargos, l: this.encargos.map((x) => ({ ...x })), cambios: this.cambiosEncargo, ayer: this.ayer, premiado: this.premiado }, adornos: this.adornos, descanso: this.descanso, guia: this.guia, rutas: this.rutas.map((r) => ({ ...r })), envios: this.envios.map((e) => ({ ...e })), llegadas: this.llegadas.map((x) => ({ ...x })), nRuta: this.nRuta, expedicion: this.expedicion && { ...this.expedicion }, vuelta: this.vuelta, hallazgos: this.hallazgos, gestas: this.gestas, cripta: this.cripta && { ...this.cripta }, prefiere: this.prefiere, prestado: this.prestado, senales: this.senales, estrena: this.estrena, faro: this.envioFaro, nace: this.nace, pisos: this.pisosContados, visto: this.vistoFinal, sabeFaro: this.sabeFaro, invita: this.invita, bienvenida: this.bienvenida, regalo: this.regalo,
    mundos: Object.fromEntries(Object.entries(this.mundos).filter(([, l]) => l.some((s) => s.e || s.obra)).map(([k, l]) => [k, l.map((s) => ({ ...s }))])), cazas: { ...this.cazas }, astillero: this.astillero.map((x) => ({ ...x })), taller: this.taller.map((x) => ({ ...x })), batallas: this.batallas.slice(-8), asedios: this.asedios, vistas: this.vistas.slice(-40), dicho: { ...this.dicho }, oido: { ...this.oido }, hechos: [...this.hechos].slice(-300), leido: { ...this.leido }, respuestas: this.respuestas.map((x) => ({ ...x })), nActo: this.nActo, ...(this.humanos.length ? { red: { h: this.humanos, d: this.dialogos } } : {}), ...(this.proxAsalto < Infinity ? { proxAsalto: this.proxAsalto } : {}),
    amenazas: this.vuelos.filter((v) => v.de && this.jug[v.de]?.bot && v.mision === 'asalto' && !v.vuelta).map((v) => ({ ...guardaVuelo(v), plaza: this.jug[v.de].plaza })) }; }
  private carga(g: Guardado): void {
    this.t = this.proxBot = g.t; this.res = { ...g.res }; this.tec = new Set(g.tec); this.naves = { ...g.naves }; this.sitios = g.sitios.map((s) => ({ ...s })); this.reclamos = g.reclamos.map((r) => ({ ...r })); this.rel = { ...g.rel }; this.inf = { ...g.inf }; this.ofertas = [...g.ofertas]; this.pendientes = [...g.pendientes]; this.pasos = new Set(g.pasos); this.cronica = [...g.cronica]; this.proxOferta = g.proxOferta; this.convencidas = g.convencidas ?? g.reclamos.filter((r) => r.conq && !g.batallas?.some((b) => b.planeta === r.planeta)).length;
    this.mundos = Object.fromEntries(Object.entries(g.mundos ?? {}).map(([k, l]) => [k, l.map((s) => ({ ...s }))])); this.cazas = { ...g.cazas }; this.astillero = [...(g.astillero ?? [])]; this.taller = [...(g.taller ?? [])]; this.batallas = [...(g.batallas ?? [])]; this.asedios = [...(g.asedios ?? [])]; this.vistas = [...(g.vistas ?? [])]; this.dicho = { ...g.dicho }; this.oido = { ...g.oido }; this.hechos = new Set(g.hechos); this.leido = { ...g.leido }; this.respuestas = [...(g.respuestas ?? [])]; this.nActo = g.nActo ?? 1; this.proxAsalto = g.proxAsalto ?? Infinity; this.humanos = g.red?.h ?? []; this.dialogos = g.red?.d ?? []; for (const k in this.rel) this.rel[k] = Math.min(2, this.rel[k]) as Relacion;
    this.doctrina = g.doctrina ?? null; this.segunda = g.segunda ?? null; this.cambios = g.cambios ?? CAMBIOS_DOCTRINA; this.chispas = new Set(g.chispas); this.hechas = { ...this.hechas, ...g.logros }; this.era = g.era ?? eraAntigua(g.tec); this.adornos = [...(g.adornos ?? [])]; this.descanso = g.descanso ?? null; this.guia = g.guia ?? g.pasos.length < PASOS.length; if (g.encargos) { this.diaEncargos = g.encargos.dia; this.encargos = g.encargos.l.map((x) => ({ ...x })); this.cambiosEncargo = g.encargos.cambios; this.ayer = [...g.encargos.ayer]; this.premiado = g.encargos.premiado; }
    this.rutas = (g.rutas ?? []).map((r) => ({ ...r })); this.envios = (g.envios ?? []).map((e) => ({ ...e })); this.llegadas = (g.llegadas ?? []).map((x) => ({ ...x })); this.nRuta = g.nRuta ?? 1; this.expedicion = g.expedicion ? { ...g.expedicion } : null; this.vuelta = g.vuelta ?? null; this.hallazgos = [...(g.hallazgos ?? [])]; this.gestas = [...(g.gestas ?? [])]; this.cripta = g.cripta ? { ...g.cripta } : null; this.prefiere = g.prefiere ?? null; this.prestado = g.prestado ?? null; this.senales = !!g.senales; this.estrena = g.estrena ?? null; this.envioFaro = [...(g.faro ?? [])]; this.nace = g.nace ?? 0; this.pisosContados = g.pisos ?? 0; this.vistoFinal = !!g.visto; this.sabeFaro = !!g.sabeFaro; this.invita = g.invita ?? null; this.bienvenida = g.bienvenida ?? null; this.regalo = !!g.regalo;
    const s = g.estudio && SABERES.find((x) => x.id === g.estudio?.id); this.estudio = s && g.estudio ? { saber: s, ini: g.estudio.ini, fin: g.estudio.fin } : null;
    this.vuelos = g.vuelos.map((v) => this.leeVuelo(v, 0)); for (const v of this.vuelos) if (v.mision === 'colonia' && !v.vuelta) v.a.va = true;
  }
  private leeVuelo(v: VueloGuardado, de: number): Vuelo { return { ...v, id: this.seq++, de, nave: NAVES.find((n) => n.id === v.nave) ?? NAVES[0], o: this.planetas[v.o], a: this.planetas[v.a] }; }
  private recuperaAmenazas(g: Guardado): void { for (const { plaza, ...v } of g.amenazas ?? []) if (this.jug[this.indice(plaza)]?.bot) this.vuelos.push(this.leeVuelo(v, this.indice(plaza))); }
  private siembraVecinos(): void { this.di('n.hola', {}); this.gesta('llega'); }
  private origen(p: Planeta): Planeta { return this.mios().filter((m) => m !== p).reduce((a, b) => (distancia(b, p) < distancia(a, p) ? b : a)); }
  private gasta(c: Coste): void { this.res.cosecha -= c[0]; this.res.cristal -= c[1]; }
  private cumple(x: Paso): void { if (this.pasos.has(x)) return; this.pasos.add(x); const pr = PREMIOS[x]; for (const k in pr) this.res[k as Recurso] += pr[k as Recurso] ?? 0; if (x === 'pisa') this.naves.lanzadera++; if (this.pasos.size === PASOS.length) this.luceros += LUCEROS.pasos; this.di('n.paso.' + x, {}, true); }
  private di(clave: string, p: Noticia['p'], propia = false): void { const n = { t: this.t, clave, p, propia }; this.cronica.unshift(n); this.cronica.length = Math.min(this.cronica.length, 40); if (propia) this.avisos.push(n); }
}
const guardaVuelo = (v: Vuelo): VueloGuardado => ({ nave: v.nave.id, o: v.o.id, a: v.a.id, mision: v.mision, sale: v.sale, llega: v.llega, vuelta: v.vuelta, ...(v.esp ? { esp: v.esp } : {}), ...(v.escuadra ? { escuadra: { ...v.escuadra } } : {}), ...(v.saludo ? { saludo: v.saludo } : {}), ...(v.pago ? { pago: v.pago } : {}), ...(v.lucha ? { lucha: v.lucha, ida: v.ida } : {}), ...(v.espera ? { espera: v.espera } : {}) });
/** Era de una partida guardada antes de que las hubiera: sale de lo que ya se había aprendido. */
const eraAntigua = (tec: readonly string[]): Era => (tec.some((x) => /^.5$/.test(x)) ? 4 : tec.some((x) => /^.4$/.test(x)) ? 3 : tec.some((x) => /^.[23]$/.test(x)) ? 2 : 1);
/** La misma en todos los dispositivos: quién ataca, dónde y cuándo llega. */
const idBatalla = (plaza: number, planeta: number, t: number): string => `${plaza}.${planeta}.${Math.round(t)}`;
/** Potencia de dos más cercana por debajo: cambia poco, así no se escribe en la red a cada momento. */
const redondo = (v: number): number => (v < 64 ? 0 : 2 ** Math.floor(Math.log2(v)));
