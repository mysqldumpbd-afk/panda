// tablero.js: pantalla para una tablet al centro de la mesa. Solo muestra; nunca cambia la partida.
// Recibe las ayudas de app.js y devuelve el HTML del tablero.
window.Tablero=function(H){
'use strict';
const R=window.Reglas,{FONDOS,LINEA,accDe,avDe,G,C,esc,num,plus,nm,die,dt,cara,btn,heat,lista,ausente,espera,PANDA,pts,ic,enMano}=H,{ORDEN,BOLSA,RONDAS}=R;
// Un color por jugador, fijo toda la partida (no cambia al subir o bajar de lugar). Validados para daltonismo sobre fondo oscuro.
// Del 9 en adelante no se inventan colores: crema y gris punteado. Además, cada línea termina con la cara y el nombre.
// Es el color que eligió para su avatar; si dos eligieron el mismo, el segundo toma uno libre.
let COL=[],GRIS=-1;
function colores(){const us=[];G().pl.forEach((p,j)=>{const c=LINEA(Number.isInteger(p.col)?p.col:j%10);us[j]=us.includes(c)?null:c});us.forEach((c,j)=>{if(c==null)us[j]=FONDOS.findIndex((_,i)=>i<10&&!us.includes(i))});COL=us.map(c=>FONDOS[c]);GRIS=us.indexOf(9)}
// Punteado solo cuando ya hay tantas líneas que hace falta para distinguir el gris
const RAYA=j=>j===GRIS&&G().pl.length>8;
// La gráfica se dibuja de izquierda a derecha al cerrar cada ronda, como en Score7. Al tocarla para ver una ronda ya no se repite
let trazo='',vista=0,quieta=false;
const orden=T=>[...G().seat].sort((a,b)=>T[b]-T[a]);

function grafica(marca,chica){
  const g=G(),n=g.hist.length,N=g.pl.length;if(!n)return '';
  const W=chica?360:640,A=chica?Math.max(250,N*25+30):N>6?500:300,x0=chica?32:44,x1=W-(chica?106:128),y0=14,y1=A-28;
  const k=g.id+JSON.stringify(g.hist.map(h=>h.tot));if(k!==trazo){trazo=k;quieta=false}else if(marca!==vista)quieta=true;vista=marca;
  const S=g.pl.map((_,j)=>{let a=0;return [0,...g.hist.map(h=>a+=h.tot[j])]}),mx=Math.max(10,...S.flat()),mn=Math.min(0,...S.flat());
  const paso=[5,10,20,25,50,100,200,250,500,1000].find(p=>(mx-mn)/p<=4)||2000,tope=Math.ceil(mx/paso)*paso,piso=Math.floor(mn/paso)*paso;
  const X=i=>x0+(x1-x0)*i/n,Y=v=>y1-(y1-y0)*(v-piso)/(tope-piso);
  // Etiquetas al final de cada línea, separadas para que no se encimen
  const alto=Math.min(28,(A-10)/N),E=g.pl.map((_,j)=>({j,y:Y(S[j][n])})).sort((a,b)=>a.y-b.y);
  E.forEach((e,i)=>{e.y=Math.max(e.y,i?E[i-1].y+alto:alto/2+2)});for(let i=E.length-1;i>=0;i--)E[i].y=Math.min(E[i].y,i===E.length-1?A-alto/2-2:E[i+1].y-alto);
  let h='';for(let v=piso;v<=tope;v+=paso)h+=`<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="${v===0?'cero':'guia'}"/><text x="${x0-8}" y="${Y(v)+4}" text-anchor="end">${num(v)}</text>`;
  for(let i=1;i<=n;i++)h+=`<text x="${X(i)}" y="${A-8}" text-anchor="middle">${i}</text>`;
  if(marca)h+=`<line x1="${X(marca)}" x2="${X(marca)}" y1="${y0}" y2="${y1}" class="marca"/>`;
  const r=Math.min(12,alto/2-1);
  const ord=[...g.pl.keys()].sort((a,b)=>S[a][n]-S[b][n]);
  const ld=ord[ord.length-1];h+=`<path class="area" fill="${COL[ld]}" d="M${X(0)} ${Y(0)}L${S[ld].map((v,i)=>X(i)+' '+Y(v)).join('L')}L${X(n)} ${Y(0)}Z"/>`;
  h+=ord.map((j,q)=>`<g style="--c:${COL[j]};--d:${(q*.12).toFixed(2)}s"><polyline pathLength="1" class="${RAYA(j)?'raya':''}" points="${S[j].map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>${S[j].map((v,i)=>i&&(i===n||i===marca)?`<circle cx="${X(i)}" cy="${Y(v)}" r="5" class="punto${i===n?' late-p':''}"/>`:'').join('')}</g>`).join('');
  h+=E.map(({j,y})=>`<path d="M${X(n)+7} ${Y(S[j][n])}L${x1+16} ${y}" class="guia"/><circle cx="${x1+30}" cy="${y}" r="${r+2}" fill="${COL[j]}"/>${['avatares/'+avDe(g.pl[j]),...accDe(g.pl[j]).map(k=>'accesorios/'+k)].map(f=>`<image href="img/${f}.webp" x="${x1+30-r*.9}" y="${y-r*.9}" width="${1.8*r}" height="${1.8*r}"/>`).join('')}<text x="${x1+30+r+6}" y="${y+4.500}" class="nom">${esc(g.pl[j].name)}</text>`).join('');
  h+=Array.from({length:n},(_,i)=>`<rect class="toque" data-a="marca:${i+1}" x="${X(i+1)-(x1-x0)/n/2}" y="0" width="${(x1-x0)/n}" height="${A}"/>`).join('');
  const det=marca?`<div class="detalle" style="${marca>n/2?'left:7%':chica?'right:30%':'right:22%'}"><b>Ronda ${marca}</b>${[...g.pl.keys()].sort((a,b)=>S[b][marca]-S[a][marca]).map(j=>`<span><i style="background:${COL[j]}"></i>${esc(g.pl[j].name)}<em>${num(S[j][marca])}</em></span>`).join('')}</div>`:'';
  return `<div class="graf"><svg class="${quieta?'':'dibuja'}" viewBox="0 0 ${W} ${A}" role="img" aria-label="Puntos acumulados por ronda. Los mismos datos están en la tabla.">${h}</svg>${det}</div>`;
}
function clasificacion(){
  const g=G(),T=g.pl.map((_,j)=>R.total(g,j)),h=g.hist[g.hist.length-1],mx=Math.max(1,...T),
    ant=h?T.map((t,j)=>t-h.tot[j]):null,lugar=(V,j)=>V.filter(t=>t>V[j]).length+1;
  return `<ol class="tb-rank" style="--n:${g.pl.length}">${orden(T).map(j=>{const l=lugar(T,j),d=h&&g.hist.length>1?lugar(ant,j)-l:0;
    return `<li data-k="${j}" class="${l===1&&h?'lider':''}"><em>${l}</em>${cara(g.pl[j],(!['lobby','end'].includes(g.phase)&&!espera(j)&&['y','res','draft'].includes(g.phase)?'ok ':'')+(ausente(j)?'off':''),g.panda===j&&g.phase!=='end'?PANDA:'')}
    <div class="quien"><strong>${esc(g.pl[j].name)}</strong><div class="barra"><i style="width:${Math.max(0,T[j])/mx*100}%;--c:${COL[j]}"></i></div></div>
    <div class="ult">${h?`${plus(h.tot[j])}<small>${d>0?`▲ sube ${d}`:d<0?`▼ baja ${-d}`:'&nbsp;'}</small>`:''}</div><b>${num(T[j])}</b></li>`}).join('')}</ol>`;
}
function tabla(modo){
  const g=G(),T=g.pl.map((_,j)=>R.total(g,j)),O=orden(T);
  const col=modo==='color'?ORDEN.map(c=>({t:`<i class="dot" style="background:${C[c].bg}"></i>`,l:C[c].n,v:g.pl.map((_,j)=>g.hist.reduce((a,h)=>a+(h.by[j][c]||0),0))}))
    :Array.from({length:RONDAS},(_,i)=>({t:i+1,l:'Ronda '+(i+1),v:g.hist[i]&&g.hist[i].tot}));
  const H2=col.map(c=>c.v&&(modo!=='color'||c.v.some(Boolean))?heat(c.v):null);
  return `<table class="tb-tabla"><thead><tr><th class="n" scope="col">Jugador</th>${col.map(c=>`<th scope="col" aria-label="${c.l}">${c.t}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${O.map(j=>`<tr><th class="n" scope="row"><i class="dot" style="background:${COL[j]}"></i> ${esc(g.pl[j].name)}</th>${col.map((c,i)=>`<td style="${H2[i]?H2[i][j]:''}">${c.v&&H2[i]?num(c.v[j]):''}</td>`).join('')}<td class="tot">${num(T[j])}</td></tr>`).join('')}</tbody></table>`;
}
// ---------- Estadísticas ----------
function datos(){
  const g=G(),H=g.hist,n=H.length,nada=()=>g.pl.map(()=>0),ga=nada(),pa=nada(),ro=nada(),ca=nada(),su=nada(),sn=nada(),ac=nada();
  let lider=-1,cambios=0,desde=1;
  H.forEach((h,i)=>{const mx=Math.max(...h.tot);h.tot.forEach((v,j)=>{if(v===mx)ga[j]++;ac[j]+=v;if(h.su){su[j]+=h.su[j][0];sn[j]+=h.su[j][1]}});if(h.panda!=null)pa[h.panda]++;h.pink.forEach(j=>ro[j]++);(h.cam||[]).forEach(j=>ca[j]++);
    const top=Math.max(...ac),w=g.seat.filter(j=>ac[j]===top);if(w.length===1&&w[0]!==lider){if(lider>=0)cambios++;lider=w[0];desde=i+1}});
  const V=j=>H.map(h=>h.tot[j]);
  return {n,ga,pa,ro,ca,lider,cambios,desde,prom:ac.map(v=>Math.round(v/n*10)/10),mejor:g.pl.map((_,j)=>Math.max(...V(j))),peor:g.pl.map((_,j)=>Math.min(...V(j))),suerte:su.map((v,j)=>sn[j]?Math.round(v/sn[j]):null),
    color:g.pl.map((_,j)=>ORDEN.map(c=>H.reduce((a,h)=>a+(h.by[j][c]||0),0)))};
}
function destacados(d){
  const g=G(),top=V=>{const m=Math.max(...V.map(v=>v==null?-1e9:v));return [m,g.seat.filter(j=>V[j]===m)]};
  const carta=(t,v,W,s)=>`<div class="dato">${W&&W.length?`<span class="caras">${W.slice(0,3).map(j=>cara(g.pl[j])).join('')}</span>`:`<span class="caras">${ic('hist')}</span>`}<div><small>${t}</small><b>${v}</b><span>${W&&W.length?(W.length>3?`${W.length} empatados`:lista(W))+(s?', '+s:''):s}</span></div></div>`;
  const [mr,mw]=top(d.mejor),rr=[...new Set(mw.map(j=>g.hist.findIndex(h=>h.tot[j]===mr)+1))],[gr,gw]=top(d.ga),[pr,pw]=top(d.pa),[sr,sw]=top(d.suerte),mc=d.color.map(x=>Math.max(...x)),[cr,cw]=top(mc),ci=d.color[cw[0]].indexOf(cr);
  return `<div class="datos">${carta('Mejor ronda',num(mr),mw,'ronda '+rr.join(' y '))}${carta('Más rondas ganadas',gr,gw,'')}${carta('Rey del panda',pr,pr?pw:null,pr?'':'Todavía nadie')}
  ${sr>-1e9?carta('Tiros más altos',sr+'%',sw,'lo normal es 50%'):''}${carta('Color más valioso',num(cr),cw.slice(0,1),`con ${C[ORDEN[ci]].n.toLowerCase()}`)}${carta('Cambios de líder',d.cambios,d.lider>=0?[d.lider]:null,d.lider>=0?`desde la ronda ${d.desde}`:'')}</div>`;
}
function comparativo(d){
  const g=G(),O=orden(g.pl.map((_,j)=>R.total(g,j))),col=[['Promedio','Prom.',d.prom,1],['Mejor ronda','Mejor',d.mejor,1],['Peor ronda','Peor',d.peor,1],['Rondas ganadas','Ganadas',d.ga],['Veces con el panda','Panda',d.pa],['Dados rosas recibidos','Rosas',d.ro],['Intercambios','Cambios',d.ca],['Qué tan altos salen sus dados; lo normal es 50%','Tiros',d.suerte,1]];
  return `<table class="tb-tabla compara"><thead><tr><th class="n" scope="col">Jugador</th>${col.map(c=>`<th scope="col" title="${c[0]}" aria-label="${c[0]}">${c[1]}</th>`).join('')}</tr></thead><tbody>${O.map(j=>`<tr><th class="n" scope="row"><i class="dot" style="background:${COL[j]}"></i> ${esc(g.pl[j].name)}</th>${col.map(([,t,v,h])=>`<td style="${h&&v[j]!=null?heat(v)[j]:''}">${v[j]==null?'–':num(v[j])+(t==='Tiros'?'%':'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
// De qué color salen los puntos de cada quien, y qué dados tiene en la mano
function origen(d){
  const g=G(),mx=Math.max(1,...d.color.map(x=>x.reduce((a,v)=>a+Math.max(0,v),0)));
  return `<ul class="origen">${orden(g.pl.map((_,j)=>R.total(g,j))).map(j=>`<li>${cara(g.pl[j])}<div><strong>${esc(g.pl[j].name)}</strong><div class="tira" role="img" aria-label="${d.color[j].map((v,i)=>v?C[ORDEN[i]].n+' '+v:'').filter(Boolean).join(', ')}">${d.color[j].map((v,i)=>v>0?`<i style="width:${v/mx*100}%;background:${C[ORDEN[i]].bg}" class="${'ygck'.includes(ORDEN[i])&&ORDEN[i]!=='g'?'clara':''}"><span>${v}</span></i>`:'').join('')}</div></div><div class="mano">${enMano(g.pl[j]).map(x=>die(x,x.s)).join('')}</div></li>`).join('')}</ul>`;
}
const HOJAS=[['ronda','Marcador'],['datos','Estadísticas'],['mano','Dados']];
const pestanas=m=>`<div class="hojas" role="group" aria-label="Hojas del tablero">${HOJAS.map(([k,t])=>{const on=k===(m==='mano'?m:['datos','compara'].includes(m)?'datos':'ronda');return btn('modo:'+(k==='ronda'&&G().pl.length>6?'graf':k),t,'chip'+(on?' act':''),`aria-pressed="${on}"`)}).join('')}</div>`;
// Lo mismo para la Tabla de cada celular, en una columna
function hoja(marca){
  colores();const d=datos(),caja=(t,x,c='')=>`<section class="tb-caja ${c}"><h2>${t}</h2>${x}</section>`;
  return {grafica:caja('Puntos acumulados',grafica(marca,true)),color:caja('Puntos por color',`<div class="scroll">${tabla('color')}</div>`),datos:caja('Estadísticas',destacados(d)+`<div class="scroll">${comparativo(d)}</div>`),mano:caja('De dónde salen sus puntos y qué dados tienen',origen(d))};
}
// Franja de movimientos: lo que está pasando ahora en la mesa
function movimientos(){
  const g=G(),caras=a=>a.map(j=>`<span class="mv">${cara(g.pl[j],ausente(j)?'off':'turno')}<span>${esc(g.pl[j].name)}</span></span>`).join('');
  const F=g.seat.filter(espera),h=g.hist[g.hist.length-1];
  if(g.phase==='y')return `<h2>${g.tie?'Desempate: solo amarillos':g.round===RONDAS?'Última tirada':'Tiren y capturen'}<small>${F.length===g.pl.length?'Tiren sus dados':F.length===1?'Falta 1 persona':`Faltan ${F.length} personas`}</small></h2><div class="fila">${caras(F)}</div>`;
  if(g.phase==='res')return `<h2>Dado rosa para<small>los puntajes más bajos</small></h2><div class="fila">${h.pink.map(j=>`<span class="mv">${die(dt(['k',12]),12)}<span>${esc(g.pl[j].name)}</span></span>`).join('')}</div><p class="luego"><img src="img/bolsa.webp" alt="">Aún no tiren: falta sacar de la bolsa</p>`;
  if(g.phase==='trade'){const j=g.trade.order[g.trade.i];return `<h2>Intercambios<small>${esc(g.pl[j].name)} está decidiendo</small></h2><div class="fila">${caras([j])}${g.trade.log.slice(-3).reverse().map(l=>`<span class="cambio">${esc(g.pl[l.a].name)} tomó ${die(dt(l.d),l.d[1])} de ${esc(g.pl[l.b].name)}</span>`).join('')}</div>`}
  if(g.phase==='draft'){const k=g.picks[g.round];return `<img class="saco" src="img/bolsa.webp" alt=""><h2>Saquen ${g.pl.length+1} dados<small>Todavía no tiren. Toman en este orden</small></h2><div class="fila">${g.draft.order.map((j,i)=>`<span class="mv">${k[j]!=null?die(dt(BOLSA[k[j]]),BOLSA[k[j]][1]):cara(g.pl[j])}<span>${i+1}. ${esc(g.pl[j].name)}</span></span>`).join('')}</div>`}
  const T=g.pl.map((_,j)=>R.total(g,j)),W=g.seat.filter(j=>T[j]===Math.max(...T));
  return `<h2>${W.length>1?'Empate: ':'Ganó '}${lista(W)}<small>${pts(Math.max(...T))}. El anfitrión puede dar revancha</small></h2><div class="fila">${W.map(j=>`<span class="mv">${cara(g.pl[j])}</span>`).join('')}</div>`;
}
// Hasta 6 jugadores caben gráfica y tabla juntas; con más, una a la vez (en la tablet rotan solas)
function paneles(modo,marca){
  // Con más de 6 no caben juntos: destacados y comparativo se turnan
  if(G().pl.length>6&&['datos','compara'].includes(modo)){const d=datos(),s=(k,t)=>btn('modo:'+k,t,'chip'+(modo===k?' act':''),`aria-pressed="${modo===k}"`);
    return pestanas(modo)+`<section class="tb-caja"><div class="row"><h2>${modo==='datos'?'Destacados':'Comparativo'}</h2><div class="row">${s('datos','Destacados')}${s('compara','Comparativo')}</div></div>${modo==='datos'?destacados(d):comparativo(d)}</section>`}
  if(['datos','compara'].includes(modo)){const d=datos();return pestanas(modo)+`<section class="tb-caja"><h2>Destacados</h2>${destacados(d)}</section><section class="tb-caja"><h2>Comparativo</h2>${comparativo(d)}</section>`}
  if(modo==='mano')return pestanas(modo)+`<section class="tb-caja"><h2>De dónde salen sus puntos y qué dados tienen</h2>${origen(datos())}</section>`;
  const uno=G().pl.length>6,m=uno?modo:modo==='graf'?'ronda':modo,ch=(k,t)=>btn('modo:'+k,t,'chip'+(m===k?' act':''),`aria-pressed="${m===k}"`),
    cab=t=>`<div class="row"><h2>${t}</h2><div class="row">${uno?ch('graf','Gráfica'):''}${ch('ronda','Ronda')}${ch('color','Color')}</div></div>`;
  const gr=x=>`<section class="tb-caja">${x}${grafica(marca)}</section>`,tb=`<section class="tb-caja">${cab(m==='color'?'Puntos por color':'Puntos por ronda')}${tabla(m)}</section>`;
  return pestanas(m)+(uno?(m==='graf'?gr(cab('Puntos acumulados')):tb):gr('<h2>Puntos acumulados</h2>')+tb);
}
const TIT={y:'Tiren sus dados',res:'Resultados',trade:'Intercambios',draft:'Dado nuevo',end:'Final',lobby:'Entren a la mesa'};
function pagina({bolsa,sala,qr,oval,pasos,modo,marca,vuelve}){
  const g=G(),lob=g.phase==='lobby';colores();
  const chips=`<div class="row">${document.fullscreenEnabled?btn('completa','Pantalla completa','chip'):''}${btn('girar','Girar','chip')}${btn(vuelve?'back':'hoja:dejar',vuelve?'Volver':'Salir','chip')}</div>`;
  const cab=`<header class="tb-cab"><img src="img/logo.webp" alt="Panda Royale Companion"><div><p>${lob?`${g.pl.length} en la mesa`:g.phase==='end'?`Después de ${RONDAS} rondas`:`Ronda ${g.round} de ${RONDAS}`}${sala&&!lob?` · Sala ${esc(sala)}`:''}</p><h1>${g.tie&&g.phase==='y'?'Desempate':TIT[g.phase]}</h1></div>${lob||g.phase==='end'?'<span></span>':pasos}${chips}</header>`;
  if(lob)return `<div class="tablero lob">${cab}<main><section class="tb-qr">${sala?`${qr}<p>Escanea para entrar</p><p class="codigazo">${esc(sala)}</p>`:'<p>Falta empezar la partida.</p>'}</section><section>${oval}</section></main></div>`;
  return `<div class="tablero">${cab}<section class="tb-mov${g.pl.length>7?' llena':''}${g.phase==='draft'&&!bolsa?' fuera':''}">${movimientos()}${g.phase==='draft'?'<i class="tiempo"></i>':''}</section><main>${clasificacion()}<div class="tb-der${g.pl.length>6?' uno':''}${g.hist.length?' h-'+(modo==='compara'?'datos':modo):''}">${g.hist.length?paneles(modo,marca):`<section class="tb-caja tb-vacio"><img src="img/pandas/y.webp" alt=""><p>La gráfica y la tabla aparecen al cerrar la primera ronda.</p></section>`}</div></main></div>`;
}
return {pagina,orden,hoja};
};
