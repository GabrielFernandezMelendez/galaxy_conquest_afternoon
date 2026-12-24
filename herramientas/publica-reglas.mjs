// Publica firestore.rules con la cuenta de servicio de GitHub Actions. Uso: node herramientas/publica-reglas.mjs
// Va aparte de `firebase deploy` porque esa orden pide además permisos de Service Usage que la cuenta del SDK Admin no trae.
import { readFileSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getSecurityRules } from 'firebase-admin/security-rules';

initializeApp({ credential: applicationDefault(), projectId: process.env.PROYECTO });
const nuevas = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), reglas = getSecurityRules();
const actuales = await reglas.getFirestoreRuleset().catch(() => null);
if (actuales?.source?.[0]?.content === nuevas) console.log('Las reglas ya estaban al día.');
else { await reglas.releaseFirestoreRulesetFromSource(nuevas); console.log('Reglas de Firestore publicadas.'); }
