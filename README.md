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

## Probar sin esperar

Abren el juego en `http://localhost:4310`, sin internet y con un panel de pruebas. No tocan la partida publicada, y nada de esto llega a la web.

| Comando | Qué abre |
| --- | --- |
| `npm run probar:recursos` | Planeta natal con un millón de cada recurso y todo aprendido, a ritmo rápido |
| `npm run probar:planetas` | Lo mismo, con tres colonias de biomas distintos para visitar y construir |
| `npm run probar:batalla` | Una batalla en órbita entre dos robots |
| `npm run probar:tutorial` | Partida nueva con el tutorial desde el principio |

Recargar la página empieza la prueba de nuevo.

## En línea

https://galaxy-conquest-afternoon.web.app

Proyecto de Firebase `galaxy-conquest-afternoon`, plan gratuito. Firestore está en `eur3` y se puede entrar como invitado, con Google o con correo.

- **Reglas y base de datos:** `npx firebase-tools deploy --only firestore`
- **Web a mano:** `npm run build` y `npx firebase-tools deploy --only hosting`
- **Web automática al fusionar:** la hace `.github/workflows/publicar.yml` cuando existe el secreto `FIREBASE_SERVICE_ACCOUNT` en el repositorio.

## Arquitectura

| Carpeta | Contenido |
| --- | --- |
| `src/app/dominio` | Reglas del juego en TypeScript puro. Sin Angular, Three.js ni Firebase |
| `src/app/aplicacion` | Casos de uso y puertos |
| `src/app/infraestructura` | Adaptadores: almacén local, red local, Firebase, sonido y render 3D |
| `src/app/pruebas` | Panel de `probar:*`. En la web publicada se sustituye por uno vacío |
| `src/app/ui` | Atomic design: átomos, moléculas, organismos, plantillas y páginas. Textos en `ui/idiomas` (español e inglés) |

Las dependencias van siempre hacia el dominio. Las decisiones están en [docs/decisiones.md](docs/decisiones.md).
