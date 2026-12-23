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
- Límite conocido: las reglas frenan lo más evidente, pero sin servidor propio no se puede evitar del todo que alguien haga trampas con sus recursos.

## Jugar con amigos mientras no hay servidor
- Mismo sistema que NEÓN: PeerJS presenta a los navegadores y luego hablan entre ellos. El primero hace de centro; si se va, otro ocupa su puesto.
- Cada dispositivo guarda una copia de la sala con versiones, así que da igual quién coincida con quién.
- Límite conocido: si dos personas invitan a gente nueva a la vez sin estar conectadas entre sí, dos jugadores podrían recibir el mismo planeta. Con Firebase no pasa.
- El puerto `Red` no cambia de forma: Firebase sigue siendo otro adaptador.

## Reglas de la partida
- Temporada de 42 días. Se conserva un recuerdo de hasta +20 % de producción.
- Mientras no juegas se produce durante 12 horas como máximo.
- Ritmo «rápido» (30 veces más deprisa) pensado para probar: la temporada dura día y medio.

## Pendiente
- Región de Firestore.
- Probar las reglas y los adaptadores de Firebase.
- Ajustar costes y tiempos con lo que cuenten los testers.
