/* ---------------------------------------------------------------------------
 * Layar start / pause / game over / stage clear. Satu overlay DOM.
 * Tiga mode:
 *   - "stages"  : kartu pilihan ronde (lobby)
 *   - "actions" : beberapa tombol (pause: Lanjut / Ke Lobby)
 *   - default   : satu tombol aksi
 * Enter menjalankan aksi pertama pada tiap mode.
 * ------------------------------------------------------------------------- */

export function createScreens(root = document) {
  const wrap = root.getElementById('screen');
  const titleEl = root.getElementById('screen-title');
  const descEl = root.getElementById('screen-desc');
  const statsEl = root.getElementById('screen-stats');
  const button = root.getElementById('screen-button');
  const stageList = root.getElementById('stage-list');
  const charList = root.getElementById('char-list');
  const actionsEl = root.getElementById('screen-actions');

  let action = null;

  const run = () => {
    const current = action;
    if (!current) return;
    action = null;
    current();
  };

  button.addEventListener('click', run);

  window.addEventListener('keydown', (event) => {
    if (wrap.hidden) return;
    if (event.code !== 'Enter') return;
    event.preventDefault();
    run();
  });

  function renderStages(stages) {
    stageList.replaceChildren();

    for (const stage of stages) {
      const card = root.createElement('button');
      card.type = 'button';
      card.className = 'stage-btn';
      card.title = stage.desc ?? '';
      card.setAttribute('aria-label', `${stage.number}. ${stage.desc ?? ''}`.trim());

      // Pratinjau = tangkapan layar asli dari dalam ronde itu.
      const shot = root.createElement('img');
      shot.className = 'stage-thumb';
      shot.src = stage.image;
      shot.alt = '';
      shot.draggable = false;
      shot.setAttribute('aria-hidden', 'true');

      const number = root.createElement('span');
      number.className = 'stage-num';
      number.textContent = stage.number;

      card.append(shot, number);
      card.addEventListener('click', () => {
        action = null;
        wrap.hidden = true;
        stage.onAction();
      });

      stageList.append(card);
    }
  }

  /** Baris pilihan karakter: preview idle + nama + sorotan karakter aktif. */
  function renderCharacters(characters, onSelect) {
    if (!charList) return;
    charList.replaceChildren();

    for (const character of characters) {
      const btn = root.createElement('button');
      btn.type = 'button';
      btn.className = 'char-btn';
      btn.dataset.charId = character.id;
      btn.setAttribute('aria-pressed', String(Boolean(character.selected)));
      if (character.selected) btn.classList.add('is-active');

      const thumb = root.createElement('img');
      thumb.className = 'char-thumb';
      thumb.src = character.image;
      thumb.alt = character.name;
      thumb.draggable = false;

      const label = root.createElement('span');
      label.className = 'char-name';
      label.textContent = character.name;

      btn.append(thumb, label);
      btn.addEventListener('click', () => {
        onSelect(character.id);
        for (const other of charList.querySelectorAll('.char-btn')) {
          const active = other.dataset.charId === character.id;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        }
      });

      charList.append(btn);
    }
  }

  function renderActions(actions) {
    actionsEl.replaceChildren();

    for (const item of actions) {
      const btn = root.createElement('button');
      btn.type = 'button';
      btn.className = 'screen-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        action = null;
        wrap.hidden = true;
        item.onAction();
      });
      actionsEl.append(btn);
    }
  }

  function clearAux() {
    stageList.replaceChildren();
    stageList.hidden = true;
    if (charList) {
      charList.replaceChildren();
      charList.hidden = true;
    }
    actionsEl.replaceChildren();
    actionsEl.hidden = true;
    button.hidden = false;
  }

  return {
    show({
      title,
      desc = '',
      stats = '',
      label = 'Mulai',
      onAction,
      stages = null,
      actions = null,
      characters = null,
      onCharacter = null,
    }) {
      titleEl.textContent = title;
      descEl.textContent = desc;
      statsEl.textContent = stats;
      button.textContent = label;
      wrap.hidden = false;

      const lobby = Boolean(stages && stages.length);
      wrap.classList.toggle('is-lobby', lobby);

      clearAux();

      if (lobby) {
        if (characters && characters.length && onCharacter && charList) {
          renderCharacters(characters, onCharacter);
          charList.hidden = false;
        }
        renderStages(stages);
        stageList.hidden = false;
        button.hidden = true;
        action = stages[0].onAction;
      } else if (actions && actions.length) {
        renderActions(actions);
        actionsEl.hidden = false;
        button.hidden = true;
        action = actions[0].onAction;
      } else {
        action = onAction;
      }
    },

    hide() {
      wrap.hidden = true;
      wrap.classList.remove('is-lobby');
      action = null;
    },

    get visible() {
      return !wrap.hidden;
    },
  };
}
