# Panda Royale Companion

Proyecto de Jona. App web no oficial, en español de México, para llevar los puntos de Panda Royale con dados físicos. Pensada para celular. Continúa `panda-royale-mesa.html` (mismas reglas y decisiones) con el núcleo de conexión aprendido en Score7.

Para publicarla: `GUIA-LANZAMIENTO.md`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/reglas.js` | Reglas y estado de la partida. Sin pantallas ni red. Todo cambio pasa por `aplicar(partida, accion, quien)` |
| `js/red.js` | Firebase: sesión, salas, presencia, reconexión, historial |
| `js/app.js` | Pantallas, avisos, sonidos, arrastre, pandas simulados |
| `js/gente.js` | Amigos, grupos e invitaciones |
| `js/tablero.js` | Pantalla para tablet: clasificación, movimientos y gráficas |
| `js/config.js` | Claves públicas de Firebase. Lo único que se edita para conectar |
| `css/estilos.css` | Diseño, tema claro y oscuro |
| `sw.js` | Uso sin conexión |
| `database.rules.json` | Reglas de seguridad |
| `img/`, `fuentes/`, `js/vendor/` | Arte optimizado, fuentes y SDK de Firebase 9.23.0 incluidos (sin CDN) |

Sin compilación y con JavaScript puro. Se dejó React de Score7 porque la Mesa ya resolvía este juego sin él.

## Modos

1. **Sala**: cada quien en su celular, con código de 5 letras, enlace o QR. El anfitrión puede agregar personas sin celular y captura por ellas.
2. **Un solo celular**: uno captura por todos, sin internet. Está en Configuración, no en el inicio (lo pidió Jona).
3. **Practicar**: rivales simulados. No se guarda en el historial.

## Tablero para tablet

- Equivale al modo espectador de Score7. Entra con el código o con `?tablero=CODIGO`; recuerda la sala y vuelve solo al recargar.
- Lee la sala **sin hacerse miembro**: Firebase le niega cualquier escritura.
- Muestra clasificación, movimientos en vivo (quién falta, panda, rosas, intercambios, dados que toman), puntos acumulados y tabla por ronda o por color.
- Sus avisos se cierran solos a los 7 s (15 s el del ganador) y solo aparece el más reciente.
- Desde 7 jugadores, gráfica y tablas van una a la vez y rotan cada 15 s; al tocarlas esperan un minuto.
- Los jugadores también lo abren desde Menú → Tablero y gráficas.
- Cada jugador conserva su color de línea toda la partida.

## Cómo funciona una sala

`rooms/{CODIGO}`: `owner`, `createdAt`, `members/{uid}`, `presence/{uid}` y `game: {v, s, at}`.

- `s` es la partida completa como texto JSON. Evita que Firebase borre arreglos vacíos o rechace `undefined`.
- Cada acción es una transacción que corre `aplicar()` y sube `v` en uno. Si dos llegan juntas, la segunda se recalcula sobre la primera.
- Cada acción lleva `m` (ronda, fase y repetición). Si la partida ya avanzó, se descarta.
- Los números se quedan en el celular hasta tocar "Terminé". Menos tráfico y nadie pierde lo capturado al recargar.
- Los avisos entre fases viajan en `game.ev`, así todos ven los mismos aunque su celular haya estado apagado.
- `start`, `round` y `draft` son animaciones a pantalla completa de unos 3 s (`AUTO`): se cierran solas o con un toque, nunca piden confirmar. Después queda la franja con la bolsa (`bolsa()`). En Resultados sale una versión chica. Lo pidió Jona porque la gente quiere tirar sin escoger dado.
- **No depende del anfitrión para avanzar**: el último en terminar abre la fase siguiente.

`users/{uid}/games/{id}`: historial propio; solo su dueño lo lee.

## Cuando falla la señal

- La última acción pendiente se guarda en `L.cola`. Si la app se cierra antes de enviarla, sale al regresar a la sala. `m` impide que se aplique fuera de tiempo.
- `regresar` queda encendido mientras no se logra volver a la mesa; se reintenta al recuperar la señal y cada 4 s. Salir a propósito lo apaga.
- El aviso `.senal` sale en todas las pantallas, también en la tablet, sin mover nada.
- Sin internet, crear o unirse avisa al instante. Si una sala se crea tarde, se borra sola.
- `pruebas/fallas.py` provoca estos casos.

## Que la mesa no se trabe (26 dic 2026)

Jona observó que mucha gente no ve que hay que tocar "Seguir".

- El aviso de resultados trae **Seguir** (cuenta como visto) y **Ver a todos** (detiene el tiempo). Sin tocar nada, sigue solo a los 20 s.
- Si solo faltas tú, a los 4 s sale "Todos te esperan" con sonido y vibración (`empuja`).
- En Resultados no se espera a desconectados: a los 8 s se sigue sin ellos (`visto` con `aus`). En captura sí hacen falta sus dados y los pone el anfitrión.
- El dado nuevo se registra con un toque (`toma`). Se corrige con "Cambiar mi elección" o, ya en la ronda, con "¿No es ese?".
- El anfitrión puede corregir la ronda hasta que alguien intercambie o tome dado (`corregible`), para compensar que se avanza más rápido.
- El relevo del anfitrión sigue siendo manual, para no quitárselo a quien solo bloqueó su celular.

## Captura compacta

Los números deben verse completos sin bajar la pantalla, incluso el dado de 20 en 360x640. Por eso el encabezado se encoge (`.corto`) mientras la persona captura o escoge dado.

## Entrada, cuentas y perfil

- Portada de 3 s (`#splash` en `index.html`): siempre la imagen vertical; en pantallas anchas va centrada sobre la misma imagen difuminada (pedido de Jona, 26 dic). Una vez por visita; se salta con un toque y no sale en la tablet.
- Acceso como en Score7: Google, correo con contraseña (y recuperación) o invitado. Quien llega por QR entra directo como invitado.
- Un invitado que crea cuenta conserva su `uid` e historial. `users/{uid}/profile` guarda nombre, avatar, color, accesorios y celebración.
- Avatares: 26 caras (`a01` a `a26`), 20 accesorios (`img/accesorios`) y 20 fondos (`FONDOS`), en menús desplegables (`drop`). Accesorio y panda comparten lienzo: se enciman sin mover nada, en orden barba, ojos, orejas, cabeza, uno por parte (`p.acc`, claves de dos cifras juntas). Los pandas de `img/pandas` quedan solo para los dados. El fondo es también el color de la línea en la gráfica (los colores 10 a 19 usan ahí el parecido de `LINEA`, para no romper la paleta validada); si dos lo repiten, el segundo toma uno libre.

## Celebraciones

- Son las 10 de Score7 (`FIESTAS`), con las frases según la diferencia (`FRASES`; aquí en porcentaje porque los puntajes son más altos). Se eligen en Tu perfil y viajan con el jugador (`p.cel`): todos ven la del ganador.
- Sin elección, sale una al azar calculada con el id de la partida, para que sea la misma en todos los celulares.
- Los GIF de 2 a 4.5 MB quedaron en `img/fiesta/*.webp` de 200 a 400 KB. Se descargan durante la última ronda; no están en `BASE` de `sw.js`.
- Sonidos hechos por código en `SON`, sin archivos.

## Letra

Lilita One para títulos, botones, nombres y etiquetas; Baloo 2 para texto corrido. Rubik se quitó porque se sentía como Arial.

## Amigos y grupos (`js/gente.js`)

- Solo con cuenta. Un invitado los perdería al cambiar de celular.
- Amigo: código de 6, enlace `?amigo=` o QR. Hay que aceptar la solicitud. No se busca por correo: en Score7 el índice exponía correos.
- Grupo: código de 8, enlace `?grupo=` o QR. Solo sus miembros lo leen. Quien lo creó puede quitar gente; si se va, el mando pasa a otra persona.
- Aviso de mesa: `grupos/{id}/sala`. Lo pone y lo quita el celular que avisó (`avisarGrupo`); desaparece al empezar la partida. Vence a las 3 h.
- Invitación directa: `invitaciones/{uid}/{de}`, solo entre amigos aceptados. Vence a las 2 h.
- No hay notificaciones push: se ven con la app abierta.
- Rutas nuevas: `publico`, `conectado`, `codigos`, `solicitudes`, `amigos`, `invitaciones`, `grupos`.

## Apoyar a capturar

- El anfitrión siempre puede. Los demás, si activa "Permitir que otros apoyen" (`game.ayuda`) en Configuración. Viene apagado.
- Cada quien elige ahí a quién apoya toda la partida (`L.apoyo`), o toca un avatar para hacerlo una vez.

## Cuidado al editar pantallas

`morph()` compara por posición. Nada debe aparecer de pronto antes de un campo de texto, porque lo escrito cambiaría de casilla. Por eso los avisos usan un hueco fijo (`.hueco`).

## Lecciones de Score7 aplicadas

| En Score7 | Aquí |
|---|---|
| Salas y estadísticas abiertas a cualquiera | Solo miembros escriben; nadie lista salas |
| Presencia escrita una vez | Se reafirma en cada reconexión |
| Sala huérfana si se iba el anfitrión | "Tomar el control" a los 8 s |
| Reconectar perdía la identidad | Se liga por `uid`, y "¿Quién eres?" recupera el lugar con otro celular |
| `undefined` rechazado en revancha | Partida como texto JSON |
| Popup de Google colgado | Límite de tiempo y paso a redirección |
| `alert` y `confirm` | Diálogos propios |

## Decisiones de Jona (se conservan)

- Se capturan **todos los dados juntos**. Solo un empate en el amarillo más alto detiene el juego, y entonces se repiten nada más los amarillos (cambio del 26 dic 2026; antes iban primero los amarillos y frenaba la partida). Cada fase espera a todos y se abre con un aviso.
- El orden para escoger se muestra pero no restringe. Se elige de un selector con todos los dados.
- Los intercambios solo aparecen si alguien tiene transparente.
- Rojo: 1-3 (de 6) y 1-4 (de 8) son negros y restan. Van en negro y sin signo menos.
- El color rosa se usa solo cuando a ti te toca el dado; lo de los demás va en texto normal. Se dice "con brillo", no "brillitos".
- Conteo de la bolsa opcional y apagado. Explicación del puntaje al terminar.
- Tabla coloreada por lugar, no por diferencia. Desde el 26 dic el color va en el número, con brillo, sin cuadro de fondo.
- La gráfica se dibuja sola con brillo al cerrar cada ronda, como en Score7. No se repite al tocarla.
- La franja "Saquen dados" dura 10 s con barra de tiempo y se quita para todos en cuanto alguien registra su dado (`bolsaViva`). El tiempo corre al cerrarse la animación.
- Prefiere archivos completos listos para subir, no parches.

## Decisiones confirmadas por Jona (25 dic 2026)

- Dominio: `panda.santoryulabs.com`.
- El anfitrión captura por quien se desconecta y es el único que corrige una ronda cerrada.

## Detalles de esas decisiones y otras tomadas al construir

- Si alguien se desconecta, el anfitrión captura por esa persona tocando su panda.
- Solo el anfitrión corrige una ronda cerrada, y solo antes de que alguien intercambie o tome dado nuevo. Vuelve a capturar únicamente esa persona.
- En un desempate no se espera a quien ya no tiene amarillos.
- Los miembros de una sala confían entre sí: las reglas no impiden que un miembro con conocimientos técnicos altere la partida.

## Reglas del juego confirmadas en línea

Estaban "por confirmar" en la Mesa. Son reglamentos transcritos por terceros; falta cotejar con el manual impreso.

1. Para tomar dado va primero el amarillo más alto; empate, desde el panda en sentido del reloj (rulespal.com).
2. Tras repetir amarillos por empate cuenta la nueva tirada (officialgamerules.org).

## Fuera de esta versión

Estadísticas por grupo, notificaciones push, idiomas, panel de administración, comentarios y Árbitro con IA de Score7. También expansiones de Panda Royale y versión para Play Store.
