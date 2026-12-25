import { NAVES, saber, TIPOS } from './catalogo';
import { creaAzar } from './galaxia';
import { LUCEROS, precio } from './luceros';
import { Partida, PASOS } from './partida';

const nueva = (semilla: number, plaza = 0, tamano: 'pequeno' | 'grande' = 'pequeno') => new Partida({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano, bots: true, abierto: false, ritmo: 1, semilla, creado: 0, creador: 'a' }, { uid: 'a', nick: 'a', plaza }, null, 0, creaAzar(semilla));
const cerca = (p: Partida, vale: (de: number) => boolean) => p.planetas.filter((x) => vale(x.de) && !x.va && !x.reservado).sort((a, b) => p.lejos(a) - p.lejos(b))[0];

describe('primeros pasos', () => {
  // Al ritmo tranquilo, quedarse sin recursos en el segundo paso eran cincuenta minutos de espera
  it('se pueden hacer seguidos: el premio de cada uno paga el siguiente y siempre se llega a un vecino', () => {
    for (let semilla = 1; semilla <= 60; semilla++) {
      const p = nueva(semilla * 7919, semilla % 6, semilla % 4 ? 'pequeno' : 'grande'), donde = `semilla ${semilla}`;
      expect(p.construye(3, 'lab'), donde).toBe(true); p.pisa(p.natal); expect(p.pegaObra(2, 'huerto'), donde).toBe(''); p.construye(2, 'huerto');
      const x = cerca(p, (de) => de < 0); expect(p.envia(x, 'colonia', NAVES[0], TIPOS[x.tipo]), donde).toBe(''); expect(p.estudia(saber('h1')), donde).toBe(''); p.avanza(p.misVuelos()[0].llega + 0.01); expect(p.t, donde).toBeLessThan(10); expect(x.de).toBe(0);
      p.pisa(x); expect(p.construye(0, 'huerto'), donde).toBe(true); expect(p.naves.lanzadera).toBe(1);
      const v = cerca(p, (de) => de > 0); expect(p.envia(v, 'visita', NAVES[1], 'cultivo'), donde).toBe(''); p.avanza(p.t + 10.01); expect(p.pasos.has('visita'), donde).toBe(true);
      p.pisa(p.natal); expect(p.pegaObra(5, 'laser'), donde).not.toBe('pega.recursos'); p.avanza(25); expect(p.construye(5, 'laser'), donde).toBe(true); expect(p.pasos.size).toBe(PASOS.length); expect(p.luceros).toBe(LUCEROS.pasos);
    }
  });
  it('dice qué falta y cuándo se tendrá, y el plazo se cumple', () => {
    const p = nueva(7); p.res.cosecha = 500; p.res.cristal = 10; const c = p.costeEdificio('huerto', 1), f = p.falta(c); expect(f.cosecha).toBe(0); expect(f.cristal).toBe(c[1] - 10); expect(f.min).toBeGreaterThan(0); p.avanza(p.t + f.min * 0.9); expect(p.pegaObra(2, 'huerto')).toBe('pega.recursos'); p.avanza(p.t + f.min * 0.1 + 0.01); expect(p.pegaObra(2, 'huerto')).toBe('');
    expect(p.falta([0, 0]).min).toBe(0); p.sitios[4] = { e: null, nv: 0 }; expect(p.falta([0, 1e6]).min).toBe(Infinity);
  });
  it('se ocultan y se recuerda; una partida de antes los enseña solo si estaban a medias', () => {
    const p = nueva(7); expect(p.guia).toBe(true); p.guia = false; const g = JSON.parse(JSON.stringify(p.guarda())), otra = (x: object) => new Partida(p.universo, p.yo, { ...g, ...x }).guia; expect(otra({})).toBe(false); expect(otra({ guia: undefined })).toBe(true); expect(otra({ guia: undefined, pasos: PASOS })).toBe(false);
  });
});

describe('luceros', () => {
  it('el precio baja según avanza la obra y nunca es menos de uno', () => { expect(precio(1440, 1)).toBe(144); expect(precio(700, 1)).toBe(70); expect(precio(0.2, 1)).toBe(1); expect(precio(1440, 30)).toBe(24); });
  it('solo aceleran obras propias, y el edificio queda listo en el acto', () => {
    const p = nueva(7); expect(p.precioObra(2)).toBe(0); expect(p.acelera(2)).toBe(false); p.construye(3, 'lab'); expect(p.acelera(3)).toBe(true); expect(p.sitios[3]).toEqual({ e: 'lab', nv: 1 }); const v = p.planetas.find((q) => q.de > 0); if (!v) throw new Error(); p.mira(v); expect(p.acelera(0)).toBe(false);
  });
  it('se ganan al recoger los tres encargos del día', () => { const p = nueva(7); p.avanza(2); for (const x of p.encargos) x.va = x.pide; p.encargos.forEach((_, i) => p.cobra(i)); expect(p.luceros).toBe(LUCEROS.dia); expect(p.fiesta?.luceros).toBe(LUCEROS.dia); });
});
