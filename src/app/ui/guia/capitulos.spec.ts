import { creaAzar } from '../../dominio/galaxia';
import { NAVES, saber } from '../../dominio/catalogo';
import { pronostico } from '../../dominio/combate';
import { Partida } from '../../dominio/partida';
import { en } from '../idiomas/en';
import { es } from '../idiomas/es';
import { CAPITULOS, MINUTOS_TUTORIAL, vecino } from './capitulos';

const U = { codigo: 'PRACTICA', nombre: '', tamano: 'pequeno' as const, bots: true, abierto: false, ritmo: 30, semilla: 3424, creado: 0, creador: '' };
const practica = (id: string) => { const p = new Partida(U, { uid: 'practica', nick: 'Nova', plaza: 0 }, null, 0, creaAzar(3424)); p.avanza(3456, 0); CAPITULOS.find((c) => c.id === id)?.prepara(p); return p; };

describe('tutorial guiado', () => {
  it('cada paso tiene textos en los dos idiomas y no se repite ninguno', () => {
    const l = CAPITULOS.flatMap((c) => c.pasos.map((x) => x.id)); expect(new Set(l).size).toBe(l.length); const claves = [...l.map((x) => 'gu.' + x), ...CAPITULOS.flatMap((c) => ['cap.' + c.id, `cap.${c.id}.d`, ...c.pasos.flatMap((x) => (x.ve ?? []).map(([, t]) => t))])].filter((k) => k && k !== 'ma.falta');
    for (const k of claves) { expect((es as Record<string, string>)[k], k).toBeTruthy(); expect((en as Record<string, string>)[k], k).toBeTruthy(); } expect(MINUTOS_TUTORIAL).toBeGreaterThan(4); expect(MINUTOS_TUTORIAL).toBeLessThan(10);
  });
  it('cada capítulo empieza en un punto que no depende de los anteriores', () => {
    const p = practica('temporada'); expect(p.mios()).toHaveLength(4); for (const c of CAPITULOS) { c.prepara(p); expect(p.misVuelos()).toHaveLength(0); expect(p.obras()).toBe(0); expect(p.guia).toBe(false); expect(p.descanso).toBeNull(); expect(p.mundo).toBe(p.natal); expect(p.amenazas()).toHaveLength(0); } CAPITULOS[0].prepara(p); expect(p.mios()).toHaveLength(1);
  });
  it('en cada capítulo se puede hacer lo que se pide', () => {
    const a = practica('construir'); expect(a.pegaObra(3, 'lab')).toBe(''); const b = practica('viajar'), x = b.planetas.filter((q) => q.de < 0 && !q.reservado).sort((q, r) => b.lejos(q) - b.lejos(r))[0]; expect(x.tipo).toBe('hielo'); expect(b.pega(x, 'colonia', NAVES[0])).toBe('');
    const c = practica('saber'); expect(c.pegaSaber(saber('h1'))).toBe(''); expect(c.era).toBe(1);
    const d = practica('vecinos'), v = vecino(d), j = d.jug[v.de]; expect(d.envia(v, 'visita', NAVES[1], 'cultivo')).toBe(''); d.apura(5); d.avanza(d.t + 6); expect(j.rel).toBe(1); expect(d.ofrecePacto(j, v, 20)).toBe(''); d.apura(0.4); d.avanza(d.t + 1); expect(d.pactosCon(j)).toHaveLength(1);
  });
  it('el ataque de práctica se gana siempre y ningún robot actúa por su cuenta', () => {
    const p = practica('combate'); p.construye(6, 'laser'); p.apura(2); const paso = CAPITULOS.find((c) => c.id === 'combate')?.pasos.find((x) => x.id === 'amenaza'); paso?.antes?.({ p, presta: () => undefined, adelanta: () => undefined }); const v = p.amenazas()[0]; if (!v?.escuadra) throw new Error('sin ataque'); expect(pronostico(v.escuadra, p.escuadraEnCasa(), { l: 1, e: 0, m: 0 })).toBeLessThan(0.02);
    p.avanza(p.t + 90); expect(p.combates.length + p.batallas.length).toBeGreaterThan(0); p.avanza(p.t + 120); expect(p.acta(p.batallas[0]).r.gana).toBe(1); const q = practica('dia'); q.avanza(q.t + 600); expect(q.amenazas()).toHaveLength(0); expect(q.visitasEnEspera()).toHaveLength(0);
  });
});
