# Galaxy Conquest

Juego web incremental y cozy: cuida tu planeta, manda naves, funda colonias y haz vecinos.

## Ponerlo en marcha

```bash
npm install
npm run start:testers   # sin internet: universos en este navegador, vecinos robot y cuentas apagadas
npm start               # con Firebase (necesita Firestore y Auth activados)
npm test
npm run build:testers   # sale en dist/testers/browser
npm run build           # sale en dist/galaxy-conquest/browser
```

Para probar dos jugadores en un mismo ordenador, abre la versión de testers en dos pestañas con `?jugador=ana` y `?jugador=leo`, crea un universo en una y usa su código en la otra.

## Jugar con amigos

Web: https://gabrielfernandezmelendez.github.io/galaxy_conquest_afternoon/

Los navegadores se conectan entre sí con WebRTC (PeerJS), sin base de datos ni cuentas. Se publica sola en GitHub Pages al fusionar.
La primera vez hay que activar **Settings → Pages → Source: GitHub Actions**.

- Para entrar en un universo por primera vez, alguien que ya esté dentro tiene que tener el juego abierto.
- Después cada uno juega cuando quiera. Los cambios se comparten cuando coincidís.
- La partida vive en el navegador de cada jugador: si borra los datos, la pierde.

En local: `npx peerjs --port 9000 --path /`, `npx ng serve --configuration amigos` y añade `?senal=9000`.

## Activar el modo online con Firebase

1. En la consola de Firebase, crear la base de Firestore (la región no se puede cambiar después).
2. En Authentication, activar Anónimo, Google y Correo.
3. `npx firebase-tools deploy --only firestore,hosting`

Las reglas de `firestore.rules` y los adaptadores de Firebase están escritos, pero **sin probar contra un Firestore real**. Hay que hacerlo antes de invitar a nadie al modo online.

Stack: Angular 21, Three.js y Firebase (proyecto `galaxy-conquest-afternoon`).

## Arquitectura

| Carpeta | Contenido |
| --- | --- |
| `src/app/dominio` | Reglas del juego en TypeScript puro. Sin Angular, Three.js ni Firebase |
| `src/app/aplicacion` | Casos de uso y puertos |
| `src/app/infraestructura` | Adaptadores: almacén local, red local, Firebase, sonido y render 3D |
| `src/app/ui` | Atomic design: átomos, moléculas, organismos, plantillas y páginas. Textos en `ui/idiomas` (español e inglés) |

Las dependencias van siempre hacia el dominio. Las decisiones están en [docs/decisiones.md](docs/decisiones.md).
