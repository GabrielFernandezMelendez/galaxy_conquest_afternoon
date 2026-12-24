import type { User } from 'firebase/auth';
import { Copia, Cuentas } from '../../aplicacion/puertos/cuentas';
import { servicios, usuario } from './firebase';

const nombre = (u: User | null): string | null => (u && !u.isAnonymous ? (u.email ?? u.displayName ?? 'Google') : null);
const codigoError = (e: unknown): string => (e as { code?: string }).code ?? '';
/** Al registrarse, el invitado conserva su identidad y por tanto su partida. */
export class CuentasFirebase extends Cuentas {
  readonly disponible = true;
  async actual(): Promise<string | null> { return nombre((await servicios()).au.currentUser); }
  async google(): Promise<string> {
    await usuario(); const { au, auth } = await servicios(), prov = new auth.GoogleAuthProvider(); let u = au.currentUser;
    try { u = (await auth.linkWithPopup(u as User, prov)).user; } catch (e) { const cred = auth.GoogleAuthProvider.credentialFromError(e as Parameters<typeof auth.GoogleAuthProvider.credentialFromError>[0]); if (codigoError(e) !== 'auth/credential-already-in-use' || !cred) throw e; u = (await auth.signInWithCredential(au, cred)).user; } return nombre(u) ?? '';
  }
  async registra(correo: string, clave: string): Promise<string> { await usuario(); const { au, auth } = await servicios(); return nombre((await auth.linkWithCredential(au.currentUser as User, auth.EmailAuthProvider.credential(correo, clave))).user) ?? ''; }
  async entra(correo: string, clave: string): Promise<string> { const { au, auth } = await servicios(); return nombre((await auth.signInWithEmailAndPassword(au, correo, clave)).user) ?? ''; }
  async recupera(correo: string): Promise<void> { const { au, auth } = await servicios(); au.languageCode = document.documentElement.lang || 'es'; await auth.sendPasswordResetEmail(au, correo); }
  async sale(): Promise<void> { const { au, auth } = await servicios(); await auth.signOut(au); }
  async sube(c: Copia): Promise<void> { const { au, fs, db } = await servicios(); if (nombre(au.currentUser)) await fs.setDoc(fs.doc(db, 'guardados', (au.currentUser as User).uid, 'universos', c.codigo), { datos: c.datos, real: c.real }); }
  async baja(): Promise<Copia[]> { const { au, fs, db } = await servicios(); if (!nombre(au.currentUser)) return []; const q = await fs.getDocs(fs.collection(db, 'guardados', (au.currentUser as User).uid, 'universos')); return q.docs.map((d) => ({ codigo: d.id, datos: String(d.data()['datos']), real: Number(d.data()['real']) })); }
}
