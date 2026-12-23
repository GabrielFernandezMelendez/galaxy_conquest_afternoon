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

## Activar el modo online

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
