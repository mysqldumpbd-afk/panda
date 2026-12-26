// config.js: LO ÚNICO QUE SE EDITA PARA CONECTAR LA APP A FIREBASE.
// Copia estos valores de Firebase Console → Configuración del proyecto → Tus apps → SDK → Configuración.
// Mientras apiKey esté vacío, la app funciona solo en el modo de un celular.
// Esta apiKey es pública por diseño: el acceso lo cuidan las reglas de database.rules.json.
window.PANDA_CONFIG={
  firebase:{
    apiKey:"AIzaSyANBCCXwWGu4Os3Wlym2OeGYegTTy2Os-0",
    authDomain:"panda-72a53.firebaseapp.com",
    databaseURL:"https://panda-72a53-default-rtdb.firebaseio.com",
    projectId:"panda-72a53",
    storageBucket:"panda-72a53.firebasestorage.app",
    messagingSenderId:"174027119259",
    appId:"1:174027119259:web:7c98efe0ffd52a6876443e"
  },
  // Clave de sitio (pública) de reCAPTCHA v3 para App Check. Vacía = apagado. Ver GUIA-LANZAMIENTO.md, paso 7.
  // La clave SECRETA de reCAPTCHA nunca va aquí.
  appCheck:""
};
