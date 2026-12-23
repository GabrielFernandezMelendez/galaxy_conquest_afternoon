import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import type { PeerOptions } from 'peerjs';
import { environment } from '../environments/environment';
import { Almacen } from './aplicacion/puertos/almacen';
import { Cuentas } from './aplicacion/puertos/cuentas';
import { Red } from './aplicacion/puertos/red';
import { Sonido } from './aplicacion/puertos/sonido';
import { AlmacenLocal } from './infraestructura/almacen/almacen-local';
import { CuentasFirebase } from './infraestructura/firebase/cuentas-firebase';
import { RedFirebase } from './infraestructura/firebase/red-firebase';
import { CuentasApagadas } from './infraestructura/red/cuentas-apagadas';
import { RedAmigos } from './infraestructura/red/red-amigos';
import { RedLocal } from './infraestructura/red/red-local';
import { SonidoWeb } from './infraestructura/sonido/sonido-web';

/** En el propio ordenador se puede usar un servidor PeerJS local con `?senal=9000`; en la web se usa el público. */
function presentador(): PeerOptions {
  const puerto = location.hostname === 'localhost' && Number(new URLSearchParams(location.search).get('senal'));
  return puerto ? { host: 'localhost', port: puerto, path: '/', secure: false } : {};
}

/** Aquí se decide qué adaptador usa cada puerto. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: Almacen, useClass: AlmacenLocal },
    { provide: Sonido, useClass: SonidoWeb },
    { provide: Red, useFactory: (a: Almacen) => {
      switch (environment.red) {
        case 'servidor': return new RedFirebase();
        case 'amigos': return new RedAmigos(a, presentador());
        default: return new RedLocal(a, new URLSearchParams(location.search).get('jugador') ?? '');
      }
    }, deps: [Almacen] },
    { provide: Cuentas, useFactory: () => (environment.red === 'servidor' ? new CuentasFirebase() : new CuentasApagadas()) },
  ],
};
