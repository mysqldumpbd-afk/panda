// numeros.js: estadísticas entre partidas. Rescatado de Score7: tablero personal, cabeza a cabeza y posiciones.
// Diferencia importante: aquí nada es público. Lo tuyo sale de tu propio historial; la tabla de un grupo solo la leen sus miembros.
window.Numeros=function(H){
'use strict';
const {btn,cara,esc,ic,num,pts,cuenta}=H;
const suma=(x,j)=>x.rounds.reduce((a,q)=>a+q[j],0), totales=x=>x.names.map((_,j)=>suma(x,j)), lugar=(T,j)=>T.filter(t=>t>T[j]).length+1;
const fecha=(x,o={day:'numeric',month:'short'})=>new Date(+x.id).toLocaleDateString('es-MX',o);
// P = [{x: partida, j: lugar de esa persona en ella}]
function resumen(P){
  const C=[...P].sort((a,b)=>a.x.id-b.x.id).map(({x,j})=>{const T=totales(x),n=T.length,m=x.rounds.slice(0,5).reduce((a,q)=>a.map((v,k)=>v+q[k]),T.map(()=>0));
    return {x,j,t:T[j],l:lugar(T,j),n,g:lugar(T,j)===1,r:Math.max(...x.rounds.map(q=>q[j])),rem:lugar(T,j)===1&&m.every((v,k)=>k===j||v>m[j])}});
  let mejor=0,corre=0,ahora=0;C.forEach(c=>{corre=c.g?corre+1:0;mejor=Math.max(mejor,corre)});
  const u=C[C.length-1];for(let i=C.length-1;i>=0&&C[i].g===u.g;i--)ahora++;
  const lu=C.map(c=>c.x.lu&&c.x.lu[c.j]).filter(v=>v!=null),n=C.length,g=C.filter(c=>c.g).length;
  return {C,n,g,pct:n?Math.round(g/n*100):0,max:Math.max(...C.map(c=>c.t)),prom:Math.round(C.reduce((a,c)=>a+c.t,0)/(n||1)),ronda:Math.max(...C.map(c=>c.r)),mejor,ahora,gana:!!u&&u.g,rem:C.filter(c=>c.rem).length,
    panda:C.reduce((a,c)=>a+(c.x.pa?c.x.pa[c.j]:0),0),conPanda:C.some(c=>c.x.pa),suerte:lu.length?Math.round(lu.reduce((a,v)=>a+v,0)/lu.length):null};
}
const cartas=A=>`<div class="yel tres">${A.filter(Boolean).map(([v,t])=>`<div><b>${v}</b>${t}</div>`).join('')}</div>`;
const barra=r=>`<div class="gana"><b>${r.pct}%</b><div><strong>${r.g===1?'1 victoria':r.g+' victorias'} en ${r.n===1?'1 partida':r.n+' partidas'}</strong><div class="bar"><i style="width:0"></i><i style="width:${r.pct}%"></i></div></div></div>`;
// Las últimas 10, de la más vieja a la más nueva
const forma=r=>`<div class="forma" role="img" aria-label="Lugares en tus últimas partidas: ${r.C.slice(-10).map(c=>c.l).join(', ')}">${r.C.slice(-10).map(c=>`<span class="${c.g?'g':''}">${c.l}°</span>`).join('')}</div>`;
const mias=()=>H.log().filter(x=>x.me!=null&&x.names[x.me]!=null).map(x=>({x,j:x.me}));
function personal(){
  const M=mias();if(!M.length)return `<div class="vacio"><img src="img/pandas/c.webp" alt=""><h2>Todavía no hay partidas</h2><p class="soft">Al terminar las 10 rondas, tus números aparecen aquí.</p></div>`;
  const r=resumen(M);
  return `<section><h2>Tus victorias</h2>${barra(r)}</section><section><h2>Tus últimas partidas</h2>${forma(r)}<p class="soft">En qué lugar quedaste; la más reciente a la derecha.</p></section>
  <section><h2>Rachas</h2>${cartas([[r.ahora,r.gana?(r.ahora===1?'victoria al hilo':'victorias al hilo'):(r.ahora===1?'partida sin ganar':'partidas sin ganar')],[r.mejor,'récord de victorias seguidas'],[r.rem,r.rem===1?'remontada':'remontadas']])}<p class="soft">Remontada: ganar después de ir en último lugar en la ronda 5.</p></section>
  <section><h2>Tus récords</h2>${cartas([[num(r.max),'mejor total'],[num(r.prom),'total promedio'],[num(r.ronda),'mejor ronda'],r.conPanda&&[r.panda,'veces con el panda'],r.suerte!=null&&[r.suerte+'%','tiros (normal: 50%)']])}</section>`;
}
// Con quién has jugado. Quien entró con su celular se reconoce por su cuenta; los demás, por nombre
function rivales(){
  const yo=H.yo(),id={},M=mias();
  M.forEach(({x})=>x.names.forEach((n,k)=>{const u=x.u&&x.u[k];if(u&&u!==yo){const c=n.trim().toLowerCase();id[c]=id[c]===undefined||id[c]===u?u:null}}));
  const D={};[...M].sort((a,b)=>b.x.id-a.x.id).forEach(({x,j})=>x.names.forEach((n,k)=>{const u=x.u&&x.u[k];if(k===j||(u&&u===yo))return;
    const c=n.trim().toLowerCase(),q=u?'u'+u:id[c]?'u'+id[c]:'n'+c,T=totales(x);(D[q]=D[q]||{n,u:u||id[c],c:x.c&&x.c[k],P:[],a:0,b:0,e:0});D[q].P.push({x,yo:T[j],el:T[k],ly:lugar(T,j),le:lugar(T,k)});T[j]>T[k]?D[q].a++:T[j]<T[k]?D[q].b++:D[q].e++}));
  return Object.values(D).sort((a,b)=>b.P.length-a.P.length||b.P[0].x.id-a.P[0].x.id);
}
const foto=r=>{const p=r.u&&H.perfil(r.u);return cara(p?p:r.c?{av:r.c[0],col:r.c[1],acc:r.c[2]}:{av:'a01',col:9})};
const saldo=r=>r.a>r.b?`Le llevas ${r.a-r.b}`:r.a<r.b?`Te lleva ${r.b-r.a}`:'Van parejos';
function contra(){
  const V=rivales();if(!V.length)return '<p class="soft">Aquí se compara cómo te va contra cada persona con la que has jugado. Aparece al terminar tu primera partida.</p>';
  return `<p class="soft">Quién quedó arriba de quién, partida por partida.</p><nav class="nav rivales">${V.slice(0,99).map((r,i)=>btn('hoja:rival:'+i,`${foto(r)}<span>${esc(r.n)}<small>${r.P.length===1?'1 partida':r.P.length+' partidas'} · ${saldo(r)}</small></span><b class="${r.a>r.b?'si':r.a<r.b?'no':''}">${r.a}–${r.b}</b>`)).join('')}</nav>`;
}
function rival(i){
  const r=rivales()[i];if(!r)return '';
  return `<div class="duelo"><div>${cara(H.mio())}<b>${r.a}</b><span>Tú</span></div><em>contra</em><div>${foto(r)}<b>${r.b}</b><span>${esc(r.n)}</span></div></div><h2 id="menuT">${saldo(r)}</h2>${r.e?`<p class="soft">${r.e===1?'1 empate':r.e+' empates'}</p>`:''}
  <table><thead><tr><th scope="col">Fecha</th><th scope="col">Tú</th><th scope="col">${esc(r.n)}</th></tr></thead><tbody>${r.P.slice(0,8).map(p=>`<tr><th scope="row">${fecha(p.x)}</th><td class="${p.yo>=p.el?'best':''}">${num(p.yo)} <small>${p.ly}°</small></td><td class="${p.el>=p.yo?'best':''}">${num(p.el)} <small>${p.le}°</small></td></tr>`).join('')}</tbody></table>${btn('cerrarHoja','Cerrar','line')}`;
}
// ---------- Tabla de campeones de un grupo ----------
const deGrupo=(g,M)=>Object.keys(g.members).map(u=>({u,P:M.flatMap(x=>{const j=(x.u||[]).indexOf(u);return j<0?[]:[{x,j}]})})).filter(q=>q.P.length).map(q=>({u:q.u,r:resumen(q.P)})).sort((a,b)=>b.r.g-a.r.g||b.r.pct-a.r.pct||b.r.prom-a.r.prom);
function campeones(g,M){
  if(!M)return '<section><h2>Tabla de campeones</h2><p class="soft">Cargando…</p></section>';
  if(!M.length)return '<section><h2>Tabla de campeones</h2><p class="soft">Cada partida terminada con al menos dos personas del grupo cuenta aquí. Todos deben entrar con su cuenta.</p></section>';
  const A=deGrupo(g,M),T=M.flatMap(x=>totales(x).map((t,j)=>({t,x,n:x.names[j]}))).reduce((a,b)=>b.t>a.t?b:a),R=M.flatMap(x=>x.rounds.flatMap(q=>q.map((t,j)=>({t,n:x.names[j]})))).reduce((a,b)=>b.t>a.t?b:a),
    s=A.filter(a=>a.r.gana&&a.r.ahora>1).sort((a,b)=>b.r.ahora-a.r.ahora)[0],pos=a=>A.filter(b=>b.r.g>a.r.g||(b.r.g===a.r.g&&(b.r.pct>a.r.pct||(b.r.pct===a.r.pct&&b.r.prom>a.r.prom)))).length+1;
  return `<section><h2>Tabla de campeones</h2><ol class="podio">${A.map(a=>{const l=pos(a),p=H.perfil(a.u)||{name:'…'};return `<li class="l${Math.min(l,4)}"><em>${l}</em>${cara(p)}<span><strong>${esc(p.name)}${a.u===H.yo()?' (tú)':''}</strong><small>${a.r.n===1?'1 partida':a.r.n+' partidas'} · ${a.r.pct}% · promedio ${num(a.r.prom)}</small></span><b>${a.r.g}<small>${a.r.g===1?'victoria':'victorias'}</small></b></li>`}).join('')}</ol></section>
  <section><h2>Récords del grupo</h2>${cartas([[num(T.t),`mejor total<br>${esc(T.n)}`],[num(R.t),`mejor ronda<br>${esc(R.n)}`],s?[s.r.ahora,`victorias al hilo<br>${esc((H.perfil(s.u)||{name:''}).name)}`]:[M.length,M.length===1?'partida jugada':'partidas jugadas']])}</section>
  <section><h2>Últimas partidas</h2>${[...M].sort((a,b)=>b.id-a.id).slice(0,5).map(x=>{const t=totales(x),mx=Math.max(...t);return `<div class="row ultima-p"><span><strong>${x.names.filter((_,j)=>t[j]===mx).map(esc).join(' y ')}</strong><br><span class="soft">${fecha(x)}, ${x.names.length} jugadores</span></span><b>${num(mx)}</b></div>`}).join('')}</section>`;
}
return {personal,contra,rival,campeones,resumen,rivales};
};
