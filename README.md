# Galaxy Conquest

Juego web incremental y cozy: cuida tu planeta, manda naves, funda colonias y haz vecinos.

## Ponerlo en marcha

```bash
npm install
npm start        # desarrollo, en http://localhost:4200
npm test
npm run build    # sale en dist/galaxy-conquest/browser
```

Stack: Angular 21, Three.js y Firebase (proyecto `galaxy-conquest-afternoon`).

## Arquitectura

| Carpeta | Contenido |
| --- | --- |
| `src/app/dominio` | Reglas del juego en TypeScript puro. Sin Angular, Three.js ni Firebase |
| `src/app/aplicacion` | Casos de uso y puertos |
| `src/app/infraestructura` | Adaptadores: Firebase y, más adelante, el render 3D |
| `src/app/ui` | Atomic design: átomos, moléculas, organismos, plantillas y páginas |

Las dependencias van siempre hacia el dominio. Las decisiones están en [docs/decisiones.md](docs/decisiones.md).
