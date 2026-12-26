// reglas.js: las reglas de Panda Royale, sin pantallas ni conexión.
// Todo cambio de la partida pasa por aplicar(partida, accion, quien). Devuelve la partida nueva,
// o null si la acción ya no corresponde (llegó tarde, se repitió o no es de quien la manda).
// Al ser siempre el mismo cálculo, no importa qué celular lo haga.
(function(raiz){
'use strict';
const RONDAS=10, MAXJ=10, MINJ=2;
const ORDEN=['y','p','b','r','g','c','k'];
// Dados que van a la bolsa: color, caras, brillo, cuántos hay
const BOLSA=[['y',8,0,7],['p',8,0,7],['p',12,0,7],['b',6,0,10],['b',8,0,9],['b',12,0,9],['b',6,1,7],['r',6,0,10],['r',8,0,9],['g',20,0,10],['c',6,0,7]];
const rosas=n=>n<=3?1:n<=6?2:n<=9?3:4;
const copia=o=>JSON.parse(JSON.stringify(o));
const dado=(t,id)=>({id,c:t[0],s:t[1],g:t[2]?1:0,v:null});

// ---------- Puntos ----------
// Dado rojo: la mitad baja de las caras es negra y resta (1-3 en el de 6, 1-4 en el de 8)
const resta=d=>d.c==='r'&&d.v!=null&&d.v<=d.s/2;
const dados=p=>(p.pink?[...p.dice,p.pink]:[...p.dice]).sort((a,b)=>ORDEN.indexOf(a.c)-ORDEN.indexOf(b.c)||a.s-b.s||a.id-b.id);
function puntosColor(p,c){
  const d=dados(p).filter(x=>x.c===c&&x.v!=null), suma=d.reduce((a,x)=>a+x.v,0);
  if(c==='p')return suma*2;
  if(c==='b')return p.dice.some(x=>x.c==='b'&&x.g)?suma*2:suma;
  if(c==='r')return d.reduce((a,x)=>a+(resta(x)?-x.v:x.v),0)*d.length;
  return suma;
}
const puntos=p=>ORDEN.reduce((a,c)=>a+puntosColor(p,c),0);
const total=(g,j)=>g.hist.reduce((a,h)=>a+h.tot[j],0);

// ---------- Órdenes de la mesa ----------
// g.seat = jugadores en orden; cada uno tiene a su izquierda al siguiente (sentido del reloj)
const dist=(g,j,panda)=>{const n=g.seat.length;return (g.seat.indexOf(j)-g.seat.indexOf(panda)+n)%n};
// Rosas: del puntaje más bajo hacia arriba; en empate, contra el reloj desde el panda
const ordenRosas=(g,t,k)=>[...g.seat].sort((a,b)=>t[a]-t[b]||dist(g,b,k)-dist(g,a,k));
// Intercambio: empieza la izquierda del panda; quien lo tiene va al último
const ordenCambio=(g,k)=>[...g.seat].sort((a,b)=>(dist(g,a,k)||99)-(dist(g,b,k)||99));
// Dado nuevo: del amarillo más alto al más bajo; en empate, desde el panda en sentido del reloj
const ordenDado=(g,y,k)=>[...g.seat].sort((a,b)=>y[b]-y[a]||dist(g,a,k)-dist(g,b,k));

// ---------- Ayudas ----------
const conTransp=g=>g.seat.filter(j=>g.pl[j].dice.some(d=>d.c==='c'));
const libres=(g,j)=>g.pl[j].dice.filter(d=>d.c==='c'&&!g.trade.used.includes(d.id));
const mismo=(d,t)=>d.c===t[0]&&d.s===t[1]&&!!d.g===!!t[2];
const quedan=(g,t)=>t[3]-g.pl.reduce((a,p)=>a+p.dice.filter(d=>mismo(d,t)).length,0)-(g.phase==='draft'?Object.values(g.picks[g.round]||{}).filter(i=>BOLSA[i]===t).length:0);
// Dados que toca capturar: todos de una vez; en un desempate, solo los amarillos
const porCapturar=(g,j)=>g.phase==='y'?dados(g.pl[j]).filter(d=>!g.tie||d.c==='y'):[];
// Identifica el momento exacto de la partida, para descartar acciones atrasadas
const momento=g=>[g.id,g.round,g.phase,g.redo].join('/');
const aviso=(g,k,x)=>{g.evn++;g.ev=[...g.ev,{n:g.evn,k,r:g.round,...x}].slice(-4)};

function nueva(id,host,local){
  return {id,host,local:local?1:0,phase:'lobby',round:0,redo:0,pl:[],seat:[],panda:null,ready:[],picks:{},hist:[],trade:null,draft:null,ev:[],evn:0,nid:1,fix:null,ayuda:0};
}
// Quien cambió todos sus amarillos no tiene nada que repetir en un desempate: no se le espera
const sinNada=g=>g.seat.filter(j=>!porCapturar(g,j).length);
function siTodos(g){if(g.ready.length===g.pl.length){if(g.phase==='y'&&g.round<RONDAS)resolverAmarillos(g);else cerrar(g)}}
function abrirRonda(g){
  g.phase='y';g.ready=[];g.redo=0;g.tie=0;g.panda=null;g.trade=null;g.draft=null;g.fix=null;
  g.pl.forEach(p=>dados(p).forEach(d=>{d.v=null}));g.ready=sinNada(g);
}
function resolverAmarillos(g){
  const y=g.pl.map(p=>puntosColor(p,'y')), top=Math.max(...y), w=g.seat.filter(j=>y[j]===top);
  if(w.length>1){ // empate arriba: todos repiten solo sus amarillos; lo demás ya quedó
    aviso(g,'tie',{y});g.redo++;g.tie=1;g.ready=[];g.fix=null;
    g.pl.forEach(p=>p.dice.forEach(d=>{if(d.c==='y')d.v=null}));g.ready=sinNada(g);return;
  }
  g.panda=w[0];cerrar(g,{y,w:w[0]});
}
function cerrar(g,extra){
  const tot=g.pl.map(puntos), fin=g.round===RONDAS;
  g.hist.push({tot,panda:g.panda,pink:fin?[]:ordenRosas(g,tot,g.panda).slice(0,rosas(g.pl.length)),
    by:g.pl.map(p=>{const o={};for(const c of ORDEN)if(dados(p).some(d=>d.c===c))o[c]=puntosColor(p,c);return o}),
    // Para las estadísticas: [qué tan altos salieron sus dados (0 a 100 cada uno, sumados), cuántos dados]
    su:g.pl.map(p=>{const D=dados(p);return [Math.round(D.reduce((a,d)=>a+(d.v-1)/(d.s-1)*100,0)),D.length]})});
  g.phase=fin?'end':'res';g.ready=[];g.fix=null;aviso(g,fin?'end':'res',{...(extra||{}),...(g.corr?{corr:1}:{})});g.corr=0;
}
function trasResultados(g){
  const h=g.hist[g.hist.length-1];
  g.y=g.pl.map(p=>puntosColor(p,'y'));
  g.rosasAntes=g.pl.map(p=>p.pink); // por si el anfitrión corrige la ronda ya en intercambios o dado nuevo
  g.pl.forEach((p,j)=>{p.pink=h.pink.includes(j)?dado(['k',12],g.nid++):null});
  g.ready=[];
  if(!conTransp(g).length)return aEscoger(g,false);
  g.trade={order:ordenCambio(g,g.panda),i:0,used:[],log:[]};g.phase='trade';aviso(g,'trade');avanzarCambio(g);
}
function avanzarCambio(g){
  const t=g.trade;
  while(t.i<t.order.length&&!libres(g,t.order[t.i]).length)t.i++;
  if(t.i>=t.order.length)aEscoger(g,true);
}
function aEscoger(g,hubo){
  if(hubo&&g.trade.log.length)g.hist[g.hist.length-1].cam=g.trade.log.map(l=>l.a);
  g.draft={y:g.y,order:ordenDado(g,g.y,g.panda)};g.picks[g.round]={};g.phase='draft';g.ready=[];
  aviso(g,'draft',{log:hubo?g.trade.log:null});
}
const color=(c,otro)=>Number.isInteger(c)&&c>=0&&c<20?c:otro;
// Accesorios: hasta cuatro claves de dos cifras juntas ("0312"). Celebración: del 0 al 9, o nada para que sea al azar
const adorno=x=>typeof x==='string'&&/^(\d\d){0,4}$/.test(x)?x:'', fiesta=x=>Number.isInteger(x)&&x>=0&&x<10?x:null;
const jug=(g,a,uid,bot)=>({name:String(a.name||'').trim().slice(0,12)||'Jugador '+(g.pl.length+1),av:a.av||'a01',col:color(a.col,g.pl.length%10),acc:adorno(a.acc),cel:fiesta(a.cel),uid:uid||null,bot:bot?1:0,dice:[],pink:null});

// Se puede corregir la ronda mientras nadie haya intercambiado ni tomado dado nuevo
const corregible=g=>['res','end'].includes(g.phase)||(g.phase==='trade'&&!g.trade.log.length)||(g.phase==='draft'&&!(g.trade&&g.trade.log.length)&&!Object.keys(g.picks[g.round]||{}).length);

// ---------- Acciones ----------
const ACC={
  entrar(g,a,yo){ // alguien llega con su celular
    if(g.phase!=='lobby'||g.pl.length>=MAXJ||g.pl.some(p=>p.uid===yo))return false;
    g.pl.push(jug(g,a,yo,0));g.seat.push(g.pl.length-1)},
  agregar(g,a,yo,host){ // jugador sin celular: lo captura el anfitrión
    if(!host||g.phase!=='lobby'||g.pl.length>=MAXJ)return false;
    g.pl.push(jug(g,a,null,a.bot));g.seat.push(g.pl.length-1)},
  quitar(g,a,yo,host){
    const p=g.pl[a.j];if(g.phase!=='lobby'||!p||!(host||p.uid===yo)||p.uid===g.host)return false;
    g.pl.splice(a.j,1);g.seat=g.seat.filter(j=>j!==a.j).map(j=>j>a.j?j-1:j)},
  editar(g,a,yo,host){
    const p=g.pl[a.j];if(!p||!(host||p.uid===yo))return false;
    const n=String(a.name||'').trim().slice(0,12);if(n)p.name=n;if(a.av)p.av=a.av;p.col=color(a.col,p.col);if('acc' in a)p.acc=adorno(a.acc);if('cel' in a)p.cel=fiesta(a.cel)},
  permitir(g,a,yo,host){if(!host)return false;g.ayuda=a.v?1:0}, // que cualquiera de la mesa pueda capturar por otro
  // Tomar un lugar: quien cambió de celular o perdió su sesión. La app solo lo ofrece si ese lugar está desconectado
  tomar(g,a,yo){
    const p=g.pl[a.j];if(!p||p.bot||p.uid!==(a.de||null)||g.pl.some(q=>q.uid===yo))return false;
    if(p.uid&&p.uid===g.host)g.host=yo;p.uid=yo},
  anfitrion(g,a,yo,host){ // pasar el control, o tomarlo si el anfitrión se fue
    const p=g.pl[a.j];if(!p||!p.uid||p.uid===g.host||!(host||(a.de===g.host&&p.uid===yo)))return false;g.host=p.uid},
  lugar(g,a,yo,host){
    if(!host||!g.seat.includes(a.j)||g.phase==='end')return false;
    g.seat=g.seat.filter(j=>j!==a.j);g.seat.splice(Math.max(0,Math.min(g.seat.length,a.to)),0,a.j);
    // El lugar define desempates y turnos: se recalcula lo que sigue abierto
    const h=g.hist[g.hist.length-1];
    if(g.phase==='res')h.pink=ordenRosas(g,h.tot,h.panda).slice(0,rosas(g.pl.length));
    if(g.phase==='trade'&&!g.trade.log.length&&!g.trade.i)g.trade.order=ordenCambio(g,g.panda);
    if(g.phase==='draft')g.draft.order=ordenDado(g,g.draft.y,g.panda)},
  empezar(g,a,yo,host){
    if(!host||g.phase!=='lobby'||g.pl.length<MINJ)return false;
    g.nid=1;g.pl.forEach(p=>{p.dice=[dado(['y',6],g.nid++)];p.pink=null});g.round=1;abrirRonda(g);aviso(g,'start')},
  listo(g,a){ // entrega su captura: vals = {idDelDado: número}
    if(g.phase!=='y'||g.ready.includes(a.j))return false;
    const D=porCapturar(g,a.j);
    if(!D.every(d=>{const v=(a.vals||{})[d.id];return Number.isInteger(v)&&v>=1&&v<=d.s}))return false;
    D.forEach(d=>{d.v=a.vals[d.id]});g.ready.push(a.j);siTodos(g)},
  corregir(g,a){ // antes de que terminen los demás
    if(g.phase!=='y'||!g.ready.includes(a.j)||!porCapturar(g,a.j).length)return false;
    g.ready=g.ready.filter(j=>j!==a.j)},
  reabrir(g,a,yo,host){ // el anfitrión corrige la ronda recién cerrada: solo ese jugador vuelve a capturar
    if(!host||!corregible(g)||!g.pl[a.j])return false;
    if(['trade','draft'].includes(g.phase)){g.pl.forEach((p,j)=>{p.pink=g.rosasAntes[j]||null});g.trade=g.draft=null}
    g.hist.pop();g.phase='y';g.redo++;g.tie=0;g.panda=null;g.fix=a.j;g.corr=1;g.ready=g.seat.filter(j=>j!==a.j);aviso(g,'fix',{j:a.j});
    if(!porCapturar(g,a.j).length){g.ready.push(a.j);siTodos(g)}},
  visto(g,a){
    if(g.phase!=='res')return false;const n=g.ready.length;
    (a.js||[]).forEach(j=>{if(g.pl[j]&&!g.ready.includes(j))g.ready.push(j)});
    if(g.ready.length===n)return false;if(g.ready.length===g.pl.length)trasResultados(g)},
  cambiar(g,a){
    const t=g.trade;if(g.phase!=='trade'||t.order[t.i]!==a.j)return false;
    const c=libres(g,a.j)[0], b=g.pl.findIndex(p=>p.dice.some(d=>d.id===a.id));if(!c||b<0||b===a.j)return false;
    const A=g.pl[a.j].dice,B=g.pl[b].dice,i=A.indexOf(c),k=B.findIndex(d=>d.id===a.id),r=B[k];if(r.c==='c')return false;
    A[i]=r;B[k]=c;t.used.push(c.id);t.log.push({a:a.j,b,d:[r.c,r.s,r.g]});avanzarCambio(g)},
  pasar(g,a){
    const t=g.trade;if(g.phase!=='trade'||t.order[t.i]!==a.j)return false;t.i++;avanzarCambio(g)},
  escoger(g,a){
    if(g.phase!=='draft'||!BOLSA[a.t])return false;const k=g.picks[g.round];k[a.j]=a.t;
    if(g.pl.every((_,j)=>k[j]!=null)){
      g.pl.forEach((p,j)=>p.dice.push(dado(BOLSA[k[j]],g.nid++)));g.round++;abrirRonda(g);aviso(g,'round')}},
  otroDado(g,a){ // se equivocó al registrar su dado nuevo
    const k=g.picks[g.round-1],t=BOLSA[a.t];if(g.phase!=='y'||!k||!t||g.redo)return false;
    if(g.ready.includes(a.j)&&porCapturar(g,a.j).length)return false; // ya entregó: primero "Corregir"
    const D=g.pl[a.j].dice,d=D[D.length-1];if(!mismo(d,BOLSA[k[a.j]]))return false;
    k[a.j]=a.t;d.c=t[0];d.s=t[1];d.g=t[2]?1:0;d.v=null;
    g.ready=g.ready.filter(j=>j!==a.j);if(!porCapturar(g,a.j).length)g.ready.push(a.j);siTodos(g)},
  revancha(g,a,yo,host){
    if(!host||g.phase!=='end')return false;
    const n=nueva(a.id,g.host,g.local);n.pl=g.pl.map(p=>({...p,dice:[],pink:null}));n.seat=g.seat;n.evn=g.evn;n.ayuda=g.ayuda;Object.assign(g,n)},
  cerrarSala(g,a,yo,host){if(!host)return false;g.closed=1}
};
const MIAS=['listo','corregir','cambiar','pasar','escoger','otroDado'];
function aplicar(partida,a,yo){
  if(!partida||!ACC[a.a]||partida.closed)return null;
  if(a.m&&a.m!==momento(partida))return null; // llegó tarde
  const g=copia(partida), host=!!g.local||g.host===yo, apoya=host||(g.ayuda&&g.pl.some(p=>p.uid===yo));
  if(MIAS.includes(a.a)){const p=g.pl[a.j];if(!p||!(apoya||p.uid===yo))return null}
  // aus: cualquiera de la mesa puede dar por vistos los resultados de quien se desconectó (ahí no se captura nada)
  if(a.a==='visto'&&!apoya&&!(a.aus&&g.pl.some(p=>p.uid===yo))&&!(a.js||[]).every(j=>g.pl[j]&&g.pl[j].uid===yo))return null;
  return ACC[a.a](g,a,yo,host)===false?null:g;
}
const R={RONDAS,MAXJ,MINJ,ORDEN,BOLSA,rosas,dado,resta,dados,puntosColor,puntos,total,dist,ordenRosas,ordenCambio,ordenDado,conTransp,libres,mismo,quedan,porCapturar,momento,corregible,nueva,aplicar};
if(typeof module!=='undefined')module.exports=R;else raiz.Reglas=R;
})(this);
