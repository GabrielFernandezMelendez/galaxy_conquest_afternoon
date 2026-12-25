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
| `gc.recursos()` | Un millón de cada recurso, en la era II y sin doctrina elegida, a ritmo rápido |
| `gc.doctrina('forja')` | Era IV con esa doctrina aprendida. También `jardin`, `exodo` y `concordia` |
| `gc.planetas()` | Tres colonias de biomas distintos para visitar y construir |
| `gc.batalla()` | Combate en vivo entre dos robots. Con fuerzas a elegir: `gc.batalla(40, 20)` |
| `gc.guerra()` | Tres combates a la vez, para ver la señal en la galaxia |
| `gc.tutorial()` | Como la primera vez: pregunta por el tutorial guiado |
| `gc.pasos()` | Partida nueva con los primeros pasos |
| `gc.luceros()` | Cincuenta luceros más (en una partida de prueba) |
| `gc.era(3)`, `gc.obras()`, `gc.escuadra()`, `gc.ataque()`, `gc.visita()`, `gc.dia()` | Con la partida de prueba abierta |
| `gc.salir()` | Vuelve a tu partida |
| `gc.ayuda()` | Lista de comandos |

Abren una partida local en `/?probar=...` con su propio guardado. No tocan la partida real ni los universos compartidos, así que no sirven para hacer trampas.
Con el repositorio en local, `npm run probar:recursos`, `probar:planetas`, `probar:batalla`, `probar:doctrina`, `probar:tutorial` y `probar:pasos` hacen lo mismo.

## En línea

https://galaxy-conquest-afternoon.web.app

Proyecto de Firebase `galaxy-conquest-afternoon`, plan gratuito. Firestore está en `eur3` y se puede entrar como invitado, con Google o con correo.

### Publicar

Al fusionar un PR en `base/estructura-inicial`, `.github/workflows/publicar.yml` pasa las pruebas, publica las reglas de Firestore y la web, y comprueba que la versión nueva responde. El resultado se ve en la pestaña **Actions** de GitHub.

Para saber qué hay publicado, mira el número al final de **Ajustes**. Sale de `version` en `package.json` y hay que subirlo en cada PR: `npm version patch --no-git-tag-version`.

Hace falta darle permiso una sola vez:

1. En [Firebase, cuentas de servicio](https://console.firebase.google.com/project/galaxy-conquest-afternoon/settings/serviceaccounts/adminsdk), pulsa **Generar nueva clave privada**. Se descarga un archivo `.json`.
2. En [GitHub, secretos](https://github.com/GabrielFernandezMelendez/galaxy_conquest_afternoon/settings/secrets/actions/new), crea uno con el nombre `FIREBASE_SERVICE_ACCOUNT` y pega dentro el contenido completo del archivo.
3. Borra el archivo del ordenador. Es una llave: no se sube al repositorio ni se manda por chat.

A mano, sin GitHub: `npm run build` y `npx firebase-tools deploy --only firestore,hosting`.

## Arquitectura

| Carpeta | Contenido |
| --- | --- |
| `src/app/dominio` | Reglas del juego en TypeScript puro. Sin Angular, Three.js ni Firebase |
| `src/app/aplicacion` | Casos de uso y puertos |
| `src/app/infraestructura` | Adaptadores: almacén local, red local, Firebase, sonido y render 3D |
| `src/app/pruebas` | Comandos `gc.*` de la consola y panel de pruebas, que solo se descarga en `/?probar=...` |
| `src/app/ui` | Atomic design: átomos, moléculas, organismos, plantillas y páginas. Textos en `ui/idiomas` (español e inglés) |

Las dependencias van siempre hacia el dominio. Las decisiones están en [docs/decisiones.md](docs/decisiones.md).
