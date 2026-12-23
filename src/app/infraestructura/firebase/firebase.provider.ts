import { InjectionToken } from '@angular/core';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { environment } from '../../../environments/environment';

/** Instancia única de Firebase. Solo la inyectan los adaptadores de infraestructura. */
export const FIREBASE_APP = new InjectionToken<FirebaseApp>('FIREBASE_APP', {
  providedIn: 'root',
  factory: () => (getApps().length ? getApp() : initializeApp(environment.firebase)),
});
