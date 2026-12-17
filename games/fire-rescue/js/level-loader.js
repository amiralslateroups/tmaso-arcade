// Chargement et validation des cartes JSON.
function loadMapData(data){
  if(data?.format!=='fire-rescue-map'||!Array.isArray(data.grid))throw new Error('Ce fichier ne semble pas être une carte Fire Rescue.');
  const h=data.grid.length,w=data.grid[0]?.length||0;
  if(w<5||w>40||h<5||h>40||data.grid.some(row=>!Array.isArray(row)||row.length!==w))throw new Error('Dimensions de carte invalides (5 à 40 cases).');
  MAP_W=w;MAP_H=h;terrain=data.grid.map(row=>row.map(cell=>({tile:['road','sidewalk','grass','building','wall','water','empty'].includes(cell?.tile)?cell.tile:'road'})));
  levelHydrants=[];levelFires=[];let foundTruck=null;
  data.grid.forEach((row,y)=>row.forEach((cell,x)=>{
    const o=cell?.object;if(!o)return;
    if(o.type==='hydrant')levelHydrants.push({x,y});
    else if(o.type==='fire')levelFires.push({x,y,health:Math.max(1,Number(o.waterTurns)||2),maxHealth:Math.max(1,Number(o.waterTurns)||2),deadline:Math.max(1,Number(o.deadline)||8),initialDeadline:Math.max(1,Number(o.deadline)||8)});
    else if(o.type==='truck')foundTruck={x,y,direction:DIR_INDEX[o.direction]??0,speed:Math.max(0,Math.min(2,Number(o.speed)||0))};
  }));
  levelTruck=foundTruck||{x:Math.min(2,w-1),y:Math.min(2,h-1),direction:0,speed:0};
  if(!foundTruck)console.warn('Aucun départ camion dans la carte : position de secours utilisée.');
  levelName=data.metadata?.name||'Carte importée';resizeCanvas();fresh();
}
