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
- El paso de dado nuevo no abre ventana: usa una franja con la bolsa (`bolsa()`), que avisa sin pedir confirmación. En Resultados sale una versión chica. Lo pidió Jona porque la gente quiere tirar sin escoger dado.
- **No depende del anfitrión para avanzar**: el último en terminar abre la fase siguiente.

`users/{uid}/games/{id}`: historial propio; solo su dueño lo lee.

## Entrada, cuentas y perfil

- Portada de 3 s (`#splash` en `index.html`): vertical en celular, horizontal en pantallas anchas. Una vez por visita; se salta con un toque y no sale en la tablet.
- Acceso como en Score7: Google, correo con contraseña (y recuperación) o invitado. Quien llega por QR entra directo como invitado.
- Un invitado que crea cuenta conserva su `uid` e historial. `users/{uid}/profile` guarda nombre, avatar y color.
- Avatares: 26 caras (`a01` a `a26`) y 10 fondos (`FONDOS`). Los pandas de `img/pandas` quedan solo para los dados. El fondo es también el color de la línea en la gráfica; si dos lo repiten, el segundo toma uno libre.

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
- Tabla coloreada por lugar, no por diferencia.
- Prefiere archivos completos listos para subir, no parches.

## Decisiones confirmadas por Jona (25 dic 2026)

- Dominio: `panda.santoryulabs.com`.
- El anfitrión captura por quien se desconecta y es el único que corrige una ronda cerrada.

## Detalles de esas decisiones y otras tomadas al construir

- Si alguien se desconecta, el anfitrión captura por esa persona tocando su panda.
- Solo el anfitrión corrige una ronda cerrada, y solo antes de pasar a intercambios o dado nuevo. Vuelve a capturar únicamente esa persona.
- En un desempate no se espera a quien ya no tiene amarillos.
- Los miembros de una sala confían entre sí: las reglas no impiden que un miembro con conocimientos técnicos altere la partida.

## Reglas del juego confirmadas en línea

Estaban "por confirmar" en la Mesa. Son reglamentos transcritos por terceros; falta cotejar con el manual impreso.

1. Para tomar dado va primero el amarillo más alto; empate, desde el panda en sentido del reloj (rulespal.com).
2. Tras repetir amarillos por empate cuenta la nueva tirada (officialgamerules.org).

## Fuera de esta versión

Estadísticas por grupo, notificaciones push, idiomas, panel de administración, comentarios y Árbitro con IA de Score7. También expansiones de Panda Royale y versión para Play Store.
