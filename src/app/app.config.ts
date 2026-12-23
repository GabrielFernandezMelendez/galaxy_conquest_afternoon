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
import { SonidoWeb } from './infraestructura/sonido/sonido-web';

/** Aquí se decide qué adaptador usa cada puerto. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: Almacen, useClass: AlmacenLocal },
    { provide: Sonido, useClass: SonidoWeb },
    { provide: Red, useFactory: (a: Almacen) => (environment.online ? new RedFirebase() : new RedLocal(a, new URLSearchParams(location.search).get('jugador') ?? '')), deps: [Almacen] },
    { provide: Cuentas, useFactory: () => (environment.online ? new CuentasFirebase() : new CuentasApagadas()) },
  ],
};
