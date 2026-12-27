# Decisiones de diseño

## Acordado
- Juego web incremental y cozy ambientado en el espacio, con naves espaciales y foco en el transporte.
- Se avanza con progreso, conquista por influencia, diplomacia y combate opcional (24/12/2026; antes, sin combate). Con cada vecino se elige ir en paz o a pelear.
- Dos tamaños: pequeño (12 jugadores, 120 planetas) y grande (60 y 600).
- Máximo de 3 incursiones a la vez (4 con el Éxodo). El alcance depende de la nave.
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
- Quien crea el universo elige cuántos vecinos robot hay (`robots`, de 0 a todas las plazas menos la suya). Van repartidos por la lista de cercanía: con pocos, siempre hay uno cerca. Los amigos entran en los sitios vacíos y solo cuando no quedan sustituyen a un robot, así que con 3 robots elegidos sigue habiendo 3 cuando entra alguien (`plazasRobot` y `plazaLibre`, en `dominio/galaxia.ts`).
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

## Fluidez
La meta es ir a 60 imágenes por segundo sin tocar el aspecto. Antes de añadir algo a la escena, mirar qué cuesta por píxel y por vértice.
- **Nubes** (`nubes.js`): se calculan en un lienzo aparte, a 0,62 de la resolución, y se posan con la profundidad de verdad. La forma general se prepara en un cubo una vez por segundo y se mezcla entre un segundo y el siguiente.
- **Suelo** (`planeta.js`): el ruido va en una textura 3D que también lleva la pendiente. Las vetas y el grano fino solo se calculan donde hay roca o nieve. El terreno va en 20 trozos y se pinta después de lo que lo tapa.
- **Vegetación** (`vegetacion.js`): cada modelo ordena sus copias en tres grupos: las que se ven, las que solo dan sombra y las que no hacen falta. La hierba de pocos píxeles usa briznas de un triángulo.
- **Sombras**: se rehacen como mucho once veces por segundo al moverse. Hacerlo en cada fotograma daba tirones.
- **Galaxia** (`mundos.js`): los planetas van por barrios de diez y los que no entran en pantalla no se dibujan. Las nebulosas se pintan una sola vez. El mapa político solo se repinta si cambia un dueño, un color, una alianza o el alcance.
- **Cristal de los paneles** (`cristal.js`, `ui/vidrios.ts`): lo pinta la escena con un único desenfoque pequeño. No usar `backdrop-filter`: el navegador lo recalcula panel a panel en cada fotograma. Los elementos que quedan detrás de un panel abierto se ocultan.
- **Dispositivos justos** (`ui/fluidez.ts`): si no se llega a 50, baja un poco la resolución; si no ayuda, la devuelve a su sitio. Quitar sombras y nubes es el último recurso.
- **Inercia**: al soltar, la vista sigue con la velocidad del dedo y se frena. Tocar la para. Con «reducir movimiento» no hay inercia.

### Paneles unos encima de otros
- Los paneles son translúcidos y el desenfoque lo pinta la escena 3D, que no ve los textos de la interfaz: si dos paneles se cruzan, uno se lee a través del otro. `ui/vidrios.ts` oculta lo que queda debajo según tres niveles: hojas y fichas, lo que se abre sobre una hoja y lo que va encima de todo. Al añadir un panel hay que ponerlo en su nivel.
- La charla estaba en el mismo nivel que Vecinos (27/12/2026). Ahora está por encima, con fondo casi opaco y, en el móvil, a toda la altura cuando se abre sobre una hoja.

## Combate
- `dominio/combate.ts` decide la batalla con una función pura: las mismas escuadras y el mismo identificador dan siempre el mismo resultado. Quien ataca guarda la ficha de la batalla en su documento; los demás la repiten y ven lo mismo.
- El combate es en directo (24/12/2026). Empieza al llegar la escuadra y dura de 40 segundos a 4 minutos reales, según las fuerzas y lo igualadas que estén; la media ronda los dos minutos. Colonia, botín y bajas se reparten al terminar.
- Un bando se retira al perder el 70 % de sus fuerzas y sus naves tocadas van al taller. Con un 25 % de probabilidad no llega a tiempo: cae entero y pierde esas naves. Vale para quien ataca y para quien defiende.
- La publica quien ataca. Si no está conectado, la publica quien defiende a los 5 segundos; y si tampoco está, cualquiera la calcula con lo que los dos tienen publicado. Todos llegan al mismo resultado. Si hay dos versiones, vale la de quien ataca.
- `render/asedio.js` la dibuja alrededor del planeta: cada nave es una función del tiempo, así que quien llega a mitad ve lo que toca. La cámara de cine usa la misma escena con un montaje decidido al empezar.
- `render/batalla.js` es la repetición corta de una batalla terminada. Comparte los efectos con el directo en `render/efectos.js`.
- `render/escaramuza.js` pone la señal en la galaxia. Es decorado: no son las naves de verdad.
- Cualquiera puede ver de cerca cualquier planeta. Cada jugador publica lo que tiene construido en dos letras por parcela (`dominio/ciudad.ts`); la ciudad de un robot sale de la semilla y del día, con las mismas torres que cuentan en la batalla.
- El planeta natal no se pierde: como mucho, un 15 % del almacén. El taller tarda 40 minutos. Un planeta queda protegido un día tras cada batalla.
- Los robots solo atacan a quien tiene hangar, desde el segundo día, y nunca se quedan con una colonia.
- Las piezas de combate (640 KB) y la batalla se descargan solo al construir una defensa o al ver una pelea.
- Una batalla ya empezada no se puede parar: está decidida al llegar. Antes sí: quien ataca puede dar media vuelta, y un acuerdo hace que un robot desista.
- `arsenal.js`: modelos base horneados con `hornea-piezas.mjs ... combate`, con motores, cañones, luces y el color del jugador. Las piezas CC BY 3.0 se acreditan en Ajustes.

## Eras y doctrinas
- Cuatro eras (24/12/2026). No se compran: se pasa de era al aprender y producir lo que pide, todo a la vez. El tronco común es para todos y las mejoras de doctrina cuestan lo mismo en las cuatro.
- En la era II se elige doctrina, y cada una cierra su contraria: Forja con Concordia y Jardín con Éxodo. Se puede cambiar una vez antes de la era III y se recupera el saber gastado.
- Las mejoras de las eras II y III van en parejas y solo cabe una. Se puede sumar una segunda doctrina, solo con sus mejoras de la era II y sin su ventaja ni su inconveniente.
- Cada mejora tiene una chispa: un reto que la abarata un 40 %. Cumplirlo vale para siempre.
- Las cifras están en `dominio/doctrinas.ts` (`EFECTO`, `PIDE_ERA`, `DOCTRINAS`, `CHISPAS`). Se ajustaron simulando temporadas enteras contra robots, con un jugador automático que entra cinco veces al día: Forja acaba con entre el 28 y el 55 % del mapa, Jardín entre el 28 y el 36, Éxodo entre el 34 y el 38 y Concordia entre el 33 y el 38. La era III llega entre los días 10 y 15 y la IV, entre el 22 y el 34. Falta contrastarlo con personas.
- Cada colonia ganada peleando deja una guarnición de 3 plazas de hangar. Sin ese freno, la Forja se quedaba con más de la mitad del mapa.
- Lo que una doctrina cambia en una batalla viaja en su ficha (`temple`): todos los dispositivos llegan al mismo resultado.
- Las partidas empezadas antes conservan lo aprendido. Su era sale de lo que ya sabían y, al elegir doctrina, se devuelve el saber de lo que no encaja.
- La era II pedía 40 de cosecha y 25 de cristal por minuto (27/12/2026). En la era I solo queda un saber por estudiar, así que quien entraba dos o tres veces al día se quedaba sin nada que aprender hasta el día 4 o el 7, con el saber acumulándose. Ahora pide los cuatro saberes de la era I, 15 de cosecha y 10 de cristal: en la simulación se llega entre el primer día y el segundo.
- Cada era pide un 7 % menos por cada día que pasa, hasta la cuarta parte (`ALIVIO`): la II desde el día 2, la III desde el 8 y la IV desde el 17. Antes, quien entraba dos veces al día llegaba a la era III el día 27 o más tarde y nunca a la IV; ahora, hacia los días 16 y 26. A quien entra cinco veces apenas le cambia, porque llega antes de que empiece a bajar.
- Con eso, el reparto del mapa queda así, entrando cinco veces al día o dos: Forja 42 y 40 %, Jardín 40 y 35, Éxodo 41 y 35, Concordia 39 y 34. Concordia perdía cuatro puntos al expandirse antes los robots; por eso cada colonia convencida le encarece menos las siguientes (1,42 en lugar de 1,6).
- La pantalla de Saber es un camino de cuatro eras, igual en móvil y en escritorio (27/12/2026). Sustituye a la constelación y a la lista de pastillas, que obligaban a tocar cada nombre para saber qué hacía. Arriba va lo que falta para la era siguiente; cada mejora enseña su ilustración, su efecto, su precio, su chispa y, si se puede, el botón de estudiar.
- Las treinta ilustraciones (`public/saberes`, 125 KB) están hechas con los modelos 3D del propio juego. Se descargan al verlas.

## Visitas, pactos y alianza general
- `dominio/diplomacia.ts`: la relación entre dos jugadores es una lista de actos. Cada uno escribe solo su mitad en `charlas/{a_b}` y los dos leen el mismo estado.
- Si nadie contesta a una visita en 12 horas de juego, se la acoge.
- Admiten pacto dos de cada cinco planetas, según la semilla; nunca los natales. Romper uno se avisa con un día.
- Con cinco pactos se abre la alianza general: se suma la producción de los dos y cada uno recibe la mitad. Solo una a la vez, salvo con la Federación de la Concordia, que permite dos.

## Rutas y mercado
- Todo está en `dominio/rutas.ts`. El mercado cambia recursos, pero no los crea: un robot nunca paga más de lo justo (`VALE`, sacado de lo que rinde una colonia de cada oficio). Cada día una mercancía se busca poco (80 %), otra normal (90 %) y otra mucho (100 %).
- Una ruta es una nave que va y viene sola entre un planeta mío y el de un vecino con el que comercio. No gasta incursiones, pero la nave queda ocupada. Caben tantas como el nivel del espaciopuerto, hasta tres. La bodega cuenta a la ida y a la vuelta.
- Cada viaje se lleva como mucho la mitad del almacén y, si no llega a media bodega, espera. Así no deja a nadie sin recursos para construir.
- Los cambios entre vecinos van por la charla, con el acto `cambio`. Quien ofrece aparta lo suyo al ofrecerlo y quien acepta paga al aceptar: cada uno solo toca su almacén, así que funciona sin servidor. Sin respuesta en 12 horas de juego, lo ofrecido vuelve. Si la aceptación llega tarde, vale igual.
- Un cambio no se aleja más de un 20 % de lo justo. Evita que una segunda cuenta regale sus recursos a la primera. Una oferta de fuera que no lo cumple se ignora.
- La influencia no se vende. Las eras piden producción por minuto, así que comprar no adelanta de era.
- Las rutas no se publican: cada jugador ve las suyas.
- Consola: `gc.rutas()` y `gc.cambio()`.

## Expediciones
- Todo está en `dominio/expediciones.ts`. Dos habitantes salen del mapa en una nave que no sea la cápsula. Solo hay una expedición a la vez, no gasta incursión, y la nave y los dos siempre vuelven.
- Tres destinos: Anillo de Escarcha (2 h de juego), Mar del Murmullo (8 h) y Estación Dormida (20 h). Lo que traen equivale a 12, 40 y 80 minutos de lo que produces, menos del 11 % de lo que se gana mientras están fuera. Se fija al salir.
- A mitad de camino pasa algo y se elige: arriesgarse (sale bien 6 de cada 10 veces, y una más por cada habitante apto; ×1,4 si sale bien y ×0,5 si no) o ir a lo seguro. Sin respuesta antes de volver, van a lo seguro: nadie pierde por no estar.
- El dado y el hallazgo se echan al salir. Recargar la página no cambia el resultado.
- Los nueve hallazgos son recuerdos para la vitrina. No dan ventaja y se conservan entre temporadas. Con los tres de un sitio, en su lugar vienen 3 luceros.
- Quien está de viaje no pide encargos ni se le ve por el planeta.
- Mientras se mira una expedición a pantalla completa, la escena 3D no se dibuja.
- Consola: `gc.expedicion()`.

## Novedades
- La lista está en `ui/novedades/parches.ts`, de lo más nuevo a lo más antiguo, y sus textos en los idiomas (`nv.*`). Se abre desde el inicio y desde Ajustes.
- Cada PR que sube la versión añade su novedad. Si falta, falla una prueba.
- Las estampas son la misma pieza que los destinos de las expediciones (`moleculas/estampa.ts`). Las imágenes son fotos del propio juego, en `public/novedades`.
- El perfil guarda la última novedad vista. Si hay alguna sin ver, sale un punto en el inicio y en Ajustes. A quien llega por primera vez no se le avisa de nada.

## Colonias
- Se puede aterrizar en ellas. Tienen seis parcelas y sus edificios rinden la mitad que en casa, para que crecer a lo ancho no deje sin sentido el planeta natal.

## Tutorial guiado
- Va aparte de las partidas: ocho capítulos (planeta, construir, viajar, saber, vecinos, combate, cada día y temporada) con Cosmo de guía y unos 8 minutos en total (`ui/guia/capitulos.ts` es el guion y `ui/guia/guia.ts`, el motor).
- Se juega en una partida de prácticas (`Juego.ensaya`): no se guarda, no usa la red y sus luceros son prestados. Al salir se vuelve a la partida que había. Siempre es la misma galaxia (semilla 3424), con un planeta helado libre al lado y un vecino que admite pactos a dos saltos.
- Cada capítulo coloca la partida en su punto de partida (`Partida.monta`), así que se pueden hacer sueltos o repetir. En la práctica nada tarda más de unos segundos (`Partida.apura`) y los robots no actúan por su cuenta.
- Se ilumina lo que hay que tocar y el resto de la pantalla no responde. Si lo señalado no aparece en seis segundos, la pantalla se libera y sale «Saltar este paso».
- La primera vez que se abre el juego se pregunta si se quiere hacer, con la duración. Luego está en Ajustes y en la guía. Lo saltado no cuenta como visto; al completar los ocho se ganan 20 luceros, una sola vez.
- La duración sale de leer con calma (200 palabras por minuto), 2,5 segundos por toque y las esperas. Si cambia el guion, hay que actualizar `dura`.

## Primeros pasos
- Lista de ocho metas con premio y una mano que señala dónde tocar, en cada universo nuevo. No bloquea nada y se puede ocultar. Al acabar llegan los encargos y 10 luceros.
- El premio de cada paso, con lo que sobra, paga el siguiente. Antes el segundo pedía 155 y 217 cuando quedaban 110 y 110: una hora de espera en el ritmo tranquilo. Lo comprueba `dominio/primeros-pasos.spec.ts` con 60 galaxias.
- Al construir en la primera colonia se regala una lanzadera. En los universos pequeños, la cápsula solo llegaba a un vecino en el 12 % de las partidas.
- Cuando no alcanza para algo, la ficha dice qué falta y cuándo se tendrá.

## Luceros
- Moneda para terminar una obra al momento. Se llaman así para no confundirlos con el cristal, que ya es un recurso.
- Solo aceleran obras. No sirven para viajes, estudios ni combates: si algún día se venden, pagar no debe ganar partidas.
- Precio: un lucero por cada 10 minutos que falten en el ritmo tranquilo, o por cada hora de juego en el rápido (`dominio/luceros.ts`).
- Se ganan con los tres encargos del día (5), los primeros pasos de un universo (10) y el tutorial (20, una vez).
- El monedero es de quien juega, no de la partida: vale en todos los universos y viaja con la cuenta.
- **Antes de venderlos o darlos por ver anuncios hace falta un servidor.** Hoy el saldo se guarda en el dispositivo y se podría cambiar a mano.

## Encargos
- Cada día de temporada, tres de los cinco habitantes con nombre (Tila, Mei, Cosmo, Odo y Pía) piden algo. Salen de la semilla, la plaza, el día y lo que se puede hacer hoy: nunca se pide algo imposible (`dominio/encargos.ts`).
- Se puede cambiar uno al día. Lo que quede cumplido sin recoger se cobra solo al cambiar de día.
- Los premios equivalen a 45 minutos de producción, con un mínimo. En la simulación, cumplir los tres cada día cambia el mapa final entre 0 y 1 puntos.
- Con los tres recogidos se gana un adorno. Hay doce, no dan ventaja, se colocan donde se quiera y se conservan entre temporadas (van en el perfil y en cada partida). Los amigos los ven al visitarte.
- Si en un planeta nuevo el sitio elegido cae en agua o en una parcela, el adorno se dibuja en el hueco seco más cercano.
- Los encargos aparecen al acabar u ocultar los primeros pasos.

## Horas de descanso
- Ocho horas reales al día en las que nadie puede pelear contigo, tampoco los robots. De serie, de 23:00 a 07:00; la hora se elige en Ajustes. En el ritmo rápido también son ocho horas reales (`dominio/descanso.ts`).
- Quien ataca a alguien que descansa puede salir igual: su escuadra llega, espera en órbita y se pelea cuando acaba el descanso. El panel de ataque lo avisa antes de salir y se le puede dar la vuelta.
- Quien descansa tampoco puede salir a pelear. Puede acabar antes por un día, pero quien ya esperaba en órbita mantiene su hora: así nadie se encuentra un combate por sorpresa.
- Un cambio de hora vale desde la próxima medianoche. Así no se puede mover el descanso para esquivar un ataque que ya viene.
- Se comparte el minuto del día en UTC y no la hora local, para que todos los dispositivos calculen el mismo momento. Si cambia la hora oficial, se corrige al abrir la partida.
- Los robots no descansan. `gc.siesta()` los pone a descansar en una partida de prueba.

## Diario
- Al volver tras más de tres minutos fuera se abre «Mientras no estabas»: lo producido, lo urgente en rojo y hasta siete noticias propias, de la última a la primera (`ui/organismos/diario.ts`).
- Desde ahí se puede acoger a una visita, hablar con quien ataca, ver las defensas o ver la repetición de una batalla. Lo que ya no se puede contestar sale sin botones.
- Las noticias guardan el identificador de su batalla o su visita, y se guardan las cuarenta últimas en vez de doce.

## Quien llega tarde
- El enlace y el QR llevan la plaza de quien invita (`?de=3`). Quien entra con ellos nace en la plaza libre más cercana: primero las vacías y después las de los robots (`dominio/llegada.ts`). Con el código escrito a mano, la plaza se da como siempre.
- Recibe un carguero con recursos a los 12 minutos de juego, y a cada uno le tocan 5 luceros, hasta cinco amigos por temporada. El regalo no sale del almacén de quien invita: así invitar no cuesta nada.
- Desde el día 4 se empieza con la era I aprendida, los primeros edificios a nivel 2 (3 desde el día 12) y tres primeros pasos dados.
- En la simulación, quien entra el día 20 acaba con el 27 % del mapa si va por Forja y con el 38 % si va por Éxodo. Se descartó triplicarle la producción una semana: solo sumaba uno o dos puntos.
- Consola: `gc.llegada()`.

## El Faro y la última noche
- Desde el día 21 toda la galaxia levanta un Faro de cinco pisos (`dominio/faro.ts`). Da un sitio donde gastar y un motivo para entrar cada día en la segunda mitad, que se quedaba sin nada nuevo.
- Se mide en jornadas: doce horas de la producción propia de un recurso. Vale lo mismo la de un imperio que la de quien acaba de llegar. Un envío al día, de una a cuatro jornadas.
- Cada piso pide siete jornadas por jugador. La cuenta es de los jugadores que había al empezar ese piso, así que quien llega tarde no encarece lo hecho.
- Al acabar un piso, quien más ha puesto suma un 1 % del mapa y le da su color. Los aliados suman juntos y el punto es de quien más puso de los dos. Como las alianzas son las de ahora, si se rompen un piso puede cambiar de dueño.
- Los robots mandan de una a cuatro jornadas al día, por rachas de cuatro días, según la semilla. Solo con ellos se enciende en nueve de cada diez partidas, hacia el día 40.
- En la simulación, quien manda cuatro jornadas todos los días gana 2 o 3 de los cinco pisos; con tres al día, uno de cada dos partidas. Antes los robots iban todos al mismo paso y quien lo daba todo se llevaba siempre los cinco.
- Con un empate, el piso es de quien llegó antes a esas jornadas.
- Si se enciende, quien haya mandado algo se lleva una miniatura para la vitrina y 3 puntos más de recuerdo, con el tope de siempre (20 %).
- Al acabar la temporada se abre «La última noche» con el Faro de esa partida, el podio por equipos y lo que uno se lleva. Desde ahí se empieza otra.
- El Faro de las pantallas es el de verdad: se dibuja una vez con sus pisos y colores sobre un paisaje fijo (`retrataFaro`).
- Cada persona publica sus envíos en un número por día (`faro`), desde cuándo juega (`nace`) y con quién tiene alianza (`socios`).
- Consola: `gc.faro()`, `gc.faro(3)` y `gc.final()`.

## Reliquias
- Desde el día 8 se ven cinco planetas antiguos por cada doce jugadores. Salen de la semilla, están repartidos y nunca son los que un robot va a colonizar ni los dos libres más cercanos a cada planeta natal (`dominio/reliquias.ts`). No se pueden colonizar en toda la temporada.
- Se descifran en seis fases de doce horas. Cada fase cuesta doce horas de la producción propia de saber y de influencia, con un mínimo de 400 y 40: a todos les cuesta el mismo tiempo. Gasta lo que sobraba en la segunda mitad de la temporada.
- El planeta es de quien acaba antes las seis. Cada persona publica cuándo acaban sus fases (`cripta`), así que todos los dispositivos llegan al mismo ganador, aunque no esté conectado. Los demás recuperan la mitad.
- Los aliados suman fases y se la queda quien más haya puesto. Un robot aliado pone una por reliquia.
- La reliquia es de quien tenga su planeta: se convence o se conquista como cualquier colonia. Solo una da su poder a la vez.
- Poderes (`PODER`): una obra más a la vez; viajes a la mitad de tiempo, sin contar expediciones; cuatro horas más de descanso; colonias que nacen con tres edificios; un saber de las eras II o III de otra doctrina. Un remate de la era IV sería demasiado. En la simulación con las reglas definitivas (ocho galaxias por doctrina), ninguna mueve el mapa final más de un punto, salvo el Reloj con Forja, que suma casi tres.
- A cada reliquia va un robot, el más cercano. Tarda entre 1,5 y 2,7 veces lo que una persona, así que quien empieza pronto llega antes.
- Jardín funda a mitad de precio (antes, un 20 % más caro). Se quedaba 3 puntos por detrás de las demás.
- Consola: `gc.reliquias()` y `gc.reliquia('puerta')`.

## Registro de la galaxia
- En la galaxia se ven las tres últimas líneas; al tocarlas se abre entero, con dos días reales y cuatro filtros. Cada línea lleva a su planeta o, si es un combate en marcha, a verlo en directo (`dominio/registro.ts` y `ui/organismos/registro.ts`).
- Salen llegadas, colonias, planetas convencidos o ganados, combates, pactos, alianzas, eras, doctrinas y hallazgos. No salen las obras, los estudios ni los viajes: serían demasiadas líneas y contarían de más a quien quiera atacar.
- Cada persona publica sus 16 últimas gestas en su ficha (`gestas`). Lo demás se deduce de lo que ya se compartía (planetas, batallas y agenda de los robots), así que lo de quien no está conectado también sale. Lo repetido se junta.
- Lo que un robot le hace a una persona lo publica esa persona, porque los robots no tienen ficha.
- Consola: `gc.registro()`.

## Reglas de la partida
- Construir lleva tiempo: 2, 20, 90, 360 y 1440 minutos de juego según el nivel. Caben dos obras a la vez (tres con la Tercera cuadrilla) y el edificio sigue produciendo con su nivel anterior.
- Temporada de 42 días. Se conserva un recuerdo de hasta +20 % de producción.
- Mientras no juegas se produce durante 12 horas como máximo.
- Ritmo «rápido» (30 veces más deprisa) pensado para probar: la temporada dura día y medio.

## Robots
- Cada robot funda entre 3 y 8 colonias por temporada, en un calendario que sale de la semilla: así todos los dispositivos ven lo mismo sin servidor.
- El calendario iba repartido por igual en los 42 días, y la primera colonia de un robot tocaba entre el día 2 y el 15: con tres robots, en el día 2 lo normal era que no hubiera ninguna. Desde el 27/12/2026 van deprisa al principio y luego frenan, como una persona (`PRISA_ROBOT`): en el día 2, nueve de once ya tienen colonia. El total y los planetas de cada uno no cambian, así que vale también para los universos empezados.
- Un robot nunca se queda con un planeta que ya ha fundado una persona, aunque su calendario diga que llegó antes.

## Reinicio general
- `EDICION` (en `dominio/catalogo.ts`) marca la versión de las partidas. Al subirla, cada dispositivo borra sus partidas la próxima vez que abre la web y empieza como el primer día; se conservan el apodo y los ajustes. Los universos y copias en la nube de ediciones anteriores se ignoran, pero no se borran de Firestore.
- Edición 2 (24/12/2026): combates en directo, eras y doctrinas. Todavía no había testers.
- En Ajustes, «Empezar de cero» hace lo mismo en un solo dispositivo.

## Pendiente
- Ajustar costes y tiempos con lo que cuenten los testers.
