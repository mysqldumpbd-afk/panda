// gente.js: amigos, grupos e invitaciones. Social = datos en Firebase; Gente = pantallas.
// Solo para cuentas (Google o correo): un invitado perdería sus amigos al cambiar de celular.
(function(){
'use strict';
const Red=window.Red, LETRAS=Red.LETRAS;
const VACIO=()=>({codigo:'',amigos:[],sol:[],inv:{},grupos:{},perfil:{},on:{},tablas:{}});
const Social={S:VACIO(),yo:null,alCambiar(){},alInvitar(){}};
let fuera=[], mirando={}, db=null, conex=null;
const HORA=()=>firebase.database.ServerValue.TIMESTAMP;
const azar=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>LETRAS[x%LETRAS.length]).join('');
const falla=c=>Object.assign(new Error(c),{code:c});
const lee=(ruta,f,err)=>{const r=db.ref(ruta),h=r.on('value',s=>{f(s.val());Social.alCambiar()},err||(e=>console.warn('[Gente]',ruta,e.message)));const q=()=>r.off('value',h);fuera.push(q);return q};
const texto=t=>{try{return JSON.parse(t)}catch(e){return null}};
// Nombre, avatar y si está en línea, solo de la gente que ya conoces
function seguir(u){
  if(!u||mirando['p'+u])return;mirando['p'+u]=1;
  lee('publico/'+u,v=>{Social.S.perfil[u]=texto(v)||{name:'Panda'}});lee('conectado/'+u,v=>{Social.S.on[u]=!!v});
}
function seguirGrupo(g){
  if(mirando['g'+g])return;const olvida=()=>{delete Social.S.grupos[g];delete mirando['g'+g];q&&q();db.ref(`users/${Social.yo}/groups/${g}`).remove().catch(()=>{});Social.alCambiar()};
  let q=null;mirando['g'+g]=1;
  q=lee('grupos/'+g,v=>{if(!v||!v.members||!v.members[Social.yo]){setTimeout(olvida);return}Social.S.grupos[g]={...v,id:g,sala:texto(v.sala)};Object.keys(v.members).forEach(seguir)},olvida);
}
Social.iniciar=async uid=>{
  if(Social.yo===uid)return;Social.parar();Social.yo=uid;db=firebase.database();Social.conectar();
  let primera=true;
  lee('amigos/'+uid,v=>{Social.S.amigos=Object.keys(v||{});Social.S.amigos.forEach(seguir)});
  lee('solicitudes/'+uid,v=>{Social.S.sol=Object.keys(v||{});Social.S.sol.forEach(seguir)});
  lee('invitaciones/'+uid,v=>{const antes=Social.S.inv,n={};for(const u in v||{}){n[u]=texto(v[u]);seguir(u);if(!primera&&(!antes[u]||antes[u].at!==n[u].at))Social.alInvitar()}primera=false;Social.S.inv=n});
  lee(`users/${uid}/groups`,v=>Object.keys(v||{}).forEach(seguirGrupo));
  // Código de amigo: se crea una vez y no cambia
  const r=db.ref(`users/${uid}/code`);let c=(await r.once('value')).val();
  for(let i=0;!c&&i<4;i++){const n=azar(6);try{await db.ref('codigos/'+n).set(uid);await r.set(n);c=n}catch(e){}}
  if(Social.yo===uid){Social.S.codigo=c||'';Social.alCambiar()}
};
Social.parar=()=>{fuera.forEach(f=>f());fuera=[];mirando={};if(conex){conex.onDisconnect().cancel();conex.remove().catch(()=>{});conex=null}Social.yo=null;Social.S=VACIO()};
// Una marca por conexión: cerrar la app en un celular no te desconecta del otro
Social.conectar=()=>{if(!Social.yo||!Red.conectado)return;conex=db.ref('conectado/'+Social.yo).push();conex.onDisconnect().remove();conex.set(true).catch(()=>{})};
Social.publicar=p=>Social.yo&&db.ref('publico/'+Social.yo).set(JSON.stringify(p)).catch(e=>console.warn('[Gente]',e.message));
Social.pedir=async codigo=>{
  const u=(await db.ref('codigos/'+codigo).once('value')).val();
  if(!u)throw falla('sincodigo');if(u===Social.yo)throw falla('erestu');if(Social.S.amigos.includes(u))throw falla('yaamigo');
  if(Social.S.sol.includes(u)){await Social.aceptar(u);return 'si'}
  await db.ref(`solicitudes/${u}/${Social.yo}`).set(true);return 'pide';
};
const cambia=o=>db.ref().update(o);
Social.aceptar=u=>cambia({[`amigos/${Social.yo}/${u}`]:true,[`amigos/${u}/${Social.yo}`]:true,[`solicitudes/${Social.yo}/${u}`]:null});
Social.rechazar=u=>db.ref(`solicitudes/${Social.yo}/${u}`).remove();
Social.quitar=u=>cambia({[`amigos/${Social.yo}/${u}`]:null,[`amigos/${u}/${Social.yo}`]:null,[`invitaciones/${Social.yo}/${u}`]:null});
Social.invitar=(u,sala)=>db.ref(`invitaciones/${u}/${Social.yo}`).set(JSON.stringify({code:sala,at:Date.now()}));
Social.quitarInv=u=>db.ref(`invitaciones/${Social.yo}/${u}`).remove().catch(()=>{});
Social.crearGrupo=async nombre=>{const g=azar(8);await db.ref('grupos/'+g).set({name:nombre,owner:Social.yo,createdAt:HORA(),members:{[Social.yo]:true}});await db.ref(`users/${Social.yo}/groups/${g}`).set(true);seguirGrupo(g);return g};
Social.entrarGrupo=async g=>{try{await db.ref(`grupos/${g}/members/${Social.yo}`).set(true)}catch(e){throw falla('singrupo')}await db.ref(`users/${Social.yo}/groups/${g}`).set(true);seguirGrupo(g)};
Social.salirGrupo=async g=>{
  const x=Social.S.grupos[g],otros=Object.keys(x.members).filter(u=>u!==Social.yo);
  if(!otros.length){await db.ref('tablas/'+g).remove().catch(()=>{});await db.ref('grupos/'+g).remove()}
  else await db.ref('grupos/'+g).update({...(x.owner===Social.yo?{owner:otros[0]}:{}),['members/'+Social.yo]:null});
  await db.ref(`users/${Social.yo}/groups/${g}`).remove();
};
Social.sacar=(g,u)=>db.ref(`grupos/${g}/members/${u}`).remove();
Social.borrarGrupo=async g=>{await db.ref('tablas/'+g).remove().catch(()=>{});return db.ref('grupos/'+g).remove()};
// Aviso de mesa abierta para todo el grupo. Al cerrar, solo borra el aviso propio
Social.salaGrupo=(g,sala,antes)=>{const x=Social.S.grupos[g];if(!x)return;if(!sala&&(!x.sala||x.sala.code!==antes))return;return db.ref(`grupos/${g}/sala`).set(sala?JSON.stringify({code:sala,by:Social.yo,at:Date.now()}):null).catch(e=>console.warn('[Gente]',e.message))};
// ---------- Tabla de campeones: tablas/{grupo}/{partida}. Solo la leen y escriben sus miembros ----------
const deLaMesa=(g,x)=>{const m=Social.S.grupos[g]&&Social.S.grupos[g].members;return !!m&&!!x.u&&x.u.filter(u=>u&&m[u]).length>1};
Social.anotar=(g,x)=>{const {me,...r}=x;return db.ref(`tablas/${g}/${x.id}`).set(JSON.stringify(r)).catch(e=>console.warn('[Tabla]',e.message))};
// Una partida cuenta en cada grupo tuyo donde al menos dos jugadores son miembros. Todos escriben lo mismo, así que no se duplica
Social.partida=x=>{if(Social.yo)for(const g in Social.S.grupos)if(deLaMesa(g,x))Social.anotar(g,x)};
// Al abrir el grupo se leen sus partidas y se suben las tuyas que falten (por ejemplo, si la señal falló al terminar)
Social.verTabla=(g,mias)=>{
  if(mirando['t'+g]||!Social.yo)return;mirando['t'+g]=1;let primera=true;const r=db.ref('tablas/'+g).limitToLast(200);
  const h=r.on('value',s=>{const v=s.val()||{};Social.S.tablas[g]=Object.values(v).map(texto).filter(x=>x&&x.names&&x.rounds);
    if(primera){primera=false;mias.filter(x=>!v[x.id]&&deLaMesa(g,x)).forEach(x=>Social.anotar(g,x))}Social.alCambiar()},e=>{console.warn('[Tabla]',e.message);Social.S.tablas[g]=[];Social.alCambiar()});
  fuera.push(()=>r.off('value',h));
};
window.Social=Social;

// ---------- Pantallas ----------
window.Gente=function(H){
const {btn,cara,esc,ic,item,bar,nota,qrDe}=H, S=()=>Social.S, P=u=>S().perfil[u]||{name:'…'};
const fila=(u,sub,acc='')=>`<div class="row persona"><span class="quienes">${cara(P(u),S().on[u]?'linea':'')}<span><strong>${esc(P(u).name)}</strong><span class="soft">${sub}</span></span></span><span class="acc">${acc}</span></div>`;
const SOL=()=>S().sol.filter(u=>!S().amigos.includes(u));
const estado=u=>S().on[u]?'En línea':'Sin conexión';
const orden=a=>[...a].sort((x,y)=>!!S().on[y]-!!S().on[x]||P(x).name.localeCompare(P(y).name));
// Mesas a las que puedes entrar ahora mismo
const mesas=()=>{const a=Date.now(),M=[];
  for(const u in S().inv){const x=S().inv[u];if(x&&a-x.at<72e5)M.push({c:x.code,u,t:`${esc(P(u).name)} te invita a jugar`,inv:1})}
  for(const g of Object.values(S().grupos))if(g.sala&&g.sala.by!==Social.yo&&a-g.sala.at<108e5&&!M.some(m=>m.c===g.sala.code))M.push({c:g.sala.code,u:g.sala.by,t:`${esc(P(g.sala.by).name)} abrió mesa en ${esc(g.name)}`});
  return M};
const avisos=()=>`<div class="hueco">${mesas().map(m=>`<div class="mesa">${cara(P(m.u))}<p><b>${m.t}</b></p>${btn(`entrarA:${m.c}:${m.inv?m.u:''}`,'Entrar','main')}${m.inv?btn('ignorar:'+m.u,'Ahora no','liga'):''}</div>`).join('')}</div>`;
const compartir=(a,codigo,titulo,url)=>`<div class="invita"><div><p class="lbl">${titulo}</p><p class="codigazo chico">${esc(codigo||'…')}</p>${btn(a,ic('share')+'Compartir','line')}</div>${qrDe(url)}</div>`;
function gente(){
  const s=S(),G=Object.values(s.grupos);
  return bar('Amigos y grupos')+`<main class="wrap">${nota()}${avisos()}
  <div class="hueco">${SOL().length?`<section><h2>Quieren ser tus amigos</h2>${SOL().map(u=>fila(u,'Te mandó solicitud',btn('rechazar:'+u,'No','line')+btn('aceptar:'+u,'Aceptar','line on'))).join('')}</section>`:''}</div>
  <section><h2>Amigos</h2>${s.amigos.length?orden(s.amigos).map(u=>fila(u,estado(u),btn('hoja:amigo:'+u,'Opciones','line'))).join(''):'<p class="soft">Todavía no tienes amigos aquí. Comparte tu código o escribe el suyo.</p>'}${btn('hoja:nuevoAmigo',ic('plus')+'Agregar amigo','line')}</section>
  <section><h2>Grupos</h2><p class="soft">Al abrir una mesa, todo el grupo la ve en su inicio y entra con un toque.</p><nav class="nav">${G.map(g=>btn('grupo:'+g.id,`<span class="pila">${Object.keys(g.members).slice(0,3).map(u=>cara(P(u))).join('')}</span><span>${esc(g.name)}<small>${Object.keys(g.members).length} ${Object.keys(g.members).length===1?'persona':'personas'}${g.sala?' · Mesa abierta':''}</small></span>${ic('go')}`)).join('')}</nav><div class="two">${btn('hoja:nuevoGrupo','Crear grupo','line')}${btn('hoja:unirGrupo','Unirme a uno','line')}</div></section></main>`;
}
function grupo(id){
  const g=S().grupos[id];if(!g)return bar('Grupo')+`<main class="wrap">${nota()}<p>Ya no estás en este grupo.</p></main>`;
  const M=orden(Object.keys(g.members)),mio=g.owner===Social.yo;
  return bar(esc(g.name))+`<main class="wrap">${nota()}${avisos()}${btn('mesaGrupo:'+id,'Abrir mesa y avisar al grupo','main')}
  ${H.campeones(g,S().tablas[id])}
  <section><h2>${M.length} ${M.length===1?'persona':'personas'}</h2>${M.map(u=>fila(u,(u===Social.yo?'Tú':estado(u))+(u===g.owner?' · Creó el grupo':''),mio&&u!==Social.yo?btn(`hoja:sacar:${id}.${u}`,'Quitar','line'):'')).join('')}</section>
  <section><h2>Invitar al grupo</h2>${compartir('compartirGrupo:'+id,id,'Código del grupo',H.url('grupo',id))}</section>
  ${btn('hoja:dejarGrupo:'+id,'Salir del grupo','warn')}${mio?btn('hoja:borrarGrupo:'+id,'Borrar el grupo','warn'):''}</main>`;
}
const HOJAS={
  nuevoAmigo:()=>`<h2 id="menuT">Agregar amigo</h2><label><span class="lbl">Su código</span><input id="codAmigo" class="codigo" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label>${btn('pedirAmigo','Mandar solicitud','main')}${compartir('compartirAmigo',S().codigo,'O que use el tuyo',H.url('amigo',S().codigo))}${btn('cerrarHoja','Cerrar','line')}`,
  nuevoGrupo:()=>`<h2 id="menuT">Crear grupo</h2><label><span class="lbl">Nombre</span><input id="nomGrupo" maxlength="24" autocomplete="off" placeholder="Los viernes"></label>${btn('crearGrupo','Crear','main')}${btn('cerrarHoja','Cancelar','line')}`,
  unirGrupo:()=>`<h2 id="menuT">Unirme a un grupo</h2><label><span class="lbl">Código del grupo</span><input id="codGrupo" class="codigo largo" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD2345"></label>${btn('unirGrupo','Entrar al grupo','main')}${btn('cerrarHoja','Cancelar','line')}`,
  amigo:u=>`<div class="dequien">${cara(P(u))}<div><h2 id="menuT">${esc(P(u).name)}</h2><p class="soft">${estado(u)}</p></div></div>${btn('quitarAmigo:'+u,'Quitar de mis amigos','warn')}${btn('cerrarHoja','Cerrar','line')}`,
  sacar:x=>{const [g,u]=x.split('.');return H.seguro('¿Quitar a '+esc(P(u).name)+'?','Dejará de ver las mesas del grupo. Puede volver si tiene el código.','sacar:'+x,'Sí, quitar')},
  dejarGrupo:g=>H.seguro('¿Salir del grupo?','Dejarás de ver sus mesas. Puedes volver con el código.','dejarGrupo:'+g,'Sí, salir'),
  borrarGrupo:g=>H.seguro('¿Borrar el grupo?','Se borra para todos, junto con su tabla de campeones. No se puede deshacer.','borrarGrupo:'+g,'Sí, borrar'),
  // En la sala: avisar a un grupo o llamar a alguien en particular
  invitar(){const s=S(),en=H.enSala(),G=Object.values(s.grupos);return `<h2 id="menuT">Invitar a la mesa</h2>
    <div class="hueco">${G.length?`<h3>Avisar a un grupo</h3>${G.map(g=>`<div class="row"><span>${esc(g.name)}<br><span class="soft">${Object.keys(g.members).length} personas</span></span><button id="b-av-${g.id}" data-a="avisar:${g.id}" class="sw${H.grupo()===g.id?' on':''}" role="switch" aria-checked="${H.grupo()===g.id}" aria-label="Avisar a ${esc(g.name)}"><i></i></button></div>`).join('')}`:''}</div>
    <div class="hueco">${s.amigos.length?`<h3>Amigos</h3>${orden(s.amigos).map(u=>fila(u,en.includes(u)?'Ya está en la mesa':estado(u),en.includes(u)?'':btn('invitar:'+u,H.invitados().includes(u)?'Invitado':'Invitar',H.invitados().includes(u)?'line on':'line'))).join('')}`:''}</div>
    ${!G.length&&!s.amigos.length?'<p>Agrega amigos o crea un grupo desde el inicio, en "Amigos y grupos".</p>':'<p class="soft">Les aparece en el inicio de la app. Si no la tienen abierta, mándales el enlace.</p>'}${btn('compartir',ic('share')+'Compartir enlace','line')}${btn('cerrarHoja','Listo','main')}`}
};
return {gente,grupo,avisos,HOJAS,mesas,pendientes:()=>SOL().length+mesas().length};
};
})();
