// Point d'entrée : menu de sélection des niveaux et démarrage du jeu.
// Le moteur et ses règles restent inchangés.
(() => {
  const gameMain = document.querySelector('body > main');
  const indexUrl = 'levels/index.json';

  function makeButton(label, description, onClick, extraClass = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `level-choice ${extraClass}`.trim();
    const title = document.createElement('strong');
    title.textContent = label;
    button.appendChild(title);
    if (description) {
      const detail = document.createElement('span');
      detail.textContent = description;
      button.appendChild(detail);
    }
    button.addEventListener('click', onClick);
    return button;
  }

  function showGame() {
    const menu = document.getElementById('levelMenu');
    if (menu) menu.remove();
    gameMain.hidden = false;
  }

  function startDemo() {
    makeDefaultLevel();
    fresh();
    showGame();
  }

  async function startLevel(entry) {
    const file = typeof entry.file === 'string' ? entry.file : entry.filename;
    if (!file || file.includes('..') || file.includes('/') || !file.toLowerCase().endsWith('.json')) {
      throw new Error('Nom de fichier de niveau invalide dans levels/index.json.');
    }
    const response = await fetch(`levels/${encodeURIComponent(file)}`);
    if (!response.ok) throw new Error(`Impossible de charger ${file} (HTTP ${response.status}).`);
    const data = await response.json();
    loadMapData(data);
    const info = document.getElementById('levelInfo');
    if (info) info.textContent = `${data.metadata?.name || entry.name || 'Niveau'} · ${data.grid[0].length} × ${data.grid.length} · une action par tour`;
    showGame();
  }

  async function boot() {
    gameMain.hidden = true;
    const menu = document.createElement('section');
    menu.id = 'levelMenu';
    menu.className = 'level-menu';
    const card = document.createElement('div');
    card.className = 'level-menu-card';
    const heading = document.createElement('h1');
    heading.textContent = 'Fire Rescue';
    const intro = document.createElement('p');
    intro.textContent = 'Choisissez votre niveau.';
    const choices = document.createElement('div');
    choices.className = 'level-choices';
    const message = document.createElement('p');
    message.className = 'level-menu-message';
    message.setAttribute('role', 'status');
    card.append(heading, intro, choices, message);
    menu.appendChild(card);
    document.body.appendChild(menu);

    choices.appendChild(makeButton('Niveau de démonstration', 'La carte intégrée au jeu.', startDemo, 'level-choice-demo'));

    try {
      const response = await fetch(indexUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error(`index.json indisponible (HTTP ${response.status}).`);
      const index = await response.json();
      if (!Array.isArray(index.levels)) throw new Error('Le fichier index.json doit contenir un tableau « levels ».');
      for (const entry of index.levels) {
        if (!entry || typeof entry !== 'object') continue;
        const name = String(entry.name || entry.id || entry.file || 'Niveau sans nom');
        const description = String(entry.description || 'Carte personnalisée');
        choices.appendChild(makeButton(name, description, async () => {
          message.textContent = 'Chargement du niveau…';
          for (const button of choices.querySelectorAll('button')) button.disabled = true;
          try {
            await startLevel(entry);
          } catch (error) {
            message.textContent = error.message;
            for (const button of choices.querySelectorAll('button')) button.disabled = false;
          }
        }));
      }
      if (index.levels.length === 0) {
        message.textContent = 'Aucun niveau personnalisé pour le moment. Le niveau de démonstration est disponible.';
      }
    } catch (error) {
      message.textContent = `Liste des niveaux non chargée : ${error.message} Le niveau de démonstration reste disponible.`;
    }
  }

  boot();
})();
