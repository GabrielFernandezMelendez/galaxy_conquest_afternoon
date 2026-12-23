import { environment } from '../../../environments/environment';

/** El SDK pesa: se descarga aparte y una sola vez. */
let promesa: Promise<Servicios> | null = null;
const abre = async () => {
  const [app, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const a = app.initializeApp(environment.firebase), db = fs.initializeFirestore(a, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }), ignoreUndefinedProperties: true }), au = auth.getAuth(a);
  await au.authStateReady(); return { auth, fs, au, db };
};
export type Servicios = Awaited<ReturnType<typeof abre>>;
export const servicios = (): Promise<Servicios> => (promesa ??= abre().catch((e: unknown) => { promesa = null; throw e; }));
/** Usuario actual; si no hay, entra como invitado. */
export async function usuario(): Promise<string> { const { au, auth } = await servicios(); return (au.currentUser ?? (await auth.signInAnonymously(au)).user).uid; }
