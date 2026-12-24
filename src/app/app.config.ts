import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { environment } from '../environments/environment';
import { Almacen } from './aplicacion/puertos/almacen';
import { Cuentas } from './aplicacion/puertos/cuentas';
import { Red } from './aplicacion/puertos/red';
import { Sonido } from './aplicacion/puertos/sonido';
import { AlmacenLocal } from './infraestructura/almacen/almacen-local';
import { CuentasFirebase } from './infraestructura/firebase/cuentas-firebase';
import { RedFirebase } from './infraestructura/firebase/red-firebase';
import { CuentasApagadas } from './infraestructura/red/cuentas-apagadas';
import { RedLocal } from './infraestructura/red/red-local';
import { PRUEBA } from './pruebas/consola';
import { SonidoWeb } from './infraestructura/sonido/sonido-web';

/** Con `/?probar=...` se juega en local y con otro guardado: la partida real y los universos compartidos no se tocan. */
const online = environment.online && !PRUEBA;
/** Aquí se decide qué adaptador usa cada puerto. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: Almacen, useFactory: () => new AlmacenLocal(PRUEBA ? 'gc-pruebas.' : 'gc.') },
    { provide: Sonido, useClass: SonidoWeb },
    { provide: Red, useFactory: (a: Almacen) => (online ? new RedFirebase() : new RedLocal(a, new URLSearchParams(location.search).get('jugador') ?? '')), deps: [Almacen] },
    { provide: Cuentas, useFactory: () => (online ? new CuentasFirebase() : new CuentasApagadas()) },
  ],
};
