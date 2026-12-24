# Decisiones de diseño

## Acordado
- Juego web incremental y cozy ambientado en el espacio, con naves espaciales y foco en el transporte.
- Se avanza con progreso, conquista por influencia, diplomacia y combate opcional (24/12/2026; antes, sin combate). Con cada vecino se elige ir en paz o a pelear.
- Dos tamaños: pequeño (12 jugadores, 120 planetas) y grande (60 y 600).
- Máximo de 3 incursiones a la vez. El alcance depende de la nave.
- Mundo persistente: se guarda la hora de salida y de llegada, no la posición en tiempo real.
- Reset de servidor cada mes o mes y medio, conservando algunas mejoras.
- Mientras sea un prototipo, solo plan gratuito de Firebase (Spark). Sin Cloud Functions.

## Interfaz elegida
- Inicio con tu planeta de fondo, logo de la G en órbita, tarjeta de embarque para invitar y lista de «Primeros pasos».
- Cristal azul oscuro translúcido. El sello es la órbita del logo: anillos de progreso, menú y deslizadores llevan el planeta coral.
- Las páginas se cambian con una señal, sin router: solo hace falta leer `/u/CODIGO` al entrar.

## Cómo funciona el online sin servidor
- La galaxia y los vecinos robot salen de una semilla: todos los dispositivos calculan el mismo mapa.
- Cada jugador escribe solo su documento. Si dos reclaman un planeta, gana quien llegó antes.
- Firestore en `eur3` (24/12/2026). No se puede cambiar.
- Probado en la web real con dos jugadores: crear, entrar con código, verse, proponer y aceptar un trato.
- Límite conocido: las reglas frenan lo más evidente, pero sin servidor propio no se puede evitar del todo que alguien haga trampas con sus recursos.

## Gráficos del planeta
- Árboles, rocas, helechos y flores: modelos de Quaternius (CC0, poly.pizza). `herramientas/hornea-modelos.mjs` los aligera de 9 MB a 160 KB.
- Montañas con crestas a varias escalas. El relieve sale de un mapa de normales por píxel y la nieve se posa según altura, pendiente y vaguadas.
- Césped por sectores: solo se dibuja lo que está cerca, y toma el color del suelo.
- Nubes volumétricas en el sombreador, que también dan sombra en el suelo.
- Sombras ajustadas a lo que se ve. En ritmo rápido la luz va doce veces más lenta que el calendario.
- Edificios, naves y vehículos: piezas de Quaternius y Kay Lousberg (CC0) más formas propias. `herramientas/hornea-piezas.mjs` las aligera y guarda un papel por triángulo, así el juego las pinta con su paleta.
- Cada edificio se une en dos mallas (opaca y cristal), y las piezas pequeñas usan versiones con menos detalle.
- En la plataforma del espaciopuerto está la misma nave que vuela por el mapa: cápsula, lanzadera, carguero, crucero y arca, según el nivel.
- Astronautas: modelo propio inspirado en «Astronaut» de Poly by Google (CC BY 3.0, https://poly.pizza/m/dLHpzNdygsg). Sin casco, la cabeza solo tiene silueta y pelo.
- Galaxia: cada planeta es una miniatura con relieve, nieve, bosques, nubes y casas de su dueño (`mundos.js`). Una sola función de altura en el sombreador coloca todo.
- Las naves del mapa usan un reloj propio que corre entre los pasos de medio segundo de la partida.
- Al terminar una obra, el edificio brota con un rebote. Solo se rehace la parcela que cambia.

## Combate
- `dominio/combate.ts` decide la batalla con una función pura: las mismas escuadras y el mismo identificador dan siempre el mismo resultado. Quien ataca guarda la ficha de la batalla en su documento; los demás la repiten y ven lo mismo.
- `render/batalla.js` la representa: el mismo segundo da la misma imagen. Las caídas salen en el orden que marcó el dominio.
- La resuelve el dispositivo de quien ataca al llegar la nave, con la defensa que el otro tenga publicada. Si está desconectado, se resuelve cuando vuelva a entrar.
- El planeta natal no se pierde: como mucho, un 15 % del almacén. Las naves tocadas van 40 minutos al taller. Un planeta queda protegido un día tras cada batalla.
- Los robots solo atacan a quien tiene hangar, desde el segundo día, y nunca se quedan con una colonia.
- Las piezas de combate (640 KB) y la batalla se descargan solo al construir una defensa o al ver una pelea.
- Una batalla ya empezada no se puede parar: está decidida al llegar. Antes sí: quien ataca puede dar media vuelta, y un acuerdo hace que un robot desista.
- `arsenal.js`: modelos base horneados con `hornea-piezas.mjs ... combate`, con motores, cañones, luces y el color del jugador. Las piezas CC BY 3.0 se acreditan en Ajustes.

## Visitas, pactos y alianza general
- `dominio/diplomacia.ts`: la relación entre dos jugadores es una lista de actos. Cada uno escribe solo su mitad en `charlas/{a_b}` y los dos leen el mismo estado.
- Si nadie contesta a una visita en 12 horas de juego, se la acoge.
- Admiten pacto dos de cada cinco planetas, según la semilla; nunca los natales. Romper uno se avisa con un día.
- Con cinco pactos se abre la alianza general: se suma la producción de los dos y cada uno recibe la mitad. Solo una a la vez.

## Colonias
- Se puede aterrizar en ellas. Tienen seis parcelas y sus edificios rinden la mitad que en casa, para que crecer a lo ancho no deje sin sentido el planeta natal.

## Tutorial
- Bienvenida de cinco pantallas, ocho pasos con premio y una mano que señala dónde tocar (`organismos/mano.ts`). No bloquea nada. La guía completa está en el botón «?» y en Ajustes.

## Reglas de la partida
- Construir lleva tiempo: 2, 20, 90, 360 y 1440 minutos de juego según el nivel. Caben dos obras a la vez y el edificio sigue produciendo con su nivel anterior.
- Temporada de 42 días. Se conserva un recuerdo de hasta +20 % de producción.
- Mientras no juegas se produce durante 12 horas como máximo.
- Ritmo «rápido» (30 veces más deprisa) pensado para probar: la temporada dura día y medio.

## Pendiente
- Publicación automática: falta el secreto de GitHub.
- Ajustar costes y tiempos con lo que cuenten los testers.
