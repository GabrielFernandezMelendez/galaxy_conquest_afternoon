# Decisiones de diseño

## Acordado
- Juego web incremental y cozy ambientado en el espacio, con naves espaciales y foco en el transporte.
- Sin combate. Se avanza con progreso, conquista por influencia y diplomacia.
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

## Combate (propuesta en `feat/combate-propuesta`)
- `arsenal.js`: naves y defensas. Modelos base horneados con `hornea-piezas.mjs ... combate`; encima llevan motores, cañones, luces y el color del jugador. El casco tiene planchas dibujadas en el sombreador.
- `batalla.js`: la pelea es una función del tiempo. El mismo segundo da la misma imagen, así se puede repetir y se ve igual en los dos dispositivos.
- Créditos obligatorios (CC BY 3.0, poly.pizza): mastjie (8G2xUSbSQT), Aaron Clifford (9teac58P9uv), akushal_hin (ud8Y8uanwm), Danni Bittman (diV_lzJhYgF), Jacques Fourie (d0P6-jqeIzK) y Zsky (RqnAj5N9fL, UzYErR2YTd). La torre láser es de Quaternius (CC0). Hay que mostrarlos en Ajustes antes de publicar.

## Reglas de la partida
- Construir lleva tiempo: 2, 20, 90, 360 y 1440 minutos de juego según el nivel. Caben dos obras a la vez y el edificio sigue produciendo con su nivel anterior.
- Temporada de 42 días. Se conserva un recuerdo de hasta +20 % de producción.
- Mientras no juegas se produce durante 12 horas como máximo.
- Ritmo «rápido» (30 veces más deprisa) pensado para probar: la temporada dura día y medio.

## Pendiente
- Publicación automática: falta el secreto de GitHub.
- Ajustar costes y tiempos con lo que cuenten los testers.
