# Guía de lanzamiento: Panda Royale Companion

Sigue los pasos en orden. Del 1 al 5 la app queda funcionando con varios celulares. Del 6 en adelante es para dejarla fina.

El proyecto va **separado de Score7**: otro repositorio, otro Firebase y otras claves. No copies ninguna clave de Score7.

## 1. Repositorio en GitHub

1. En GitHub: **New repository**. Nombre: `panda`. Visibilidad: **Public** (GitHub Pages gratis lo pide).
2. **Add file → Upload files**. Arrastra **el contenido** de la carpeta `panda-royale-app` (no la carpeta). `index.html` debe quedar en la raíz. La carpeta `pruebas` no hace falta.
3. **Commit changes**.
4. **Settings → Pages → Source: Deploy from a branch**. Rama `main`, carpeta `/ (root)`. **Save**.
5. En unos minutos abre `https://mysqldumpbd-afk.github.io/panda/`.

**Comprueba:** abre la portada y "Un solo celular" ya sirve para jugar.

## 2. Proyecto de Firebase

1. En https://console.firebase.google.com crea un proyecto, por ejemplo `panda-royale`. Google Analytics no hace falta.
2. **Realtime Database → Crear base de datos**. Ubicación: Estados Unidos. Inicia en **modo bloqueado**.
3. Pestaña **Reglas**: borra lo que haya, pega todo `database.rules.json` y **Publicar**.
4. **Authentication → Comenzar → Método de acceso**: activa **Anónimo**, **Google** y **Correo electrónico/contraseña**. Los dos últimos son para las cuentas.

No uses el modo de prueba de la base de datos: deja todo abierto. Fue el origen de los hallazgos críticos de Score7.

## 3. Conectar la app

1. En Firebase: **Configuración del proyecto → Tus apps → Web (`</>`)**. Nombre: `Panda Royale`. Sin Firebase Hosting.
2. Copia los valores de `firebaseConfig` en `js/config.js`.
3. Revisa que `databaseURL` no quede vacío. Si no aparece en `firebaseConfig`, cópialo de la pantalla de Realtime Database.
4. Sube `js/config.js` a GitHub, en la carpeta `js`.

La `apiKey` de Firebase es pública por diseño; lo que protege los datos son las reglas.

## 4. Autorizar el dominio

En **Authentication → Configuración → Dominios autorizados** agrega `mysqldumpbd-afk.github.io`. Hace falta para entrar con Google.

## 5. Primera prueba real

1. En tu celular: **Crear sala**.
2. Con otro celular lee el QR.
3. Agrega a alguien sin celular y jueguen dos rondas.
4. Bloquea un celular medio minuto y vuelve: debe reconectarse solo.
5. Cierra la app del anfitrión: a los 8 segundos, los demás deben ver "Tomar el control".

## 5b. Tablet al centro

1. En la tablet abre la app y elige **Tablero para tablet**, o entra a `panda.santoryulabs.com/?tablero=CODIGO`.
2. Escribe el código de la sala. No ocupa lugar en la partida.
3. **Pantalla completa** y, si hace falta, **Girar** para que lo lean del otro lado.

## 6. Dominio: panda.santoryulabs.com

1. En GitHub, **Settings → Pages → Custom domain**: escribe `panda.santoryulabs.com`. GitHub crea solo el archivo `CNAME`; no lo borres al subir versiones nuevas.
2. En tu proveedor de DNS crea un registro **CNAME**: nombre `panda`, valor `mysqldumpbd-afk.github.io`.
3. Cuando GitHub lo permita, activa **Enforce HTTPS**.
4. Agrega el dominio en Firebase (paso 4).

Haz este paso **antes de compartir la app**: al cambiar de dominio, cada celular pierde su historial local y su sesión anónima. La imagen para WhatsApp ya apunta a este dominio.

## 7. App Check (antes de difundirla)

1. En https://www.google.com/recaptcha/admin crea un sitio **reCAPTCHA v3** con `panda.santoryulabs.com`.
2. En Firebase, **App Check → Apps → Panda Royale → reCAPTCHA v3**: pega la clave **secreta**.
3. En `js/config.js`, pon la clave **de sitio** en `appCheck` y súbelo.
4. Juega unos días. Cuando las métricas muestren tráfico verificado, activa **Enforce** en Realtime Database. No antes: dejaría fuera a jugadores reales.

## 8. Subir una versión nueva

- Sube los archivos que cambiaron. Los celulares toman el código nuevo la próxima vez que abran con internet.
- Si cambias una **imagen, una fuente o algo de `js/vendor`** con el mismo nombre, sube el número de `CAJA` en `sw.js` (`panda-1` → `panda-2`). Si no, seguirán viendo lo anterior.
- Si cambió `database.rules.json`, vuelve a pegarlo en Firebase → Realtime Database → Reglas y publica.
- No publiques cambios de `js/reglas.js` a media partida: todos los celulares deben usar la misma versión.

## Si algo falla

| Mensaje | Qué revisar |
|---|---|
| Falta conectar Firebase | `js/config.js` sin `apiKey` o sin `databaseURL` |
| Falta activar el acceso anónimo | Paso 2.4 |
| Firebase no dio permiso | Las reglas no están publicadas (paso 2.3) |
| Falta autorizar este dominio | Paso 4 |
| La conexión está muy lenta | Internet, o `databaseURL` mal copiada |
