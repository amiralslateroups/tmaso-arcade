// Liaison des commandes de l’interface aux actions du moteur.
document.getElementById('loadMapButton').addEventListener('click',()=>document.getElementById('mapFile').click());
document.getElementById('mapFile').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{const data=JSON.parse(await file.text());loadMapData(data);}
  catch(err){alert('Impossible de charger cette carte : '+err.message);}
  e.target.value='';
});

document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.action)));
document.getElementById('reset').addEventListener('click',fresh);
