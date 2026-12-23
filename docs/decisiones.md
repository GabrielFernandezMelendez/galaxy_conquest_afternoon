# Decisiones de diseño

## Acordado
- Juego web incremental y cozy ambientado en el espacio, con naves espaciales y foco en el transporte.
- Sin combate. Se avanza con progreso, conquista por influencia y diplomacia.
- Galaxias de 60 jugadores y 600 planetas.
- Máximo de 3 incursiones a la vez. El alcance depende de la nave.
- Mundo persistente: se guarda la hora de salida y de llegada, no la posición en tiempo real.
- Reset de servidor cada mes o mes y medio, conservando algunas mejoras.
- Mientras sea un prototipo, solo plan gratuito de Firebase (Spark). Sin Cloud Functions.

## Orden de trabajo
1. Aprobar el mockup.
2. Repasar cada funcionalidad crítica.
3. Implementar poco a poco.
4. Tutorial, al final.

## Pendiente de decidir
- Región de Firestore (no se puede cambiar después).
- Cómo validar acciones sin servidor propio. Propuesta: reglas de Firestore con la hora del servidor.
- Duración exacta de la temporada y qué se conserva.
- Equilibrio de costes, producción y tiempos: los números del mockup son provisionales.
