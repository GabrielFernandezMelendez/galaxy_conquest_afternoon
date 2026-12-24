import { NAVES, SABERES, TIPOS } from './catalogo';
import { creaAzar, generaGalaxia, limpiaCodigo, nuevoCodigo, Universo } from './galaxia';
import { claveApodo, Partida } from './partida';

const U = (o: Partial<Universo> = {}): Universo => ({ codigo: 'LUNA-ABCDE', nombre: 'Prueba', tamano: 'pequeno', bots: true, abierto: false, ritmo: 1, semilla: 7, creado: 0, creador: 'a', ...o });
const nueva = (uid = 'a', plaza = 0, u = U()) => new Partida(u, { uid, nick: uid, plaza }, null, 0, creaAzar(3));
const libre = (p: Partida, alcance = 3) => p.planetas.filter((x) => x.de < 0 && !x.va && !x.reservado && p.lejos(x) <= alcance).sort((a, b) => p.lejos(a) - p.lejos(b))[0];
const funda = (p: Partida) => { const x = libre(p); expect(p.envia(x, 'colonia', NAVES[0], TIPOS[x.tipo])).toBe(''); return x; };

describe('galaxia', () => {
  it('es idéntica con la misma semilla y distinta con otra', () => {
    expect(generaGalaxia(5, 'pequeno')).toEqual(generaGalaxia(5, 'pequeno'));
    expect(generaGalaxia(5, 'pequeno').planetas[3].x).not.toBe(generaGalaxia(6, 'pequeno').planetas[3].x);
  });
  it('siempre deja una colonia al alcance de la primera nave en cualquier plaza', () => {
    for (let s = 1; s <= 25; s++) for (let k = 0; k < 12; k++) expect(libre(nueva('a', k, U({ semilla: s })))).toBeTruthy();
  });
  it('entiende el código escrito a mano y el enlace del QR', () => {
    const c = nuevoCodigo(creaAzar(1)); expect(limpiaCodigo(c.toLowerCase())).toBe(c); expect(limpiaCodigo(`https://ejemplo.app/u/${c}`)).toBe(c); expect(limpiaCodigo('hola')).toBe('');
  });
});

describe('partida', () => {
  it('funda la primera colonia y cobra una sola vez', () => {
    const p = nueva(), antes = p.res.cosecha, x = funda(p); expect(p.res.cosecha).toBe(antes - 90); p.avanza(10);
    expect(x.de).toBe(0); expect(p.mios()).toHaveLength(2); expect(p.pasos.has('colonia')).toBe(true);
  });
  it('construir lleva tiempo y caben dos obras a la vez', () => {
    const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; expect(p.construye(3, 'lab')).toBe(true); expect(p.nivel('lab')).toBe(0); expect(p.construye(3, 'lab')).toBe(false);
    const nv = p.nivel('huerto'); expect(p.construye(2, 'huerto')).toBe(true); expect(p.pegaObra(5, 'mina')).toBe('pega.obras'); p.avanza(5); expect(p.nivel('lab')).toBe(1); expect(p.nivel('huerto')).toBe(nv);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); q.avanza(25); expect(q.nivel('huerto')).toBe(nv + 1); expect(q.obras()).toBe(0);
  });
  it('no deja pasar de tres incursiones', () => {
    const p = nueva(); p.res.cosecha = p.res.cristal = 1e6; p.naves.capsula = 9; funda(p); funda(p); funda(p);
    expect(p.envia(libre(p), 'colonia', NAVES[0], 'cultivo')).toBe('pega.tres');
  });
  it('respeta alcance, naves libres y recursos', () => {
    const p = nueva(), lejano = p.planetas.reduce((a, b) => (p.lejos(b) > p.lejos(a) ? b : a)); expect(p.pega(lejano, 'colonia', NAVES[0])).toBe('pega.lejos');
    funda(p); expect(p.pega(libre(p), 'colonia', NAVES[0])).toBe('pega.nave'); p.naves.capsula = 2; p.res.cosecha = 0; expect(p.pega(libre(p), 'colonia', NAVES[0])).toBe('pega.recursos');
  });
  it('da lo mismo avanzar de golpe que a pasos', () => {
    const a = nueva(), b = nueva(); funda(a); funda(b); a.avanza(3000); for (let t = 10; t <= 3000; t += 10) b.avanza(t);
    expect(b.res.cosecha).toBeCloseTo(a.res.cosecha, 4); expect(b.mios().length).toBe(a.mios().length);
  });
  it('limita lo que se produce con el juego cerrado', () => { const p = nueva(), r = p.ritmo().cosecha, c = p.res.cosecha; p.avanza(5000, 100); expect(p.res.cosecha).toBeCloseTo(c + r * 100, 4); });
  it('guarda y recupera la partida', () => {
    const p = nueva(); funda(p); p.avanza(40); p.res.saber = 500; p.estudia(SABERES[0]);
    const q = new Partida(U(), { uid: 'a', nick: 'a', plaza: 0 }, JSON.parse(JSON.stringify(p.guarda()))); expect(q.guarda()).toEqual(p.guarda()); q.avanza(100); expect(q.tec.has('h1')).toBe(true);
  });
  it('conquista por influencia una colonia ajena, nunca un planeta natal', () => {
    const p = nueva(); p.avanza(30 * 1440); const x = p.planetas.find((q) => q.de > 0 && !q.natal); if (!x) throw new Error('sin colonias'); p.res.influencia = 999; p.naves.arca = 1; p.pasos.add('nave');
    for (let i = 0; i < 3; i++) { expect(p.envia(x, 'influencia', NAVES[4], 'cultivo')).toBe(''); p.avanza(p.t + 1200); } expect(x.de).toBe(0);
    const h = p.planetas.find((q) => q.de > 0 && q.natal); if (!h) throw new Error(); for (let i = 0; i < 4; i++) { p.envia(h, 'influencia', NAVES[4], 'cultivo'); p.avanza(p.t + 1200); } expect(h.de).not.toBe(0);
  });
  it('termina la temporada el día 42', () => { const p = nueva(); p.avanza(1e6); expect(p.terminada).toBe(true); expect(p.t).toBe(42 * 1440); });
});

describe('universo compartido', () => {
  const cruza = (a: Partida, b: Partida) => { a.recibe([a.publico(), b.publico()], []); b.recibe([a.publico(), b.publico()], []); };
  it('dos jugadores ven el mismo mapa y cada uno en su sitio', () => {
    const a = nueva('a', 0), b = nueva('b', 1); cruza(a, b); const x = funda(a); a.avanza(10); b.avanza(10); cruza(a, b);
    expect(b.jug[b.planetas[x.id].de].uid).toBe('a'); expect(a.natal.id).not.toBe(b.natal.id); expect(b.jug.find((j) => j.uid === 'a')?.natal.id).toBe(a.natal.id);
    const ver = (p: Partida) => p.planetas.map((q) => (q.de < 0 ? -1 : p.jug[q.de].plaza)); expect(ver(a)).toEqual(ver(b));
  });
  it('si dos llegan al mismo planeta, se lo queda quien llegó antes en ambos dispositivos', () => {
    const a = nueva('a', 0), b = nueva('b', 1), x = a.planetas.find((p) => p.de < 0) ?? a.planetas[0];
    a.avanza(100); b.avanza(100); a.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 50, conq: false }); b.reclamos.push({ planeta: x.id, esp: 'cultivo', desde: 40, conq: false }); const pa = a.publico(), pb = b.publico(); a.recibe([pa, pb], []); b.recibe([pa, pb], []);
    expect(a.jug[a.planetas[x.id].de].uid).toBe('b'); expect(b.planetas[x.id].de).toBe(0); expect(a.reclamos).toHaveLength(0);
  });
  it('aplica los tratos firmados entre personas', () => {
    const a = nueva('a', 0), b = nueva('b', 1); a.recibe([b.publico()], [{ a: 'a', b: 'b', nivel: 1, propuesta: 2, de: 'b' }]); expect(a.tratosRecibidos()[0].tipo).toBe(2);
    a.recibe([b.publico()], [{ a: 'a', b: 'b', nivel: 4, propuesta: 4, de: 'b' }]); expect(a.alianza()).toHaveLength(2);
  });
});

describe('apodos', () => {
  it('trata como iguales los que solo cambian en mayúsculas, tildes o signos', () => { expect(claveApodo(' Ánima_7 ')).toBe('anima7'); expect(claveApodo('ANIMA 7')).toBe('anima7'); expect(claveApodo('--')).toBe(''); });
});
