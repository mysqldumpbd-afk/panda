// app.js: pantallas. Dibuja la partida (la compartida o la de este celular) y manda acciones a reglas.js.
(function(){
'use strict';
const R=window.Reglas, Red=window.Red, KEY='panda-companion-v1';
const {ORDEN,BOLSA,RONDAS,puntosColor,dados,resta,porCapturar,libres}=R;
const C={
 y:{n:'Amarillo',bg:'#f5b81c',f:'yellow',rule:'Suma directa. Decide el panda y quién escoge primero.'},
 p:{n:'Morado',bg:'#8a3fc4',f:'purple',rule:'La suma de tus morados vale doble.'},
 b:{n:'Azul',bg:'#1f74d0',f:'blue',rule:'Suma directa. Con uno de brillitos, todo el azul vale doble.'},
 r:{n:'Rojo',bg:'#d2322a',f:'red',rule:'Blancos menos negros, por tu cantidad de rojos.'},
 g:{n:'Verde',bg:'#2f8f3f',f:'green',rule:'Suma directa.'},
 c:{n:'Transparente',bg:'#c6ccd4',f:'clear',rule:'Suma directa. Después de sumar, puedes intercambiarlo.'},
 k:{n:'Rosa',bg:'#e88fb0',f:'pink',rule:'Suma directa. Es extra y se devuelve al final de la ronda.'}};
const CLAN={y:'Lanza Solar',p:'Trueno',b:'Marea',bg:'Gran Maestro',r:'Llama',g:'Montaña',c:'Niebla',k:'Loto'};
const AVS=Object.keys(CLAN);

// ---------- Estado de este celular ----------
let L={view:'home',name:'',av:'y',tema:'auto',anim:true,guia:true,cuenta:false,sonido:true,log:[],seen:0,room:null,local:null,tablero:false,modo:'graf',gira:false,bor:{},from:'home'};
try{L={...L,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const guardar=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}};
let sala=null, usuario=null;      // sala = {game,presence} que llega de Firebase
let act=null;                     // jugador que se captura en este momento, si no es el de siempre
let sel=null, elige=null, sheet='', msg='', ocupado=false, cargando='', codigo='', mirar=false, sinHost=false;
const enLinea=()=>!!L.room;
const G=()=>L.room?sala&&sala.game:L.local;
const yo=()=>Red.uid();
const host=()=>{const g=G();return !!g&&(!!g.local||g.host===yo())};
const mio=()=>{const g=G();return !g||g.local||mirar?-1:g.pl.findIndex(p=>p.uid===yo())};
// Los que captura este celular: el propio y, si es el anfitrión, quienes no tienen celular
const mios=()=>{const g=G();return g.seat.filter(j=>{const p=g.pl[j];return !p.bot&&(g.local||p.uid===yo()||(!p.uid&&g.host===yo()))})};
const puedo=j=>{const g=G();return !!g.pl[j]&&!g.pl[j].bot&&(host()||g.pl[j].uid===yo())};
const espera=j=>{const g=G();return ['y','rest','res'].includes(g.phase)?!g.ready.includes(j):g.phase==='trade'?g.trade.order[g.trade.i]===j:g.phase==='draft'?g.picks[g.round][j]==null:false};
const J=()=>{ // a quién se le captura ahora
  if(act!=null&&puedo(act))return act;const m=mios();if(!m.length)return -1;
  const o=G().phase==='draft'?G().draft.order.filter(j=>m.includes(j)):m;const p=o.find(espera);return p!=null?p:m.includes(mio())?mio():m[0]};
const ausente=j=>{const g=G(),p=g.pl[j];return enLinea()&&!!p.uid&&p.uid!==yo()&&!(sala.presence||{})[p.uid]};

// Borrador: los números se quedan aquí hasta tocar "Terminé". Así la red no estorba al capturar.
const bk=j=>R.momento(G())+'/'+j;
const valor=(d,j)=>{const b=L.bor[bk(j)]||{};return b[d.id]!==undefined?b[d.id]:d.v};
const conBorrador=j=>{const p=G().pl[j],D=porCapturar(G(),j).map(d=>d.id);return {...p,dice:p.dice.map(d=>D.includes(d.id)?{...d,v:valor(d,j)}:d),pink:p.pink&&(D.includes(p.pink.id)?{...p.pink,v:valor(p.pink,j)}:p.pink)}};
const vacios=j=>porCapturar(G(),j).filter(d=>valor(d,j)==null);
const elegido=j=>{const D=porCapturar(G(),j);return D.find(d=>d.id===sel)||vacios(j)[0]||null};

// ---------- Utilidades ----------
const esc=s=>String(s).replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const num=n=>String(n).replace('-','−'), plus=n=>n>=0?'+'+n:num(n);
const pts=n=>num(n)+(Math.abs(n)===1?' punto':' puntos');
const rnd=n=>Math.floor(Math.random()*n);
const dname=d=>C[d.c].n+(d.g?' con brillitos':' de '+d.s+' caras');
const nm=j=>{const g=G();return j===mio()?'Tú':g.pl[j].name};
const lista=a=>a.map((j,i)=>j===mio()?(i?'tú':'Tú'):esc(G().pl[j].name)).join(', ').replace(/, ([^,]+)$/,' y $1');
const dt=t=>({c:t[0],s:t[1],g:t[2]});
const ruleOf=d=>d.c==='r'?`Del 1 al ${d.s/2} son negros y restan; del ${d.s/2+1} al ${d.s} son blancos y suman. Se multiplica por tu cantidad de rojos.`:C[d.c].rule;
const clanDe=d=>d.c==='b'&&d.g?'bg':d.c;

// Centro de la cara de frente en cada dibujo
const POS={6:[44,63],8:[50,54],12:[50,52],20:[50,50]};
// Los que restan van con número negro; los demás, blanco
function die(d,txt,neg=txt==null&&resta(d)){
  const t=txt!=null?txt:d.v==null?'?':d.v, [x,y]=d.g?[41,62]:POS[d.s];
  return `<svg class="d" viewBox="0 0 100 100" aria-hidden="true"><image href="img/dados/${C[d.c].f}-d${d.s}${d.g?'-glitter':''}.webp" width="100" height="100"/><text x="${x}" y="${y}" class="${neg?'neg':''}${t==='?'?' q':''}">${t}</text></svg>`;
}
const PANDA='<img class="corona" src="img/panda.webp" alt="Tiene el panda">';
const cara=(p,cls='',x='')=>`<span class="cara ${cls}" style="--pc:${C[p.av==='bg'?'b':p.av].bg}"><img src="img/caras/${p.av}.webp" alt="">${x}</span>`;
const btn=(a,html,cls='',extra='')=>`<button id="b-${a.replace(/[^\w-]/g,'-')}" data-a="${a}" class="${cls}" ${extra}>${html}</button>`;
const IC={menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',plus:'<path d="M12 5v14M5 12h14"/>',cel:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',hist:'<path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v5M8 20h8"/>',book:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14"/>',gear:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',table:'<path d="M4 5h16v14H4ZM4 10h16M10 5v14"/>',out:'<path d="M14 4H5v16h9M10 12h10M17 8l4 4-4 4"/>',bin:'<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',go:'<path d="m9 5 7 7-7 7"/>',dado:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M12 12h.01"/>',share:'<path d="M12 15V4M8 7l4-4 4 4M5 12v8h14v-8"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const item=(a,i,t,sub='',cls='')=>btn(a,`${ic(i)}<span>${t}${sub?`<small>${sub}</small>`:''}</span>${ic('go')}`,cls);
const bar=(t,sub='')=>`<header class="top"><div class="wrap"><div class="row"><h1>${t}</h1>${btn('back','Volver','chip')}</div>${sub}</div></header>`;
const foot=(a,t,off,cls='')=>`<footer><div class="wrap one">${btn(a,ocupado?'Enviando…':t,'main '+cls,off||ocupado?'disabled':'')}</div></footer>`;
const sw=(k,t,sub='')=>`<div class="row"><span>${t}${sub?`<br><span class="soft">${sub}</span>`:''}</span><button id="b-sw-${k}" data-a="ajuste:${k}" class="sw${L[k]?' on':''}" role="switch" aria-checked="${L[k]}" aria-label="${t}"><i></i></button></div>`;
const avatares=(a,on)=>`<div class="avs">${AVS.map(k=>btn(a+':'+k,`${cara({av:k})}<span>${CLAN[k]}</span>`,on===k?'sel':'',`aria-pressed="${on===k}"`)).join('')}</div>`;

// ---------- Sonidos (sin archivos) ----------
let ac=null;const SON={tap:[[700,.04]],ok:[[520,.08],[660,.1]],panda:[[392,.12],[523,.12],[784,.3]],ronda:[[440,.1],[550,.1],[660,.18]],turno:[[600,.08],[800,.14]],fin:[[523,.15],[523,.15],[659,.2],[784,.25],[1047,.5]]};
function son(k){if(!L.sonido)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();let t=ac.currentTime;for(const [f,d] of SON[k]){const o=ac.createOscillator(),v=ac.createGain();o.type=k==='tap'?'sine':'triangle';o.frequency.value=f;v.gain.setValueAtTime(.16,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v);v.connect(ac.destination);o.start(t);o.stop(t+d);t+=d+.02}}catch(e){}}

// ---------- Inicio y pantallas sueltas ----------
const vivo=()=>L.local&&L.local.phase!=='end';
const nota=()=>msg?`<p class="nota" role="alert">${esc(msg)}</p>`:'';
function home(){
  return `<div class="portada"><img class="fondo" src="img/portada.webp" alt=""></div><main class="wrap inicio"><h1 class="logo"><img src="img/logo.webp" alt="Panda Royale Companion, app no oficial"></h1>${nota()}
  ${L.room?btn('volverSala',cargando||`Volver a la sala ${esc(L.room)}`,'main',cargando?'disabled':''):vivo()?btn('volverLocal',L.local.phase==='lobby'?'Seguir armando la mesa':`Seguir partida, ronda ${L.local.round} de ${RONDAS}`,'main'):''}
  ${L.room?btn('olvidar','Salir de esa sala','line'):`<div class="two">${btn('ir:crear','Crear sala',vivo()?'line':'main')}${btn('ir:unir','Unirme','line')}</div>`}
  <nav class="nav" aria-label="Menú de inicio">${L.room?'':item('ir:uno','cel','Un solo celular','Uno captura por todos. No necesita internet')+item('ir:practica','dado','Practicar','Contra pandas simulados')}
  ${L.room||!Red.activa?'':item('ir:tablero','table','Tablero para tablet','Marcador y gráficas al centro de la mesa')}${item('ir:historial','hist','Historial')}${item('ir:reglas','book','Cómo se juega')}${item('ir:ajustes','gear','Configuración')}</nav></main>`;
}
const yoForm=()=>`<label><span class="lbl">Tu nombre</span><input id="name" maxlength="12" autocomplete="off" placeholder="Como te dicen en la mesa" value="${esc(L.name)}"></label><div><p class="lbl">Tu panda</p>${avatares('av',L.av)}</div>`;
const sinRed=()=>Red.activa?'':'<p class="nota">Falta conectar Firebase para jugar con varios celulares. Mientras tanto puedes usar "Un solo celular".</p>';
const crear=()=>bar('Crear sala')+`<main class="wrap">${sinRed()}${nota()}${yoForm()}</main>${foot('crear',cargando||'Abrir la sala',!!cargando||!Red.activa)}`;
const unir=()=>bar('Unirme')+`<main class="wrap">${sinRed()}${nota()}<label><span class="lbl">Código de la sala</span><input id="codigo" class="codigo" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23" value="${esc(codigo)}"></label>${yoForm()}</main>${foot('unir',cargando||'Entrar a la mesa',!!cargando||!Red.activa||codigo.length!==5)}`;
const pagTablero=()=>bar('Tablero para tablet')+`<main class="wrap">${nota()}<p>Deja una tablet al centro: muestra en vivo la clasificación, los movimientos y las gráficas. Solo mira; no ocupa lugar ni cambia nada.</p><label><span class="lbl">Código de la sala</span><input id="codigo" class="codigo" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23" value="${esc(codigo)}"></label></main>${foot('abrirTablero',cargando||'Mostrar la partida',!!cargando||!Red.activa||codigo.length!==5)}`;
const uno=()=>bar('Un solo celular')+`<main class="wrap"><p>Tú capturas los dados de todos. La app te va diciendo de quién sigue.</p>${yoForm()}</main>${foot('uno','Armar la mesa')}`;
function practica(){return bar('Practicar')+`<main class="wrap">${yoForm()}<div><p class="lbl">¿Cuántos juegan, contándote?</p><div class="nums">${[2,3,4,5,6,7,8,9,10].map(n=>btn('np:'+n,n,'line'+((L.np||4)===n?' on':''),`aria-pressed="${(L.np||4)===n}"`)).join('')}</div></div></main>${foot('practica','Empezar a practicar')}`}
function historial(){
  return bar('Historial')+`<main class="wrap">${L.log.length?L.log.map(x=>{const T=x.names.map((_,j)=>x.rounds.reduce((a,q)=>a+q[j],0)),mx=Math.max(...T),W=x.names.filter((_,j)=>T[j]===mx);
    return `<details><summary><span><strong>${W.length>1?'Empate: ':'Ganó '}${esc(W.join(' y '))}</strong><br><span class="soft">${new Date(+x.id).toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})}, ${x.names.length} jugadores</span></span><b>${num(mx)}</b></summary>${tablaRondas(x.rounds,x.seat,x.names,x.rounds.length)}</details>`}).join('')+btn('hoja:borrar','Borrar historial','warn'):`<div class="vacio"><img src="img/pandas/c.webp" alt=""><h2>Todavía no hay partidas</h2><p class="soft">Al terminar las 10 rondas, el resultado se guarda aquí.</p></div>`}</main>`;
}
function reglas(){
  const T={y:[['y',6],['y',8]],p:[['p',8],['p',12]],b:[['b',6],['b',8],['b',12],['b',6,1]],r:[['r',6],['r',8]],g:[['g',20]],c:[['c',6]],k:[['k',12]]};
  const W={y:'Se suman. El total más alto se queda el panda.',p:'Se suman y el resultado vale doble.',b:'Se suman. Si tienes al menos uno con brillitos, todo el azul vale doble.',r:'Los números blancos suman y los negros restan. Luego se multiplica por cuántos rojos tienes.',g:'Se suman. Es el dado con los números más altos.',c:'Se suman. Te dejan intercambiar un dado con otro jugador.',k:'Se suman. Se prestan por una ronda a los puntajes más bajos.'};
  return bar('Cómo se juega')+`<main class="wrap"><p>Empiezas con un dado amarillo y ganas uno nuevo cada ronda. Después de <b>10 rondas</b>, gana quien sumó más puntos.</p>
  <section><h2>Cada ronda</h2><ol class="how"><li><b>Tiren todos sus dados.</b> Comparen primero los amarillos. Si hay empate en el más alto, todos repiten los amarillos.</li><li><b>Sumen por color.</b> La app hace la cuenta y te explica cómo salió.</li><li><b>Repartan los rosas</b> a los puntajes más bajos. En empate, va primero quien está a la derecha del panda.</li><li><b>Intercambien</b>, solo si alguien tiene transparentes. Empieza la izquierda del panda.</li><li><b>Escojan dado nuevo</b> de los que salieron de la bolsa: uno más que jugadores. Va primero el amarillo más alto.</li></ol></section>
  <section><h2>Qué vale cada color</h2>${ORDEN.map(c=>`<div class="clan" style="--c:${C[c].bg}"><img src="img/pandas/${c}.webp" alt=""><div><h3>${C[c].n}</h3><div class="op">${T[c].map(t=>die(dt(t),t[1])).join('')}</div><p>${W[c]}</p></div></div>`).join('')}</section>
  <section><h2>La última ronda</h2><p>En la ronda 10 solo se tira y se suma: ya no hay desempate, rosas, intercambios ni dado nuevo.</p></section></main>`;
}
function ajustes(){
  const g=usuario&&!usuario.isAnonymous;
  return bar('Configuración')+`<main class="wrap">${nota()}<section class="set"><div>${sw('guia','Explicar mi puntaje','Muestra la operación de cada color al capturar.')}</div><div>${sw('cuenta','Contar los dados de la bolsa','Muestra cuántos quedan al escoger dado.')}</div><div>${sw('sonido','Sonidos')}</div><div>${sw('anim','Animaciones')}</div></section>
  <section><h2>Tema</h2><div class="seg">${['auto','claro','oscuro'].map(t=>btn('tema:'+t,{auto:'Auto',claro:'Claro',oscuro:'Oscuro'}[t],'line'+(L.tema===t?' on':''),`aria-pressed="${L.tema===t}"`)).join('')}</div></section>
  ${Red.activa?`<section><h2>Tu cuenta</h2>${g?`<p>Entraste como <b>${esc(usuario.email||usuario.displayName||'Google')}</b>. Tu historial te sigue a cualquier celular.</p>${btn('cerrarSesion','Cerrar sesión','line')}`:`<p class="soft">No necesitas cuenta para jugar. Con Google, tu historial te sigue si cambias de celular.</p>${btn('google',cargando||'Conectar con Google','line',cargando||L.room?'disabled':'')}${L.room?'<p class="soft">Sal de la sala para conectarla.</p>':''}`}</section>`:''}
  <p class="soft">App no oficial hecha por jugadores. Panda Royale pertenece a sus autores y editorial.</p></main>`;
}

// ---------- Mesa ----------
const PC=j=>G().pl[j];
// El de este celular queda abajo; los demás siguen hacia su izquierda
const vuelta=()=>{const a=G().seat,i=Math.max(0,a.indexOf(mio()));return [...a.slice(i),...a.slice(0,i)]};
function oval(){
  const g=G(), V=vuelta(), n=V.length;
  return `<div class="oval${n>7?' muchos':''}" data-seats>${V.map((j,i)=>{const a=Math.PI/2+2*Math.PI*i/n;return btn('jug:'+j,`${cara(g.pl[j],ausente(j)?'off':'')}<span>${esc(nm(j))}</span>`,'silla',`style="left:${50+39*Math.cos(a)}%;top:${50+38*Math.sin(a)}%" aria-label="${esc(nm(j))}, lugar ${i+1}"`)}).join('')}<div class="mid"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 34A17 17 0 1 1 38 34" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M46 28 38 42 28 30Z" fill="currentColor"/></svg>La mesa corre hacia la izquierda de cada quien</div></div>`;
}
const enlace=()=>location.origin+location.pathname+'?sala='+L.room;
function qr(){try{const q=qrcode(0,'M');q.addData(enlace());q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x} ${y}h1v1h-1z`;return `<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="Código QR para entrar a la sala"><path fill="#fff" d="M-3-3h${n+6}v${n+6}H-3z"/><path d="${p}"/></svg>`}catch(e){return ''}}
function lobby(){
  const g=G(), n=g.pl.length, K=R.rosas(Math.max(2,n)), H=host();
  return `<header class="top"><div class="wrap"><div class="row"><h1>${n<2?'Arma la mesa':`${n} en la mesa`}</h1>${btn('menu',ic('menu'),'chip ico','aria-label="Menú"')}</div></div></header>
  <main class="wrap">${nota()}${enLinea()?`<section class="invita"><div><p class="lbl">Código de la sala</p><p class="codigazo">${esc(L.room)}</p>${btn('compartir',ic('share')+'Compartir','line')}</div>${qr()}</section><p class="soft">¿Tienes una tablet? Ponla al centro y elige "Tablero para tablet" con este mismo código.</p>`:''}
  <p>${n<2?(enLinea()?'Comparte el código o el QR. Cada quien aparece aquí al entrar.':'Agrega a los demás jugadores.'):H?'Acomoden los lugares como están sentados: arrastra a cada quien. El orden decide turnos y desempates.':'El anfitrión acomoda los lugares y empieza la partida.'}</p>${oval()}
  ${H&&n<10?btn('hoja:agregar',ic('plus')+(enLinea()?'Agregar a alguien sin celular':'Agregar jugador'),'line'):''}
  ${n>1?`<section><h2>Preparen los dados</h2><ul class="kit"><li>${die(dt(['y',6]),n)}<span><b>${n} amarillos de 6 caras</b><br>Uno para cada jugador.</span></li><li>${die(dt(['k',12]),K)}<span><b>${K===1?'1 dado rosa':K+' dados rosas'}</b><br>A un lado, para los puntajes más bajos.</span></li><li><img src="img/bolsa.webp" alt=""><span><b>Los otros 92 dados, a la bolsa</b><br>Los rosas y amarillos de 6 que sobren se quedan en la caja.</span></li></ul></section>`:''}</main>
  ${H?foot('empezar',n<2?'Faltan jugadores':'Empezar la partida',n<2):`<footer><div class="wrap one"><p class="esp">Esperando a ${esc(g.pl.find(p=>p.uid===g.host)?.name||'el anfitrión')}…</p></div></footer>`}`;
}
// Alguien llegó con la partida empezada, o perdió su sesión: recupera su lugar
function quien(){
  const g=G(), O=g.seat.filter(j=>!g.pl[j].bot&&(!g.pl[j].uid||ausente(j)));
  return `<header class="top"><div class="wrap"><h1>¿Quién eres?</h1></div></header><main class="wrap">${nota()}<p>${g.phase==='lobby'?'La mesa ya está llena.':'La partida ya empezó.'} ${O.length?'Si uno de estos lugares es tuyo, tócalo para recuperarlo.':'No hay lugares libres, pero puedes ver la tabla.'}</p>
  <nav class="nav">${O.map(j=>btn('tomar:'+j,`${cara(g.pl[j])}<span>${esc(g.pl[j].name)}<small>${g.pl[j].uid?'Se desconectó':'Juega sin celular'}</small></span>${ic('go')}`)).join('')}</nav>${btn('mirar','Solo mirar el tablero','line')}${btn('olvidar','Salir','line')}</main>`;
}

// ---------- Encabezado de la partida ----------
const TIT={y:'Tiren sus dados',rest:'Demás colores',res:'Resultados',trade:'Intercambios',draft:'Dado nuevo'};
const hecho=j=>{const g=G();return g.phase==='trade'?g.trade.order.indexOf(j)<g.trade.i:g.phase!=='end'&&!espera(j)};
function pasos(){
  const g=G(), P=g.round===RONDAS?['y']:['y','rest','res',...(R.conTransp(g).length||g.phase==='trade'?['trade']:[]),'draft'], i=P.indexOf(g.phase);
  return `<div class="steps" role="img" aria-label="Paso ${i+1} de ${P.length}">${P.map((x,k)=>`<i class="${k<i?'past':k===i?'now':''}"></i>`).join('')}</div>`;
}
function head(){
  const g=G(), n=g.pl.length, j=J();
  return `<header class="top juego"><div class="wrap"><div class="row"><div><p class="sub">Ronda ${g.round} de ${RONDAS}${enLinea()?` · Sala ${esc(L.room)}`:''}</p><h1>${TIT[g.phase]}</h1></div><div class="row">${btn('ir:tabla','Tabla','chip')}${btn('menu',ic('menu'),'chip ico','aria-label="Menú"')}</div></div>${pasos()}
  <div class="seats" style="--n:${n>5?Math.ceil(n/2):n}">${g.seat.map(k=>btn('jug:'+k,`${cara(g.pl[k],(hecho(k)?'ok ':'')+(g.phase==='trade'&&espera(k)?'turno ':'')+(ausente(k)?'off ':''),g.panda===k?PANDA:'')}<span>${esc(nm(k))}</span><b>${num(R.total(g,k))}</b>`,k===j?'yo':'',`aria-label="${esc(nm(k))}, ${pts(R.total(g,k))}${hecho(k)?', ya terminó':''}${ausente(k)?', desconectado':''}"`)).join('')}</div></div></header>${avisos()}`;
}
function avisos(){
  let h=nota();const g=G();
  if(enLinea()&&!Red.conectado&&conexionLenta)h+='<p class="nota" role="status">Sin conexión. Lo que captures se conserva y se envía al volver.</p>';
  if(enLinea()&&sinHost&&mio()>=0)h+=`<div class="nota row"><span>${esc(g.pl.find(p=>p.uid===g.host)?.name||'El anfitrión')} (anfitrión) se desconectó.</span>${btn('tomarHost','Tomar el control','line')}</div>`;
  return h?`<div class="wrap avisos">${h}</div>`:'';
}
// Cuando un celular captura por varios, se deja claro de quién es el turno
const deQuien=j=>mios().length>1||act!=null?`<div class="dequien">${cara(PC(j))}<h2>${j===mio()?'Tus dados':'Dados de '+esc(PC(j).name)}</h2></div>`:'';
const faltan=()=>{const g=G();return g.phase==='trade'?[g.trade.order[g.trade.i]]:g.seat.filter(espera)};
function esperando(extra=''){
  const f=faltan(), off=f.filter(ausente);
  return `<section class="espera"><div class="fila">${f.slice(0,5).map(j=>cara(PC(j),ausente(j)?'off':'turno')).join('')}</div><h2>${f.length>3?`Faltan ${f.length} jugadores`:'Falta '+lista(f)}</h2>${off.length?`<p>${lista(off)} ${off.length>1?'están desconectados':'está desconectado'}. ${host()?'Toca su panda arriba para capturar por esa persona.':'El anfitrión puede capturar por esa persona.'}</p>`:'<p class="soft">Al terminar todos, avanzamos solos.</p>'}${extra}</section>`;
}

// ---------- Captura ----------
function captura(){
  const g=G(), j=J();if(j<0)return mirando();
  const rd=!espera(j), p=conBorrador(j), D=porCapturar(g,j), d=rd?null:elegido(j), n=vacios(j).length, am=g.phase==='y'&&g.round<RONDAS;
  const ult=PC(j).dice[PC(j).dice.length-1], pk=(g.picks[g.round-1]||{})[j], nuevo=pk!=null&&!g.redo&&(!rd||!D.length)&&R.mismo(ult,BOLSA[pk])&&(g.phase==='y'||ult.c!=='y');
  return `<main class="wrap">${deQuien(j)}${am?`<p class="soft">Primero los amarillos: con ellos se decide el panda.${g.redo&&g.fix==null?' Es la repetición por empate.':''}</p>`:g.round===RONDAS?'<p class="soft">Última ronda: solo se tira y se suma.</p>':''}
  <div class="tray">${dados(p).map(x=>{const on=D.some(q=>q.id===x.id);return btn('sel:'+x.id,die(x),'die'+(d&&x.id===d.id?' sel':''),`${!on||rd?'disabled':''} aria-pressed="${!!d&&x.id===d.id}" aria-label="${dname(x)}, ${x.v==null?'sin número':(resta(x)?'menos ':'')+x.v}"`)}).join('')}</div>
  ${nuevo?`<p class="soft">Dado nuevo: <b>${dname(ult)}</b>. ${btn('hoja:otro','¿No es ese?','liga')}</p>`:''}
  ${d?`<section class="pide" style="--c:${C[d.c].bg}"><div class="quees"><div><h2>${dname(d)}</h2><p>${ruleOf(d)}</p></div><img src="img/pandas/${clanDe(d)}.webp" alt=""></div>
  <div class="pad c${d.s}">${Array.from({length:d.s},(_,i)=>{const x={...d,v:i+1};return btn('v:'+(i+1),die(x),valor(d,j)===i+1?'hit':'',`aria-label="${resta(x)?'menos ':''}${i+1}"`)}).join('')}</div></section>`:rd?esperando():'<p class="soft">Ya están todos. Revisa y avisa que terminaste; toca un dado si quieres corregirlo.</p>'}
  ${n&&g.local&&g.pl.some(q=>q.bot)?btn('azar','Tirar al azar por mí','line'):''}${d||!L.guia?'':explica(p)}</main>
  <footer><div class="wrap"><div><div class="soft">Esta ronda</div><div class="big">${num(R.puntos(p))}</div></div>${rd?(D.length?btn('corregir','Corregir','line alto',ocupado?'disabled':''):'<span></span>'):btn('listo',ocupado?'Enviando…':n?(n===1?'Falta 1 número':`Faltan ${n} números`):am?'Terminé mis amarillos':'Terminé mi captura','main',n||ocupado?'disabled':'')}</div></footer>`;
}
const signed=a=>a.map((n,i)=>i?(n<0?' − ':' + ')+Math.abs(n):num(n)).join('');
function explica(p){
  const cs=ORDEN.filter(c=>dados(p).some(d=>d.c===c&&d.v!=null));if(!cs.length)return '';
  const rows=cs.map(c=>{
    let d=dados(p).filter(x=>x.c===c&&x.v!=null), n=d.length, x=1, why='Se suma tal cual.';
    if(c==='p'){x=2;why='Los morados siempre valen doble.'}
    if(c==='b'){const g=p.dice.some(q=>q.c==='b'&&q.g);x=g?2:1;why=g?'Hay uno con brillitos: todo el azul vale doble.':'Se suma tal cual. Con uno de brillitos valdría doble.'}
    if(c==='k')why='Se suma tal cual. Tocó por el puntaje bajo de la ronda pasada.';
    if(c==='r'){d=[...d].sort((a,b)=>resta(a)-resta(b));x=n;const w=d.some(q=>!resta(q)),k=d.some(resta);why=(w&&k?'Los blancos suman y los negros restan. ':w?'Los blancos suman. ':'Los negros restan. ')+(n>1?`Son ${n} rojos, por eso se multiplica por ${n}.`:'Es 1 rojo, por eso es por 1.')}
    const mul=x>1||c==='r', par=mul&&n>1;
    return `<li><div class="calc"><i class="dot" style="background:${C[c].bg}"></i><strong>${C[c].n}</strong><b>${num(puntosColor(p,c))}</b></div><div class="op">${par?'<span>(</span>':''}${d.map((q,i)=>(resta(q)?'<span>−</span>':i?'<span>+</span>':'')+die(q)).join('')}${par?'<span>)</span>':''}${mul?`<span>× ${x}</span>`:''}</div><p class="soft">${why}</p></li>`});
  const T=cs.map(c=>puntosColor(p,c));
  return `<section><h2>Cómo salió el puntaje</h2><ul class="exp">${rows.join('')}</ul><div class="calc total"><strong>${cs.length>1?signed(T)+' =':'Total'}</strong><b>${num(R.puntos(p))}</b></div></section>`;
}
// ---------- Tablero ----------
let marca=0,tocado=0;
// En la tablet, con más de 6 jugadores, el panel rota solo; si alguien lo toca, espera un minuto
setInterval(()=>{const g=G();if(!mirar||!g||g.pl.length<7||!g.hist.length||pop.open||sheet||Date.now()-tocado<60000)return;const m=['graf','ronda','color'];L.modo=m[(m.indexOf(L.modo)+1)%3];marca=0;draw()},15000);
const TB=window.Tablero({G,C,esc,num,plus,nm,die,dt,cara,btn,heat,lista,ausente,espera,PANDA,pts,ic});
const tablero=vuelve=>TB.pagina({sala:L.room,qr:L.room&&G().phase==='lobby'?qr():'',oval:G().phase==='lobby'?oval():'',pasos:['lobby','end'].includes(G().phase)?'':pasos(),modo:L.modo,marca:Math.min(marca,G().hist.length),vuelve});
const mirando=()=>`<main class="wrap"><p class="soft">Estás mirando la partida.</p>${esperando()}${G().hist.length?ranking():''}</main>`;

// ---------- Resultados, intercambio y dado nuevo ----------
function ranking(fin){
  const g=G(), h=g.hist[g.hist.length-1], T=g.pl.map((_,j)=>R.total(g,j)), max=Math.max(1,...T);
  return `<ol class="ranks">${[...g.seat].sort((a,b)=>T[b]-T[a]).map(j=>{const now=Math.max(0,h.tot[j]),old=Math.max(0,T[j]-now);return `<li><div class="row"><span class="quienes"><em>${T.filter(t=>t>T[j]).length+1}</em>${cara(g.pl[j],'',!fin&&h.panda===j?PANDA:'')}<span><strong>${esc(nm(j))}</strong>${!fin&&h.pink.includes(j)?'<span class="tag">Recibe rosa</span>':''}</span></span><span><span class="soft">${plus(h.tot[j])}</span> <b>${num(T[j])}</b></span></div>
  <div class="bar"><i style="width:${old/max*100}%"></i><i style="width:${now/max*100}%"></i></div>${fin||!g.pl[j].dice.some(d=>d.v!=null)||g.phase!=='res'?'':`<div class="mini">${dados(g.pl[j]).map(d=>die(d)).join('')}</div>`}</li>`}).join('')}</ol>`;
}
function resultados(){
  const g=G(), h=g.hist[g.hist.length-1], K=R.rosas(g.pl.length), o=R.ordenRosas(g,h.tot,h.panda), corte=h.tot[o[K-1]], emp=g.seat.filter(j=>h.tot[j]===corte).length>1&&h.tot[o[K]]===corte, m=mios(), falta=m.some(espera);
  return `<main class="wrap">${bolsa('Aún no tiren','Falta sacar dados de la bolsa y tomar el nuevo.','chica')}${ranking()}<p>${K>1?`Los ${K} dados rosas van a los puntajes más bajos`:'El dado rosa va al puntaje más bajo'}: <b>${lista(h.pink)}</b>.${emp?` Hubo empate en ${num(corte)}: va primero quien está a la derecha del panda y sigue contra el reloj.`:''}</p>
  ${host()?'<p class="soft">¿Alguien capturó mal? Toca su panda arriba para corregir la ronda.</p>':''}${falta||!m.length?'':esperando(host()?btn('sinEsperar','Seguir sin esperar','line'):'')}</main>${falta?foot('visto','Ya los vi, seguir'):''}`;
}
const bitacora=log=>log&&log.length?`<ul class="log">${log.map(l=>`<li class="row"><span>${esc(nm(l.a))} ${l.a===mio()?'cambiaste tu':'cambió su'} transparente por ${l.b===mio()?'<b>uno tuyo</b>':'uno de '+esc(PC(l.b).name)}</span>${die(dt(l.d),l.d[1])}</li>`).join('')}</ul>`:'';
function cambio(){
  const g=G(), t=g.trade, j=t.order[t.i], my=puedo(j)&&(mios().includes(j)||act===j), n=libres(g,j).length;
  return `<main class="wrap"><p class="soft">Turnos, desde la izquierda del panda: ${lista(t.order.filter(k=>g.pl[k].dice.some(d=>d.c==='c')||t.order.indexOf(k)<t.i))}.</p>${bitacora(t.log)}
  ${my?`${deQuien(j)}<section><h2>${n===1?'1 transparente':n+' transparentes'} para cambiar</h2><p class="soft">Toca el dado que quieras a cambio. El número indica las caras.</p>
  ${g.seat.filter(k=>k!==j).map(k=>{const D=dados({dice:g.pl[k].dice}).filter(d=>d.c!=='c');return D.length?`<h3>${esc(nm(k))}</h3><div class="tray">${D.map(d=>btn('elige:'+d.id,die(d,d.s),'die'+(elige===d.id?' sel':''),`aria-pressed="${elige===d.id}" aria-label="${dname(d)}, de ${esc(nm(k))}"`)).join('')}</div>`:''}).join('')}</section>`:esperando()}</main>
  ${my?`<footer><div class="wrap dos">${btn('pasar',t.log.some(l=>l.a===j)?'Terminar':'No cambiar','line alto',ocupado?'disabled':'')}${btn('cambiar',ocupado?'Enviando…':elige?'Cambiar por este':'Elige un dado','main',!elige||ocupado?'disabled':'')}</div></footer>`:''}`;
}
const selector=(a,on,sinY)=>`<p class="soft">El número indica las caras${L.cuenta?'; abajo, cuántos quedan en la bolsa':''}.</p>${ORDEN.filter(c=>c!=='k'&&!(sinY&&c==='y')).map(c=>`<div class="fam"><span>${C[c].n}</span><div>${BOLSA.map((t,i)=>[t,i]).filter(([t])=>t[0]===c).sort((x,y)=>x[0][2]-y[0][2]||x[0][1]-y[0][1]).map(([t,i])=>{const q=R.quedan(G(),t);return btn(a+':'+i,die(dt(t),t[1])+(L.cuenta?Math.max(0,q):''),on===i?'sel':'',`aria-pressed="${on===i}" aria-label="${dname(dt(t))}${L.cuenta?', quedan '+q:''}"`)}).join('')}</div></div>`).join('')}`;
// Recordatorio de la bolsa: se ve pero no interrumpe ni pide confirmar
const bolsa=(t,sub,cls='')=>`<div class="bolsa ${cls}" role="status"><img src="img/bolsa.webp" alt=""><p><b>${t}</b>${sub}</p></div>`;
function dadoNuevo(){
  const g=G(), d=g.draft, k=g.picks[g.round], j=J(), ve=j>=0&&(espera(j)||elige!=null);
  const ev=g.ev.find(e=>e.k==='draft'&&e.r===g.round);
  return `<main class="wrap">${bolsa(`Saquen ${g.pl.length+1} dados de la bolsa`,'Todavía no tiren: primero cada quien toma uno.')}${ev&&ev.log&&ev.log.length?`<section><h2>Cambios de esta ronda</h2>${bitacora(ev.log)}</section>`:''}<section><h2>Orden para tomar el dado</h2><p class="soft">Del amarillo más alto al más bajo. Registrarlo no lleva turno: hazlo en cuanto tengas el tuyo.</p>
  <ol class="orden" style="--n:${g.pl.length>5?Math.ceil(g.pl.length/2):g.pl.length}">${d.order.map(q=>`<li>${k[q]!=null?die(dt(BOLSA[k[q]]),BOLSA[k[q]][1]):cara(PC(q))}<span>${esc(nm(q))}</span><small>Amarillo ${d.y[q]}</small></li>`).join('')}</ol></section>
  ${ve?`${deQuien(j)}<section><h2>¿Qué dado ${j===mio()||(g.local&&mios().length===1)?'elegiste':'eligió '+esc(PC(j).name)}?</h2>${selector('elige',elige!=null?elige:k[j])}</section>`:esperando()}</main>
  ${ve?foot('escoger',elige!=null?'Me quedo con este':'Elige tu dado',elige==null):j>=0?`<footer><div class="wrap one">${btn('otraVez','Cambiar mi elección','line alto')}</div></footer>`:''}`;
}
function fin(){
  const g=G(), T=g.pl.map((_,j)=>R.total(g,j)), mx=Math.max(...T), w=g.seat.filter(j=>T[j]===mx), solo=w.length===1&&w[0]===mio();
  return `<header class="top final"><div class="wrap"><img src="img/pandas/${g.pl[w[0]].av}.webp" alt=""><div><p class="sub">Después de ${RONDAS} rondas</p><h1>${w.length>1?`Empate: ${lista(w)}`:solo?'¡Ganaste!':'Ganó '+esc(g.pl[w[0]].name)}</h1><p class="big">${num(mx)}</p></div></div></header>
  <div class="conf" aria-hidden="true">${Array.from({length:24},(_,i)=>`<i style="left:${i*4.200}%;background:${C[ORDEN[i%7]].bg};animation-delay:${(i*7%13)/9}s"></i>`).join('')}</div>
  <main class="wrap">${nota()}${ranking(true)}${host()?btn('revancha','Revancha con los mismos','main')+'<p class="soft">¿Un error en la última ronda? Ábrela desde la Tabla, tocando a la persona.</p>':enLinea()?'<p class="soft">El anfitrión puede dar revancha; no cierres esta pantalla.</p>':''}${btn('ir:tabla','Ver la tabla completa','line')}${btn('salir','Ir al inicio','line')}</main>`;
}
// Color por lugar en la fila: verde el más alto, rojo el más bajo. Por lugar y no por diferencia,
// para que un puntaje disparado no pinte de rojo a todos los demás.
function heat(v){
  const u=[...new Set(v)].sort((a,b)=>a-b);if(u.length<2)return v.map(()=>'');
  return v.map(q=>{const t=(v.filter(x=>x<q).length+(v.filter(x=>x===q).length-1)/2)/(v.length-1),lo=q===u[0],hi=q===u[u.length-1],k=lo?0:hi?1:t,m=Math.round(Math.abs(k-.5)*200);return `background:color-mix(in srgb,var(--${k<.5?'lo':'hi'}) ${m}%,var(--med))${hi?';font-weight:700':''}`});
}
function tablaRondas(rounds,seat,names,n){
  const T=names.map((_,j)=>rounds.reduce((a,q)=>a+q[j],0)),w=heat(T);
  return `<div class="scroll"><table style="min-width:${(names.length+1)*48}px"><thead><tr><th scope="col">R</th>${seat.map(j=>`<th scope="col">${esc(names[j])}</th>`).join('')}</tr></thead><tbody>${Array.from({length:n},(_,i)=>{const q=rounds[i],h=q?heat(q):[];return `<tr><th scope="row">${i+1}</th>${seat.map(j=>`<td style="${h[j]||''}">${q?num(q[j]):''}</td>`).join('')}</tr>`}).join('')}</tbody><tfoot><tr><th scope="row">Σ</th>${seat.map(j=>`<td style="${rounds.length?w[j]:''}">${num(T[j])}</td>`).join('')}</tr></tfoot></table></div>`;
}
let hojaDe=null;
function tabla(){
  const g=G(), k=hojaDe!=null&&g.pl[hojaDe]?hojaDe:Math.max(0,J()), P=Object.keys(g.picks).filter(r=>g.pl.some((_,j)=>g.picks[r][j]!=null));
  return bar('Tabla')+`<main class="wrap"><section><h2>Puntos por ronda</h2>${tablaRondas(g.hist.map(h=>h.tot),g.seat,g.pl.map((_,j)=>nm(j)),RONDAS)}<div class="leg"><span>Más bajo</span><i></i><span>Más alto</span></div></section>
  <section><h2>Hoja por color</h2><div class="seg varios">${g.seat.map(j=>btn('hojaDe:'+j,esc(nm(j)),'line'+(j===k?' on':''),`aria-pressed="${j===k}"`)).join('')}</div><table><thead><tr><th scope="col">R</th>${ORDEN.map(c=>`<th scope="col" aria-label="${C[c].n}"><i class="dot" style="background:${C[c].bg}"></i></th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${g.hist.map((h,i)=>`<tr><th scope="row">${i+1}</th>${ORDEN.map(c=>`<td>${h.by[k][c]==null?'':num(h.by[k][c])}</td>`).join('')}<td class="best">${num(h.tot[k])}</td></tr>`).join('')}</tbody></table>${g.hist.length?'':'<p class="soft">Se llena al cerrar cada ronda.</p>'}</section>
  ${P.length?`<section><h2>Qué eligió cada quien</h2><div class="scroll"><table style="min-width:${(g.pl.length+1)*48}px"><thead><tr><th scope="col">R</th>${g.seat.map(j=>`<th scope="col">${esc(nm(j))}</th>`).join('')}</tr></thead><tbody>${P.map(r=>`<tr><th scope="row">${r}</th>${g.seat.map(j=>{const i=g.picks[r][j];return `<td>${i!=null?die(dt(BOLSA[i]),BOLSA[i][1]):''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></section>`:''}
  <section><h2>Orden de la mesa</h2>${host()&&g.phase!=='end'?'<p class="soft">Arrastra para cambiar lugares.</p>':''}${oval()}</section>
  <section><h2>Dados de cada quien</h2>${g.seat.map(j=>`<h3>${esc(nm(j))}</h3><div class="mini">${dados(g.pl[j]).map(d=>die(d,d.s)).join('')}</div>`).join('')}</section></main>`;
}

// ---------- Avisos entre fases ----------
// Vienen dentro de la partida (g.ev), así todos ven los mismos aunque su celular haya estado apagado.
const popup=(t,body,cta,arte='')=>mirar?`<div class="pop">${arte}<h2 id="popT">${t}</h2>${body}${btn('cerrarAviso','Cerrar','line')}<i class="cuenta"${G().phase==='end'?' style="animation-duration:15s"':''}></i></div>`:`<div class="pop">${arte}<h2 id="popT">${t}</h2>${body}${btn('cerrarAviso',cta,'main')}</div>`;
const arte=k=>`<img class="arte" src="img/pandas/${k}.webp" alt="">`;
const amarillos=(y,top)=>`<div class="yel">${G().seat.map(j=>`<div class="${y[j]===top?'win':''}"><b>${y[j]}</b>${esc(nm(j))}</div>`).join('')}</div>`;
const AV={
  start:()=>popup('Ronda 1',`<p>Todos empiezan con un dado amarillo. Tírenlo y capturen su número.</p>`,'Tirar mi dado',arte('y')),
  tie(e){const top=Math.max(...e.y);return popup(`Empate en ${top}`,`${amarillos(e.y,top)}<p>Empataron ${lista(G().seat.filter(j=>e.y[j]===top))}. Todos vuelven a tirar solo sus amarillos.</p>`,'Volver a tirar amarillos')},
  panda(e){return popup(e.w===mio()?'Te quedas el panda':`${esc(PC(e.w).name)} se queda el panda`,amarillos(e.y,Math.max(...e.y)),'Seguir','<img class="corona-xl" src="img/panda.webp" alt="">')},
  end(){const g=G(),T=g.pl.map((_,j)=>R.total(g,j)),mx=Math.max(...T),w=g.seat.filter(j=>T[j]===mx);return popup(`${w.length>1?'Empate: ':'Ganó '}${lista(w)}`,`<p class="big">${pts(mx)}</p>`,'',arte(g.pl[w[0]].av))},
  res(){const g=G(),h=g.hist[g.hist.length-1];if(!h)return '';
    if(mirar){const O=[...g.seat].sort((a,b)=>h.tot[b]-h.tot[a]),w=O.filter(j=>h.tot[j]===h.tot[O[0]]);return popup(`${lista(w)} ${w.length>1?'ganaron':'ganó'} la ronda ${g.hist.length}`,`<div class="yel">${O.map(j=>`<div class="${w.includes(j)?'win':''}"><b>${plus(h.tot[j])}</b>${esc(nm(j))}</div>`).join('')}</div>`,'',arte(g.pl[w[0]].av))}const m=mios(),j=m.length===1?m[0]:-1;
    if(j<0)return popup(`Ronda ${g.hist.length} cerrada`,`<p>${h.pink.length>1?'Los rosas son':'El rosa es'} para ${lista(h.pink)}.</p>`,'Ver cómo quedaron');
    const T=g.pl.map((_,k)=>R.total(g,k)),pk=h.pink.includes(j);return popup(`${plus(h.tot[j])} en la ronda ${g.hist.length}`,`<p>Vas en el lugar ${T.filter(t=>t>T[j]).length+1} con ${pts(T[j])}.</p><p>${pk?'<b>Te toca un dado rosa</b> para la próxima ronda.':(h.pink.length>1?'Los rosas son':'El rosa es')+` para ${lista(h.pink)}.`}</p>`,'Ver cómo quedaron todos',pk?arte('k'):'')},
  trade(){const c=R.conTransp(G());return popup('Hay intercambios',`<p>${c.length===1&&c[0]===mio()?'Solo tú tienes transparente.':`Tiene transparente: ${lista(c)}.`} Puede cambiarlo por un dado de cualquier otro jugador, menos los rosas.</p>`,'Entendido',arte('c'))},
  draft(e){return popup('Saquen de la bolsa',`${e.log?bitacora(e.log)||'<p>Nadie cambió dados esta vez.</p>':''}<p>Son ${G().pl.length+1} dados. Todavía no tiren.</p>${G().draft?`<ol class="fila-orden">${G().draft.order.map(j=>`<li>${cara(PC(j))}${esc(nm(j))}</li>`).join('')}</ol>`:''}`,'Escoger dado','<img class="arte" src="img/bolsa.webp" alt="">')},
  round(e){const g=G(),k=g.picks[e.r-1]||{},j=mio()>=0?mio():-1,h=g.hist[e.r-2],a=j>=0&&k[j]!=null?clanDe(dt(BOLSA[k[j]])):null;
    return popup(e.r===RONDAS?'Última ronda':'Ronda '+e.r,`<div class="hero">${g.seat.map(q=>`<div>${k[q]!=null?die(dt(BOLSA[k[q]]),BOLSA[k[q]][1]):''}${esc(nm(q))}</div>`).join('')}</div>${h&&h.pink.length?`<p><span class="tag">${h.pink.length>1?'También tiran rosa':'También tira rosa'}: ${lista(h.pink)}</span></p>`:''}<p>${e.r===RONDAS?'Tiren todos sus dados. Aquí ya no hay desempate ni dado nuevo.':'Tiren todos sus dados y capturen primero los amarillos.'}</p>`,'Tirar mis dados',a?arte(a):'')},
  fix(e){return popup('Corrige tu ronda',`<p>El anfitrión reabrió la ronda para que revises los números de ${e.j===mio()?'tus dados':esc(PC(e.j).name)}. Los demás no cambian.</p>`,'Revisar')}
};
function siguienteAviso(){
  const g=G();if(!g||L.view!=='game'||(enLinea()&&mio()<0&&!mirar))return null;
  while(true){const e=g.ev.find(x=>x.n>L.seen);if(!e)return null;
    const viejo=(e.k!=='round'&&e.r<g.round)||(mirar&&g.ev.some(x=>x.n>e.n&&x.k!=='fix')), /* el tablero muestra solo lo más reciente */ ajeno=(e.k==='end'&&!mirar)||(e.k==='draft'&&!mirar)||(e.k==='fix'&&(mirar||!mios().includes(e.j)));
    if(viejo||ajeno||e.r>g.round||g.phase==='lobby'){L.seen=e.n;continue}return e}
}

// ---------- Hojas (menús y confirmaciones) ----------
const seguro=(t,b,a,y)=>`<div class="pop"><h2 id="menuT">${t}</h2><p>${b}</p>${btn(a,y,'main peligro')}${btn('cerrarHoja','Cancelar','line')}</div>`;
let nuevoAv='p';
const HOJA={
  main(){const g=G();return `<h2 id="menuT">Menú</h2><div class="nav">${g.phase==='lobby'?'':item('ir:tabla','table','Tabla de puntos')+item('ir:board','hist','Tablero y gráficas')}${enLinea()?item('compartir','share','Invitar','Sala '+esc(L.room)):''}${item('ir:reglas','book','Cómo se juega')}${item('ir:ajustes','gear','Configuración')}${item('salir','out','Salir al inicio','Puedes volver después')}${host()?item('hoja:terminar','bin',enLinea()?'Terminar para todos':'Abandonar partida','','warn'):''}</div>${btn('cerrarHoja','Seguir','main')}`},
  borrar:()=>seguro('¿Borrar el historial?','Se borran todas tus partidas terminadas. No se puede deshacer.','borrarHistorial','Sí, borrar'),
  terminar:()=>seguro(enLinea()?'¿Terminar para todos?':'¿Abandonar la partida?',enLinea()?'La sala se cierra en todos los celulares y la partida no queda en el historial.':'Se borra esta partida y no queda en el historial.','terminar','Sí, terminar'),
  dejar:()=>seguro('¿Salir del tablero?','La partida sigue en los celulares. Puedes volver con el mismo código.','olvidar','Sí, salir'),
  otra:()=>seguro('¿Empezar otra partida?','Tienes una partida a medias en este celular. Si empiezas otra, se borra.','otraSi','Sí, empezar otra'),
  agregar:()=>`<h2 id="menuT">Agregar jugador</h2><label><span class="lbl">Nombre</span><input id="nuevo" maxlength="12" autocomplete="off"></label><div><p class="lbl">Su panda</p>${avatares('nav',nuevoAv)}</div>${enLinea()?'<p class="soft">Tú vas a capturar sus dados.</p>':''}${btn('agregar','Agregar','main')}${btn('cerrarHoja','Cancelar','line')}`,
  otro:()=>`<h2 id="menuT">¿Qué dado elegiste?</h2><div>${selector('otro',(G().picks[G().round-1]||{})[J()],G().phase==='rest')}</div>${btn('cerrarHoja','Cancelar','line')}`,
  jug(j){const g=G(),p=g.pl[j];if(!p)return '';const H=host(),lob=g.phase==='lobby',cap=['y','rest','draft','trade'].includes(g.phase),estado=p.bot?'Simulado':!enLinea()?'':p.uid?(ausente(j)?'Desconectado':p.uid===g.host?'Anfitrión':'Con su celular'):'Sin celular';
    return `<div class="dequien">${cara(p)}<div><h2 id="menuT">${esc(p.name)}</h2><p class="soft">${[estado,lob?'':pts(R.total(g,j))].filter(Boolean).join(' · ')}</p></div></div>
    ${lob?'':`<div class="mini">${dados(p).map(d=>die(d,d.s)).join('')}</div>`}
    ${lob&&(H||p.uid===yo())?`<label><span class="lbl">Nombre</span><input id="edita" maxlength="12" value="${esc(p.name)}"></label>${avatares('eav',p.av)}`:''}
    ${H&&cap&&!p.bot&&j!==mio()&&espera(j)?btn('capturarPor:'+j,`Capturar por ${esc(p.name)}`,'main'):''}
    ${H&&['res','end'].includes(g.phase)&&!p.bot?btn('reabrir:'+j,`Corregir su ronda ${g.round}`,'line'):''}
    ${H&&g.phase!=='end'?`<div class="two">${btn('mover:-1:'+j,'Mover antes','line')}${btn('mover:1:'+j,'Mover después','line')}</div>`:''}
    ${H&&enLinea()&&p.uid&&p.uid!==g.host&&!ausente(j)?btn('hacerHost:'+j,'Hacer anfitrión','line'):''}
    ${lob&&(H||p.uid===yo())&&p.uid!==g.host&&!(g.local&&j===0)?btn('quitar:'+j,p.uid===yo()?'Salir de la mesa':'Quitar de la mesa','warn'):''}${btn(lob&&(H||p.uid===yo())?'guardarJug:'+j:'cerrarHoja','Listo','line')}`}
};
const menu=document.getElementById('menu'), pop=document.getElementById('pop');
let menuKey='',popKey='',relojAviso=0;
menu.addEventListener('cancel',e=>{e.preventDefault();sheet='';draw()});
menu.addEventListener('click',e=>{if(e.target===menu){sheet='';draw()}});
pop.addEventListener('cancel',e=>e.preventDefault());
function drawMenu(){
  const [k,x]=sheet.split(':');let h=sheet?HOJA[k](x===undefined?undefined:+x):'';if(sheet&&!h)sheet=h='';
  if(sheet!==menuKey||menu.open!==!!sheet){menuKey=sheet;if(menu.open)menu.close();if(sheet){menu.innerHTML=h;menu.showModal();menu.scrollTop=0}}
  else if(sheet&&!menu.contains(document.activeElement&&document.activeElement.matches('input')?document.activeElement:null)){const t=document.createElement('template');t.innerHTML=h;kids(menu,document.importNode(t.content,true))}
}
function drawPop(){
  const e=sheet?null:siguienteAviso(), k=e?e.n+e.k:'';
  if(!k){popKey='';if(pop.open)pop.close();return}
  if(k!==popKey||!pop.open){popKey=k;const h=AV[e.k](e);if(!h){L.seen=e.n;return drawPop()}pop.innerHTML=h;if(pop.open)pop.close();pop.showModal();pop.scrollTop=0;son(e.k==='end'?'fin':e.k==='panda'?'panda':'ronda');
    // Nadie toca la tablet: sus avisos se cierran solos
    clearTimeout(relojAviso);if(mirar)relojAviso=setTimeout(()=>{if(L.seen<e.n){L.seen=e.n;draw()}},e.k==='end'?15000:7000)}
}
// Cambia solo lo distinto, sin rehacer la pantalla (evita parpadeos)
function morph(a,b){
  if(a.isEqualNode(b))return;
  if(a.nodeName!==b.nodeName||a.nodeType!==1||(a.nodeName.toLowerCase()==='svg'&&!a.classList.contains('d'))){a.replaceWith(b);return}
  if(a===document.activeElement&&a.matches('input')){return}
  for(const x of [...a.attributes])if(!b.hasAttribute(x.name))a.removeAttribute(x.name);
  for(const x of b.attributes)if(a.getAttribute(x.name)!==x.value)a.setAttribute(x.name,x.value);
  kids(a,b);
}
function kids(a,b){const X=[...a.childNodes],Y=[...b.childNodes];Y.forEach((n,i)=>X[i]?morph(X[i],n):a.append(n));X.slice(Y.length).forEach(n=>n.remove())}

let shown='',agarrado=false,pendiente=false,conexionLenta=false,turnoAntes='';
const PAG={home,crear,unir,tablero:pagTablero,uno,practica,historial,reglas,ajustes};
function draw(){
  if(agarrado){pendiente=true;return}
  const g=G();if(!g&&['game','tabla','board'].includes(L.view))L.view='home';
  const v=L.view, de=document.documentElement;
  L.tema==='auto'?de.removeAttribute('data-tema'):de.setAttribute('data-tema',L.tema);L.anim?de.removeAttribute('data-anim'):de.setAttribute('data-anim','no');
  L.gira&&(mirar||v==='board')?de.setAttribute('data-gira',''):de.removeAttribute('data-gira');
  const fuera=v==='game'&&enLinea()&&mio()<0&&!mirar;
  if(g&&g.phase==='end')registrar(g);
  const html=PAG[v]?PAG[v]():v==='tabla'?tabla():v==='board'?tablero(true):mirar?tablero(false):fuera?quien():g.phase==='lobby'?lobby():g.phase==='end'?fin():head()+{y:captura,rest:captura,res:resultados,trade:cambio,draft:dadoNuevo}[g.phase]();
  const ap=document.getElementById('app'), k=v+(g&&v==='game'?g.phase+g.round+g.redo+(fuera?'q':'')+(g.phase!=='lobby'&&!fuera?J():''):''), tb=mirar&&v==='game'?'tablero'+(g.phase==='lobby')+!!g.hist.length:k;
  const antes={};document.querySelectorAll('.tb-rank li').forEach(x=>{antes[x.dataset.k]=x.getBoundingClientRect().top});
  if(tb===shown){const t=document.createElement('template');t.innerHTML=html;kids(ap,document.importNode(t.content,true))}
  else{ap.innerHTML=html;shown=tb;scrollTo(0,0);ap.classList.remove('in');void ap.offsetWidth;ap.classList.add('in')}
  // En el tablero, quien cambia de lugar se desliza a su nueva posición
  if(L.anim&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.tb-rank li').forEach(x=>{const d=antes[x.dataset.k]-x.getBoundingClientRect().top;if(d)x.animate([{transform:`translateY(${L.gira?-d:d}px)`},{transform:'none'}],{duration:900,easing:'cubic-bezier(.3,1.2,.4,1)'})});
  if(g&&v==='game'&&!mirar&&g.phase==='draft'){const q=R.momento(g);if(q!==turnoAntes)son('turno');turnoAntes=q}
  // Sonido cuando te toca intercambiar
  if(g&&v==='game'&&g.phase==='trade'){const q=R.momento(g)+g.trade.i;if(q!==turnoAntes&&mios().includes(g.trade.order[g.trade.i])){son('turno')}turnoAntes=q}
  drawPop();drawMenu();guardar();vigilar();bots();despierto();
}
// Guarda el resultado en este celular y, si hay sesión, en la nube. Si se corrige la última ronda, se reemplaza.
function registrar(g){
  const x={id:g.id,names:g.pl.map(p=>p.name),seat:g.seat,rounds:g.hist.map(h=>h.tot)}, i=L.log.findIndex(q=>q.id===x.id), t=JSON.stringify(x);
  if(i>=0&&JSON.stringify(L.log[i])===t)return;if(mirar||g.pl.some(p=>p.bot))return;
  if(i>=0)L.log[i]=x;else{L.log.unshift(x);son('fin')}L.log=L.log.slice(0,60);if(Red.activa&&(!enLinea()||mio()>=0))Red.guardarPartida(x);
}

// ---------- Anfitrión ausente ----------
let relojHost=0;
function vigilar(){
  const g=G(), falta=enLinea()&&g&&g.host!==yo()&&Red.conectado&&!(sala.presence||{})[g.host];
  if(!falta){clearTimeout(relojHost);relojHost=0;if(sinHost){sinHost=false;draw()}}
  else if(!relojHost)relojHost=setTimeout(()=>{sinHost=true;draw()},8000);
}
// Pantalla siempre encendida mientras se juega
let candado=null;
async function despierto(){
  const q=!!G()&&(L.view==='board'||(L.view==='game'&&(mirar||!['lobby','end'].includes(G().phase))));
  try{if(q&&!candado&&navigator.wakeLock&&!document.hidden){candado=true;candado=await navigator.wakeLock.request('screen');candado.addEventListener('release',()=>{candado=null})}else if(!q&&candado&&candado.release)candado.release()}catch(e){candado=null}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)despierto()});

// ---------- Pandas simulados (solo en Practicar) ----------
let relojBot=0,claveBot='';
const valeMano=D=>{const m=c=>D.filter(d=>d.c===c).reduce((a,d)=>a+(d.s+1)/2,0),r=D.filter(d=>d.c==='r');return m('y')+2*m('p')+m('b')*(D.some(d=>d.g)?2:1)+m('g')+m('c')+r.reduce((a,d)=>a+d.s/4,0)*r.length};
const mejor=(D,op)=>op.map(o=>[valeMano([...D,o])+rnd(5),o]).sort((a,b)=>b[0]-a[0])[0][1];
function bots(){
  const g=G();let j=-1;
  if(g&&g.local&&L.view==='game'&&!pop.open&&!sheet&&!['lobby','end'].includes(g.phase)&&g.pl.some(p=>p.bot))j=g.seat.find(q=>g.pl[q].bot&&espera(q));
  const k=j>=0?R.momento(g)+j+(g.trade?g.trade.i:''):'';if(k===claveBot)return;clearTimeout(relojBot);claveBot=k;if(!k)return;
  relojBot=setTimeout(()=>{claveBot='';const g=G(),D=g.pl[j].dice;
    if(g.phase==='res')aplicarLocal({a:'visto',js:[j]});
    else if(g.phase==='draft'){const o=Array.from({length:4},()=>rnd(BOLSA.length)).map(i=>({...dt(BOLSA[i]),i}));aplicarLocal({a:'escoger',j,t:mejor(D,o).i})}
    else if(g.phase==='trade'){const o=g.pl.flatMap((p,q)=>q===j?[]:p.dice.filter(d=>d.c!=='c'));aplicarLocal(rnd(5)<3&&o.length?{a:'cambiar',j,id:mejor(D.filter(d=>d.c!=='c'),o).id}:{a:'pasar',j})}
    else{const v={};porCapturar(g,j).forEach(d=>{v[d.id]=rnd(d.s)+1});aplicarLocal({a:'listo',j,vals:v})}
    draw()},g.phase==='trade'?1100:Math.max(180,1500/g.pl.length)+rnd(300));
}

// ---------- Mandar acciones ----------
function aplicarLocal(a){const n=R.aplicar(L.local,a,'local');if(!n)return false;L.local=n;return true}
async function mandar(a,conMomento=true){
  if(conMomento&&G())a.m=R.momento(G());
  if(!enLinea())return aplicarLocal(a);
  ocupado=true;draw();let ok=false;
  try{ok=await Red.mandar(a)}catch(e){msg='No se pudo enviar. Revisa tu conexión e intenta otra vez.';console.warn(e)}
  ocupado=false;return ok;
}
const TXT={noexiste:'No existe una sala con ese código. Revísalo con quien la creó.',cerrada:'Esa sala ya terminó.',lento:'La conexión está muy lenta. Intenta otra vez.','auth/popup-closed-by-user':'Cerraste la ventana de Google antes de terminar.','auth/operation-not-allowed':'Falta activar este tipo de acceso en Firebase (Authentication).','auth/admin-restricted-operation':'Falta activar el acceso anónimo en Firebase (Authentication).','auth/unauthorized-domain':'Falta autorizar este dominio en Firebase (Authentication).'};
async function conRed(texto,fn){cargando=texto;msg='';draw();try{await fn()}catch(e){console.warn(e);msg=TXT[e.code]||(/permission/i.test(e.message)?'Firebase no dio permiso. Revisa que las reglas estén publicadas.':'No se pudo conectar. Intenta otra vez.');if(e.code==='noexiste'||e.code==='cerrada'){L.room=null;if(L.view==='game')L.view='home'}}cargando='';draw()}
async function entrar(c,nuevo){
  const ver=L.tablero;await Red.unirse(c,ver);L.room=c;act=null;mirar=ver;
  if(ver){L.seen=G().evn;L.view='game';return}
  if(nuevo){L.seen=0}
  if(mio()<0&&G().phase==='lobby')await mandar({a:'entrar',name:L.name,av:L.av},false);
  if(mio()<0)L.seen=G().evn;L.view='game';
}
const local=(p)=>{let g=R.nueva(String(Date.now()),'local',true);p.forEach(x=>{g=R.aplicar(g,{a:'agregar',...x},'local')});L.local=g;L.seen=0;L.view='game';act=null};
const NOM=['Nube','Tito','Kira','Memo','Lola','Beto','Nina','Paco','Rita'];
let trasOtra=null;
const conPermiso=fn=>{if(vivo()){trasOtra=fn;sheet='otra'}else fn()};
const pedirNombre=()=>{if(L.name.trim())return true;msg='Escribe tu nombre para que te reconozcan.';return false};

const A={
  ir(v){if(!['game','tabla','home'].includes(L.view)&&!['tabla','board'].includes(v)){}else L.from=L.view;L.view=v;hojaDe=null;msg=''},
  back(){L.view=L.from&&L.from!==L.view?L.from:'home';if(L.view==='tabla')L.from='game';msg=''},
  av(k){L.av=k}, nav(k){nuevoAv=k}, np(n){L.np=+n},
  ajuste(k){L[k]=!L[k]}, tema(t){L.tema=t},
  abrirTablero(){L.tablero=true;return conRed('Conectando…',()=>entrar(codigo,true))},
  marca(i){marca=marca===+i?0:+i}, modo(m){L.modo=m;tocado=Date.now()}, girar(){L.gira=!L.gira},
  async completa(){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(e){}},
  crear(){L.tablero=false;if(!pedirNombre())return;return conRed('Abriendo la sala…',async()=>{const c=await Red.crear(L.name,L.av);L.room=c;L.seen=0;act=null;mirar=false;L.view='game'})},
  unir(){L.tablero=false;if(!pedirNombre())return;return conRed('Entrando…',()=>entrar(codigo,true))},
  volverSala(){return conRed('Entrando…',()=>entrar(L.room,false))},
  volverLocal(){L.view='game'},
  uno(){if(!pedirNombre())return;conPermiso(()=>local([{name:L.name,av:L.av}]))},
  practica(){conPermiso(()=>local([{name:L.name||'Tú',av:L.av},...NOM.slice(0,(L.np||4)-1).map((name,i)=>({name,av:AVS[(AVS.indexOf(L.av)+1+i)%8],bot:1}))]))},
  otraSi(){const f=trasOtra;L.local=null;trasOtra=null;f&&f()},
  async olvidar(){if(sala)await Red.salir();sala=null;L.room=null;L.view='home';mirar=false;L.tablero=false;msg=''},
  async salir(){const g=G(),fin=g&&g.phase==='end';if(enLinea()){await Red.salir();sala=null;if(fin||mirar)L.room=null}else if(fin)L.local=null;L.view='home';mirar=false;act=null},
  menu(){sheet='main'}, hoja(k){sheet=k}, cerrarHoja(){}, jug(j){sheet='jug:'+j}, hojaDe(j){hojaDe=+j},
  cerrarAviso(){const e=siguienteAviso();if(e)L.seen=e.n},
  async compartir(){const d={title:'Panda Royale',text:'Entra a la mesa de Panda Royale. Sala '+L.room,url:enlace()};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);msg='Enlace copiado.'}}catch(e){if(e.name!=='AbortError')msg='Comparte este código: '+L.room}},
  async agregar(){const n=document.getElementById('nuevo').value.trim();if(!n){sheet='agregar';return}await mandar({a:'agregar',name:n,av:nuevoAv},false);nuevoAv=AVS[(AVS.indexOf(nuevoAv)+1)%8]},
  async eav(k){const j=+sheet.split(':')[1];const s=sheet;await mandar({a:'editar',j,name:document.getElementById('edita').value,av:k},false);sheet=s},
  async guardarJug(j){const n=document.getElementById('edita').value.trim();if(n&&n!==PC(j).name){if(+j===mio())L.name=n;await mandar({a:'editar',j:+j,name:n},false)}},
  quitar(j){return mandar({a:'quitar',j:+j})},
  async mover(n,j){const s=sheet;const N=G().seat.length;await mandar({a:'lugar',j:+j,to:(G().seat.indexOf(+j)+(+n)+N)%N},false);sheet=s},
  hacerHost(j){return mandar({a:'anfitrion',j:+j},false)},
  tomarHost(){return mandar({a:'anfitrion',j:mio(),de:G().host},false)},
  async tomar(j){const p=PC(+j);if(!await mandar({a:'tomar',j:+j,de:p.uid},false))msg='Ese lugar ya se ocupó.';else{L.name=p.name;L.av=p.av;L.seen=G().evn-1}},
  mirar(){mirar=true;L.tablero=true;L.seen=G().evn},
  empezar(){return mandar({a:'empezar'})},
  sel(id){sel=+id},
  v(n){const j=J(),d=elegido(j);if(!d)return;const era=valor(d,j)!=null,k=bk(j);son('tap');for(const x of Object.keys(L.bor))if(!x.startsWith(R.momento(G())+'/'))delete L.bor[x];L.bor[k]={...(L.bor[k]||{}),[d.id]:+n};if(!era)sel=null},
  azar(){const j=J(),k=bk(j),b={...(L.bor[k]||{})};vacios(j).forEach(d=>{b[d.id]=rnd(d.s)+1});L.bor[k]=b;sel=null},
  async listo(){const j=J(),vals={};if(vacios(j).length)return;porCapturar(G(),j).forEach(d=>{vals[d.id]=valor(d,j)});son('ok');sel=null;if(await mandar({a:'listo',j,vals}))act=null},
  corregir(){return mandar({a:'corregir',j:J()})},
  visto(){return mandar({a:'visto',js:mios()})},
  sinEsperar(){return mandar({a:'visto',js:G().seat.slice()})},
  capturarPor(j){act=+j;sel=null;elige=null},
  async reabrir(j){await mandar({a:'reabrir',j:+j});L.view='game';if(!mios().includes(+j)&&!PC(+j).uid)act=+j},
  elige(i){elige=+i}, otraVez(){const j=J();elige=G().picks[G().round][j]},
  async cambiar(){const j=G().trade.order[G().trade.i],id=elige;elige=null;son('ok');if(!await mandar({a:'cambiar',j,id}))msg='Ese dado ya no está disponible.';act=null},
  async pasar(){elige=null;await mandar({a:'pasar',j:G().trade.order[G().trade.i]});act=null},
  async escoger(){const j=J(),t=elige;son('ok');if(await mandar({a:'escoger',j,t}))act=null;elige=null},
  otro(i){return mandar({a:'otroDado',j:J(),t:+i})},
  revancha(){return mandar({a:'revancha',id:String(Date.now())})},
  async terminar(){if(enLinea()){await mandar({a:'cerrarSala'},false);await A.olvidar()}else{L.local=null;L.view='home'}},
  google(){return conRed('Abriendo Google…',async()=>{await Red.conGoogle();await traer();L.log.forEach(x=>Red.guardarPartida(x))})},
  async cerrarSesion(){await Red.cerrarSesion();L.log=[]},
  borrarHistorial(){L.log=[];Red.activa&&Red.borrarHistorial()}
};
async function traer(){try{const h=await Red.historial(),ids=new Set(L.log.map(x=>x.id));L.log=[...L.log,...h.filter(x=>!ids.has(x.id))].sort((a,b)=>b.id-a.id).slice(0,60)}catch(e){console.warn(e)}}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const [a,x,y]=b.dataset.a.split(':');if(!['nav','eav'].includes(a))sheet='';if(!['sel','v','elige'].includes(a))msg='';
  const r=A[a](x,y);draw();if(r&&r.then){await r;draw()}
});
document.addEventListener('input',e=>{
  if(e.target.id==='name'){L.name=e.target.value;guardar()}
  if(e.target.id==='codigo'){codigo=e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O|0/g,'').replace(/I|1/g,'');const b=document.querySelector('[data-a=unir],[data-a=abrirTablero]');if(b)b.disabled=codigo.length!==5||!Red.activa}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){const b=e.target.id==='nuevo'?menu.querySelector('.main'):document.querySelector('footer .main');e.preventDefault();if(b&&!b.disabled)b.click()}});

// ---------- Arrastrar para acomodar lugares ----------
let drag=null,salta=false;
document.addEventListener('pointerdown',e=>{
  salta=false;const b=e.target.closest('.oval [data-a^="jug:"]');if(!b||e.button||!host()||G().phase==='end')return;
  const S=[...b.parentNode.querySelectorAll('[data-a^="jug:"]')],i=S.indexOf(b);
  drag={b,S,P:S.map(x=>{const q=x.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]}),x:e.clientX,y:e.clientY,de:i,a:i,on:false,id:e.pointerId};
});
document.addEventListener('pointermove',e=>{
  const d=drag;if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.on){if(Math.hypot(dx,dy)<7)return;d.on=agarrado=true;d.b.setPointerCapture(d.id);d.b.classList.add('drag')}
  const c=d.P[d.de],lejos=q=>Math.hypot(q[0]-c[0]-dx,q[1]-c[1]-dy);d.a=d.P.reduce((m,q,i)=>lejos(q)<lejos(d.P[m])?i:m,d.de);
  d.b.style.transform=`translate(${dx}px,${dy}px)`;
  d.S.forEach((x,i)=>{if(x===d.b)return;const k=i>d.de&&i<=d.a?i-1:i<d.de&&i>=d.a?i+1:i;x.style.transform=`translate(${d.P[k][0]-d.P[i][0]}px,${d.P[k][1]-d.P[i][1]}px)`});
});
async function soltar(ok){
  const d=drag;drag=null;agarrado=false;if(!d||!d.on)return;salta=true;
  const id=x=>+x.dataset.a.split(':')[1];d.S.forEach(x=>{x.style.transform='';x.classList.remove('drag')});
  if(ok&&d.a!==d.de){ // el óvalo empieza en quien mira; se traduce al orden de la mesa
    const V=d.S.map(id),j=V.splice(d.de,1)[0];V.splice(d.a,0,j);const ref=G().seat.find(q=>q!==j),k=V.indexOf(ref),orden=[...V.slice(k),...V.slice(0,k)];
    let base=G().seat.filter(q=>q!==j);const antes=orden[orden.indexOf(j)-1];shown='';await mandar({a:'lugar',j,to:base.indexOf(antes)+1},false)}
  pendiente=false;draw();
}
document.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id)soltar(true)});
document.addEventListener('pointercancel',()=>soltar(false));
document.addEventListener('click',e=>{if(salta){salta=false;e.stopPropagation();e.preventDefault()}},true);

// ---------- Botón "atrás" del celular ----------
history.replaceState({p:0},'');history.pushState({p:1},'');
window.addEventListener('popstate',()=>{
  if(L.view==='home'&&!sheet){history.back();return}
  history.pushState({p:1},'');if(sheet)sheet='';else if(L.view==='game')sheet='main';else A.back();draw();
});

// ---------- Conexión ----------
Red.alCambiar=s=>{
  if(!L.room&&!cargando)return;
  if(!s||s.game.closed){if(L.room){Red.salir();sala=null;L.room=null;L.view='home';mirar=false;L.tablero=false;sheet='';msg='La sala se cerró.';draw()}return}
  const antes=sala&&sala.game;sala=s;
  if(antes&&antes.id===s.game.id&&R.momento(antes)!==R.momento(s.game)){elige=null;act=null;sel=null}
  if(!cargando)draw();
};
let relojRed=0;
Red.alConectar=c=>{clearTimeout(relojRed);if(c){conexionLenta=false;draw()}else relojRed=setTimeout(()=>{conexionLenta=true;draw()},2500)};
Red.alUsuario=u=>{usuario=u;draw()};

const pedida=(new URLSearchParams(location.search).get('sala')||'').toUpperCase().slice(0,5);
const tabPedida=(new URLSearchParams(location.search).get('tablero')||'').toUpperCase().slice(0,5);
if(tabPedida){history.replaceState(history.state,'',location.pathname);L.room=tabPedida;L.tablero=true;L.view='home'}
else if(pedida){history.replaceState(history.state,'',location.pathname);if(pedida!==L.room){codigo=pedida;L.view='unir';L.room=null}}
else if(['game','tabla','board'].includes(L.view)&&L.room)L.view='home';
draw();
if(Red.activa){
  try{Red.iniciar().then(u=>{if(u&&!u.isAnonymous)traer().then(draw);if(L.room&&!pedida)A.volverSala()}).catch(e=>console.warn(e))}catch(e){console.warn(e);msg='Revisa los datos de Firebase en js/config.js.';draw()}
}else if(L.room){L.room=null;draw()}
if('serviceWorker' in navigator&&window.top===window&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(e=>console.warn('[SW]',e.message));
})();
