import { Component, inject, signal } from '@angular/core';
import { Juego } from '../aplicacion/juego';
import { DIAS_TEMPORADA, RECURSOS, SABERES, TipoPlaneta, TIPOS } from '../dominio/catalogo';
import type { Gesta } from '../dominio/registro';
import { DIA_FARO } from '../dominio/faro';
import { DIA_RELIQUIAS, FASES, IdReliquia, MINUTOS_FASE } from '../dominio/reliquias';
import { Batalla, creaEscuadra } from '../dominio/combate';
import type { Descanso } from '../dominio/descanso';
import { DOCTRINAS, doctrinaDe, Era, IdDoctrina } from '../dominio/doctrinas';
import type { Partida } from '../dominio/partida';
import { Navegacion } from '../ui/navegacion';
import { ADORNOS, estrena } from '../dominio/encargos';
import { conecta, DOCTRINA, FUERZAS, medida, Modo, PRUEBA } from './consola';

/** Panel para probar el juego sin esperar. Se descarga solo en `/?probar=...`, con una partida local. Va en español porque es para quien desarrolla el juego. */
@Component({ selector: 'gc-pruebas', template: `@if (g.partida() && !g.practica() && nav.pagina() === 'juego' && !nav.batalla() && !nav.cine() && (nav.vista() === 'planeta' || nav.vista() === 'galaxia') && nav.sitio() === null && !nav.planeta() && !nav.encargos() && nav.charla() === null) { <section class="vidrio"><button type="button" class="t" (click)="abierto.set(!abierto())">Pruebas {{ abierto() ? '–' : '+' }}</button>@if (abierto()) { @for (b of botones; track b[0]) { <button type="button" class="sec" (click)="haz(b[1])">{{ b[0] }}</button> } <label>Fuerza que ataca <input type="range" min="2" max="60" [value]="ataca()" (input)="ataca.set(+$any($event.target).value)" /></label><label>Fuerza que defiende <input type="range" min="2" max="60" [value]="defiende()" (input)="defiende.set(+$any($event.target).value)" /></label> }</section> }`,
  styles: `section { position: fixed; right: 68px; bottom: calc(98px + var(--abajo)); z-index: 5; width: 196px; padding: 8px; border-radius: 20px; display: grid; gap: 5px; max-height: 60vh; overflow: auto; } .t { font: 600 15px var(--marca); min-height: 30px; } .sec { min-height: 36px; padding: 5px 9px; font-size: 14px; border-radius: 12px; } label { font-size: 13px; padding: 3px 6px; } @media (max-width: 760px) { section { bottom: calc(172px + var(--abajo)); width: 170px; } } input { width: 100%; accent-color: #ff7d5c; }` })
export class Pruebas {
  protected readonly g = inject(Juego); protected readonly nav = inject(Navegacion); protected readonly abierto = signal(innerWidth > 760); protected readonly ataca = signal(FUERZAS.ataca); protected readonly defiende = signal(FUERZAS.defiende);
  protected readonly botones: [string, (p: Partida) => void][] = [
    ['+ Recursos', (p) => this.recursos(p)], ['+ 50 luceros', (p) => { p.luceros += 50; }], ['Terminar obras y estudio', (p) => this.termina(p)], ['Pasar de era', (p) => this.era(p, p.era + 1)], ['Hangar y escuadra', (p) => { this.hangar(p); this.nav.ve('flota'); }], ['Tres planetas', (p) => this.planetas(p)],
    ['Comerciar con los vecinos', (p) => this.comercio(p)], ['Adelantar la expedición', (p) => this.expedicion(p)], ['Un robot me ofrece un cambio', (p) => this.oferta(p)], ['Un robot me ataca', (p) => this.ataque(p)], ['Tres combates en el mapa', (p) => this.guerra(p)],
    ['Ver el Faro', (p) => this.faro(p, 2)], ['La última noche', (p) => this.final(p)], ['Ver las reliquias', (p) => this.reliquias(p)], ['Un robot me visita', (p) => this.visita(p)], ['Volver tras ocho horas', (p) => this.diario(p)], ['Empezar mi descanso', (p) => this.descanso(p)], ['Descansan los robots', (p) => this.siesta(p)], ['Cumplir los encargos', (p) => this.encargos(p)], ['Los doce adornos', (p) => this.adornos(p)],
    ['Batalla entre robots', (p) => this.batalla(p)], ['Pasar un día', () => this.g.adelanta(1440)], ['Salir de la prueba', () => location.assign('/')],
  ];
  constructor() {
    if (PRUEBA) void this.empieza(PRUEBA); const con = (f: (p: Partida) => void) => () => this.haz(f);
    conecta({ expedicion: con((p) => this.expedicion(p)), rutas: con((p) => this.comercio(p)), registro: con((p) => this.registro(p)), faro: (n) => this.haz((p) => this.faro(p, n)), final: con((p) => this.final(p)), llegada: con((p) => this.llegada(p)), reliquias: con((p) => this.reliquias(p)), reliquia: (id) => this.haz((p) => this.reliquia(p, id)), cambio: con((p) => this.oferta(p)), luceros: con((p) => { p.luceros += 50; }), recursos: con((p) => this.recursos(p)), planetas: con((p) => this.planetas(p)), obras: con((p) => this.termina(p)), escuadra: con((p) => { this.hangar(p); this.nav.ve('flota'); }), dia: con(() => this.g.adelanta(1440)), era: (n) => this.haz((p) => this.era(p, n)), doctrina: (d) => this.haz((p) => this.doctrina(p, d)), guerra: con((p) => this.guerra(p)), visita: con((p) => this.visita(p)), encargos: con((p) => this.encargos(p)), diario: con((p) => this.diario(p)), descanso: con((p) => this.descanso(p)), siesta: con((p) => this.siesta(p)), adornos: con((p) => this.adornos(p)), ataque: (f) => { this.ataca.set(medida(f, this.ataca())); this.haz((p) => this.ataque(p)); }, batalla: (a, d) => { this.ataca.set(medida(a, this.ataca())); this.defiende.set(medida(d, this.defiende())); this.haz((p) => this.batalla(p)); } });
  }
  protected haz(f: (p: Partida) => void): void { const p = this.g.partida(); if (p) f(p); this.g.refresca(); }
  // El modo se queda en la dirección: si se recarga la página, la prueba empieza de nuevo
  private async empieza(m: Modo): Promise<void> {
    for (const k of Object.keys(localStorage)) if (/^gc-pruebas\.(partida|sala)\./.test(k)) localStorage.removeItem(k);
    // Como si se abriera el juego por primera vez, con la pregunta del tutorial
    if (m === 'tutorial') { this.g.deCero(); this.g.ajusta({ apodo: '', apodoFirme: false }); return; }
    const pasos = m === 'pasos'; this.g.ajusta({ apodo: 'Piloto', apodoFirme: true }); this.g.aprende(); this.nav.guia.set(pasos); if (pasos) this.abierto.set(false);
    await this.g.crea({ nombre: 'Pruebas: ' + m, tamano: 'pequeno', bots: true, abierto: false, ritmo: 30 }); const p = this.g.partida(); if (!p) return; this.nav.va('juego'); this.nav.ve('planeta'); if (pasos) return; p.guia = false;
    this.era(p, 2); this.recursos(p); if (m === 'planetas') { this.planetas(p); } if (m === 'doctrina') { this.doctrina(p, DOCTRINA); } if (m === 'batalla' || m === 'guerra') { const e = setInterval(() => { if (this.nav.escena()) { clearInterval(e); this.haz((q) => (m === 'batalla' ? this.batalla(q) : this.guerra(q))); } }, 200); } this.g.refresca();
  }
  private ataque(p: Partida): void { const j = p.jug.find((x) => x.bot && x.rel < 2); if (j) p.asalta(j, p.mundo, creaEscuadra(this.ataca(), Math.random), 6); }
  /** Comercia con los cuatro vecinos más cercanos y deja sitio para tres rutas. */
  private comercio(p: Partida): void { p.sitios[0] = { e: 'puerto', nv: Math.max(3, p.sitios[0].nv) }; for (const j of p.jug.filter((x) => x.bot).sort((a, b) => p.lejos(a.natal) - p.lejos(b.natal)).slice(0, 4)) if (j.rel < 2) { p.ofertas.unshift({ plaza: j.plaza, tipo: 2, t: p.t }); p.responde(0, true); } p.naves.lanzadera = Math.max(2, p.naves.lanzadera); p.naves.carguero = Math.max(2, p.naves.carguero); this.nav.rutas(); }
  /** Sin expedición, abre los destinos. Con una en marcha, la lleva a mitad de camino y, si ya está decidida, a la vuelta. */
  private expedicion(p: Partida): void { const e = p.expedicion; if (!e) { this.nav.expediciones(); return; } const m = (e.sale + e.llega) / 2; this.g.adelanta(Math.max(0.1, (p.t < m ? m : e.llega) - p.t + 0.1)); this.nav.expedicion.set({ v: p.expedicion ? 'camino' : 'vuelta' }); }
  /** Lleva la temporada al día 21 y, si se piden pisos, adelanta mandando lo de cada día hasta tenerlos. */
  private faro(p: Partida, pisos: number): void { const d = (DIA_FARO - 1) * 1440 - p.t; if (d > 0) this.g.adelanta(d + 60); this.recursos(p); for (let i = 0; i < 22 && p.faro().en < pisos && !p.terminada; i++) { if (!p.yaMando) { for (const r of RECURSOS) p.res[r] = Math.max(p.res[r], p.jornada(r)); p.llevaFaro(RECURSOS); } if (p.faro().en < pisos) this.g.adelanta(1440); } this.nav.ve('galaxia'); }
  /** Un amigo inventado que ya jugaba, y yo como recién llegado a su lado. */
  private llegada(p: Partida): void { const d = 19.5 * 1440 - p.t; if (d > 0) this.g.adelanta(d); const plaza = p.jug[1].plaza; void this.g.red.publica(p.universo.codigo, { uid: 'amigo', nick: 'Alba', plaza, reclamos: [], vuelos: [] }); p.acoge(p.t, plaza); this.nav.ve('planeta'); }
  private final(p: Partida): void { this.faro(p, 5); this.g.adelanta(DIAS_TEMPORADA * 1440 - p.t + 1); }
  private reliquias(p: Partida): void { const d = (DIA_RELIQUIAS - 1) * 1440 - p.t; if (d > 0) this.g.adelanta(d + 1); this.recursos(p); this.nav.ve('galaxia'); }
  /** Descifra una reliquia pagando sus seis fases, como en una partida de verdad. */
  private reliquia(p: Partida, id: IdReliquia): void { this.reliquias(p); const r = p.reliquias.find((x) => x.id === id && p.planetas[x.planeta].de < 0); if (!r) return; for (let i = 0; i < FASES && !p.descifra(r.planeta); i++) this.g.adelanta(MINUTOS_FASE + 0.1); }
  /** Un poco de todo en los dos últimos días, sin tocar el mapa. */
  private registro(p: Partida): void {
    const j = p.jug.filter((x) => x.bot).sort((a, b) => p.lejos(a.natal) - p.lejos(b.natal)), q = p.planetas.filter((x) => x.de >= 0).sort((a, b) => p.lejos(a) - p.lejos(b)), h = 60 * p.universo.ritmo, l = (p as unknown as { gestas: Gesta[] }).gestas;
    l.push({ t: p.t - 30 * h, k: 'pacto', de: j[1].plaza, o: j[3].plaza, p: q[3].id }, { t: p.t - 26 * h, k: 'saquea', de: j[2].plaza, o: j[0].plaza, p: q[1].id }, { t: p.t - 20 * h, k: 'era', de: j[4].plaza, v: 3 }, { t: p.t - 9 * h, k: 'alianza', o: j[0].plaza }, { t: p.t - 5 * h, k: 'pierde', de: j[5].plaza, o: j[1].plaza, p: q[2].id }, { t: p.t - 3 * h, k: 'hallazgo', v: 'caracola' }, { t: p.t - 2 * h, k: 'doctrina', de: j[2].plaza, v: 'exodo' }, { t: p.t - 0.4 * h, k: 'conquista', de: j[0].plaza, o: j[2].plaza, p: q[1].id }, { t: p.t - 0.1 * h, k: 'convence', o: j[3].plaza, p: q[4].id });
    p.cambio++; this.nav.ve('galaxia');
  }
  private oferta(p: Partida): void { const j = p.jug.filter((x) => x.bot && x.rel >= 2)[0] ?? p.jug.find((x) => x.bot); if (j) { p.ofertaBot(j); this.nav.habla(j.plaza); } }
  private visita(p: Partida): void { const j = p.jug.find((x) => x.bot && !x.rel) ?? p.jug.find((x) => x.bot); if (j) p.visitaBot(j); }
  private recursos(p: Partida): void { for (const r of RECURSOS) p.res[r] += r === 'influencia' ? 5000 : 1e6; for (const id of ['lanzadera', 'carguero', 'crucero', 'arca'] as const) p.naves[id] = Math.max(1, p.naves[id]); }
  /** Cambia de era y aprende el tronco común hasta ella. */
  private era(p: Partida, n: number): void { p.era = Math.min(4, n) as Era; for (const x of SABERES) if (x.era <= p.era && !doctrinaDe(x.id)) p.tec.add(x.id); p.cambio++; }
  /** Era IV con la doctrina hecha: la primera mejora de cada pareja y el remate. */
  private doctrina(p: Partida, d: IdDoctrina): void { p.era = 2; p.doctrina = null; p.segunda = null; p.tec.clear(); p.eligeDoctrina(d); this.era(p, 4); for (const k of [0, 2, 4]) p.tec.add(DOCTRINAS[d].saberes[k]); if (d === 'forja') { this.hangar(p); p.cazas.insignia = 1; } this.nav.ve('saber'); }
  private termina(p: Partida): void { if (p.estudio) p.estudio.fin = p.t + 0.01; for (const q of p.mios()) for (const s of p.sitiosDe(q)) if (s.obra) s.obra.fin = p.t + 0.01; for (const c of p.astillero) c.fin = p.t + 0.01; for (const c of p.taller) c.fin = p.t + 0.01; this.g.adelanta(0.1); }
  private hangar(p: Partida): void { for (const s of p.sitios.filter((x) => x.e === 'hangar' || (!x.e && !x.obra)).slice(0, 2)) Object.assign(s, { e: 'hangar', nv: 5, obra: undefined }); p.cazas = { ...p.cazas, centella: 12, guardian: 4, martillo: 4, aurora: 3 }; p.cambio++; }
  /** Tres colonias cercanas, cada una de un bioma distinto y distinto también del planeta natal. */
  private planetas(p: Partida): void {
    const tipos = new Set<TipoPlaneta>([p.natal.tipo]), l = p.planetas.filter((q) => q.de < 0 && !q.reservado).sort((a, b) => p.lejos(a) - p.lejos(b)); let n = 0;
    for (const q of l) { if (n > 2) break; if (tipos.has(q.tipo)) continue; tipos.add(q.tipo); p.reclamos.push({ planeta: q.id, esp: TIPOS[q.tipo], desde: p.t, conq: false }); n++; } p.recibe([], []); const c = p.mios().find((q) => !q.natal); if (c) this.nav.pisa(c);
  }
  /** Varios combates a la vez entre robots cercanos, para ver la señal en la galaxia. */
  private ya(): Descanso { const d = new Date(); return { m: d.getUTCHours() * 60 + d.getUTCMinutes(), desde: 0 }; }
  private descanso(p: Partida): void { p.descanso = this.ya(); p.cambio++; }
  private siesta(p: Partida): void { p.siesta = this.ya(); p.cambio++; }
  /** Deja cosas a medias para que el diario tenga algo que contar. */
  private diario(p: Partida): void { p.pisa(p.natal); for (const e of ['mina', 'huerto'] as const) p.construye(p.sitios.findIndex((s) => s.e === e), e); const x = SABERES.find((y) => !p.tec.has(y.id) && !p.pegaSaber(y)); if (x) p.estudia(x); p.fabrica('centella'); p.fabrica('centella'); this.ataque(p); this.descanso(p); this.g.ausenta(470); this.visita(p); this.ataque(p); this.g.refresca(); }
  private encargos(p: Partida): void { for (const x of p.encargos) x.va = x.pide; }
  private adornos(p: Partida): void { p.adornos = ADORNOS.map(estrena); p.cambio++; }
  private guerra(p: Partida): void { const l = p.planetas.filter((q) => q.de > 0).sort((a, b) => p.lejos(a) - p.lejos(b)).slice(0, 3); p.ensayos = l.map((q, i) => ({ id: `guerra.${i}.${Date.now()}`, planeta: q.id, t: p.t, de: p.jug.filter((j) => j.bot && j.id !== q.de)[i].plaza, contra: p.jug[q.de].plaza, atq: creaEscuadra(this.ataca(), Math.random), ...p.defensaDe(q), botin: 0, v: 2 as const })); this.g.adelanta(0.01); this.nav.ve('galaxia'); const e = this.nav.escena(); if (e) { e.ve(l[0]); e.vista.D = 9; } }
  private batalla(p: Partida): void {
    const q = p.planetas.filter((x) => x.de > 0 && x.natal).sort(() => Math.random() - 0.5)[0], d = q && p.jug[q.de], a = p.jug.filter((j) => j.bot && j !== d).sort(() => Math.random() - 0.5)[0]; if (!q || !a) return; const n = this.defiende();
    const b: Batalla = { id: 'robots.' + Date.now(), planeta: q.id, t: p.t, de: a.plaza, contra: d.plaza, atq: creaEscuadra(this.ataca(), Math.random), def: creaEscuadra(n * 0.7, Math.random), torres: p.defensaDe(q).torres, botin: 0, v: 2 }; p.ensayos = [b]; this.g.adelanta(0.01); this.nav.acude(b);
  }
}
