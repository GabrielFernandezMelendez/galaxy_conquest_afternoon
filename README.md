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

En la web publicada, abre la consola del navegador (F12) y escribe un comando:

| Comando | Qué hace |
| --- | --- |
| `gc.recursos()` | Un millón de cada recurso y todo aprendido, a ritmo rápido |
| `gc.planetas()` | Tres colonias de biomas distintos para visitar y construir |
| `gc.batalla()` | Batalla entre dos robots. Con fuerzas a elegir: `gc.batalla(40, 20)` |
| `gc.tutorial()` | Partida nueva con el tutorial |
| `gc.obras()`, `gc.escuadra()`, `gc.ataque()`, `gc.visita()`, `gc.dia()` | Con la partida de prueba abierta |
| `gc.salir()` | Vuelve a tu partida |
| `gc.ayuda()` | Lista de comandos |

Abren una partida local en `/?probar=...` con su propio guardado. No tocan la partida real ni los universos compartidos, así que no sirven para hacer trampas.
Con el repositorio en local, `npm run probar:recursos`, `probar:planetas`, `probar:batalla` y `probar:tutorial` hacen lo mismo.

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
| `src/app/pruebas` | Comandos `gc.*` de la consola y panel de pruebas, que solo se descarga en `/?probar=...` |
| `src/app/ui` | Atomic design: átomos, moléculas, organismos, plantillas y páginas. Textos en `ui/idiomas` (español e inglés) |

Las dependencias van siempre hacia el dominio. Las decisiones están en [docs/decisiones.md](docs/decisiones.md).
