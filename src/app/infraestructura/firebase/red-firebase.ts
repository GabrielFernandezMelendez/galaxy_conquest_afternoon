import { claveTrato, EstadoRed, Red } from '../../aplicacion/puertos/red';
import { EDICION, TAMANOS } from '../../dominio/catalogo';
import type { Universo } from '../../dominio/galaxia';
import type { Acto } from '../../dominio/diplomacia';
import { claveApodo, Dialogo, JugadorRed, Relacion, Trato } from '../../dominio/partida';
import { servicios, usuario } from './firebase';

/** universos/{codigo} con las subcolecciones plazas, jugadores, tratos y charlas. Un documento por jugador: pocas lecturas y sin choques al escribir. */
export class RedFirebase extends Red {
  readonly online = true;
  uid(): Promise<string> { return usuario(); }
  async reserva(apodo: string, anterior: string): Promise<boolean> {
    const uid = await usuario(), { fs, db } = await servicios(), nueva = claveApodo(apodo), vieja = claveApodo(anterior), r = fs.doc(db, 'apodos', nueva);
    const mio = await fs.runTransaction(db, async (t) => { const d = await t.get(r); if (d.exists()) return d.data()['uid'] === uid; t.set(r, { uid }); return true; });
    if (mio && vieja && vieja !== nueva) await fs.deleteDoc(fs.doc(db, 'apodos', vieja)).catch(() => undefined); return mio;
  }
  async crea(u: Universo): Promise<void> { const { fs, db } = await servicios(); const { codigo, creado: _, ...datos } = u; await fs.setDoc(fs.doc(db, 'universos', codigo), { ...datos, creado: fs.serverTimestamp() }); }
  async busca(codigo: string): Promise<Universo | null> { await usuario(); const { fs, db } = await servicios(), d = await fs.getDoc(fs.doc(db, 'universos', codigo)); return d.exists() && d.data()['edicion'] === EDICION ? leeUniverso(codigo, d.data({ serverTimestamps: 'estimate' })) : null; }
  async abiertos(): Promise<Universo[]> { await usuario(); const { fs, db } = await servicios(), q = await fs.getDocs(fs.query(fs.collection(db, 'universos'), fs.where('abierto', '==', true), fs.where('edicion', '==', EDICION), fs.limit(20))); return q.docs.map((d) => leeUniverso(d.id, d.data())); }
  async cuantos(codigo: string): Promise<number> { const { fs, db } = await servicios(); return (await fs.getCountFromServer(fs.collection(db, 'universos', codigo, 'plazas'))).data().count; }
  async entra(u: Universo, uid: string): Promise<number> {
    const { fs, db } = await servicios(), col = fs.collection(db, 'universos', u.codigo, 'plazas');
    for (let intento = 0; intento < 5; intento++) {
      const q = await fs.getDocs(col), mia = q.docs.find((d) => d.data()['uid'] === uid); if (mia) return Number(mia.id); const usadas = new Set(q.docs.map((d) => Number(d.id))); let i = 0; while (usadas.has(i)) i++; if (i >= TAMANOS[u.tamano].plazas) return -1;
      // Las reglas solo permiten crear una plaza vacía: si otro se adelanta, falla y se prueba la siguiente
      try { await fs.setDoc(fs.doc(col, String(i)), { uid }); return i; } catch { /* ocupada */ }
    } return -1;
  }
  escucha(codigo: string, cambia: (e: EstadoRed) => void): () => void {
    let fin = false; const bajas: (() => void)[] = [], e: EstadoRed = { jugadores: [], tratos: [], dialogos: [] }, nada = () => { /* sin conexión: Firestore reintenta solo */ };
    void Promise.all([servicios(), usuario()]).then(([{ fs, db }, yo]) => { if (fin) return; const base = fs.doc(db, 'universos', codigo);
      bajas.push(fs.onSnapshot(fs.collection(base, 'jugadores'), (q) => { e.jugadores = q.docs.map((d) => ({ ...(d.data() as Omit<JugadorRed, 'uid'>), uid: d.id })); cambia({ ...e }); }, nada));
      bajas.push(fs.onSnapshot(fs.query(fs.collection(base, 'tratos'), fs.where('partes', 'array-contains', yo)), (q) => { e.tratos = q.docs.map((d) => d.data() as Trato); cambia({ ...e }); }, nada));
      bajas.push(fs.onSnapshot(fs.query(fs.collection(base, 'charlas'), fs.where('partes', 'array-contains', yo)), (q) => { e.dialogos = q.docs.map((d) => d.data() as Dialogo); cambia({ ...e }); }, nada)); }, nada);
    return () => { fin = true; bajas.forEach((f) => f()); };
  }
  async publica(codigo: string, j: JugadorRed): Promise<void> { const { fs, db } = await servicios(), { uid, ...datos } = j; await fs.setDoc(fs.doc(db, 'universos', codigo, 'jugadores', uid), { ...datos, visto: fs.serverTimestamp() }); }
  async propone(codigo: string, de: string, a: string, tipo: Relacion): Promise<void> { const { fs, db } = await servicios(), r = fs.doc(db, 'universos', codigo, 'tratos', claveTrato(de, a)), [x, y] = [de, a].sort(); await fs.runTransaction(db, async (t) => { const d = await t.get(r); if (d.exists()) t.update(r, { propuesta: tipo, de }); else t.set(r, { a: x, b: y, partes: [x, y], nivel: 1, propuesta: tipo, de }); }); }
  async contesta(codigo: string, yo: string, otro: string, si: boolean): Promise<void> { const { fs, db } = await servicios(), r = fs.doc(db, 'universos', codigo, 'tratos', claveTrato(yo, otro)); await fs.runTransaction(db, async (t) => { const x = (await t.get(r)).data() as Trato | undefined; if (!x || x.de === yo) return; t.update(r, si ? { nivel: x.propuesta } : { propuesta: x.nivel }); }); }
  // Con `merge` solo viaja mi mitad: las reglas no dejan tocar la del otro
  async habla(codigo: string, yo: string, otro: string, actos: Acto[]): Promise<void> { const { fs, db } = await servicios(), [a, b] = [yo, otro].sort(); await fs.setDoc(fs.doc(db, 'universos', codigo, 'charlas', claveTrato(yo, otro)), { a, b, partes: [a, b], [yo === a ? 'da' : 'db']: actos }, { merge: true }); }
}
function leeUniverso(codigo: string, d: Record<string, unknown>): Universo { const c = d['creado'] as { toMillis(): number } | null; return { ...(d as unknown as Universo), codigo, creado: c?.toMillis() ?? Date.now() }; }
