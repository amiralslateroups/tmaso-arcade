// Couche graphique : canvas, sprite, interpolation et rendu.
const canvas=document.getElementById('board'),ctx=canvas.getContext('2d');
const truckSprite=new Image();truckSprite.src='assets/truck.png';
const waterAtlas=new Image();waterAtlas.src='assets/water-atlas.png';
let visualAnim=null;
let waterAnimFrame=null;
const WATER_CELL=128;
// Suivi visuel des effets d'eau : le dernier tour d'eau reste visible
// même si le moteur vide le réservoir et éteint immédiatement la lance.
let lastRenderedTurn=-1,lastRenderedHose=false,finalJetUntil=0,lastWaterTarget=null;
const puddleStates=new Map(),pendingPuddles=new Map(),previousFireStates=new Map();
function updateWaterEffectState(){
  const now=performance.now();
  if(s.turn<lastRenderedTurn){lastRenderedTurn=-1;lastRenderedHose=false;finalJetUntil=0;lastWaterTarget=null;puddleStates.clear();pendingPuddles.clear();previousFireStates.clear();}
  if(s.turn>lastRenderedTurn&&lastRenderedHose&&s.water===0)finalJetUntil=now+520;
  s.fires.forEach(f=>{
    const key=`${f.x},${f.y}`,wasActive=previousFireStates.get(key);
    if(f.health<=0&&wasActive===true)pendingPuddles.set(key,{turn:s.turn});
    previousFireStates.set(key,f.health>0);
  });
  // L'apparition de la flaque attend la fin de toute interpolation visuelle
  // (notamment la rotation du canon) déclenchée par l'action du tour.
  if(!visualAnim&&pendingPuddles.size){
    for(const [key,state] of pendingPuddles)puddleStates.set(key,{turn:state.turn,at:now});
    pendingPuddles.clear();
  }
  lastRenderedTurn=s.turn;lastRenderedHose=s.hose;
}
function jetIsVisible(){return s.hose||performance.now()<finalJetUntil;}
function puddleInfo(f){
  const state=puddleStates.get(`${f.x},${f.y}`);if(!state)return null;
  const turns=s.turn-state.turn,elapsed=performance.now()-state.at;
  if(turns>2||(s.won&&elapsed>1600)){puddleStates.delete(`${f.x},${f.y}`);return null;}
  return {frame:turns<=1?waterFrame():5,animated:turns<=1};
}
function hasVisibleWaterEffects(){
  if(jetIsVisible())return true;
  return s.fires.some(f=>{
    if(f.health>0)return false;
    const puddle=puddleInfo(f);
    return !!puddle&&(puddle.animated||s.won);
  });
}
const DEBUG_ALLOWED=new URLSearchParams(location.search).get('debug')==='true';
let showDebug=DEBUG_ALLOWED;
if(DEBUG_ALLOWED){document.getElementById('debugTools').hidden=false;document.getElementById('debugToggle').checked=true;document.getElementById('debugToggle').addEventListener('change',e=>{showDebug=e.target.checked;draw();});}
truckSprite.onload=()=>draw();
waterAtlas.onload=()=>draw();
function resizeCanvas(){canvas.width=MAP_W*C;canvas.height=MAP_H*C;}
function startVisualAnimation(from,to){
  if(!from||!to){render();return;}
  const moved=from.front.x!==to.front.x||from.front.y!==to.front.y||from.rear.x!==to.rear.x||from.rear.y!==to.rear.y||Math.abs(angleDelta(from.angle,to.angle))>.001||Math.abs(angleDelta(from.cannonAngle,to.cannonAngle))>.001;
  if(!moved){render();return;}
  animating=true;visualAnim={from,to,start:performance.now(),duration:380};render();
  const frame=now=>{
    if(!visualAnim)return;
    const t=Math.min(1,(now-visualAnim.start)/visualAnim.duration),e=t*t*(3-2*t);
    draw();
    if(t<1)requestAnimationFrame(frame);else{visualAnim=null;animating=false;render();}
  };
  requestAnimationFrame(frame);
}
function visualState(){
  if(!visualAnim)return captureVisual();
  const a=visualAnim.from,b=visualAnim.to,t=Math.min(1,(performance.now()-visualAnim.start)/visualAnim.duration),e=t*t*(3-2*t);
  const mix=(p,q)=>p+(q-p)*e;
  return {front:{x:mix(a.front.x,b.front.x),y:mix(a.front.y,b.front.y)},rear:{x:mix(a.rear.x,b.rear.x),y:mix(a.rear.y,b.rear.y)},angle:a.angle+angleDelta(a.angle,b.angle)*e,cannonAngle:a.cannonAngle+angleDelta(a.cannonAngle,b.cannonAngle)*e};
}
function waterFrame(){return Math.floor(performance.now()/95)%8;}
function drawWaterSprite(row,frame,x,y,w,h){
  if(!waterAtlas.complete||!waterAtlas.naturalWidth)return;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(waterAtlas,frame*WATER_CELL,row*WATER_CELL,WATER_CELL,WATER_CELL,x,y,w,h);
}
function waterTarget(){
  const d=V[(s.passive+s.hoseDir)%4];
  for(let i=1;i<=3;i++){
    const p=plus(s.front,d,i);
    const fire=s.fires.find(f=>f.health>0&&same(p,f));
    if(fire)return fire;
    if(buildingAt(p))break;
  }
  return null;
}
function ensureWaterAnimation(){
  if(waterAnimFrame!==null||!hasVisibleWaterEffects())return;
  const tick=()=>{
    if(!hasVisibleWaterEffects()){waterAnimFrame=null;draw();return;}
    draw();waterAnimFrame=requestAnimationFrame(tick);
  };
  waterAnimFrame=requestAnimationFrame(tick);
}
function square(x,y,color,stroke='#18212a'){ctx.fillStyle=color;ctx.fillRect(x*C+3,y*C+3,C-6,C-6);ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.strokeRect(x*C+3,y*C+3,C-6,C-6)}
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const colors={grass:'#667c68',road:'#343b46',sidewalk:'#99998f',building:'#a97855',wall:'#55515b',water:'#286b9b',empty:'#202832'};
  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){
    const tile=terrain[y]?.[x]?.tile||'road';ctx.fillStyle=colors[tile]||colors.road;ctx.fillRect(x*C,y*C,C,C);
    if(tile==='building'){ctx.fillStyle='#c69a77';ctx.fillRect(x*C+6,y*C+6,C-12,7);ctx.strokeStyle='#6b4935';ctx.strokeRect(x*C+2,y*C+2,C-4,C-4);}
    else if(tile==='wall'){ctx.strokeStyle='#89838f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x*C+5,y*C+5);ctx.lineTo((x+1)*C-5,(y+1)*C-5);ctx.moveTo((x+1)*C-5,y*C+5);ctx.lineTo(x*C+5,(y+1)*C-5);ctx.stroke();}
  }
  ctx.strokeStyle='rgba(230,238,240,.15)';ctx.lineWidth=1;
  for(let x=0;x<=MAP_W;x++){ctx.beginPath();ctx.moveTo(x*C,0);ctx.lineTo(x*C,MAP_H*C);ctx.stroke();}
  for(let y=0;y<=MAP_H;y++){ctx.beginPath();ctx.moveTo(0,y*C);ctx.lineTo(MAP_W*C,y*C);ctx.stroke();}
  levelHydrants.forEach(h=>{ctx.fillStyle='#43b9d0';ctx.beginPath();ctx.arc((h.x+.5)*C,(h.y+.5)*C,Math.max(6,C*.25),0,Math.PI*2);ctx.fill();ctx.fillStyle='#12313b';ctx.font=`bold ${Math.floor(C*.42)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',(h.x+.5)*C,(h.y+.5)*C);});
  const wf=waterFrame();
  s.fires.forEach(f=>{
    const fx=(f.x+.5)*C,fy=(f.y+.5)*C;
    if(f.health<=0){const puddle=puddleInfo(f);if(puddle)drawWaterSprite(2,puddle.frame,fx-C*.62,fy-C*.62,C*1.24,C*1.24);return;}
    ctx.fillStyle='#ffce45';ctx.beginPath();ctx.moveTo(fx,fy-C*.42);ctx.quadraticCurveTo(fx+C*.48,fy,fx,fy+C*.42);ctx.quadraticCurveTo(fx-C*.42,fy,fx,fy-C*.42);ctx.fill();ctx.fillStyle='#e65a32';ctx.beginPath();ctx.arc(fx,fy,Math.max(3,C*.15),0,Math.PI*2);ctx.fill();
  });
  const vis=visualState();
  const frontCenter={x:(vis.front.x+.5)*C,y:(vis.front.y+.5)*C},rearCenter={x:(vis.rear.x+.5)*C,y:(vis.rear.y+.5)*C};
  // Sprite du camion : 0,82 case de large pour 1,82 case de long.
  const cx=(frontCenter.x+rearCenter.x)/2,cy=(frontCenter.y+rearCenter.y)/2;
  const truckW=C*.82,truckH=C*1.82;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(vis.angle);
  if(truckSprite.complete&&truckSprite.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(truckSprite,-truckW/2,-truckH/2,truckW,truckH);}
  else{ctx.fillStyle='#d92323';ctx.fillRect(-truckW/2,-truckH/2,truckW,truckH);}
  // Socle fixe du canon, juste derrière les gyrophares et devant l'échelle.
  const turretY=-truckH*.285;
  ctx.fillStyle='#151c24';ctx.strokeStyle='#080d12';ctx.lineWidth=Math.max(2,C*.045);ctx.beginPath();ctx.arc(0,turretY,C*.19,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#9ca9b8';ctx.beginPath();ctx.arc(0,turretY,C*.13,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#b92722';ctx.beginPath();ctx.arc(0,turretY,C*.085,0,Math.PI*2);ctx.fill();ctx.stroke();
  // Le fût pivote indépendamment du camion selon l'orientation de la lance.
  ctx.save();ctx.translate(0,turretY);ctx.rotate(vis.cannonAngle-vis.angle);
  ctx.lineCap='square';ctx.strokeStyle='#101820';ctx.lineWidth=C*.16;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-C*.34);ctx.stroke();
  ctx.strokeStyle='#aebbc9';ctx.lineWidth=C*.105;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-C*.32);ctx.stroke();
  ctx.fillStyle='#1b2733';ctx.fillRect(-C*.085,-C*.43,C*.17,C*.13);ctx.fillStyle='#8293a5';ctx.fillRect(-C*.055,-C*.42,C*.11,C*.09);
  if(jetIsVisible()){
    // La spritesheet est dessinée depuis la bouche du canon, puis orientée comme la lance.
    ctx.save();ctx.translate(0,-C*.43);ctx.rotate(-Math.PI/2);
    drawWaterSprite(0,wf,0,-C*.31,C*3.05,C*.62);
    ctx.restore();
  }
  ctx.restore();ctx.restore();
  // Éclaboussure au point d'impact du jet.
  if(jetIsVisible()){
    const target=waterTarget();
    if(target){lastWaterTarget={x:target.x,y:target.y};}
    const impact=target||lastWaterTarget;
    if(impact)drawWaterSprite(1,wf,(impact.x+.5)*C-C*.72,(impact.y+.5)*C-C*.72,C*1.44,C*1.44);
  }
  if(showDebug){
    square(s.rear.x,s.rear.y,s.damaged?'#bd7137':'#f29a38',s.damaged?'#ffe0a6':'#18212a');
    square(s.front.x,s.front.y,s.damaged?'#b83c32':'#d94b3d',s.damaged?'#ffe0a6':'#18212a');
    const moveDir=s.maneuver?V[s.maneuver.base]:V[s.passive];
    for(let i=1;i<=s.speed;i++){const p=plus(s.front,moveDir,i);if(inside(p)){ctx.fillStyle='#0f76ff';ctx.fillRect(p.x*C+12,p.y*C+12,C-24,C-24);}}
    if(s.maneuver){ctx.fillStyle='#ffd166';ctx.font=`bold ${Math.floor(C*.6)}px system-ui`;ctx.textAlign='center';ctx.fillText(s.maneuver.side<0?'↶':'↷',(s.front.x+.5)*C,(s.front.y+.5)*C-C*.5);}
  }
}
function render(updateNote=true){
  updateWaterEffectState();
  draw();
  ensureWaterAnimation();
  document.getElementById('turn').textContent=s.turn;
  document.getElementById('speed').textContent=s.speed+' case'+(s.speed>1?'s':'')+'/tour';
  document.getElementById('passive').textContent=ARROW[s.passive];
  document.getElementById('water').textContent=s.water+' / '+s.capacity;
  const activeFires=s.fires.filter(f=>f.health>0);document.getElementById('fireHealth').textContent=`${activeFires.length} actif(s) / ${s.fires.length}`;
  document.getElementById('rotation').textContent=s.maneuver?`${s.maneuver.side<0?'Gauche':'Droite'} · ${s.maneuver.phase}`:'Aucune';
  document.getElementById('levelInfo').textContent=`${levelName} · ${MAP_W} × ${MAP_H} · une action par tour`;
  document.getElementById('debug').textContent=`Avant: (${s.front.x},${s.front.y})  Arrière: (${s.rear.x},${s.rear.y})\nDirection passive: ${s.passive} ${ARROW[s.passive]}  |  Axe de manœuvre: ${s.maneuver?ARROW[s.maneuver.base]:ARROW[s.passive]}\nVitesse: ${s.speed}  |  Phase: ${s.maneuver?s.maneuver.phase:'aucune'}  |  Abîmé: ${s.damaged?'oui':'non'}`;
  document.getElementById('log').innerHTML=s.log.map(x=>'• '+x).join('<br>');
  if(updateNote)document.getElementById('turnNote').textContent=s.maneuver?'Manœuvre en cours : une commande dans le même sens termine le virage ; une commande opposée inverse le décalage. À vitesse 2, le deuxième tourner avance de 2 cases, décale le camion et ramène la vitesse à 1. Idle suit l’axe bleu et redresse le camion.':'Choisis une action. Une action impossible ne consomme aucun tour.';
  document.getElementById('gameStatus').textContent=s.won?'Victoire !':s.over?'Échec':s.damaged?'Camion abîmé':'En cours';
  document.getElementById('gameStatus').className='status'+(s.over||s.damaged?' bad':'');
  document.querySelectorAll('[data-action]').forEach(b=>b.disabled=s.over||animating);
  document.getElementById('leftBtn').classList.toggle('selected',!!s.maneuver&&s.maneuver.side<0);
  document.getElementById('rightBtn').classList.toggle('selected',!!s.maneuver&&s.maneuver.side>0);
}
