// Moteur de jeu : état, règles, déplacements, collisions et résolution des tours.
'use strict';
let MAP_W=16,MAP_H=16,C=40;
let animating=false;
const V=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}],ARROW=['→','↓','←','↑'];
const DIR_INDEX={east:0,south:1,west:2,north:3};
let levelName='Niveau de démonstration',terrain=[],levelHydrants=[],levelFires=[],levelTruck={x:3,y:9,direction:0,speed:0};
let s;
function makeDefaultLevel(){
  MAP_W=16;MAP_H=16;terrain=Array.from({length:MAP_H},()=>Array.from({length:MAP_W},()=>({tile:'grass'})));
  for(let y=7;y<=9;y++)for(let x=0;x<MAP_W;x++)terrain[y][x]={tile:'road'};
  for(let y=0;y<MAP_H;y++)for(let x=6;x<=8;x++)terrain[y][x]={tile:'road'};
  for(let y=2;y<=3;y++)for(let x=0;x<MAP_W;x++)terrain[y][x]={tile:'road'};
  [[0,0,4,3],[6,0,3,2],[12,0,4,3],[0,12,3,4],[12,12,4,4],[6,5,2,2],[9,10,3,2]].forEach(([x,y,w,h])=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(xx<MAP_W&&yy<MAP_H)terrain[yy][xx]={tile:'building'};});
  levelHydrants=[{x:3,y:6}];
  levelFires=[{x:11,y:5,health:3,maxHealth:3,deadline:30,initialDeadline:30}];
  levelTruck={x:3,y:9,direction:0,speed:0};levelName='Niveau de démonstration';
  resizeCanvas();
}
function fresh(){
  animating=false;visualAnim=null;
  const front={x:levelTruck.x,y:levelTruck.y},d=V[levelTruck.direction];
  s={turn:0,speed:levelTruck.speed,passive:levelTruck.direction,front,rear:{x:front.x-d.x,y:front.y-d.y},maneuver:null,water:3,capacity:3,hose:false,hoseDir:0,fires:levelFires.map(f=>({...f})),damaged:false,over:false,won:false,log:[]};
  addLog(`Départ : ${levelName}.`);render();
}
function addLog(t){s.log.unshift('T'+s.turn+' — '+t);s.log=s.log.slice(0,9)}
function plus(p,v,n=1){return{x:p.x+v.x*n,y:p.y+v.y*n}}
function same(a,b){return a.x===b.x&&a.y===b.y}
function inside(p){return p.x>=0&&p.y>=0&&p.x<MAP_W&&p.y<MAP_H}
function tileAt(p){return inside(p)?terrain[p.y][p.x]?.tile:'void'}
function buildingAt(p){return ['building','wall','water'].includes(tileAt(p))}
function blocked(p){return !inside(p)||buildingAt(p)}
function validTruck(f,r){return !blocked(f)&&!blocked(r)}
function copy(p){return{x:p.x,y:p.y}}
function dirFromTurn(base,side){return (base+(side<0?3:1))%4}
function translateBoth(v,n){s.front=plus(s.front,v,n);s.rear=plus(s.rear,v,n)}
function finishManeuver(){
  if(!s.maneuver)return;
  const anchor=copy(s.front);
  const exit=dirFromTurn(s.maneuver.base,s.maneuver.side);
  const d=V[exit],steps=Math.max(1,s.speed);
  // Le point bleu le plus éloigné représente la future position du rouge.
  // Le camion se réaligne sur l'axe de sortie choisi.
  s.rear=plus(anchor,d,steps-1);
  s.front=plus(anchor,d,steps);
  s.passive=exit;
  s.maneuver=null;
}
function continueStraight(steps=s.speed){
  if(!s.maneuver)return;
  // Toute action qui ne change pas la direction suit l'axe bleu/passif,
  // sans poursuivre ni valider le virage en cours.
  // L'ancienne case rouge devient l'orange ; le rouge avance sur l'axe.
  const anchor=copy(s.front);
  const axis=s.maneuver.base;
  const distance=Math.max(1,steps);
  s.front=plus(anchor,V[axis],distance);
  // Le camion occupe deux cases consécutives : à vitesse 2,
  // l'orange avance lui aussi d'une case supplémentaire.
  s.rear=plus(anchor,V[axis],distance-1);
  s.passive=axis;
  s.maneuver=null;
}
function beginTurn(side){
  if(s.speed===0)return 'À vitesse 0, le camion ne peut pas tourner.';

  // 1) Aucun virage en cours : amorcer une manœuvre dans le sens demandé.
  if(!s.maneuver){
    const base=s.passive;
    translateBoth(V[base],s.speed);
    s.front=plus(s.front,V[dirFromTurn(base,side)],1);
    s.maneuver={base,side,phase:'amorcee'};
    return `Manœuvre amorcée ${side<0?'à gauche':'à droite'}.`;
  }

  const m=s.maneuver;

  // 2) À vitesse 2, la commande suivante conserve la vitesse de déplacement
  // de ce tour (2 cases), ralentit ensuite à 1 et décale tout le camion
  // dans le sens de la nouvelle commande. Le sens de manœuvre est actualisé.
  if(s.speed===2 && m.phase==='amorcee'){
    const anchor=copy(s.front);
    const lateral=V[dirFromTurn(m.base,side)];
    s.front=plus(plus(anchor,V[m.base],2),lateral,1);
    // Comme dans l'inversion à vitesse 1, l'arrière reste en retrait
    // d'une case dans l'axe ET d'une case latéralement.
    // Il est donc placé à partir de l'ancre, avant le second déplacement.
    s.rear=plus(anchor,V[m.base],1);
    s.speed=1;
    m.side=side;
    m.phase='decalee';
    return `Manœuvre : avance de 2 cases, décalage ${side<0?'à gauche':'à droite'}, puis vitesse 1.`;
  }

  // 3) À vitesse 1, demander le sens opposé inverse la manœuvre :
  // l'orange rejoint l'ancienne case rouge ; le rouge avance sur l'axe
  // passif et se décale du côté demandé. Il n'y a pas de second déplacement.
  if(side!==m.side){
    const oldFront=copy(s.front);
    s.rear=oldFront;
    s.front=plus(plus(oldFront,V[m.base],1),V[dirFromTurn(m.base,side)],1);
    m.side=side;
    m.phase='inverse-amorcee';
    return `Manœuvre inversée : nouveau décalage ${side<0?'à gauche':'à droite'} amorcé sans déplacement supplémentaire.`;
  }

  // 4) Une commande dans le sens de la manœuvre termine le virage.
  finishManeuver();
  return `Manœuvre terminée vers la ${side<0?'gauche':'droite'}.`;
}
function snapshot(){return {turn:s.turn,speed:s.speed,passive:s.passive,front:copy(s.front),rear:copy(s.rear),maneuver:s.maneuver?{...s.maneuver}:null,water:s.water,hose:s.hose,hoseDir:s.hoseDir,damaged:s.damaged,over:s.over,won:s.won,fires:s.fires.map(f=>({...f}))}}
function restore(o){Object.assign(s,o)}
function invalid(msg){document.getElementById('turnNote').textContent='Action refusée : '+msg+' Aucun tour consommé.';render(false)}
function directionAngle(dir){return [Math.PI/2,Math.PI,-Math.PI/2,0][((dir%4)+4)%4]}
function truckAngle(state){return Math.atan2(state.front.x-state.rear.x,-(state.front.y-state.rear.y))}
function captureVisual(){return {front:copy(s.front),rear:copy(s.rear),angle:truckAngle(s),cannonAngle:directionAngle((s.passive+s.hoseDir)%4)}}
function angleDelta(a,b){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d< -Math.PI)d+=Math.PI*2;return d}
function action(a){
  if(s.over||animating)return;
  const visualBefore=captureVisual();
  const old=snapshot();let msg='',moved=false;
  const wasManeuvering=!!s.maneuver;
  if(a==='accelerate'){
    if(s.speed>=2)return invalid('vitesse déjà maximale.');
    s.speed++;if(wasManeuvering){continueStraight(s.speed)}else{translateBoth(V[s.passive],s.speed)}moved=true;
  }else if(a==='decelerate'){
    if(s.speed<=0)return invalid('le camion est déjà à l’arrêt.');
    const n=s.speed;s.speed--;if(wasManeuvering){continueStraight(n)}else{translateBoth(V[s.passive],n)}moved=true;
  }else if(a==='brake'){
    if(s.speed!==2)return invalid('le freinage fort nécessite la vitesse 2.');
    // Freinage fort : l’orange avance de 3 cases ; le rouge avance de 2
    // cases puis se décale d’une case à gauche (90°) par rapport à l’axe.
    const axis=wasManeuvering?s.maneuver.base:s.passive;
    const forward=V[axis],left=V[(axis+3)%4];
    const oldFront=copy(s.front);
    s.front=plus(plus(oldFront,forward,2),left,1);
    s.passive=(axis+3)%4;
    // Après le freinage, l'orientation finale est celle du pivot à gauche.
    // Recalculer l'arrière depuis l'avant garantit deux cases alignées,
    // que le freinage commence en ligne droite ou pendant un virage.
    s.rear=plus(s.front,V[(s.passive+2)%4],1);
    s.speed=0;s.maneuver=null;moved=true;
    msg='Freinage fort : orange +3 cases ; rouge +2 cases puis décalage à gauche de 90°.';
  }else if(a==='reverse'){
    if(s.speed!==0)return invalid('il faut être à l’arrêt pour reculer.');
    if(wasManeuvering)return invalid('termine d’abord la manœuvre.');
    translateBoth(V[(s.passive+2)%4],1);moved=true;
  }else if(a==='left'||a==='right'){
    msg=beginTurn(a==='left'?-1:1);
    if(msg.startsWith('À vitesse'))return invalid(msg);
    moved=true;
  }else if(a==='hose'){
    if(s.hose){s.hose=false;msg='Lance éteinte.'}
    else if(s.water>0){s.hose=true;msg='Lance allumée.'}
    else return invalid('réservoir vide.');
    if(wasManeuvering){continueStraight(s.speed);moved=true;}
    else if(s.speed>0){translateBoth(V[s.passive],s.speed);moved=true;}
  }else if(a==='hoseLeft'||a==='hoseRight'){
    s.hoseDir=(s.hoseDir+(a==='hoseLeft'?3:1))%4;msg='Orientation de la lance modifiée.';
    if(wasManeuvering){continueStraight(s.speed);moved=true;}
    else if(s.speed>0){translateBoth(V[s.passive],s.speed);moved=true;}
  }else if(a==='refill'){
    const target=plus(s.front,V[(s.passive+2)%4]);
    if(s.speed!==0||wasManeuvering||!levelHydrants.some(h=>same(target,h)))return invalid('arrête le camion avec sa case avant juste à côté d’une bouche d’incendie.');
    s.water=s.capacity;msg='Réservoir rempli.';
  }else if(a==='idle'){
    msg='Idle.';
    if(wasManeuvering){continueStraight();moved=true;}
    else if(s.speed>0){translateBoth(V[s.passive],s.speed);moved=true;}
  }
  // Toute action autre que tourner termine une manœuvre en suivant le point bleu.
  if(wasManeuvering && !['left','right'].includes(a) && s.maneuver){
    continueStraight(s.speed);
  }
  if(moved&&!validTruck(s.front,s.rear)){
    const impactSpeed=Math.max(old.speed,s.speed);
    restore(old);s.speed=0;s.maneuver=null;
    if(impactSpeed>=2){s.over=true;msg='Collision à vitesse 2 : échec.';}
    else{s.damaged=true;msg='Collision à vitesse 1 : camion abîmé, vitesse 0.';}
  }
  s.turn++;
  if(s.hose&&s.water>0){
    const d=V[(s.passive+s.hoseDir)%4];let hit=null;
    for(let i=1;i<=3;i++){
      const p=plus(s.front,d,i);
      hit=s.fires.find(f=>f.health>0&&same(p,f));
      if(hit)break;
      if(buildingAt(p))break;
    }
    if(hit){hit.health--;msg+=(msg?' ':'')+'Le jet atteint un incendie !';}
    s.water--;if(s.water===0)s.hose=false;
  }
  s.fires.forEach(f=>{if(f.health>0)f.deadline--;});
  if(s.fires.some(f=>f.health>0&&f.deadline<=0)){s.over=true;msg='Délai dépassé pour un incendie : échec.';}
  else if(s.fires.length>0&&s.fires.every(f=>f.health<=0)){s.over=true;s.won=true;msg='Tous les incendies sont éteints : niveau terminé !';}
  addLog(msg||label(a));startVisualAnimation(visualBefore,captureVisual());
}
function label(a){return({left:'Virage à gauche',right:'Virage à droite',accelerate:'Accélération',decelerate:'Ralentissement',brake:'Freinage fort',reverse:'Marche arrière',hose:'Commande de lance',hoseLeft:'Rotation de lance à gauche',hoseRight:'Rotation de lance à droite',refill:'Remplissage',idle:'Idle'})[a]}
