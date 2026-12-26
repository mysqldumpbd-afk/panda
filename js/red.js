// red.js: sesión, salas y sincronización. Núcleo de conexión tomado de la experiencia de Score7.
//
// La partida viaja como UN texto JSON dentro de rooms/{CODIGO}/game:
//   v  = número de versión (sube de uno en uno; lo exigen las reglas de Firebase)
//   s  = la partida completa en JSON
//   at = hora del servidor
// Así Firebase no borra arreglos vacíos ni rechaza valores undefined, que en Score7 causaron errores.
// Cada cambio es una transacción: si dos celulares mandan al mismo tiempo, el segundo se recalcula sobre el primero.
(function(){
'use strict';
const R=window.Reglas, CFG=(window.PANDA_CONFIG||{}), F=CFG.firebase||{};
const LETRAS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin I, O, 0 ni 1, que se confunden al dictar
let db=null, auth=null, user=null, listo=null, sala=null, fuera=[], soloVer=false;
const Red={activa:!!(F.apiKey&&F.databaseURL),conectado:false,alCambiar(){},alConectar(){},alUsuario(){}};
const uid=()=>user&&user.uid;
const HORA=()=>firebase.database.ServerValue.TIMESTAMP;

function iniciar(){
  if(!Red.activa)return Promise.resolve(null);
  if(listo)return listo;
  firebase.initializeApp(F);
  if(CFG.appCheck){try{firebase.appCheck().activate(new firebase.appCheck.ReCaptchaV3Provider(CFG.appCheck),true)}catch(e){console.warn('[AppCheck]',e.message)}}
  db=firebase.database();auth=firebase.auth();
  if(CFG.emulador){db.useEmulator(CFG.emulador.host,CFG.emulador.db);if(CFG.emulador.auth)auth.useEmulator('http://'+CFG.emulador.host+':'+CFG.emulador.auth,{disableWarnings:true})}
  // Si Google contestó por redirección en vez de ventana, aquí se recoge
  auth.getRedirectResult().catch(e=>console.warn('[Auth] redirect',e.code));
  listo=new Promise(ok=>auth.onAuthStateChanged(u=>{user=u;Red.alUsuario(u);ok(u)}));
  db.ref('.info/connected').on('value',s=>{Red.conectado=!!s.val();if(Red.conectado)presencia();Red.alConectar(Red.conectado)});
  // Al volver de pantalla bloqueada, el celular a veces conserva una conexión muerta: se renueva
  let oculto=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){oculto=Date.now();return}
    if(oculto&&Date.now()-oculto>20000){db.goOffline();db.goOnline()}oculto=0});
  return listo;
}
// Todos entran con sesión anónima, sin pedir cuenta. Google es opcional y conserva el mismo uid.
async function sesion(){await iniciar();if(!user)user=(await auth.signInAnonymously()).user;return user}

// Presencia: se reafirma en CADA reconexión. Escribirla una sola vez dejaba gente "desconectada" para siempre.
function presencia(){
  if(!sala||!uid()||soloVer)return;const p=db.ref('rooms/'+sala+'/presence/'+uid());
  p.onDisconnect().remove();p.set(true).catch(()=>{});
}
function escuchar(codigo){
  fuera.forEach(f=>f());fuera=[]; // sin esto, volver a entrar dejaba dos escuchas a la vez
  sala=codigo;const base=db.ref('rooms/'+codigo), g=base.child('game'), p=base.child('presence');
  let ultimo=-1, pres={}, juego=null;
  const avisa=()=>{if(juego)Red.alCambiar({game:juego,presence:pres})};
  return new Promise((ok,mal)=>{
    const h=g.on('value',s=>{
      const x=s.val();
      if(!x){if(ultimo>=0)Red.alCambiar(null);return}
      if(x.v===ultimo)return;ultimo=x.v;juego=JSON.parse(x.s);avisa();ok(juego)},e=>{
      // Firebase cortó la escucha (por ejemplo, la sesión caducó): se vuelve a intentar sola
      if(ultimo<0)return mal(e);console.warn('[Sala]',e.message);if(sala===codigo)setTimeout(()=>{if(sala===codigo)escuchar(codigo).catch(()=>{})},3000)});
    const k=p.on('value',s=>{pres=s.val()||{};avisa()},()=>{});
    fuera=[()=>g.off('value',h),()=>p.off('value',k)];presencia();
  });
}
const error=c=>Object.assign(new Error(c),{code:c});
const limite=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(error('lento')),ms))]);

// Sin señal se avisa al momento, en vez de hacer esperar 12 segundos
const conSenal=()=>{if(navigator.onLine===false)throw error('sinred')};
async function crear(quien){
  conSenal();soloVer=false;
  await limite(sesion(),12000);await limpiar();
  for(let i=0;i<4;i++){
    const c=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>LETRAS[n%LETRAS.length]).join('');
    let g=R.nueva(String(Date.now()),uid(),false);g=R.aplicar(g,{a:'entrar',...quien},uid());
    const nace=db.ref('rooms/'+c).set({owner:uid(),createdAt:HORA(),members:{[uid()]:true},game:{v:1,s:JSON.stringify(g),at:HORA()}});
    try{await limite(nace,12000)}
    catch(e){if(e.code==='lento')nace.then(()=>db.ref('rooms/'+c).remove()).catch(()=>{}); // llegó tarde: que no quede una sala vacía
      if(/permission/i.test(e.message)&&i<3)continue;throw e} // código ocupado: prueba otro
    try{localStorage.setItem('panda-sala-propia',c)}catch(e){}
    await escuchar(c);return c;
  }
}
// Borra la sala anterior que creó este celular si ya terminó o quedó abandonada, para no acumular basura
async function limpiar(){
  let c='';try{c=localStorage.getItem('panda-sala-propia')}catch(e){}if(!c)return;
  try{const s=(await limite(db.ref('rooms/'+c).once('value'),5000)).val();if(!s||s.owner!==uid())return;
    const g=JSON.parse(s.game.s);if(g.closed||g.phase==='end'||g.phase==='lobby'||Date.now()-s.game.at>12*36e5)await db.ref('rooms/'+c).remove()}catch(e){}
}
// ver=true: tablero. Lee la sala sin hacerse miembro, así que Firebase no le permite cambiar nada.
async function unirse(c,ver){
  conSenal();soloVer=!!ver;
  await limite(sesion(),12000);
  const s=await limite(db.ref('rooms/'+c+'/game').once('value'),12000);
  if(!s.exists())throw error('noexiste');
  if(JSON.parse(s.val().s).closed)throw error('cerrada');
  if(!ver)await limite(db.ref('rooms/'+c+'/members/'+uid()).set(true),12000);
  return limite(escuchar(c),12000);
}
// Devuelve true si el cambio quedó aplicado
async function mandar(a){
  const yo=uid();
  const r=await db.ref('rooms/'+sala+'/game').transaction(x=>{
    if(!x)return x; // aún sin copia local: Firebase vuelve a llamar con el dato real
    const n=R.aplicar(JSON.parse(x.s),a,yo);if(!n)return;
    return {v:x.v+1,s:JSON.stringify(n),at:HORA()};
  },null,false);
  return r.committed;
}
async function salir(){
  fuera.forEach(f=>f());fuera=[];const c=sala;sala=null;
  if(c&&uid()&&!soloVer){const p=db.ref('rooms/'+c+'/presence/'+uid());p.onDisconnect().cancel();p.remove().catch(()=>{})}
}

// ---------- Google (opcional: conserva el historial al cambiar de celular) ----------
const google=()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return p};
// La ventana se abre en el mismo toque, sin esperas antes: si no, Safari la bloquea
async function conGoogle(){
  const invitado=user&&user.isAnonymous;
  try{user=(await limite(invitado?user.linkWithPopup(google()):auth.signInWithPopup(google()),90000)).user}
  catch(e){
    if(e.code==='auth/credential-already-in-use'&&e.credential)user=(await auth.signInWithCredential(e.credential)).user;
    else if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','lento'].includes(e.code))return invitado?user.linkWithRedirect(google()):auth.signInWithRedirect(google());
    else throw e}
  Red.alUsuario(user);
}
async function conCorreo(correo,clave){user=(await auth.signInWithEmailAndPassword(correo,clave)).user;Red.alUsuario(user)}
// Si ya jugaba como invitado, la cuenta nueva conserva su historial
async function crearCuenta(nombre,correo,clave){
  const r=user&&user.isAnonymous?await user.linkWithCredential(firebase.auth.EmailAuthProvider.credential(correo,clave)):await auth.createUserWithEmailAndPassword(correo,clave);
  user=r.user;await user.updateProfile({displayName:nombre}).catch(()=>{});Red.alUsuario(user);
}
const recuperar=correo=>auth.sendPasswordResetEmail(correo);
const guardarPerfil=p=>user&&!user.isAnonymous?db.ref('users/'+uid()+'/profile').set(JSON.stringify(p)).catch(e=>console.warn('[Perfil]',e.message)):null;
async function perfil(){if(!user)return null;const t=(await db.ref('users/'+uid()+'/profile').once('value')).val();return t?JSON.parse(t):null}
async function cerrarSesion(){await auth.signOut()}
// ---------- Historial en la nube: cada quien guarda y lee solo lo suyo ----------
const guardarPartida=x=>user?db.ref('users/'+uid()+'/games/'+x.id).set(JSON.stringify(x)).catch(e=>console.warn('[Historial]',e.message)):null;
async function historial(){if(!user)return [];const s=await db.ref('users/'+uid()+'/games').limitToLast(60).once('value');return Object.values(s.val()||{}).map(t=>JSON.parse(t))}
const borrarHistorial=()=>user?db.ref('users/'+uid()+'/games').remove():null;

Object.assign(Red,{iniciar,sesion,crear,unirse,mandar,salir,conGoogle,conCorreo,crearCuenta,recuperar,guardarPerfil,perfil,cerrarSesion,guardarPartida,historial,borrarHistorial,uid,LETRAS});
window.Red=Red;
})();
