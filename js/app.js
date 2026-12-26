// app.js: pantallas. Dibuja la partida (la compartida o la de este celular) y manda acciones a reglas.js.
(function(){
'use strict';
const R=window.Reglas, Red=window.Red, KEY='panda-companion-v1';
const {ORDEN,BOLSA,RONDAS,puntosColor,dados,resta,porCapturar,libres}=R;
const C={
 y:{n:'Amarillo',bg:'#f5b81c',f:'yellow',rule:'Suma directa. Decide el panda y quién escoge primero.'},
 p:{n:'Morado',bg:'#8a3fc4',f:'purple',rule:'La suma de tus morados vale doble.'},
 b:{n:'Azul',bg:'#1f74d0',f:'blue',rule:'Suma directa. Con uno de brillo, todo el azul vale doble.'},
 r:{n:'Rojo',bg:'#d2322a',f:'red',rule:'Blancos menos negros, por tu cantidad de rojos.'},
 g:{n:'Verde',bg:'#2f8f3f',f:'green',rule:'Suma directa.'},
 c:{n:'Transparente',bg:'#c6ccd4',f:'clear',rule:'Suma directa. Después de sumar, puedes intercambiarlo.'},
 k:{n:'Rosa',bg:'#e88fb0',f:'pink',rule:'Suma directa. Es extra y se devuelve al final de la ronda.'}};
const AVN={"a01":"Alegre","a02":"Risueño","a03":"Tranquilo","a04":"Confiado","a05":"Sorprendido","a06":"Curioso","a07":"Tímido","a08":"Dormilón","a09":"Enojado","a10":"Escéptico","a11":"Guiño","a12":"Pensativo","a13":"Bromista","a14":"Preocupado","a15":"Emocionado","a16":"Elegante","a17":"Gruñón","a18":"Sabio","a19":"Entusiasmado","a20":"Travieso","a21":"Llorando","a22":"Moquito","a23":"Furioso","a24":"Eufórico","a25":"Aterrorizado","a26":"Enamorado"};
const AVS=Object.keys(AVN);
// Colores de fondo de los avatares. Son también los de cada línea en la gráfica: validados para daltonismo.
const FONDOS=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef','#eb6263','#f3e3c3','#a9b0a0',
 '#c8201f','#ffd02e','#a6dc3c','#7fd4f5','#23408e','#7a35b5','#ffb9cf','#8f5b34','#ffffff','#4a4f5c'];
const FONDON=['Azul','Naranja','Turquesa','Mostaza','Rosa','Verde','Lila','Coral','Crema','Gris','Rojo','Amarillo','Lima','Celeste','Marino','Morado','Rosa claro','Café','Blanco','Grafito'];
const PALETA=[10,7,1,3,11,12,5,2,13,0,14,15,6,4,16,17,8,18,9,19]; // orden en el menú
// La gráfica solo usa los 10 primeros; cada color nuevo toma ahí el más parecido que esté libre
const LINEA=i=>i<10?i:[7,3,5,0,0,6,4,1,8,9][i-10];
// Accesorios: uno por parte de la cara. Se enciman en el orden barba, ojos, orejas, cabeza; el lienzo es el mismo del avatar
const ACC={'01':'Lentes redondos','02':'Lentes rectangulares','03':'Lentes de sol','04':'Monóculo','05':'Parche','06':'Bigote','07':'Barba completa','08':'Perilla','09':'Moño','10':'Bandana','11':'Gorra','12':'Sombrero de paja','13':'Sombrero vaquero','14':'Sombrero de copa','15':'Gorro de lana','16':'Flor','17':'Corona floral','18':'Tiara','19':'Lentes de corazón','20':'Pendientes de perla'};
const PARTES=[['En los ojos',['01','02','03','19','04','05']],['Bigote y barba',['06','07','08']],['En la cabeza',['09','10','11','12','13','14','15','16','17','18']],['En las orejas',['20']]];
const accDe=p=>{const t=String(p.acc||'').match(/\d\d/g)||[];return [1,0,3,2].map(i=>PARTES[i][1].find(k=>t.includes(k))).filter(Boolean)};
const ponAcc=(s,k)=>{if(k==='no')return '';const t=accDe({acc:s}),g=PARTES.find(q=>q[1].includes(k))[1];return (t.includes(k)?t.filter(x=>x!==k):[...t.filter(x=>!g.includes(x)),k]).join('')};
// Celebraciones de Score7. El ganador trae la suya; si no eligió, sale una al azar, la misma en todos los celulares
const FIESTAS=[
 {n:'Ganador',t:'¡Ganador!',e:'¡Empate!',bg:'#1d5a3f',ac:'#f5b01e',conf:['#f5b01e', '#fdf1d8', '#d2322a', '#1f74d0'],an:'flota',img:'',s:'fin'},
 {n:'Explosiva',t:'¡Victoria explosiva!',e:'¡Empate explosivo!',bg:'#17407a',ac:'#6fe3d6',conf:['#2ec4b6', '#7c6fe0', '#ffffff', '#4a90d9'],an:'gira',img:'img/pandas/bg',s:'boom'},
 {n:'Coronado',t:'¡Coronado!',e:'¡Corona compartida!',bg:'#4d1b5e',ac:'#e2b4ff',conf:['#f5c800', '#ffffff', '#cc88ff', '#ff6b35'],an:'late',img:'img/panda',s:'corona'},
 {n:'Rey de la selva',t:'¡Rey de la selva!',e:'¡Selva compartida!',bg:'#1d5a26',ac:'#7fe39d',conf:['#3bb273', '#f5c800', '#8b5e34', '#ffffff'],an:'mece2',img:'img/fiesta/mono',s:'selva'},
 {n:'Radiante',t:'¡Radiante!',e:'¡Brillo compartido!',bg:'#6b5200',ac:'#ffd83d',conf:['#f5c800', '#ffd700', '#ffffff', '#ff6b35'],an:'late',img:'img/fiesta/sonrisa',s:'fin'},
 {n:'En llamas',t:'¡En llamas!',e:'¡Todos en llamas!',bg:'#7a2205',ac:'#ff9a5c',conf:['#ff6b35', '#e63946', '#f5c800', '#ffffff'],an:'late',img:'img/fiesta/fuego',s:'fuego'},
 {n:'Pura potencia',t:'¡Pura potencia!',e:'¡Fuerza compartida!',bg:'#38580f',ac:'#c4f26b',conf:['#a8e63b', '#3bb273', '#ffffff', '#f5c800'],an:'gira',img:'img/fiesta/musculos',s:'fuerza'},
 {n:'Muerto de risa',t:'¡Muerto de risa!',e:'¡Risa compartida!',bg:'#6e3812',ac:'#ffb5a8',conf:['#ff9a8b', '#f5c800', '#ffffff', '#ff6b6b'],an:'mece2',img:'img/fiesta/jaja',s:'risa'},
 {n:'Pura magia',t:'¡Pura magia!',e:'¡Magia compartida!',bg:'#33246e',ac:'#5fe0f2',conf:['#e63946', '#f5c800', '#3bb273', '#00b4d8', '#9b5de5'],an:'gira',img:'img/fiesta/arcoiris',s:'magia'},
 {n:'Travieso',t:'¡Travieso y ganador!',e:'¡Travesura compartida!',bg:'#6b1c52',ac:'#ff9fd2',conf:['#ff69b4', '#f5c800', '#ffffff', '#9b5de5'],an:'late',img:'img/fiesta/burla',s:'risa'}];
const FRASES=[['¡Qué partidazo cerrado!','Ganó por los pelos','Victoria al filo de la navaja','Casi un empate. ¡Qué emoción!','Se decidió en el último suspiro'],['Victoria sólida','Con margen de sobra','Dominó de principio a fin','Una ventaja clara','Se lo llevó con autoridad'],['¡Victoria aplastante!','Arrasó con todos','No hubo color','Un baño histórico','Nadie estuvo cerca']];
const suerte=(t,n)=>[...String(t)].reduce((a,c)=>(a*31+c.charCodeAt(0))%9973,7)%n;
const celDe=(g,p)=>FIESTAS[p.cel]?p.cel:suerte(g.id,FIESTAS.length);
const avDe=p=>AVS.includes(p.av)?p.av:'a01', colDe=p=>FONDOS[p.col]||FONDOS[0];

// ---------- Estado de este celular ----------
let L={view:'home',name:'',av:'',col:null,acc:'',cel:null,entro:false,apoyo:[],tema:'auto',anim:true,guia:true,cuenta:false,sonido:true,log:[],seen:0,room:null,local:null,tablero:false,grupo:null,pend:null,modo:'graf',gira:false,bor:{},from:'home'};
try{L={...L,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
if(!AVS.includes(L.av)){L.av=AVS[Math.floor(Math.random()*26)];L.col=Math.floor(Math.random()*8)}
if(L.local&&L.local.phase==='rest'){L.local.phase='y';L.local.ready=[]} // partida de una versión anterior
const ficha=()=>({name:L.name,av:L.av,col:L.col,acc:L.acc,cel:L.cel});
const guardar=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){}};
let sala=null, usuario=null;      // sala = {game,presence} que llega de Firebase
let act=null;                     // jugador que se captura en este momento, si no es el de siempre
let sel=null, elige=null, sheet='', msg='', ocupado=false, cargando='', codigo='', deEnlace='', abierto='', mirar=false, sinHost=false, regresar=false;
const enLinea=()=>!!L.room;
const G=()=>L.room?sala&&sala.game:L.local;
const yo=()=>Red.uid();
const host=()=>{const g=G();return !!g&&(!!g.local||g.host===yo())};
const mio=()=>{const g=G();return !g||g.local||mirar?-1:g.pl.findIndex(p=>p.uid===yo())};
// Los que captura este celular: el propio y, si es el anfitrión, quienes no tienen celular
const mios=()=>{const g=G(),m=mio();return g.seat.filter(j=>{const p=g.pl[j];return !p.bot&&(g.local||p.uid===yo()||(!p.uid&&g.host===yo())||(L.apoyo.includes(j)&&puedo(j)))}).sort((a,b)=>(b===m)-(a===m))};
// Puede capturar por otro: el anfitrión siempre; los demás, si el anfitrión lo permite
const apoya=()=>host()||(!!G().ayuda&&mio()>=0);
const puedo=j=>{const g=G();return !!g.pl[j]&&!g.pl[j].bot&&(apoya()||g.pl[j].uid===yo())};
const espera=j=>{const g=G();return ['y','res'].includes(g.phase)?!g.ready.includes(j):g.phase==='trade'?g.trade.order[g.trade.i]===j:g.phase==='draft'?g.picks[g.round][j]==null:false};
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
const dname=d=>C[d.c].n+(d.g?' con brillo':' de '+d.s+' caras');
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
// Si un accesorio no está en el servidor, se dibuja el panda sin él en vez del ícono de imagen rota
const rotas=new Set();document.addEventListener('error',e=>{const i=e.target;if(i.className==='acc'&&navigator.onLine){const k=i.src.slice(-7,-5);if(!rotas.has(k)){rotas.add(k);draw()}}},true);
const cara=(p,cls='',x='')=>`<span class="cara ${cls}" style="--pc:${colDe(p)}"><img src="img/avatares/${avDe(p)}.webp" alt="">${accDe(p).filter(k=>!rotas.has(k)).map(k=>`<img class="acc" src="img/accesorios/${k}.webp" alt="">`).join('')}${x}</span>`;
const dimg=(d,x='')=>`<img src="img/dados/${C[d.c].f}-d${d.s}${d.g?'-glitter':''}.webp" alt="" ${x}>`;
const btn=(a,html,cls='',extra='')=>`<button id="b-${a.replace(/[^\w-]/g,'-')}" data-a="${a}" class="${cls}" ${extra}>${html}</button>`;
const IC={gente:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.700-4 3-6 6.500-6s5.800 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .800 3.200 2.600 3.600 5.500"/>',cara:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',plus:'<path d="M12 5v14M5 12h14"/>',cel:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',hist:'<path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v5M8 20h8"/>',book:'<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v14"/>',gear:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>',table:'<path d="M4 5h16v14H4ZM4 10h16M10 5v14"/>',out:'<path d="M14 4H5v16h9M10 12h10M17 8l4 4-4 4"/>',bin:'<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',go:'<path d="m9 5 7 7-7 7"/>',abajo:'<path d="m5 9 7 7 7-7"/>',dado:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M12 12h.01"/>',share:'<path d="M12 15V4M8 7l4-4 4 4M5 12v8h14v-8"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const item=(a,i,t,sub='',cls='')=>btn(a,`${ic(i)}<span>${t}${sub?`<small>${sub}</small>`:''}</span>${ic('go')}`,cls);
const bar=(t,sub='')=>`<header class="top"><div class="wrap"><div class="row"><h1>${t}</h1>${btn('back','Volver','chip')}</div>${sub}</div></header>`;
const enviando=()=>Red.conectado?'Enviando…':'Esperando señal…';
const foot=(a,t,off,cls='')=>`<footer><div class="wrap one">${btn(a,ocupado?enviando():t,'main '+cls,off||ocupado?'disabled':'')}</div></footer>`;
const sw=(k,t,sub='')=>`<div class="row"><span>${t}${sub?`<br><span class="soft">${sub}</span>`:''}</span><button id="b-sw-${k}" data-a="ajuste:${k}" class="sw${L[k]?' on':''}" role="switch" aria-checked="${L[k]}" aria-label="${t}"><i></i></button></div>`;
// Menú desplegable con dibujos. Solo uno abierto a la vez
const drop=(k,t,v,arte,lista)=>`<div class="drop">${btn('abre:'+k,`${arte}<span><small>${t}</small><b>${v}</b></span>${ic('abajo')}`,'drop-b',`aria-expanded="${abierto===k}"`)}${abierto===k?`<div class="drop-l">${lista}</div>`:''}</div>`;
// Selector de panda, accesorios y color. pre distingue de quién es: '' el tuyo, 'n' jugador nuevo, 'e' editar a alguien
function avatares(pre,p){
  const T=accDe(p),una=(k,on)=>btn(`${pre}acc:${k}`,`${cara({av:p.av,col:p.col,acc:k==='no'?'':k})}<small>${ACC[k]||'Ninguno'}</small>`,on?'sel':'',`aria-pressed="${on}"`);
  return `<div class="elegir"><div class="muestra">${cara(p)}</div><div class="menus">${drop('av','Panda',AVN[p.av]||'',cara({av:p.av,col:p.col}),`<div class="avs">${AVS.map(k=>btn(`${pre}av:${k}`,`${cara({av:k,col:p.col})}<small>${AVN[k]}</small>`,p.av===k?'sel':'',`aria-pressed="${p.av===k}"`)).join('')}</div>`)}
  ${drop('acc','Accesorios',T.map(k=>ACC[k]).join(', ')||'Ninguno',T.length?cara(p):`<span class="hueso">${ic('plus')}</span>`,`<p class="soft">Puedes llevar uno de cada parte.</p>${PARTES.map(([t,K])=>`<p class="lbl">${t}</p><div class="avs">${K.map(k=>una(k,T.includes(k))).join('')}</div>`).join('')}${btn(pre+'acc:no','Quitar todos','line',T.length?'':'disabled')}`)}
  ${drop('col','Color de fondo',FONDON[p.col]||'',`<i class="gota" style="--f:${colDe(p)}"></i>`,`<div class="colores">${PALETA.map(i=>btn(`${pre}col:${i}`,`<i class="gota" style="--f:${FONDOS[i]}"></i>${FONDON[i]}`,p.col===i?'sel':'',`aria-pressed="${p.col===i}"`)).join('')}</div>`)}</div></div>`;
}
const mini=f=>f.img?`<img src="${f.img.replace('fiesta/','fiesta/mini-')}.webp" alt="">`:`<img src="img/insignia.webp" alt="">`;
const celebra=()=>{const f=FIESTAS[L.cel];return `${drop('cel','Cuando ganas',f?f.n:'Al azar',f?mini(f):`<span class="hueso">${ic('dado')}</span>`,`<div class="fiestas">${btn('cel:azar',`<span class="hueso">${ic('dado')}</span>Al azar`,f?'':'sel',`aria-pressed="${!f}"`)}${FIESTAS.map((x,i)=>btn('cel:'+i,mini(x)+x.n,L.cel===i?'sel':'',`aria-pressed="${L.cel===i}"`)).join('')}</div>`)}${btn('verFiesta','Ver cómo se ve','line')}`};

// ---------- Sonidos (sin archivos) ----------
// Cada nota: [frecuencia, cuándo empieza, duración, volumen, timbre]. Frecuencia 0 = ruido (sacudir la bolsa, golpes)
const arp=(a,t,paso,d,v)=>a.map((f,i)=>[f,t+i*paso,i===a.length-1?d*3:d,v]), tambor=(...T)=>T.map(t=>[95,t,.22,.5,'sine']);
let ac=null,ruido=null;const SON={tap:[[700,0,.05,.16,'sine']],ok:[[520,0,.08],[660,.1,.12]],turno:[[600,0,.08],[800,.1,.16]],aviso:[[440,0,.1],[550,.12,.1],[660,.24,.2]],
  panda:[[392,0,.12],[523,.14,.12],[784,.28,.35]],
  ronda:[[0,0,.3,.1],...tambor(.12,.42),...arp([392,523,659,784],.72,.12,.16,.17)],
  ultima:[...tambor(.1,.4,.7,.85,1),...arp([330,392,494,659,988],1.15,.11,.18,.18)],
  bolsa:[...[0,.1,.21,.3,.42,.52,.63,.72].map((t,i)=>[0,t,.07,.12+.05*(i%2)]),...arp([523,587,698,784,1047],.95,.1,.12,.17)],
  fin:arp([523,523,659,784,1047],0,.17,.2,.18),boom:[...[0,.35,.65,.8].map(t=>[0,t,.4,.35]),...tambor(0,.35,.65),...arp([523,784,1047],1,.13,.2,.18)],
  corona:arp([392,392,392,523,659,523,659,784],0,.15,.18,.18),selva:[...tambor(0,.2,.4,.7,.9,1.1,1.4),[620,.45,.1],[830,.58,.12],[620,1.15,.1],[930,1.28,.3]],
  fuego:[[0,0,.9,.22],...arp([220,277,330,440,554,659],.2,.12,.16,.16)],fuerza:[...tambor(0,.3,.6,.75),...arp([262,330,392,523],.9,.14,.2,.2)],
  risa:[784,698,784,659,784,587,1047].map((f,i)=>[f,i*.12,.09,.17,'square']).map(x=>(x[3]=.07,x)),magia:arp([523,659,784,988,1175,1319,1568,2093],0,.09,.22,.13)};
function son(k){if(!L.sonido)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
  if(!ruido){ruido=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const T=ac.currentTime+.02;for(const [f,t,d,vol=.16,tipo='triangle'] of SON[k]){const a=T+t,v=ac.createGain();let o;v.gain.setValueAtTime(vol,a);v.gain.exponentialRampToValueAtTime(.001,a+d);v.connect(ac.destination);
    if(f){o=ac.createOscillator();o.type=tipo;o.frequency.setValueAtTime(f,a);if(f<120)o.frequency.exponentialRampToValueAtTime(42,a+d);o.connect(v)}
    else{o=ac.createBufferSource();o.buffer=ruido;const q=ac.createBiquadFilter();q.type='bandpass';q.frequency.value=d>.2?700:2400;o.connect(q);q.connect(v)}
    o.start(a);o.stop(a+d)}}catch(e){}}

// ---------- Inicio y pantallas sueltas ----------
const vivo=()=>L.local&&L.local.phase!=='end';
// El hueco existe siempre: si apareciera de pronto, recorrería los campos y lo escrito cambiaría de casilla
const nota=()=>`<div class="hueco">${msg?`<p class="nota" role="alert">${esc(msg)}</p>`:''}</div>`;
const conCuenta=()=>!!usuario&&!usuario.isAnonymous;
function home(){
  return `<div class="portada"><img class="fondo" src="img/banner.webp" alt=""></div><main class="wrap inicio"><h1 class="logo"><img src="img/logo.webp" alt="Panda Royale Companion, app no oficial"></h1>${nota()}${conCuenta()&&!L.room?GT.avisos():'<div class="hueco"></div>'}
  ${btn('ir:perfil',`${cara(L)}<span><b>${esc(L.name||'Tu perfil')}</b><small>${conCuenta()?esc(usuario.email||'Cuenta conectada'):Red.activa?'Invitado. Toca para entrar con tu cuenta':'Nombre, avatar y color'}</small></span>${ic('go')}`,'ficha')}
  ${L.room?btn('volverSala',cargando||`Volver a la sala ${esc(L.room)}`,'main',cargando?'disabled':''):vivo()?btn('volverLocal',L.local.phase==='lobby'?'Seguir armando la mesa':`Seguir partida, ronda ${L.local.round} de ${RONDAS}`,'main'):''}
  ${L.room?btn('olvidar','Salir de esa sala','line'):`<div class="two">${btn('ir:crear','Crear sala',vivo()?'line':'main')}${btn('ir:unir','Unirme','line')}</div>`}
  <nav class="nav" aria-label="Menú de inicio">${L.room?'':item('ir:practica','dado','Practicar','Contra pandas simulados')}
  ${Red.activa?item('ir:gente','gente','Amigos y grupos',conCuenta()?(GT.pendientes()?`<b class="globo">${GT.pendientes()}</b> ${GT.pendientes()===1?'pendiente':'pendientes'}`:Social.S.amigos.length?`${Social.S.amigos.filter(u=>Social.S.on[u]).length} en línea`:'Invita sin mandar el código'):'Entra con tu cuenta para usarlos'):''}${L.room||!Red.activa?'':item('ir:tablero','table','Tablero para tablet','Marcador y gráficas al centro de la mesa')}${item('ir:historial','hist','Estadísticas','Tus números, rivales y partidas')}${item('ir:reglas','book','Cómo se juega')}${item('ir:ajustes','gear','Configuración')}</nav></main>`;
}
const yoForm=()=>`<label><span class="lbl">Tu nombre</span><input id="name" maxlength="12" autocomplete="off" placeholder="Como te dicen en la mesa" value="${esc(L.name)}"></label>${btn('hoja:avatar',`${cara(L)}<span><b>Tu avatar</b><small>Panda, accesorios y color</small></span>${ic('go')}`,'ficha')}`;
const sinRed=()=>Red.activa?'':'<p class="nota">Falta conectar Firebase para jugar con varios celulares. Mientras tanto puedes jugar con un solo celular desde Configuración.</p>';
const GOOGLE='<svg class="goo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.180 1.480-4.970 2.360-8.160 2.360-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
let correoModo='entrar';
const botGoogle=()=>btn('google',GOOGLE+(cargando||'Continuar con Google'),'line alto google',cargando?'disabled':'');
function acceso(){
  return `<div class="portada"><img class="fondo" src="img/banner.webp" alt=""></div><main class="wrap inicio"><h1 class="logo"><img src="img/logo.webp" alt="Panda Royale Companion, app no oficial"></h1>${nota()}
  ${botGoogle()}${btn('ir:correo','Continuar con correo','line alto',cargando?'disabled':'')}
  <p class="o"><span>o sin cuenta</span></p>${btn('invitado','Jugar como invitado','main')}
  <p class="soft" style="text-align:center">Con cuenta, tu perfil y tu historial te siguen a cualquier celular. Como invitado se quedan en este.</p></main>`;
}
function correo(){
  const n=correoModo==='crear';
  return bar(n?'Crear cuenta':'Entrar con correo')+`<main class="wrap">${nota()}<div class="two">${btn('correoModo:entrar','Ya tengo cuenta','line'+(n?'':' on'),`aria-pressed="${!n}"`)}${btn('correoModo:crear','Crear cuenta','line'+(n?' on':''),`aria-pressed="${n}"`)}</div>
  ${n?`<label><span class="lbl">Tu nombre</span><input id="name" maxlength="12" autocomplete="nickname" value="${esc(L.name)}"></label>`:''}
  <label><span class="lbl">Correo</span><input id="correo" type="email" autocomplete="email" inputmode="email"></label><label><span class="lbl">Contraseña</span><input id="clave" type="password" autocomplete="${n?'new-password':'current-password'}">${n?'<span class="soft">Mínimo 6 caracteres.</span>':''}</label>
  ${n?'':btn('recuperar','Olvidé mi contraseña','liga')}</main>${foot('correoListo',cargando||(n?'Crear mi cuenta':'Entrar'),!!cargando)}`;
}
function perfil(){
  const M=L.log.filter(x=>x.me!=null&&x.names[x.me]!=null).map(x=>{const T=x.names.map((_,j)=>x.rounds.reduce((a,q)=>a+q[j],0));return {t:T[x.me],g:T[x.me]===Math.max(...T),r:Math.max(...x.rounds.map(q=>q[x.me]))}});
  return bar('Tu perfil')+`<main class="wrap">${nota()}<label><span class="lbl">Tu nombre</span><input id="name" maxlength="12" autocomplete="off" placeholder="Como te dicen en la mesa" value="${esc(L.name)}"></label>
  <section>${avatares('',L)}</section>
  <section><h2>Tu celebración</h2>${celebra()}</section>
  <nav class="nav">${item('ir:historial','hist','Tus estadísticas',M.length?`${M.length===1?'1 partida':M.length+' partidas'}, ${M.filter(x=>x.g).length} ganadas`:'Aparecen al terminar tu primera partida')}</nav>
  ${Red.activa?`<section><h2>Tu cuenta</h2>${conCuenta()?`<p>Entraste como <b>${esc(usuario.email||usuario.displayName||'Google')}</b>. Tu perfil y tu historial te siguen a cualquier celular.</p>${btn('cerrarSesion','Cerrar sesión','line',L.room?'disabled':'')}`:`<p>Juegas como invitado. Si entras con una cuenta, conservas lo que ya tienes.</p>${L.room?'':botGoogle()+btn('ir:correo','Continuar con correo','line alto')}`}${L.room?'<p class="soft">Sal de la sala para cambiar de cuenta.</p>':''}</section>`:''}</main>`;
}
const crear=()=>bar('Crear sala')+`<main class="wrap">${sinRed()}${nota()}${yoForm()}</main>${foot('crear',cargando||'Abrir la sala',!!cargando||!Red.activa)}`;
const pasalo=(t,sub,c=codigo)=>`<section class="pasalo">${qrDe(url('sala',c),'Código QR para entrar a la sala')}<div><h2>${t}</h2><p>${sub}</p><p class="codigazo">${esc(c)}</p></div></section>`;
const unir=()=>bar('Unirme')+`<main class="wrap">${sinRed()}${nota()}<label><span class="lbl">Código de la sala</span><input id="codigo" class="codigo" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23" value="${esc(codigo)}"></label>${yoForm()}${codigo&&codigo===deEnlace?pasalo('¿Alguien más no lo tiene?','Muéstrale este QR para que entre a la misma mesa.'):''}</main>${foot('unir',cargando||'Entrar a la mesa',!!cargando||!Red.activa||codigo.length!==5)}`;
const pagTablero=()=>bar('Tablero para tablet')+`<main class="wrap">${nota()}<p>Deja una tablet al centro: muestra en vivo la clasificación, los movimientos y las gráficas. Solo mira; no ocupa lugar ni cambia nada.</p><label><span class="lbl">Código de la sala</span><input id="codigo" class="codigo" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC23" value="${esc(codigo)}"></label></main>${foot('abrirTablero',cargando||'Mostrar la partida',!!cargando||!Red.activa||codigo.length!==5)}`;
const uno=()=>bar('Un solo celular')+`<main class="wrap"><p>Tú capturas los dados de todos. La app te va diciendo de quién sigue.</p>${yoForm()}</main>${foot('uno','Armar la mesa')}`;
function practica(){return bar('Practicar')+`<main class="wrap">${yoForm()}<div><p class="lbl">¿Cuántos juegan, contándote?</p><div class="nums">${[2,3,4,5,6,7,8,9,10].map(n=>btn('np:'+n,n,'line'+((L.np||4)===n?' on':''),`aria-pressed="${(L.np||4)===n}"`)).join('')}</div></div></main>${foot('practica','Empezar a practicar')}`}
let pesH='yo';
function historial(){
  const pes=`<div class="seg pest">${[['yo','Tus números'],['contra','Rivales'],['partidas','Partidas']].map(([k,t])=>btn('hist:'+k,t,'line'+(pesH===k?' on':''),`aria-pressed="${pesH===k}"`)).join('')}</div>`;
  return bar('Estadísticas')+`<main class="wrap">${pes}${pesH==='yo'?NU.personal():pesH==='contra'?NU.contra():L.log.length?L.log.map(x=>{const T=x.names.map((_,j)=>x.rounds.reduce((a,q)=>a+q[j],0)),mx=Math.max(...T),W=x.names.filter((_,j)=>T[j]===mx);
    return `<details><summary><span><strong>${W.length>1?'Empate: ':'Ganó '}${esc(W.join(' y '))}</strong><br><span class="soft">${new Date(+x.id).toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})}, ${x.names.length} jugadores</span></span><b>${num(mx)}</b></summary>${tablaRondas(x.rounds,x.seat,x.names,x.rounds.length)}</details>`}).join('')+btn('hoja:borrar','Borrar historial','warn'):`<div class="vacio"><img src="img/pandas/c.webp" alt=""><h2>Todavía no hay partidas</h2><p class="soft">Al terminar las 10 rondas, el resultado se guarda aquí.</p></div>`}</main>`;
}
function reglas(){
  const T={y:[['y',6],['y',8]],p:[['p',8],['p',12]],b:[['b',6],['b',8],['b',12],['b',6,1]],r:[['r',6],['r',8]],g:[['g',20]],c:[['c',6]],k:[['k',12]]};
  const W={y:'Se suman. El total más alto se queda el panda.',p:'Se suman y el resultado vale doble.',b:'Se suman. Si tienes al menos uno con brillo, todo el azul vale doble.',r:'Los números blancos suman y los negros restan. Luego se multiplica por cuántos rojos tienes.',g:'Se suman. Es el dado con los números más altos.',c:'Se suman. Te dejan intercambiar un dado con otro jugador.',k:'Se suman. Se prestan por una ronda a los puntajes más bajos.'};
  return bar('Cómo se juega')+`<main class="wrap"><p>Empiezas con un dado amarillo y ganas uno nuevo cada ronda. Después de <b>10 rondas</b>, gana quien sumó más puntos.</p>
  <section><h2>Antes de empezar</h2><div class="yel nums4"><div><b>2 a 10</b>jugadores</div><div><b>20 a 30</b>minutos</div><div><b>8+</b>años</div><div><b>10</b>rondas</div></div>
  <ul class="kit prepara"><li>${die(dt(['y',6]),6)}<span><b>Un amarillo de 6 por jugador</b><br>Los que sobren regresan a la caja.</span></li>
  <li>${die(dt(['k',12]),12)}<span><b>Dados rosas, según cuántos jueguen</b><br>A un lado, para los puntajes más bajos.</span></li></ul>
  <div class="rosas">${[[2,3],[4,6],[7,9],[10,10]].map(([a,b])=>`<div class="${G()&&G().pl.length>=a&&G().pl.length<=b?'esta':''}"><span>${a===b?a:a+' a '+b} jugadores</span><b>${R.rosas(a)}</b><span>${R.rosas(a)===1?'rosa':'rosas'}</span></div>`).join('')}</div>
  <ul class="kit prepara"><li><img src="img/bolsa.webp" alt=""><span><b>Los otros 92 dados, a la bolsa</b><br>Cada ronda saquen un dado más que jugadores. Si son 4, saquen 5.</span></li></ul>
  <details><summary><span><strong>Qué trae la caja</strong><br><span class="soft">106 dados y la ficha del panda</span></span>${ic('go')}</summary><div class="caja">${[['y',6,0,10],['k',12,0,4],...BOLSA].sort((a,b)=>ORDEN.indexOf(a[0])-ORDEN.indexOf(b[0])||a[2]-b[2]||a[1]-b[1]).map(t=>`<div>${die(dt(t),t[1])}<span><b>${t[3]}</b> ${{y:'amarillos',p:'morados',b:'azules',r:'rojos',g:'verdes',c:'transparentes',k:'rosas'}[t[0]]}${t[2]?' con brillo':''}</span></div>`).join('')}</div></details></section>
  <section><h2>Cada ronda</h2><ol class="how"><li><b>Tiren todos sus dados</b> y captúrenlos juntos. El amarillo más alto se queda el panda. Solo si hay empate, la app avisa y todos repiten sus amarillos.</li><li><b>Sumen por color.</b> La app hace la cuenta, dice quién se queda el panda y te explica cómo salió.</li><li><b>Repartan los rosas</b> a los puntajes más bajos. En empate, va primero quien está a la derecha del panda.</li><li><b>Intercambien</b>, solo si alguien tiene transparentes. Empieza la izquierda del panda.</li><li><b>Escojan dado nuevo</b> de los que salieron de la bolsa: uno más que jugadores. Va primero el amarillo más alto.</li></ol></section>
  <section><h2>Qué vale cada color</h2>${ORDEN.map(c=>`<div class="clan" style="--c:${C[c].bg}"><img src="img/pandas/${c}.webp" alt=""><div><h3>${C[c].n}</h3><div class="op">${T[c].map(t=>die(dt(t),t[1])).join('')}</div><p>${W[c]}</p></div></div>`).join('')}</section>
  <section><h2>La última ronda</h2><p>En la ronda 10 solo se tira y se suma: ya no hay desempate, rosas, intercambios ni dado nuevo.</p></section></main>`;
}
function ajustes(){
  const g=G(),mesa=g&&enLinea()&&mio()>=0;
  return bar('Configuración')+`<main class="wrap">${nota()}<section class="set"><div>${sw('guia','Explicar mi puntaje','Muestra la operación de cada color al capturar.')}</div><div>${sw('cuenta','Contar los dados de la bolsa','Muestra cuántos quedan al escoger dado.')}</div><div>${sw('sonido','Sonidos')}</div><div>${sw('anim','Animaciones')}</div></section>
  <section><h2>Tema</h2><div class="seg">${['auto','claro','oscuro'].map(t=>btn('tema:'+t,{auto:'Auto',claro:'Claro',oscuro:'Oscuro'}[t],'line'+(L.tema===t?' on':''),`aria-pressed="${L.tema===t}"`)).join('')}</div></section>
  ${mesa?`<section><h2>Esta mesa</h2>${host()?`<div class="row"><span>Permitir que otros apoyen<br><span class="soft">Cualquiera de la mesa podrá capturar los dados de alguien más.</span></span><button id="b-permitir" data-a="permitir" class="sw${g.ayuda?' on':''}" role="switch" aria-checked="${!!g.ayuda}" aria-label="Permitir que otros apoyen"><i></i></button></div>`:apoya()?'':'<p class="soft">El anfitrión puede permitir que otros apoyen a capturar.</p>'}
  ${apoya()&&g.pl.length>1?`<h3>Apoyar a alguien</h3><p class="soft">Sus dados te aparecerán después de los tuyos, en toda la partida.</p><div class="set">${g.seat.filter(j=>j!==mio()&&!g.pl[j].bot).map(j=>{const fijo=!g.pl[j].uid&&host(),on=fijo||L.apoyo.includes(j);return `<div class="row"><span class="quienes">${cara(g.pl[j])}<span>${esc(g.pl[j].name)}${g.pl[j].uid?'':'<br><span class="soft">Sin celular</span>'}</span></span><button id="b-ap-${j}" data-a="apoyar:${j}" class="sw${on?' on':''}" role="switch" aria-checked="${on}" aria-label="Apoyar a ${esc(g.pl[j].name)}" ${fijo?'disabled':''}><i></i></button></div>`}).join('')}</div>`:''}</section>`:''}
  <nav class="nav">${item('ir:perfil','cara','Tu perfil y tu cuenta','Nombre, avatar, celebración y acceso')}${L.room||vivo()?'':item('ir:uno','cel','Jugar con un solo celular','Una persona captura por todos. No necesita internet')}</nav>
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
const url=(k,v)=>location.origin+location.pathname+'?'+k+'='+v;
const qr=()=>qrDe(enlace(),'Código QR para entrar a la sala');
function qrDe(u,t='Código QR'){try{const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount();let p='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x} ${y}h1v1h-1z`;return `<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" role="img" aria-label="${t}"><path fill="#fff" d="M-3-3h${n+6}v${n+6}H-3z"/><path d="${p}"/></svg>`}catch(e){return ''}}
function lobby(){
  const g=G(), n=g.pl.length, K=R.rosas(Math.max(2,n)), H=host();
  return `<header class="top"><div class="wrap"><div class="row"><h1>${n<2?'Arma la mesa':`${n} en la mesa`}</h1>${btn('menu',ic('menu'),'chip ico','aria-label="Menú"')}</div></div></header>
  <main class="wrap">${nota()}${enLinea()?`${pasalo(H?'Escaneen para entrar':'¿Falta alguien?',H?'O escriban este código en Unirme.':'Pásale este QR desde tu celular.',L.room)}${btn('compartir',ic('share')+'Mandar el enlace','line alto')}${conCuenta()&&mio()>=0?btn('hoja:invitar',ic('gente')+'Invitar amigos o grupo','line alto'):''}<p class="soft">¿Tienes una tablet? Ponla al centro y elige "Tablero para tablet" con este mismo código.</p>`:''}
  <p>${n<2?(enLinea()?'Comparte el código o el QR. Cada quien aparece aquí al entrar.':'Agrega a los demás jugadores.'):H?'Acomoden los lugares como están sentados: arrastra a cada quien. El orden decide turnos y desempates.':'El anfitrión acomoda los lugares y empieza la partida.'}</p>${oval()}
  ${H&&n<10?btn('hoja:agregar',ic('plus')+(enLinea()?'Agregar a alguien sin celular':'Agregar jugador'),'line'):''}
  ${n>1?`<section><h2>Preparen los dados</h2><ul class="kit"><li>${die(dt(['y',6]),n)}<span><b>${n} amarillos de 6 caras</b><br>Uno para cada jugador.</span></li><li>${die(dt(['k',12]),K)}<span><b>${K===1?'1 dado rosa':K+' dados rosas'}</b><br>A un lado, para los puntajes más bajos.</span></li><li><img src="img/bolsa.webp" alt=""><span><b>Los otros 92 dados, a la bolsa</b><br>Los rosas y amarillos de 6 que sobren se quedan en la caja.</span></li></ul></section>`:''}</main>
  ${H?foot('empezar',n<2?'Faltan jugadores':'Empezar la partida',n<2):`<footer><div class="wrap one"><p class="esp">Esperando a ${esc(g.pl.find(p=>p.uid===g.host)?.name||'el anfitrión')}…</p></div></footer>`}`;
}
// Alguien llegó con la partida empezada, o perdió su sesión: recupera su lugar
function quien(){
  const g=G(), libre=g.phase==='lobby'&&g.pl.length<R.MAXJ, O=g.seat.filter(j=>!g.pl[j].bot&&(!g.pl[j].uid||ausente(j)));
  return `<header class="top"><div class="wrap"><h1>¿Quién eres?</h1></div></header><main class="wrap">${nota()}${libre?'<p>Ya no tienes lugar en esta mesa. Si sigues jugando, vuelve a sentarte.</p>'+btn('sentarme',ocupado?enviando():'Sentarme a la mesa','main',ocupado?'disabled':''):''}<p>${libre?'':g.phase==='lobby'?'La mesa ya está llena.':'La partida ya empezó.'} ${O.length?'Si uno de estos lugares es tuyo, tócalo para recuperarlo.':libre?'':'No hay lugares libres, pero puedes ver la tabla.'}</p>
  <nav class="nav">${O.map(j=>btn('tomar:'+j,`${cara(g.pl[j])}<span>${esc(g.pl[j].name)}<small>${g.pl[j].uid?'Se desconectó':'Juega sin celular'}</small></span>${ic('go')}`)).join('')}</nav>${btn('mirar','Solo mirar el tablero','line')}${btn('olvidar','Salir','line')}</main>`;
}

// ---------- Encabezado de la partida ----------
const TIT={y:'Tiren sus dados',res:'Resultados',trade:'Intercambios',draft:'Dado nuevo'};
const hecho=j=>{const g=G();return g.phase==='trade'?g.trade.order.indexOf(j)<g.trade.i:g.phase!=='end'&&!espera(j)};
function pasos(){
  const g=G(), P=g.round===RONDAS?['y']:['y','res',...(R.conTransp(g).length||g.phase==='trade'?['trade']:[]),'draft'], i=P.indexOf(g.phase);
  return `<div class="steps" role="img" aria-label="Paso ${i+1} de ${P.length}">${P.map((x,k)=>`<i class="${k<i?'past':k===i?'now':''}"></i>`).join('')}</div>`;
}
function head(){
  const g=G(), n=g.pl.length, j=J();
  // Mientras capturas, el encabezado se encoge para que los números quepan sin bajar la pantalla
  const corto=['y','draft'].includes(g.phase)&&j>=0&&espera(j);
  return `<header class="top juego${corto?' corto':''}"><div class="wrap"><div class="row"><div><p class="sub">Ronda ${g.round} de ${RONDAS}${enLinea()?` · Sala ${esc(L.room)}`:''}</p><h1>${g.tie&&g.phase==='y'?'Desempate':TIT[g.phase]}</h1></div><div class="row">${btn('ir:tabla','Tabla','chip')}${btn('menu',ic('menu'),'chip ico','aria-label="Menú"')}</div></div>${pasos()}
  <div class="seats" style="--n:${corto?Math.max(5,n):n>5?Math.ceil(n/2):n}">${g.seat.map(k=>btn('jug:'+k,`${cara(g.pl[k],(hecho(k)?'ok ':'')+(g.phase==='trade'&&espera(k)?'turno ':'')+(ausente(k)?'off ':''),g.panda===k?PANDA:'')}<span>${esc(nm(k))}</span><b>${num(R.total(g,k))}</b>`,k===j?'yo':'',`aria-label="${esc(nm(k))}, ${pts(R.total(g,k))}${hecho(k)?', ya terminó':''}${ausente(k)?', desconectado':''}"`)).join('')}</div></div></header>${avisos()}`;
}
function avisos(){
  let h=msg?nota():'';const g=G();
  if(enLinea()&&sinHost&&mio()>=0)h+=`<div class="nota row"><span>${esc(g.pl.find(p=>p.uid===g.host)?.name||'El anfitrión')} (anfitrión) se desconectó.</span>${btn('tomarHost','Tomar el control','line')}</div>`;
  return h?`<div class="wrap avisos">${h}</div>`:'';
}
// Cuando un celular captura por varios, se deja claro de quién es el turno
const deQuien=j=>mios().length>1||act!=null?`<div class="dequien">${cara(PC(j))}<div><h2>${j===mio()?'Tus dados':'Dados de '+esc(PC(j).name)}</h2>${act!=null&&j!==mio()&&mio()>=0?btn('dejarApoyo','Volver a los míos','liga'):''}</div></div>`:'';
const faltan=()=>{const g=G();return g.phase==='trade'?[g.trade.order[g.trade.i]]:g.seat.filter(espera)};
function esperando(extra=''){
  const f=faltan(), off=f.filter(ausente);
  return `<section class="espera"><div class="fila">${f.slice(0,5).map(j=>cara(PC(j),ausente(j)?'off':'turno')).join('')}</div><h2>${f.length>3?`Faltan ${f.length} jugadores`:'Falta '+lista(f)}</h2>${off.length?`<p>${lista(off)} ${off.length>1?'están desconectados':'está desconectado'}. ${apoya()?'Toca su avatar arriba para capturar por esa persona.':'El anfitrión puede capturar por esa persona.'}</p>`:'<p class="soft">Al terminar todos, avanzamos solos.</p>'}${extra}</section>`;
}

// ---------- Captura ----------
function captura(){
  const g=G(), j=J();if(j<0)return mirando();
  const rd=!espera(j), p=conBorrador(j), D=porCapturar(g,j), d=rd?null:elegido(j), n=vacios(j).length, am=!!g.tie;
  const ult=PC(j).dice[PC(j).dice.length-1], pk=(g.picks[g.round-1]||{})[j], nuevo=pk!=null&&!g.redo&&(!rd||!D.length)&&R.mismo(ult,BOLSA[pk]);
  return `<main class="wrap">${deQuien(j)}${am?`<p class="soft">Vuelve a tirar solo tus amarillos. Lo demás ya quedó guardado.</p>`:g.round===RONDAS?'<p class="soft">Última ronda: solo se tira y se suma.</p>':''}
  <div class="tray">${dados(p).map(x=>{const on=D.some(q=>q.id===x.id);return btn('sel:'+x.id,die(x),'die'+(d&&x.id===d.id?' sel':''),`${!on||rd?'disabled':''} aria-pressed="${!!d&&x.id===d.id}" aria-label="${dname(x)}, ${x.v==null?'sin número':(resta(x)?'menos ':'')+x.v}"`)}).join('')}</div>
  ${d?`<section class="pide" style="--c:${C[d.c].bg}"><div class="quees"><div><h2>${dname(d)}</h2><p>${ruleOf(d)}</p></div><img src="img/pandas/${clanDe(d)}.webp" alt=""></div>
  <div class="pad c${d.s}">${Array.from({length:d.s},(_,i)=>{const x={...d,v:i+1};return btn('v:'+(i+1),die(x),valor(d,j)===i+1?'hit':'',`aria-label="${resta(x)?'menos ':''}${i+1}"`)}).join('')}</div></section>`:rd?esperando():'<p class="soft">Ya están todos. Revisa y avisa que terminaste; toca un dado si quieres corregirlo.</p>'}
  ${n&&g.local&&g.pl.some(q=>q.bot)?btn('azar','Tirar al azar por mí','line'):''}${nuevo?`<p class="soft">Dado nuevo: <b>${dname(ult)}</b>. ${btn('hoja:otro','¿No es ese?','liga')}</p>`:''}${d||!L.guia?'':explica(p)}</main>
  <footer><div class="wrap"><div><div class="soft">Esta ronda</div><div class="big">${num(R.puntos(p))}</div></div>${rd?(D.length?btn('corregir','Corregir','line alto',ocupado?'disabled':''):'<span></span>'):btn('listo',ocupado?enviando():n?(n===1?'Falta 1 número':`Faltan ${n} números`):am?'Terminé mis amarillos':'Terminé mi captura','main',n||ocupado?'disabled':'')}</div></footer>`;
}
const signed=a=>a.map((n,i)=>i?(n<0?' − ':' + ')+Math.abs(n):num(n)).join('');
function explica(p){
  const cs=ORDEN.filter(c=>dados(p).some(d=>d.c===c&&d.v!=null));if(!cs.length)return '';
  const rows=cs.map(c=>{
    let d=dados(p).filter(x=>x.c===c&&x.v!=null), n=d.length, x=1, why='Se suma tal cual.';
    if(c==='p'){x=2;why='Los morados siempre valen doble.'}
    if(c==='b'){const g=p.dice.some(q=>q.c==='b'&&q.g);x=g?2:1;why=g?'Hay uno con brillo: todo el azul vale doble.':'Se suma tal cual. Con uno de brillo valdría doble.'}
    if(c==='k')why='Se suma tal cual. Tocó por el puntaje bajo de la ronda pasada.';
    if(c==='r'){d=[...d].sort((a,b)=>resta(a)-resta(b));x=n;const w=d.some(q=>!resta(q)),k=d.some(resta);why=(w&&k?'Los blancos suman y los negros restan. ':w?'Los blancos suman. ':'Los negros restan. ')+(n>1?`Son ${n} rojos, por eso se multiplica por ${n}.`:'Es 1 rojo, por eso es por 1.')}
    const mul=x>1||c==='r', par=mul&&n>1;
    return `<li><div class="calc"><i class="dot" style="background:${C[c].bg}"></i><strong>${C[c].n}</strong><b>${num(puntosColor(p,c))}</b></div><div class="op">${par?'<span>(</span>':''}${d.map((q,i)=>(resta(q)?'<span>−</span>':i?'<span>+</span>':'')+die(q)).join('')}${par?'<span>)</span>':''}${mul?`<span>× ${x}</span>`:''}</div><p class="soft">${why}</p></li>`});
  const T=cs.map(c=>puntosColor(p,c));
  return `<section><h2>Cómo salió el puntaje</h2><ul class="exp">${rows.join('')}</ul><div class="calc total"><strong>${cs.length>1?signed(T)+' =':'Total'}</strong><b>${num(R.puntos(p))}</b></div></section>`;
}
// ---------- Tablero ----------
let marca=0,tocado=0,pest='puntos';
// En la tablet las hojas rotan solas cada 20 s (marcador, estadísticas, dados); si alguien la toca, esperan un minuto
setInterval(()=>{const g=G();if(!mirar||!g||g.hist.length<(g.pl.length>6?1:2)||pop.open||sheet||Date.now()-tocado<60000)return;const m=g.pl.length>6?['graf','ronda','color','datos','compara','mano']:['ronda','datos','mano'];L.modo=m[(m.indexOf(L.modo)+1)%3];marca=0;draw()},20000);
const TB=window.Tablero({FONDOS,LINEA,accDe,avDe,G,C,esc,num,plus,nm,die,dt,cara,btn,heat,lista,ausente,espera,PANDA,pts,ic,enMano:p=>enMano(p)});
const tablero=vuelve=>TB.pagina({bolsa:bolsaViva(),sala:L.room,qr:L.room&&G().phase==='lobby'?qr():'',oval:G().phase==='lobby'?oval():'',pasos:['lobby','end'].includes(G().phase)?'':pasos(),modo:L.modo,marca:Math.min(marca,G().hist.length),vuelve});
// ---------- Amigos y grupos ----------
const Social=window.Social;let invitados=[],verGrupo='';
const NU=window.Numeros({btn,cara,esc,ic,num,pts,log:()=>L.log,yo:()=>Red.uid(),mio:()=>L,perfil:u=>u&&u===Red.uid()?L:Social.S.perfil[u]});
const GT=window.Gente({campeones:(g,M)=>NU.campeones(g,M),btn,cara,esc,ic,item,bar,nota,qrDe,url,seguro:(...a)=>seguro(...a),grupo:()=>L.grupo,invitados:()=>invitados,enSala:()=>G()?G().pl.map(p=>p.uid).filter(Boolean):[]});
// Mientras la mesa está en espera, el grupo elegido la ve; al empezar o cerrarse, se quita el aviso
let avisado;
function avisarGrupo(){
  if(!L.grupo||cargando)return;const g=L.room&&G(),q=g&&!g.closed&&g.phase==='lobby'?L.room:'';
  if(L.room&&!g)return;if(q!==avisado&&Social.S.grupos[L.grupo]){ // primero se anota y luego se escribe: escribir vuelve a dibujar
    const gr=L.grupo,previa=avisado||L.ultima;avisado=q;if(q)L.ultima=q;if(!L.room){L.grupo=null;avisado=undefined}Social.salaGrupo(gr,q,previa)}
}
const mirando=()=>`<main class="wrap"><p class="soft">Estás mirando la partida.</p>${esperando()}${G().hist.length?ranking():''}</main>`;

// ---------- Resultados, intercambio y dado nuevo ----------
// Rosa en Resultados: el usado se devuelve y el nuevo es para la ronda que sigue
// Quién eres tú para los avisos: tu lugar en la sala o, en Practicar, el único que capturas
const propio=()=>{const m=mirar?[]:mios();return mio()>=0?mio():m.length===1?m[0]:-1};
const rosaDe=j=>{const g=G(),h=g.hist[g.hist.length-1],u=g.phase==='res'&&!!g.pl[j].pink,r=h.pink.includes(j),yo=j===propio(),t=u&&r?(yo?'Te quedas el rosa':'Se queda el rosa'):r?(yo?'Te toca el rosa':'Recibe el rosa'):u?(yo?'Devuelve tu rosa':'Devuelve el rosa'):'';return t?(yo&&r?`<span class="tag">${t}</span>`:`<span class="soft">${t}</span>`):''};
// El color rosa se usa solo cuando te toca a ti; lo de los demás va en texto normal
const rosaAviso=(P,r)=>{const m=propio(),o=P.filter(j=>j!==m);return (P.includes(m)?`<p><span class="tag grande">Te toca un dado rosa en la ronda ${r}</span></p>`:'')+(o.length?`<p class="soft">${P.includes(m)?'También':'Dado rosa'}: ${lista(o)}</p>`:'')};
// Dados que tiene en la mano. En Resultados el rosa ya usado no cuenta: va de regreso
const enMano=p=>dados(G().phase==='res'?{dice:p.dice}:p);
function ranking(fin){
  const g=G(), h=g.hist[g.hist.length-1], T=g.pl.map((_,j)=>R.total(g,j)), max=Math.max(1,...T);
  return `<ol class="ranks">${[...g.seat].sort((a,b)=>T[b]-T[a]).map(j=>{const now=Math.max(0,h.tot[j]),old=Math.max(0,T[j]-now);return `<li><div class="row"><span class="quienes"><em>${T.filter(t=>t>T[j]).length+1}</em>${cara(g.pl[j],'',!fin&&h.panda===j?PANDA:'')}<span><strong>${esc(nm(j))}</strong>${fin?'':(h.panda===j&&j===propio()?'<span class="tag oro">Te llevas el panda</span> ':'')+rosaDe(j)}</span></span><span><span class="soft">${plus(h.tot[j])}</span> <b>${num(T[j])}</b></span></div>
  <div class="bar"><i style="width:${old/max*100}%"></i><i style="width:${now/max*100}%"></i></div>${fin||!g.pl[j].dice.some(d=>d.v!=null)||g.phase!=='res'?'':`<div class="mini">${dados(g.pl[j]).map(d=>die(d)).join('')}</div>`}</li>`}).join('')}</ol>`;
}
function resultados(){
  const g=G(), h=g.hist[g.hist.length-1], K=R.rosas(g.pl.length), o=R.ordenRosas(g,h.tot,h.panda), corte=h.tot[o[K-1]], emp=g.seat.filter(j=>h.tot[j]===corte).length>1&&h.tot[o[K]]===corte, m=mios(), falta=m.some(espera);
  return `<main class="wrap">${bolsa('Aún no tiren','Falta sacar dados de la bolsa y tomar el nuevo.','chica')}${ranking()}<p>${K>1?`Los ${K} dados rosas van a los puntajes más bajos`:'El dado rosa va al puntaje más bajo'}: <b>${lista(h.pink)}</b>.${emp?` Hubo empate en ${num(corte)}: va primero quien está a la derecha del panda y sigue contra el reloj.`:''}</p>
  ${host()?'<p class="soft">¿Alguien capturó mal? Toca su avatar arriba para corregir la ronda.</p>':''}${falta||!m.length?'':esperando(host()?btn('sinEsperar','Seguir sin esperar','line'):'')}</main>${falta?foot('visto','Seguir'):''}`;
}
const bitacora=log=>log&&log.length?`<ul class="log">${log.map(l=>`<li class="row"><span>${esc(nm(l.a))} ${l.a===mio()?'cambiaste tu':'cambió su'} transparente por ${l.b===mio()?'<b>uno tuyo</b>':'uno de '+esc(PC(l.b).name)}</span>${die(dt(l.d),l.d[1])}</li>`).join('')}</ul>`:'';
function cambio(){
  const g=G(), t=g.trade, j=t.order[t.i], my=puedo(j)&&(mios().includes(j)||act===j), n=libres(g,j).length;
  return `<main class="wrap"><p class="soft">Turnos, desde la izquierda del panda: ${lista(t.order.filter(k=>g.pl[k].dice.some(d=>d.c==='c')||t.order.indexOf(k)<t.i))}.</p>${bitacora(t.log)}
  ${my?`${deQuien(j)}<section><h2>${n===1?'1 transparente':n+' transparentes'} para cambiar</h2><p class="soft">Toca el dado que quieras a cambio. El número indica las caras.</p>
  ${g.seat.filter(k=>k!==j).map(k=>{const D=dados({dice:g.pl[k].dice}).filter(d=>d.c!=='c');return D.length?`<h3>${esc(nm(k))}</h3><div class="tray">${D.map(d=>btn('elige:'+d.id,die(d,d.s),'die'+(elige===d.id?' sel':''),`aria-pressed="${elige===d.id}" aria-label="${dname(d)}, de ${esc(nm(k))}"`)).join('')}</div>`:''}).join('')}</section>`:esperando()}</main>
  ${my?`<footer><div class="wrap dos">${btn('pasar',t.log.some(l=>l.a===j)?'Terminar':'No cambiar','line alto',ocupado?'disabled':'')}${btn('cambiar',ocupado?enviando():elige?'Cambiar por este':'Elige un dado','main',!elige||ocupado?'disabled':'')}</div></footer>`:''}`;
}
const selector=(a,on,sinY,mas='')=>`<p class="soft">El número indica las caras${L.cuenta?'; abajo, cuántos quedan en la bolsa':''}.${mas}</p>${ORDEN.filter(c=>c!=='k'&&!(sinY&&c==='y')).map(c=>`<div class="fam"><span>${C[c].n}</span><div>${BOLSA.map((t,i)=>[t,i]).filter(([t])=>t[0]===c).sort((x,y)=>x[0][2]-y[0][2]||x[0][1]-y[0][1]).map(([t,i])=>{const q=R.quedan(G(),t);return btn(a+':'+i,die(dt(t),t[1])+(L.cuenta?Math.max(0,q):''),on===i?'sel':'',`aria-pressed="${on===i}" aria-label="${dname(dt(t))}${L.cuenta?', quedan '+q:''}"`)}).join('')}</div></div>`).join('')}`;
// La franja de "Saquen dados" dura 10 s, contados al cerrarse la animación. Si alguien ya tomó dado, se quita para todos
let bolsaDe='',bolsaDesde=0;
const bolsaViva=()=>{const g=G();if(!g||g.phase!=='draft'||Object.values(g.picks[g.round]||{}).some(x=>x!=null))return false;const k=g.id+R.momento(g);if(k!==bolsaDe){bolsaDe=k;bolsaDesde=0}return !bolsaDesde||Date.now()-bolsaDesde<1e4};
// Recordatorio de la bolsa: se ve pero no interrumpe ni pide confirmar
const bolsa=(t,sub,cls='')=>`<div class="bolsa ${cls}" role="status"><img src="img/bolsa.webp" alt=""><p><b>${t}</b>${sub}</p>${cls?'':'<i class="tiempo"></i>'}</div>`;
function dadoNuevo(){
  const g=G(), d=g.draft, k=g.picks[g.round], j=J(), ve=j>=0&&(espera(j)||elige!=null);
  const ev=g.ev.find(e=>e.k==='draft'&&e.r===g.round);
  return `<main class="wrap"><div class="hueco">${bolsaViva()?bolsa(`Saquen ${g.pl.length+1} dados de la bolsa`,'Todavía no tiren: primero cada quien toma uno.'):''}</div>${ev&&ev.log&&ev.log.length?`<section><h2>Cambios de esta ronda</h2>${bitacora(ev.log)}</section>`:''}<section><h2>Orden para tomar el dado</h2><ol class="orden" style="--n:${g.pl.length>5?Math.ceil(g.pl.length/2):g.pl.length}">${d.order.map(q=>`<li>${k[q]!=null?die(dt(BOLSA[k[q]]),BOLSA[k[q]][1]):cara(PC(q))}<span>${esc(nm(q))}</span><small>Amarillo ${d.y[q]}</small></li>`).join('')}</ol></section>
  ${ve?`${deQuien(j)}<section><h2>¿Qué dado ${j===mio()||(g.local&&mios().length===1)?'elegiste':'eligió '+esc(PC(j).name)}?</h2>${selector('toma',elige!=null?elige:k[j],0,' Regístralo en cuanto lo tengas, sin esperar turno.')}</section>`:esperando()}${host()&&R.corregible(g)?'<p class="soft">¿Alguien capturó mal la ronda? Toca su avatar arriba antes de que tomen dado.</p>':''}</main>
  ${ve?`<footer><div class="wrap one"><p class="esp">${ocupado?enviando():'Toca el dado que '+(j===mio()||g.local&&mios().length===1?'tomaste':'tomó '+esc(PC(j).name))}</p></div></footer>`:j>=0?`<footer><div class="wrap one">${btn('otraVez','Cambiar mi elección','line alto')}</div></footer>`:''}`;
}
function fin(){
  const g=G(), T=g.pl.map((_,j)=>R.total(g,j)), mx=Math.max(...T), w=g.seat.filter(j=>T[j]===mx), solo=w.length===1&&w[0]===mio();
  return `<header class="top final"><div class="wrap"><div class="ganador">${cara(g.pl[w[0]])}</div><div><p class="sub">Después de ${RONDAS} rondas</p><h1>${w.length>1?`Empate: ${lista(w)}`:solo?'¡Ganaste!':'Ganó '+esc(g.pl[w[0]].name)}</h1><p class="big">${num(mx)}</p></div></div></header>
  <main class="wrap">${nota()}${ranking(true)}${host()?btn('revancha','Revancha con los mismos','main')+'<p class="soft">¿Un error en la última ronda? Ábrela en Tabla, pestaña Dados, tocando a la persona.</p>':enLinea()?'<p class="soft">El anfitrión puede dar revancha; no cierres esta pantalla.</p>':''}${btn('ir:tabla','Ver la tabla completa','line')}${btn('salir','Ir al inicio','line')}</main>`;
}
// Color por lugar en la fila: verde el más alto, rojo el más bajo. Por lugar y no por diferencia,
// para que un puntaje disparado no pinte de rojo a todos los demás.
function heat(v){
  const u=[...new Set(v)].sort((a,b)=>a-b);if(u.length<2)return v.map(()=>'');
  return v.map(q=>{const t=(v.filter(x=>x<q).length+(v.filter(x=>x===q).length-1)/2)/(v.length-1),lo=q===u[0],hi=q===u[u.length-1],k=lo?0:hi?1:t,m=Math.round(Math.abs(k-.5)*200);return `--g:color-mix(in srgb,var(--${k<.5?'lo':'hi'}) ${m}%,var(--med))${hi?';font-weight:700':''}`});
}
function tablaRondas(rounds,seat,names,n){
  const T=names.map((_,j)=>rounds.reduce((a,q)=>a+q[j],0)),w=heat(T);
  return `<div class="scroll"><table style="min-width:${(names.length+1)*48}px"><thead><tr><th scope="col">R</th>${seat.map(j=>`<th scope="col">${esc(names[j])}</th>`).join('')}</tr></thead><tbody>${Array.from({length:n},(_,i)=>{const q=rounds[i],h=q?heat(q):[];return `<tr><th scope="row">${i+1}</th>${seat.map(j=>`<td style="${h[j]||''}">${q?num(q[j]):''}</td>`).join('')}</tr>`}).join('')}</tbody><tfoot><tr><th scope="row">Σ</th>${seat.map(j=>`<td style="${rounds.length?w[j]:''}">${num(T[j])}</td>`).join('')}</tr></tfoot></table></div>`;
}
let hojaDe=null;
function tabla(){
  const g=G(), k=hojaDe!=null&&g.pl[hojaDe]?hojaDe:Math.max(0,J()), P=Object.keys(g.picks).filter(r=>g.pl.some((_,j)=>g.picks[r][j]!=null));
  const X=g.hist.length?TB.hoja(Math.min(marca,g.hist.length)):null,N=k=>X?`<div class="numeros">${X[k]}</div>`:'';
  const pes=`<div class="seg pest">${[['puntos','Puntos'],['datos','Estadísticas'],['dados','Dados']].map(([k,t])=>btn('pestana:'+k,t,'line'+(pest===k?' on':''),`aria-pressed="${pest===k}"`)).join('')}</div>`;
  const cuerpo=pest==='datos'?(X?N('datos'):'<p class="soft">Aparecen al cerrar la primera ronda.</p>'):pest==='dados'?`${X?N('mano'):`<section><h2>Dados de cada quien</h2>${g.seat.map(j=>`<h3>${esc(nm(j))}</h3><div class="mini">${enMano(g.pl[j]).map(d=>die(d,d.s)).join('')}</div>`).join('')}</section>`}
  ${P.length?`<section><h2>Qué eligió cada quien</h2><div class="scroll"><table style="min-width:${(g.pl.length+1)*48}px"><thead><tr><th scope="col">R</th>${g.seat.map(j=>`<th scope="col">${esc(nm(j))}</th>`).join('')}</tr></thead><tbody>${P.map(r=>`<tr><th scope="row">${r}</th>${g.seat.map(j=>{const i=g.picks[r][j];return `<td>${i!=null?die(dt(BOLSA[i]),BOLSA[i][1]):''}</td>`}).join('')}</tr>`).join('')}</tbody></table></div></section>`:''}
  <section><h2>Orden de la mesa</h2>${host()&&g.phase!=='end'?'<p class="soft">Arrastra para cambiar lugares.</p>':''}${oval()}</section>`:`${N('grafica')}<section><h2>Puntos por ronda</h2>${tablaRondas(g.hist.map(h=>h.tot),g.seat,g.pl.map((_,j)=>nm(j)),RONDAS)}<div class="leg"><span>Más bajo</span><i></i><span>Más alto</span></div></section>
  ${N('color')}
  <section><h2>Hoja por color</h2><div class="seg varios">${g.seat.map(j=>btn('hojaDe:'+j,esc(nm(j)),'line'+(j===k?' on':''),`aria-pressed="${j===k}"`)).join('')}</div><table><thead><tr><th scope="col">R</th>${ORDEN.map(c=>`<th scope="col" aria-label="${C[c].n}"><i class="dot" style="background:${C[c].bg}"></i></th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${g.hist.map((h,i)=>`<tr><th scope="row">${i+1}</th>${ORDEN.map(c=>`<td>${h.by[k][c]==null?'':num(h.by[k][c])}</td>`).join('')}<td class="best">${num(h.tot[k])}</td></tr>`).join('')}</tbody></table>${g.hist.length?'':'<p class="soft">Se llena al cerrar cada ronda.</p>'}</section>`;
  return bar('Tabla')+`<main class="wrap">${pes}${cuerpo}</main>`;
}

// ---------- Avisos entre fases ----------
// Vienen dentro de la partida (g.ev), así todos ven los mismos aunque su celular haya estado apagado.
const popup=(t,body,cta,arte='')=>mirar?`<div class="pop">${arte}<h2 id="popT">${t}</h2>${body}${btn('cerrarAviso','Cerrar','line')}<i class="cuenta"${G().phase==='end'?' style="animation-duration:15s"':''}></i></div>`:`<div class="pop">${arte}<h2 id="popT">${t}</h2>${body}${cta.a?`${btn(cta.a,cta.t,'main')}${btn('cerrarAviso',cta.otro,'line')}<i class="cuenta" style="animation-duration:${cta.seg}s"></i>`:btn('cerrarAviso',cta,'main')}</div>`;
const ganador=p=>`<div class="ganador">${cara(p)}</div>`;
const arte=k=>`<img class="arte" src="img/pandas/${k}.webp" alt="">`;
// Entrada de cada ronda: pantalla completa, se va sola y se puede saltar con un toque
function rondaNueva(n,t,extra,picks){const D=[['y',6],['b',8],['p',12],['r',8],['g',20],['c',6],['b',6,1],['k',12]];
  return `<div class="show nueva${n===RONDAS?' ultima':''}"><div class="lluvia" aria-hidden="true">${D.map((d,i)=>dimg(dt(d),`style="left:${4+i*12}%;--r:${i%2?-420:380}deg;animation-delay:${(i*5%8)*.07}s"`)).join('')}</div><h2 id="popT"><i class="tajo"></i>${n===RONDAS?'Última ronda':'Ronda'}<b>${n}</b></h2><p class="sh-t">${t}</p>${extra}${picks.length?`<div class="hero">${picks.join('')}</div>`:''}</div>`}
function fiesta(f,{p,mas=[],nombre,puntos,frase,boton}){
  const quieta=!L.anim||matchMedia('(prefers-reduced-motion:reduce)').matches,im=f.img&&(quieta?f.img.replace('fiesta/','fiesta/mini-'):f.img);
  return `<div class="show fiesta" style="--bg:${f.bg};--ac:${f.ac}"><div class="conf" aria-hidden="true">${Array.from({length:44},(_,i)=>`<i style="left:${i*37%100}%;width:${8+i*7%9}px;height:${8+i*7%9}px;${i%3?'border-radius:50%;':''}background:${f.conf[i%f.conf.length]};animation-delay:${(i*13%30)/10}s;animation-duration:${2.6+(i*11%24)/10}s"></i>`).join('')}</div>
  ${im?`<img class="fi-img ${f.an}" src="${im}.webp" alt="">`:''}<p class="fi-t">${mas.length?f.e:f.t}</p><div class="fi-q${im?'':' solo '+f.an}">${[p,...mas].slice(0,4).map(x=>cara(x)).join('')}</div><h2 id="popT">${nombre}</h2><p class="fi-p">${puntos}</p>${frase?`<p class="fi-f">${frase}</p>`:''}${boton}</div>`}
const AUTO={start:2900,round:3300,draft:3100};
const amarillos=(y,top)=>`<div class="yel">${G().seat.map(j=>`<div class="${y[j]===top?'win':''}"><b>${y[j]}</b>${esc(nm(j))}</div>`).join('')}</div>`;
const AV={
  start:()=>rondaNueva(1,'Tiren su dado amarillo','',[]),
  tie(e){const top=Math.max(...e.y);return popup(`Empate en ${top}`,`${amarillos(e.y,top)}<p>Empataron ${lista(G().seat.filter(j=>e.y[j]===top))}. Todos vuelven a tirar <b>solo sus amarillos</b>; lo demás ya quedó guardado.</p>`,'Volver a tirar amarillos')},
  panda(e){return popup(e.w===mio()?'Te quedas el panda':`${esc(PC(e.w).name)} se queda el panda`,amarillos(e.y,Math.max(...e.y)),'Seguir','<img class="corona-xl" src="img/panda.webp" alt="">')},
  end(){const g=G(),T=g.pl.map((_,j)=>R.total(g,j)),mx=Math.max(...T),w=g.seat.filter(j=>T[j]===mx),p=g.pl[w[0]],seg=Math.max(0,...T.filter(t=>t<mx)),dif=(mx-seg)/Math.max(1,mx),F=FRASES[dif<.05?0:dif<.18?1:2];
    return fiesta(FIESTAS[celDe(g,p)],{p,mas:w.slice(1).map(j=>g.pl[j]),nombre:w.length>1?lista(w):esc(p.name),puntos:pts(mx),frase:w.length>1?'':F[suerte(g.id+mx,5)],boton:btn('cerrarAviso','Ver resultados','main')+(mirar?'<i class="cuenta" style="animation-duration:15s"></i>':'')})},
  res(e){const g=G(),h=g.hist[g.hist.length-1];if(!h)return '';
    const T=g.pl.map((_,k)=>R.total(g,k)),m=mios(),j=m.length===1?m[0]:-1,n=g.hist.length,rosa=rosaAviso(h.pink,n+1),corr=e.corr?'<p>Se corrigió la ronda. Este resultado reemplaza al anterior.</p>':'',
      // Igual que el rosa: el panda amarillo y su etiqueta solo le salen a quien se lo lleva; a los demás, texto normal
      mia=h.panda!=null&&h.panda===propio(),ama=e.y&&h.panda!=null?` con ${e.y[h.panda]} en amarillos`:'',
      panda=h.panda==null?'':mia?`<p><span class="tag oro grande">Te llevas el panda</span></p><p class="soft">Ganaste${ama}. Toma la ficha de la mesa.</p>`:`<p class="soft">${esc(PC(h.panda).name)} se lleva el panda${ama}.</p>`,
      dibujos=[mia?'y':'',h.pink.includes(propio())?'k':''].filter(Boolean);
    if(mirar){const O=[...g.seat].sort((a,b)=>h.tot[b]-h.tot[a]),panda=h.panda==null?'':`<p class="elpanda"><img src="img/panda.webp" alt=""><span><b>${esc(PC(h.panda).name)} se lleva el panda</b>${e.y?`<br>${e.y[h.panda]} en amarillos`:''}</span></p>`,w=O.filter(j=>h.tot[j]===h.tot[O[0]]);return popup(`${lista(w)} ${w.length>1?'ganaron':'ganó'} la ronda ${n}`,`<div class="yel">${O.map(j=>`<div class="${w.includes(j)?'win':''}"><b>${plus(h.tot[j])}</b>${esc(nm(j))}</div>`).join('')}</div>${panda}`,'',ganador(g.pl[w[0]]))}
    return popup(j<0?`Ronda ${n} cerrada`:`${plus(h.tot[j])} en la ronda ${n}`,`${corr}${j<0?'':`<p>Vas en el lugar ${T.filter(t=>t>T[j]).length+1} con ${pts(T[j])}.</p>`}${panda}${rosa}${j>=0&&g.pl[j].pink&&!h.pink.includes(j)?'<p>Devuelve el rosa que usaste.</p>':''}`,m.some(espera)&&g.phase==='res'?{a:'seguir',t:'Seguir',otro:'Ver a todos',seg:20}:'Ver cómo quedaron',dibujos.length?`<div class="artes">${dibujos.map(arte).join('')}</div>`:'')},
  trade(){const c=R.conTransp(G());return popup('Hay intercambios',`<p>${c.length===1&&c[0]===mio()?'Solo tú tienes transparente.':`Tiene transparente: ${lista(c)}.`} Puede cambiarlo por un dado de cualquier otro jugador, menos los rosas.</p>`,'Entendido',arte('c'))},
  draft(){const n=G().pl.length+1,D=Array.from({length:Math.min(n,9)},(_,i)=>dt(BOLSA[(suerte(G().id+G().round,97)+i*5)%BOLSA.length]));
    return `<div class="show saca"><div class="saca-b">${D.map((d,i)=>dimg(d,`style="--x:${Math.round((i-(D.length-1)/2)*Math.min(17,74/(D.length-1)))};--r:${i%2?200:-160}deg;--y:${-47-11*Math.sin(Math.PI*(i+.5)/D.length)};animation-delay:${.95+i*.07}s"`)).join('')}<img class="saca-s" src="img/bolsa.webp" alt=""></div><h2 id="popT">Saquen ${n} dados</h2><p class="sh-t">Todavía no tiren. Primero cada quien toma uno.</p></div>`},
  round(e){const g=G(),k=g.picks[e.r-1]||{},h=g.hist[e.r-2],m=propio(),rosa=h&&h.pink.includes(m);
    return rondaNueva(e.r,e.r===RONDAS?'Solo se tira y se suma':'Tiren todos sus dados',rosa?'<p><span class="tag grande">Te toca un dado rosa</span></p>':'',g.seat.filter(q=>k[q]!=null).map(q=>`<div>${die(dt(BOLSA[k[q]]),BOLSA[k[q]][1])}<b>${esc(nm(q))}</b></div>`))},
  fix(e){return popup('Corrige tu ronda',`<p>El anfitrión reabrió la ronda para que revises los números de ${e.j===mio()?'tus dados':esc(PC(e.j).name)}. Los demás no cambian.</p>`,'Revisar')}
};
function siguienteAviso(){
  const g=G();if(!g||L.view!=='game'||(enLinea()&&mio()<0&&!mirar))return null;
  while(true){const e=g.ev.find(x=>x.n>L.seen);if(!e)return null;
    const viejo=(e.k!=='round'&&e.r<g.round)||(mirar&&g.ev.some(x=>x.n>e.n&&x.k!=='fix')), /* el tablero muestra solo lo más reciente */ ajeno=(['trade','draft'].includes(e.k)&&g.phase!==e.k)||(['start','round'].includes(e.k)&&g.phase!=='y')||(e.k==='end'&&g.phase!=='end')||(e.k==='fix'&&(mirar||!mios().includes(e.j)));
    if(viejo||ajeno||e.r>g.round||g.phase==='lobby'){L.seen=e.n;continue}return e}
}

// ---------- Hojas (menús y confirmaciones) ----------
const seguro=(t,b,a,y)=>`<div class="pop"><h2 id="menuT">${t}</h2><p>${b}</p>${btn(a,y,'main peligro')}${btn('cerrarHoja','Cancelar','line')}</div>`;
let nuevoAv='a04',nuevoCol=3,nuevoAcc='';
const otroAv=()=>{nuevoAv=AVS[rnd(26)];nuevoCol=(nuevoCol+1)%8;nuevoAcc=''};
const HOJA={...GT.HOJAS,rival:i=>NU.rival(i),
  main(){const g=G();return `<h2 id="menuT">Menú</h2><div class="nav">${g.phase==='lobby'?'':item('ir:tabla','table','Tabla de puntos')+item('ir:board','hist','Tablero y gráficas')}${enLinea()?item('hoja:qr','share','Mostrar el QR','Sala '+esc(L.room)):''}${item('ir:reglas','book','Cómo se juega')}${item('ir:ajustes','gear','Configuración',enLinea()&&apoya()&&!g.local?'Apoyar a alguien, sonidos, tema':'')}${item('salir','out','Salir al inicio','Puedes volver después')}${host()?item('hoja:terminar','bin',enLinea()?'Terminar para todos':'Abandonar partida','','warn'):''}</div>${btn('cerrarHoja','Seguir','main')}`},
  qr:()=>`<h2 id="menuT">Entrar a esta mesa</h2>${pasalo('Que lo escanee',G().phase==='lobby'?'Entra directo a la mesa.':'Sirve para volver a tu lugar o para mirar desde una tablet.',L.room)}${btn('compartir',ic('share')+'Mandar el enlace','line')}${btn('cerrarHoja','Listo','main')}`,
  fiesta:()=>fiesta(FIESTAS[muestraCel],{p:L,nombre:esc(L.name||'Tu nombre'),puntos:'Así se verá al ganar',frase:FRASES[1][muestraCel%5],boton:btn('cerrarHoja','Cerrar','main')}),
  avatar:()=>`<h2 id="menuT">Tu avatar</h2>${avatares('',L)}${btn('cerrarHoja','Listo','main')}`,
  borrar:()=>seguro('¿Borrar el historial?','Se borran todas tus partidas terminadas. No se puede deshacer.','borrarHistorial','Sí, borrar'),
  terminar:()=>seguro(enLinea()?'¿Terminar para todos?':'¿Abandonar la partida?',enLinea()?'La sala se cierra en todos los celulares y la partida no queda en el historial.':'Se borra esta partida y no queda en el historial.','terminar','Sí, terminar'),
  dejar:()=>seguro('¿Salir del tablero?','La partida sigue en los celulares. Puedes volver con el mismo código.','olvidar','Sí, salir'),
  otra:()=>seguro('¿Empezar otra partida?','Tienes una partida a medias en este celular. Si empiezas otra, se borra.','otraSi','Sí, empezar otra'),
  agregar:()=>`<h2 id="menuT">Agregar jugador</h2><label><span class="lbl">Nombre</span><input id="nuevo" maxlength="12" autocomplete="off"></label>${enLinea()?'<p class="soft">Tú vas a capturar sus dados.</p>':''}${avatares('n',{av:nuevoAv,col:nuevoCol,acc:nuevoAcc})}${btn('agregar','Agregar','main')}${btn('cerrarHoja','Cancelar','line')}`,
  otro:()=>`<h2 id="menuT">¿Qué dado elegiste?</h2><div>${selector('otro',(G().picks[G().round-1]||{})[J()])}</div>${btn('cerrarHoja','Cancelar','line')}`,
  jug(j){const g=G(),p=g.pl[j];if(!p)return '';const H=host(),lob=g.phase==='lobby',cap=['y','draft','trade'].includes(g.phase),estado=p.bot?'Simulado':!enLinea()?'':p.uid?(ausente(j)?'Desconectado':p.uid===g.host?'Anfitrión':'Con su celular'):'Sin celular';
    return `<div class="dequien">${cara(p)}<div><h2 id="menuT">${esc(p.name)}</h2><p class="soft">${[estado,lob?'':pts(R.total(g,j))].filter(Boolean).join(' · ')}</p></div></div>
    ${lob?'':`<div class="mini">${enMano(p).map(d=>die(d,d.s)).join('')}</div>`}
    ${lob&&(H||p.uid===yo())?`<label><span class="lbl">Nombre</span><input id="edita" maxlength="12" value="${esc(p.name)}"></label>${avatares('e',{...p,av:avDe(p)})}`:''}
    ${puedo(j)&&cap&&j!==mio()&&espera(j)?btn('capturarPor:'+j,`Capturar por ${esc(p.name)}`,'main'):''}
    ${H&&R.corregible(g)&&!p.bot?btn('reabrir:'+j,`Corregir su ronda ${g.round}`,'line'):''}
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
  const [k,x]=sheet.split(':');let h=sheet?HOJA[k](x===undefined?undefined:/^\d{1,2}$/.test(x)?+x:x):'';if(sheet&&!h)sheet=h='';
  menu.classList.toggle('lleno',sheet==='fiesta');
  if(sheet!==menuKey||menu.open!==!!sheet){menuKey=sheet;if(menu.open)menu.close();if(sheet){menu.innerHTML=h;menu.showModal();menu.scrollTop=0}}
  else if(sheet&&!menu.contains(document.activeElement&&document.activeElement.matches('input')?document.activeElement:null)){const t=document.createElement('template');t.innerHTML=h;kids(menu,document.importNode(t.content,true))}
}
function cierraShow(n){if(L.seen>=n)return;const fin=()=>{pop.classList.remove('sale');if(L.seen<n){L.seen=n;draw()}};if(L.anim&&pop.classList.contains('lleno')){pop.classList.add('sale');setTimeout(fin,220)}else fin()}
pop.addEventListener('click',()=>{const e=pop.open&&siguienteAviso();if(e&&AUTO[e.k])cierraShow(e.n)});
function drawPop(){
  const e=sheet||document.getElementById('splash')?null:siguienteAviso(), k=e?e.n+e.k:'';
  if(!k){popKey='';if(pop.open)pop.close();return}
  if(k!==popKey||!pop.open){popKey=k;const h=AV[e.k](e);if(!h){L.seen=e.n;return drawPop()}const auto=AUTO[e.k],g=G();pop.className=auto||e.k==='end'?'lleno':'';pop.innerHTML=h;if(pop.open)pop.close();pop.showModal();pop.scrollTop=0;
    if(e.k==='end'){const T=g.pl.map((_,j)=>R.total(g,j)),w=g.seat.find(j=>T[j]===Math.max(...T));son(FIESTAS[celDe(g,g.pl[w])].s)}else son(e.k==='draft'?'bolsa':e.k==='round'&&e.r===RONDAS?'ultima':auto?'ronda':e.k==='res'?'panda':'aviso');
    // Nadie toca la tablet: sus avisos se cierran solos. Las rondas y la bolsa, en todos
    clearTimeout(relojAviso);
    // Mucha gente no ve que hay que seguir: a los 20 s se sigue solo. "Ver a todos" detiene el tiempo
    if(!mirar&&e.k==='res'&&pop.querySelector('[data-a=seguir]'))relojAviso=setTimeout(async()=>{if(L.seen<e.n&&pop.open&&G()&&G().phase==='res'){const r=A.seguir();draw();await r;draw()}},20000);
    else if(!mirar&&e.k==='trade'&&!mios().includes(g.trade&&g.trade.order[g.trade.i]))relojAviso=setTimeout(()=>cierraShow(e.n),5000);
    else if(mirar||auto)relojAviso=setTimeout(()=>cierraShow(e.n),e.k==='end'?15000:auto?auto+(mirar?1500:0):7000)}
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

const senal=document.createElement('p');senal.className='senal';senal.hidden=true;senal.setAttribute('role','status');senal.textContent='Sin señal. Se envía al volver.';document.body.append(senal);
let shown='',agarrado=false,pendiente=false,conexionLenta=false,turnoAntes='',precarga='';
const PAG={gente:()=>GT.gente(),grupo:()=>GT.grupo(verGrupo),home,acceso,correo,perfil,crear,unir,tablero:pagTablero,uno,practica,historial,reglas,ajustes};
function draw(){
  if(agarrado){pendiente=true;return}
  const g=G();if(!g&&['game','tabla','board'].includes(L.view))L.view='home';
  const v=L.view, de=document.documentElement;
  L.tema==='auto'?de.removeAttribute('data-tema'):de.setAttribute('data-tema',L.tema);L.anim?de.removeAttribute('data-anim'):de.setAttribute('data-anim','no');
  L.gira&&(mirar||v==='board')?de.setAttribute('data-gira',''):de.removeAttribute('data-gira');
  const fuera=v==='game'&&enLinea()&&mio()<0&&!mirar;
  if(g&&g.phase==='end')registrar(g);
  const html=PAG[v]?PAG[v]():v==='tabla'?tabla():v==='board'?tablero(true):mirar?tablero(false):fuera?quien():g.phase==='lobby'?lobby():g.phase==='end'?fin():head()+{y:captura,res:resultados,trade:cambio,draft:dadoNuevo}[g.phase]();
  const ap=document.getElementById('app'), k=v+(v==='correo'?correoModo:'')+(g&&v==='game'?g.phase+g.round+g.redo+(fuera?'q':'')+(g.phase!=='lobby'&&!fuera?J():''):''), tb=mirar&&v==='game'?'tablero'+(g.phase==='lobby')+!!g.hist.length:k;
  const antes={};document.querySelectorAll('.tb-rank li').forEach(x=>{antes[x.dataset.k]=x.getBoundingClientRect().top});
  if(tb===shown){const t=document.createElement('template');t.innerHTML=html;kids(ap,document.importNode(t.content,true))}
  else{ap.innerHTML=html;shown=tb;scrollTo(0,0);ap.classList.remove('in');void ap.offsetWidth;ap.classList.add('in')}
  // En el tablero, quien cambia de lugar se desliza a su nueva posición
  if(L.anim&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.tb-rank li').forEach(x=>{const d=antes[x.dataset.k]-x.getBoundingClientRect().top;if(d)x.animate([{transform:`translateY(${L.gira?-d:d}px)`},{transform:'none'}],{duration:900,easing:'cubic-bezier(.3,1.2,.4,1)'})});
  if(g&&v==='game'&&!mirar&&g.phase==='draft'){const q=R.momento(g);if(q!==turnoAntes)son('turno');turnoAntes=q}
  // Sonido cuando te toca intercambiar
  if(g&&v==='game'&&g.phase==='trade'){const q=R.momento(g)+g.trade.i;if(q!==turnoAntes&&mios().includes(g.trade.order[g.trade.i])){son('turno')}turnoAntes=q}
  // La celebración se descarga durante la última ronda, para que salga al instante
  if(g&&g.round===RONDAS&&precarga!==g.id){precarga=g.id;new Set(g.pl.map(p=>FIESTAS[celDe(g,p)].img)).forEach(i=>{if(i)new Image().src=i+'.webp'})}
  // Aviso de señal, igual en todas las pantallas y sin mover nada de lugar
  const sr=Red.activa&&conexionLenta&&!Red.conectado&&(enLinea()||(regresar&&!!L.room));if(sr!==!senal.hidden){senal.hidden=!sr}
  avisarGrupo();drawPop();
  if(g&&g.phase==='draft'&&['game','board'].includes(L.view)&&!pop.open&&bolsaViva()&&!bolsaDesde){bolsaDesde=Date.now();setTimeout(draw,10050)}
  drawMenu();guardar();vigilar();empuja();bots();despierto();
}
// Guarda el resultado en este celular y, si hay sesión, en la nube. Si se corrige la última ronda, se reemplaza.
function registrar(g){
  const x={id:g.id,names:g.pl.map(p=>p.name),seat:g.seat,rounds:g.hist.map(h=>h.tot),
    // Para las estadísticas entre partidas: cuentas, avatares, veces con el panda y qué tan altos salieron los tiros
    u:g.pl.map(p=>p.uid||null),c:g.pl.map(p=>[avDe(p),p.col,p.acc||'']),pa:g.pl.map((_,j)=>g.hist.filter(h=>h.panda===j).length),lu:g.pl.map((_,j)=>{const S=g.hist.filter(h=>h.su),n=S.reduce((a,h)=>a+h.su[j][1],0);return n?Math.round(S.reduce((a,h)=>a+h.su[j][0],0)/n):null}),...(mio()>=0?{me:mio()}:g.local?{me:0}:{})}, i=L.log.findIndex(q=>q.id===x.id), t=JSON.stringify(x);
  if(i>=0&&JSON.stringify(L.log[i])===t)return;if(mirar||g.pl.some(p=>p.bot))return;
  if(i>=0)L.log[i]=x;else{L.log.unshift(x)}L.log=L.log.slice(0,60);if(Red.activa&&(!enLinea()||mio()>=0))Red.guardarPartida(x);
  if(enLinea()&&mio()>=0&&conCuenta())Social.partida(x);
}

// ---------- Que la mesa no se trabe ----------
let relojAus=0,relojTe=0,claveTe='';
function empuja(){
  const g=G(),sigue=enLinea()&&!mirar&&g&&mio()>=0,F=sigue&&['y','res','draft'].includes(g.phase)?faltan():[],m=sigue?mios():[];
  // En Resultados solo faltan desconectados: a los 8 s se sigue sin ellos
  const solos=sigue&&g.phase==='res'&&F.length&&F.every(ausente)&&Red.conectado;
  if(!solos){clearTimeout(relojAus);relojAus=0}
  else if(!relojAus)relojAus=setTimeout(async()=>{relojAus=0;const q=G();if(!q||q.phase!=='res')return;const f=faltan();if(f.length&&f.every(ausente)){await mandar({a:'visto',js:f,aus:1});draw()}},8000);
  // Todos terminaron menos tú: a los 4 s se avisa con sonido, vibración y el botón latiendo
  const te=F.length&&F.every(j=>m.includes(j))&&g.seat.some(j=>!m.includes(j)),k=te?g.id+R.momento(g):'';
  if(k!==claveTe){claveTe=k;clearTimeout(relojTe);document.body.classList.remove('te-esperan');if(k)relojTe=setTimeout(()=>{document.body.classList.add('te-esperan');son('turno');try{navigator.vibrate&&navigator.vibrate([120,80,120])}catch(e){}},4000)}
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
  // Lo pendiente se guarda: si la app se cierra antes de que salga, se manda al regresar. `m` evita repetirlo fuera de tiempo
  if(a.m)L.cola={r:L.room,a};
  ocupado=true;draw();let ok=false;
  try{ok=await Red.mandar(a);L.cola=null}catch(e){msg='No se pudo enviar. Revisa tu conexión e intenta otra vez.';console.warn(e)}
  ocupado=false;return ok;
}
const TXT={sincodigo:'Nadie tiene ese código. Revísalo.',erestu:'Ese es tu propio código.',yaamigo:'Ya son amigos.',singrupo:'No existe un grupo con ese código.',noexiste:'No existe una sala con ese código. Revísalo con quien la creó.',cerrada:'Esa sala ya terminó.',lento:'La conexión está muy lenta. Intenta otra vez.',sinred:'No hay internet. Revisa tu señal e intenta otra vez.','auth/invalid-email':'Ese correo no está bien escrito.','auth/user-not-found':'El correo o la contraseña no coinciden.','auth/wrong-password':'El correo o la contraseña no coinciden. Si te registraste con Google, usa ese botón.','auth/invalid-credential':'El correo o la contraseña no coinciden. Si te registraste con Google, usa ese botón.','auth/invalid-login-credentials':'El correo o la contraseña no coinciden. Si te registraste con Google, usa ese botón.','auth/email-already-in-use':'Ese correo ya tiene cuenta. Elige "Ya tengo cuenta".','auth/weak-password':'Elige una contraseña más larga.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/cancelled-popup-request':'Se cerró la ventana de Google.','auth/popup-closed-by-user':'Cerraste la ventana de Google antes de terminar.','auth/operation-not-allowed':'Falta activar este tipo de acceso en Firebase (Authentication).','auth/admin-restricted-operation':'Falta activar el acceso anónimo en Firebase (Authentication).','auth/unauthorized-domain':'Falta autorizar este dominio en Firebase (Authentication).'};
async function conRed(texto,fn){cargando=texto;msg='';draw();try{await fn()}catch(e){console.warn(e);msg=TXT[e.code]||(/permission/i.test(e.message)?'Firebase no dio permiso. Revisa que las reglas estén publicadas.':'No se pudo conectar. Intenta otra vez.');if(e.code==='noexiste'||e.code==='cerrada'){if(regresar)L.room=null;if(L.view==='game')L.view='home'}
  else if(regresar&&L.room)msg='No hay señal. Te regresamos a la mesa en cuanto vuelva.'}cargando='';draw()}
async function entrar(c,nuevo){
  const ver=L.tablero;await Red.unirse(c,ver);L.room=c;act=null;mirar=ver;
  if(ver){L.seen=G().evn;L.view='game';return}
  if(nuevo){L.seen=0;L.apoyo=[]}
  if(L.cola){const q=L.cola;L.cola=null;if(q.r===c)await mandar(q.a,false)}
  if(mio()<0&&G().phase==='lobby')await mandar({a:'entrar',...ficha()},false);
  if(mio()<0)L.seen=G().evn;L.view='game';
}
const local=(p)=>{let g=R.nueva(String(Date.now()),'local',true);p.forEach(x=>{g=R.aplicar(g,{a:'agregar',...x},'local')});L.local=g;L.seen=0;L.view='game';act=null};
const NOM=['Nube','Tito','Kira','Memo','Lola','Beto','Nina','Paco','Rita'];
// Cambia el avatar de alguien en la mesa sin cerrar la hoja. Si eres tú, también queda en tu perfil
async function editarJug(x){const s=sheet,j=+s.split(':')[1];if(j===mio()){Object.assign(L,x);subirPerfil()}await mandar({a:'editar',j,name:document.getElementById('edita').value,...x},false);sheet=s}
let tomado=0,trasOtra=null,muestraCel=0;
const conPermiso=fn=>{if(vivo()){trasOtra=fn;sheet='otra'}else fn()};
const pedirNombre=()=>{if(L.name.trim())return true;msg='Escribe tu nombre para que te reconozcan.';return false};

const limpio=i=>((document.getElementById(i)||{}).value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function mandaEnlace(text,url){try{if(navigator.share)await navigator.share({title:'Panda Royale',text,url});else{await navigator.clipboard.writeText(url);msg='Enlace copiado.'}}catch(e){if(e.name!=='AbortError')msg='Copia este enlace: '+url}}

const A={
  ir(v){if(v==='gente'&&!conCuenta()){L.view='acceso';msg='Entra con Google o correo para tener amigos y grupos.';return}
    if(!['game','tabla','home'].includes(L.view)&&!['tabla','board'].includes(v)){}else L.from=L.view;L.view=v;hojaDe=null;msg=''},
  back(){if(L.view==='grupo'){L.view='gente';msg='';return}if(L.view==='gente'){L.view='home';msg='';return}if(!L.entro&&Red.activa&&L.view==='correo'){L.view='acceso';msg='';return}L.view=L.from&&L.from!==L.view?L.from:'home';if(L.view==='tabla')L.from='game';msg=''},
  abre(k){abierto=abierto===k?'':k},
  av(k){L.av=k;abierto='';subirPerfil()}, col(i){L.col=+i;abierto='';subirPerfil()}, acc(k){L.acc=ponAcc(L.acc,k);subirPerfil()}, cel(i){L.cel=i==='azar'?null:+i;abierto='';subirPerfil()},
  nav(k){nuevoAv=k;abierto=''}, ncol(i){nuevoCol=+i;abierto=''}, nacc(k){nuevoAcc=ponAcc(nuevoAcc,k)},
  verFiesta(){muestraCel=FIESTAS[L.cel]?L.cel:rnd(FIESTAS.length);sheet='fiesta';son(FIESTAS[muestraCel].s)},
  invitado(){L.entro=true;L.view='home'}, correoModo(m){correoModo=m},
  correoListo(){
    const v=i=>(document.getElementById(i)||{}).value||'',c=v('correo').trim(),k=v('clave'),n=correoModo==='crear';
    if(n&&!L.name.trim()){msg='Escribe tu nombre.';return}if(!c||!k){msg='Escribe tu correo y tu contraseña.';return}if(n&&k.length<6){msg='La contraseña necesita al menos 6 caracteres.';return}
    return conRed(n?'Creando tu cuenta…':'Entrando…',async()=>{if(n)await Red.crearCuenta(L.name.trim(),c,k);else await Red.conCorreo(c,k);await yaEntro()})},
  recuperar(){const c=((document.getElementById('correo')||{}).value||'').trim();if(!c){msg='Escribe tu correo y vuelve a tocar "Olvidé mi contraseña".';return}
    return conRed('Enviando…',async()=>{await Red.recuperar(c);msg='Si ese correo tiene cuenta, te llegará un enlace para cambiar la contraseña. Revisa también el correo no deseado.'})},
  permitir(){return mandar({a:'permitir',v:!G().ayuda},false)},
  apoyar(j){j=+j;L.apoyo=L.apoyo.includes(j)?L.apoyo.filter(x=>x!==j):[...L.apoyo,j]},
  dejarApoyo(){act=null;sel=null;elige=null},
  np(n){L.np=+n},
  ajuste(k){L[k]=!L[k]}, tema(t){L.tema=t},
  abrirTablero(){L.tablero=true;return conRed('Conectando…',()=>entrar(codigo,true))},
  hist(k){pesH=k;scrollTo(0,0)},
  pestana(k){pest=k;marca=0;scrollTo(0,0)},
  marca(i){marca=marca===+i?0:+i}, modo(m){L.modo=m;tocado=Date.now()}, girar(){L.gira=!L.gira},
  async completa(){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(e){}},
  crear(){L.tablero=false;if(!pedirNombre())return;return conRed('Abriendo la sala…',async()=>{const c=await Red.crear(ficha());L.apoyo=[];L.room=c;L.seen=0;act=null;mirar=false;invitados=[];L.grupo=null;avisado=undefined;L.view='game'})},
  unir(){L.tablero=false;if(!pedirNombre())return;return conRed('Entrando…',()=>entrar(codigo,true))},
  // Si falla por la señal, `regresar` queda encendido y al reconectar se intenta solo
  volverSala(){regresar=true;return conRed('Entrando…',async()=>{await entrar(L.room,false);regresar=false})},
  volverLocal(){L.view='game'},
  uno(){if(!pedirNombre())return;conPermiso(()=>local([ficha()]))},
  practica(){conPermiso(()=>local([{...ficha(),name:L.name||'Tú'},...NOM.slice(0,(L.np||4)-1).map((name,i)=>({name,av:AVS[(AVS.indexOf(L.av)+3+i*5)%26],col:[0,1,2,3,4,5,6,7,8,9].filter(c=>c!==L.col)[i],acc:rnd(3)?Object.keys(ACC)[(rnd(3)+i*4)%20]:'',bot:1}))]))},
  otraSi(){const f=trasOtra;L.local=null;trasOtra=null;f&&f()},
  sentarme(){if(pedirNombre())return mandar({a:'entrar',...ficha()},false)},
  async olvidar(){regresar=false;L.cola=null;if(sala)await Red.salir();sala=null;L.room=null;L.view='home';mirar=false;L.tablero=false;msg=''},
  async salir(){regresar=false;const g=G(),fin=g&&g.phase==='end';if(enLinea()){await Red.salir();sala=null;if(fin||mirar)L.room=null}else if(fin)L.local=null;L.view='home';mirar=false;act=null},
  menu(){sheet='main'}, hoja(k,x){sheet=x===undefined?k:k+':'+x}, cerrarHoja(){}, jug(j){sheet='jug:'+j}, hojaDe(j){hojaDe=+j},
  cerrarAviso(){const e=siguienteAviso();if(e)L.seen=e.n},
  compartir:()=>mandaEnlace('Entra a la mesa de Panda Royale. Sala '+L.room,enlace()),
  async agregar(){const n=document.getElementById('nuevo').value.trim();if(!n){sheet='agregar';return}await mandar({a:'agregar',name:n,av:nuevoAv,col:nuevoCol,acc:nuevoAcc},false);otroAv()},
  eav(k){abierto='';return editarJug({av:k})}, ecol(i){abierto='';return editarJug({col:+i})}, eacc(k){return editarJug({acc:ponAcc(PC(+sheet.split(':')[1]).acc,k)})},
  async guardarJug(j){const n=document.getElementById('edita').value.trim();if(n&&n!==PC(j).name){if(+j===mio())L.name=n;await mandar({a:'editar',j:+j,name:n},false)}},
  quitar(j){return mandar({a:'quitar',j:+j})},
  async mover(n,j){const s=sheet;const N=G().seat.length;await mandar({a:'lugar',j:+j,to:(G().seat.indexOf(+j)+(+n)+N)%N},false);sheet=s},
  hacerHost(j){return mandar({a:'anfitrion',j:+j},false)},
  tomarHost(){return mandar({a:'anfitrion',j:mio(),de:G().host},false)},
  async tomar(j){const p=PC(+j);if(!await mandar({a:'tomar',j:+j,de:p.uid},false))msg='Ese lugar ya se ocupó.';else{L.name=p.name;L.av=avDe(p);L.col=p.col;L.acc=p.acc||'';L.seen=G().evn-1}},
  mirar(){mirar=true;L.tablero=true;L.seen=G().evn},
  empezar(){return mandar({a:'empezar'})},
  sel(id){sel=+id},
  v(n){const j=J(),d=elegido(j);if(!d)return;const era=valor(d,j)!=null,k=bk(j);son('tap');for(const x of Object.keys(L.bor))if(!x.startsWith(R.momento(G())+'/'))delete L.bor[x];L.bor[k]={...(L.bor[k]||{}),[d.id]:+n};if(!era)sel=null},
  azar(){const j=J(),k=bk(j),b={...(L.bor[k]||{})};vacios(j).forEach(d=>{b[d.id]=rnd(d.s)+1});L.bor[k]=b;sel=null},
  async listo(){const j=J(),vals={};if(vacios(j).length)return;porCapturar(G(),j).forEach(d=>{vals[d.id]=valor(d,j)});son('ok');sel=null;if(await mandar({a:'listo',j,vals}))act=null},
  corregir(){return mandar({a:'corregir',j:J()})},
  // Del aviso de resultados se sigue directo, sin pasar por otra pantalla
  seguir(){A.cerrarAviso();return A.visto()},
  visto(){return mandar({a:'visto',js:mios()})},
  sinEsperar(){return mandar({a:'visto',js:G().seat.slice()})},
  capturarPor(j){act=+j;sel=null;elige=null},
  async reabrir(j){await mandar({a:'reabrir',j:+j});L.view='game';if(!mios().includes(+j)&&!PC(+j).uid)act=+j},
  elige(i){elige=+i}, otraVez(){const j=J();elige=G().picks[G().round][j]},
  async cambiar(){const j=G().trade.order[G().trade.i],id=elige;elige=null;son('ok');if(!await mandar({a:'cambiar',j,id}))msg='Ese dado ya no está disponible.';act=null},
  async pasar(){elige=null;await mandar({a:'pasar',j:G().trade.order[G().trade.i]});act=null},
  // Un toque registra el dado. Se ignora un segundo toque inmediato: al capturar por varios, caería en la siguiente persona
  async toma(i){if(ocupado||Date.now()-tomado<600)return;tomado=Date.now();const j=J();son('ok');if(await mandar({a:'escoger',j,t:+i}))act=null;elige=null},
  otro(i){return mandar({a:'otroDado',j:J(),t:+i})},
  revancha(){return mandar({a:'revancha',id:String(Date.now())})},
  async terminar(){if(enLinea()){await mandar({a:'cerrarSala'},false);await A.olvidar()}else{L.local=null;L.view='home'}},
  google(){return conRed('Abriendo Google…',async()=>{await Red.conGoogle();if(conCuenta())await yaEntro()})},
  async cerrarSesion(){Social.parar();await Red.cerrarSesion();L.log=[];L.entro=false;L.view='acceso'},
  // ---------- Amigos y grupos ----------
  grupo(g){verGrupo=g;L.view='grupo';Social.verTabla(g,L.log)},
  entrarA(c,de){L.tablero=false;if(!pedirNombre())return;return conRed('Entrando…',async()=>{try{await entrar(c,true)}finally{if(de)Social.quitarInv(de)}})},
  ignorar:u=>Social.quitarInv(u),
  pedirAmigo(){const c=limpio('codAmigo');if(c.length!==6){msg='El código de amigo tiene 6 caracteres.';return}return conRed('',async()=>{msg=await Social.pedir(c)==='si'?'Ya son amigos.':'Solicitud enviada. Aparecerá aquí cuando la acepte.'})},
  aceptar:u=>conRed('',()=>Social.aceptar(u)), rechazar:u=>conRed('',()=>Social.rechazar(u)), quitarAmigo:u=>conRed('',()=>Social.quitar(u)),
  crearGrupo(){const n=document.getElementById('nomGrupo').value.trim();if(!n){sheet='nuevoGrupo';return}return conRed('',async()=>{verGrupo=await Social.crearGrupo(n);Social.verTabla(verGrupo,L.log);L.view='grupo'})},
  unirGrupo(){const c=limpio('codGrupo');if(c.length!==8){msg='El código de grupo tiene 8 caracteres.';return}return conRed('',async()=>{await Social.entrarGrupo(c);msg='Ya estás en el grupo.'})},
  dejarGrupo:g=>conRed('',async()=>{await Social.salirGrupo(g);L.view='gente'}), borrarGrupo:g=>conRed('',async()=>{await Social.borrarGrupo(g);L.view='gente'}),
  sacar(x){const [g,u]=x.split('.');return conRed('',()=>Social.sacar(g,u))},
  mesaGrupo(g){if(L.room){msg='Ya estás en una sala. Sal de ella para abrir otra.';return}L.tablero=false;if(!pedirNombre())return;return conRed('Abriendo la sala…',async()=>{const c=await Red.crear(ficha());L.apoyo=[];L.room=c;L.seen=0;act=null;mirar=false;invitados=[];avisado=undefined;L.grupo=g;L.view='game'})},
  avisar(g){const v=L.grupo;avisado=undefined;L.grupo=v===g?null:g;if(v)Social.salaGrupo(v,'',L.room);sheet='invitar'},
  async invitar(u){sheet='invitar';try{await Social.invitar(u,L.room);invitados.push(u)}catch(e){msg='No se pudo invitar.'}},
  compartirAmigo:()=>mandaEnlace('Agrégame en Panda Royale. Mi código es '+Social.S.codigo,url('amigo',Social.S.codigo)),
  compartirGrupo:g=>mandaEnlace('Únete a '+Social.S.grupos[g].name+' en Panda Royale',url('grupo',g)),
  borrarHistorial(){L.log=[];Red.activa&&Red.borrarHistorial()}
};
// Al entrar con cuenta: trae perfil e historial, y sube lo que había en este celular
async function yaEntro(){
  L.entro=true;const mios=L.log.slice();await traer();Social.iniciar(Red.uid()).catch(e=>console.warn('[Gente]',e.message));publicar();mios.forEach(x=>Red.guardarPartida(x));
  if(['acceso','correo'].includes(L.view))L.view='home';
  await enlacePendiente();
}
const publicar=()=>Social.publicar({name:L.name||'Panda',av:L.av,col:L.col,acc:L.acc});
// Alguien abrió un enlace de amigo o de grupo
async function enlacePendiente(){
  const p=L.pend;if(!p||!conCuenta())return;L.pend=null;
  try{if(p.k==='amigo')msg=await Social.pedir(p.v)==='si'?'Ya son amigos.':'Solicitud enviada. Aparecerá en tus amigos cuando la acepte.';else{await Social.entrarGrupo(p.v);msg='Ya estás en el grupo.'}}catch(e){msg=TXT[e.code]||'No se pudo usar el enlace.'}
  L.view='gente';L.from='home';draw();
}
let relojPerfil=0;
const subirPerfil=()=>{clearTimeout(relojPerfil);relojPerfil=setTimeout(()=>{if(conCuenta()){Red.guardarPerfil(ficha());publicar()}
  // Si ya estás en una mesa, los demás también ven el cambio
  const m=enLinea()?mio():-1,p=m>=0&&PC(m);if(p&&['av','col','acc','cel'].some(k=>(p[k]||null)!==(L[k]||null)))Red.mandar({a:'editar',j:m,av:L.av,col:L.col,acc:L.acc,cel:L.cel}).catch(()=>{})},800)};
async function traer(){
  try{const p=await Red.perfil();if(p){L.name=p.name||L.name;if(AVS.includes(p.av))L.av=p.av;if(FONDOS[p.col])L.col=p.col;L.acc=p.acc||'';L.cel=FIESTAS[p.cel]?p.cel:null}
    else{if(!L.name&&usuario&&usuario.displayName)L.name=usuario.displayName.split(' ')[0].slice(0,12);subirPerfil()}}catch(e){console.warn(e)}
  try{const h=await Red.historial(),ids=new Set(L.log.map(x=>x.id));L.log=[...L.log,...h.filter(x=>!ids.has(x.id))].sort((a,b)=>b.id-a.id).slice(0,60)}catch(e){console.warn(e)}}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const [a,x,y]=b.dataset.a.split(':');if(!/^(abre|[ne]?(av|col|acc)|cel)$/.test(a)){sheet='';abierto=''}if(!['sel','v','elige'].includes(a))msg='';
  const r=A[a](x,y);draw();if(r&&r.then){await r;draw()}
  if(a==='abre'&&abierto){const q=document.querySelector('.drop-l');if(q)q.scrollIntoView({block:'nearest',behavior:L.anim?'smooth':'auto'})}
});
document.addEventListener('input',e=>{
  if(e.target.id==='name'){L.name=e.target.value;guardar();subirPerfil()}
  if(['codAmigo','codGrupo'].includes(e.target.id))e.target.value=limpio(e.target.id);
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
  if(['home','acceso'].includes(L.view)&&!sheet){history.back();return}
  history.pushState({p:1},'');if(sheet)sheet='';else if(L.view==='game')sheet='main';else A.back();draw();
});

// ---------- Conexión ----------
Red.alCambiar=s=>{
  if(!L.room&&!cargando)return;
  if(!s||s.game.closed){if(L.room){Red.salir();sala=null;L.room=null;L.view='home';mirar=false;L.tablero=false;sheet='';msg='La sala se cerró.';draw()}return}
  const antes=sala&&sala.game;sala=s;
  if(antes&&antes.id===s.game.id&&R.momento(antes)!==R.momento(s.game)){elige=null;act=null;sel=null}
  if(antes&&(antes.id!==s.game.id||s.game.phase==='lobby'))L.apoyo=[];
  if(!cargando)draw();
};
let relojRed=0;
// Regreso a la mesa: al volver la señal y, por si ese aviso no llega, cada 4 segundos
const reintenta=()=>{if(regresar&&L.room&&!sala&&!cargando&&navigator.onLine!==false)A.volverSala()};
setInterval(reintenta,4000);window.addEventListener('online',()=>setTimeout(reintenta,300));
Red.alConectar=c=>{clearTimeout(relojRed);if(c){Social.conectar();conexionLenta=false;draw();reintenta()}else relojRed=setTimeout(()=>{conexionLenta=true;draw()},2500)};
Red.alUsuario=u=>{usuario=u;draw()};
Social.alCambiar=()=>{if(!cargando)draw()};Social.alInvitar=()=>son('turno');

// Enlaces de amigo (?amigo=) y de grupo (?grupo=)
for(const k of ['amigo','grupo']){const v=(new URLSearchParams(location.search).get(k)||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(v){history.replaceState(history.state,'',location.pathname);L.pend={k,v};msg='Entra con tu cuenta para '+(k==='amigo'?'agregar a tu amigo.':'unirte al grupo.');L.entro=false}}
const pedida=(new URLSearchParams(location.search).get('sala')||'').toUpperCase().slice(0,5);
const tabPedida=(new URLSearchParams(location.search).get('tablero')||'').toUpperCase().slice(0,5);
if(tabPedida){history.replaceState(history.state,'',location.pathname);L.room=tabPedida;L.tablero=true;L.view='home'}
else if(pedida){history.replaceState(history.state,'',location.pathname);if(pedida!==L.room){codigo=deEnlace=pedida;L.view='unir'}}
else if(['game','tabla','board'].includes(L.view)&&L.room)L.view='home';
else if(Red.activa&&!L.entro&&!L.room&&!vivo())L.view='acceso';
else if(['acceso','correo'].includes(L.view))L.view='home';
// Portada de entrada: 3 segundos o hasta que la toquen
const sp=document.getElementById('splash');
if(sp){const fuera=()=>{if(!sp.isConnected)return;sp.classList.add('fuera');setTimeout(()=>{sp.remove();draw()},350)};setTimeout(fuera,Math.max(0,3000-performance.now()+(window.inicioSplash||0)));sp.addEventListener('click',e=>{e.stopPropagation();fuera()})}
draw();
if(Red.activa){
  try{Red.iniciar().then(u=>{if(u&&!u.isAnonymous)yaEntro().then(draw);if(L.room&&(!pedida||pedida===L.room))A.volverSala()}).catch(e=>console.warn(e))}catch(e){console.warn(e);msg='Revisa los datos de Firebase en js/config.js.';draw()}
}else if(L.room){L.room=null;draw()}
if('serviceWorker' in navigator&&window.top===window&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(e=>console.warn('[SW]',e.message));
})();
