// config.js: LO ÚNICO QUE SE EDITA PARA CONECTAR LA APP A FIREBASE.
// Copia estos valores de Firebase Console → Configuración del proyecto → Tus apps → SDK → Configuración.
// Mientras apiKey esté vacío, la app funciona solo en el modo de un celular.
// Esta apiKey es pública por diseño: el acceso lo cuidan las reglas de database.rules.json.
window.PANDA_CONFIG={
  firebase:{
    apiKey:"",
    authDomain:"",
    databaseURL:"",
    projectId:"",
    storageBucket:"",
    messagingSenderId:"",
    appId:""
  },
  // Clave de sitio (pública) de reCAPTCHA v3 para App Check. Vacía = apagado. Ver GUIA-LANZAMIENTO.md, paso 7.
  // La clave SECRETA de reCAPTCHA nunca va aquí.
  appCheck:""
};
