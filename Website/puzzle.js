/* OMEN — Interactive 1-Turn Playable Tactical Puzzle Widget (index.html)
   Zero-dependency vanilla JS teaching Ward, Persistent Knowledge ({B}{B}{Y}{Y}), Fast sequencing & Lethal. */
(() => {
  const root = document.getElementById('tactical-puzzle-widget');
  if (!root) return;

  const INITIAL_STATE = {
    essence: 3,
    maxEssence: 3,
    opponentHp: 3,
    ally: { attack: 3, health: 5, ward: 2, ready: true },
    enemy: { attack: 2, health: 2, ward: 2, alive: true },
    playedWeave: false,
    playedShatter: false,
    outcome: 'playing', // 'playing' | 'won' | 'failed'
    hintLevel: 0,
    status:
      'Your Main Phase · 1 turn to win. Briar-Stag Warden’s 2 Ward blocks Caelen cleanly. Sequence your two Fast Actions to shatter the blocker and swing for 3 lethal.'
  };

  let state = cloneInitial();

  function cloneInitial() {
    return {
      ...INITIAL_STATE,
      ally: { ...INITIAL_STATE.ally },
      enemy: { ...INITIAL_STATE.enemy }
    };
  }

  function applyDamageToEnemy(amount) {
    let remaining = amount;
    const absorbed = Math.min(state.enemy.ward, remaining);
    state.enemy.ward -= absorbed;
    remaining -= absorbed;
    const hpLost = Math.min(state.enemy.health, remaining);
    state.enemy.health -= hpLost;
    if (state.enemy.health <= 0) {
      state.enemy.alive = false;
    }
    return { absorbed, hpLost, destroyed: !state.enemy.alive };
  }

  function playHarmonicWardWeave() {
    if (state.outcome !== 'playing' || state.playedWeave || state.essence < 2) return;
    state.essence -= 2;
    state.playedWeave = true;
    // Persistent Knowledge {B}{B}{Y}{Y} is active and NEVER spent -> +3 Ward instead of +2 Ward!
    state.ally.ward += 3;

    if (state.playedShatter) {
      state.outcome = 'failed';
      state.status =
        'Harmonic Ward-Weave gave Caelen 3 Ward, but Shattered Ward is already spent — Briar-Stag Warden (2 HP) still survives to block. Reset and stack Ward BEFORE shattering!';
    } else {
      state.status =
        'Harmonic Ward-Weave resolved ({B}{B}{Y}{Y} active — Knowledge stays unspent!): Caelen surges from 2 Ward → 5 Ward. 1 Essence left for Shattered Ward.';
    }
    render();
  }

  function playShatteredWard() {
    if (state.outcome !== 'playing' || state.playedShatter || state.essence < 1) return;
    if (!state.enemy.alive) return;
    state.essence -= 1;
    state.playedShatter = true;
    const removed = state.ally.ward;
    state.ally.ward = 0;
    const result = applyDamageToEnemy(removed);

    if (result.destroyed) {
      state.status =
        `Shattered Ward stripped all ${removed} Ward from Caelen → ${removed} damage breaks Briar-Stag Warden’s ${result.absorbed} Ward and deals ${result.hpLost} lethal HP damage! The lane is clear — attack with Caelen!`;
    } else {
      state.status =
        `Shattered Ward only stripped ${removed} Ward — Briar-Stag Warden’s ${result.absorbed} Ward absorbed all ${removed} damage! It still stands at ${state.enemy.health} HP to block. Try resetting and boosting Ward first.`;
    }
    render();
  }

  function attackWithCaelen() {
    if (state.outcome !== 'playing' || !state.ally.ready) return;
    state.ally.ready = false;

    if (!state.enemy.alive) {
      state.opponentHp = Math.max(0, state.opponentHp - state.ally.attack);
      state.outcome = 'won';
      state.status =
        'VICTORY — EXACT LETHAL! Caelen strikes unblocked for 3 damage (Opponent 3 → 0 HP). You used Persistent Knowledge ({B}{B}{Y}{Y}) and Ward sequencing to crack a 2-Ward perimeter.';
    } else {
      const dmgToEnemy = applyDamageToEnemy(state.ally.attack);
      const allyAbsorb = Math.min(state.ally.ward, state.enemy.attack);
      state.ally.ward -= allyAbsorb;
      state.ally.health = Math.max(0, state.ally.health - (state.enemy.attack - allyAbsorb));
      state.outcome = 'failed';
      state.status = dmgToEnemy.destroyed
        ? 'Briar-Stag Warden intercepted Caelen and died trading, protecting the Opponent at 3 HP. Clear the blocker BEFORE declaring combat!'
        : `Briar-Stag Warden intercepted Caelen — its Ward absorbed ${dmgToEnemy.absorbed} damage and it survived at ${state.enemy.health} HP while Opponent stayed at 3 HP. Reset and break the blocker first!`;
    }
    render();
  }

  function cycleHint() {
    if (state.outcome === 'won') return;
    state.hintLevel = state.hintLevel >= 2 ? 2 : state.hintLevel + 1;
    render();
  }

  function resetPuzzle() {
    state = cloneInitial();
    render();
  }

  function render() {
    root.dataset.puzzleState = state.outcome;
    root.dataset.puzzleSolved = String(state.outcome === 'won');

    const essenceEl = root.querySelector('#puzzle-essence');
    if (essenceEl) essenceEl.textContent = `${state.essence} / ${state.maxEssence}`;

    const oppHpEl = root.querySelector('#puzzle-opp-hp');
    if (oppHpEl) {
      oppHpEl.textContent = state.opponentHp > 0 ? `${state.opponentHp} HP` : '0 HP · DEFEATED';
      oppHpEl.classList.toggle('is-defeated', state.opponentHp <= 0);
    }

    const allyCard = root.querySelector('#puzzle-ally-unit');
    if (allyCard) {
      allyCard.classList.toggle('is-depleted', !state.ally.ready);
      allyCard.classList.toggle('is-boosted', state.ally.ward >= 5);
      allyCard.querySelector('[data-stat="atk"]').textContent = String(state.ally.attack);
      allyCard.querySelector('[data-stat="hp"]').textContent = String(state.ally.health);
      allyCard.querySelector('[data-stat="ward"]').textContent = String(state.ally.ward);
      const badge = allyCard.querySelector('.puzzle-unit-state');
      if (badge) badge.textContent = state.ally.ready ? 'READY TO ATTACK' : 'DEPLETED';
    }

    const enemyCard = root.querySelector('#puzzle-enemy-unit');
    if (enemyCard) {
      enemyCard.classList.toggle('is-destroyed', !state.enemy.alive);
      enemyCard.querySelector('[data-stat="atk"]').textContent = String(state.enemy.attack);
      enemyCard.querySelector('[data-stat="hp"]').textContent = String(state.enemy.health);
      enemyCard.querySelector('[data-stat="ward"]').textContent = String(state.enemy.ward);
      const badge = enemyCard.querySelector('.puzzle-unit-state');
      if (badge) badge.textContent = state.enemy.alive ? 'READY BLOCKER' : 'DESTROYED';
    }

    const weaveBtn = root.querySelector('[data-puzzle-play="ward-weave"]');
    const shatterBtn = root.querySelector('[data-puzzle-play="shattered-ward"]');
    const attackBtn = root.querySelector('#puzzle-attack-btn');

    if (weaveBtn) {
      const canPlay = state.outcome === 'playing' && !state.playedWeave && state.essence >= 2;
      weaveBtn.disabled = !canPlay;
      weaveBtn.closest('.puzzle-hand-card')?.classList.toggle('is-playable', canPlay);
      weaveBtn.closest('.puzzle-hand-card')?.classList.toggle('is-spent', state.playedWeave);
      weaveBtn.textContent = state.playedWeave ? 'Played ✓' : 'Play (2 Essence)';
    }

    if (shatterBtn) {
      const canPlay = state.outcome === 'playing' && !state.playedShatter && state.essence >= 1 && state.enemy.alive;
      shatterBtn.disabled = !canPlay;
      shatterBtn.closest('.puzzle-hand-card')?.classList.toggle('is-playable', canPlay);
      shatterBtn.closest('.puzzle-hand-card')?.classList.toggle('is-spent', state.playedShatter);
      shatterBtn.textContent = state.playedShatter ? 'Played ✓' : 'Play (1 Essence)';
    }

    if (attackBtn) {
      const canAttack = state.outcome === 'playing' && state.ally.ready;
      attackBtn.disabled = !canAttack;
      attackBtn.classList.toggle('is-lethal-ready', canAttack && !state.enemy.alive);
      attackBtn.textContent = !state.ally.ready
        ? 'Attacked'
        : !state.enemy.alive
          ? 'Attack Opponent for Lethal (3 ATK) ⚔'
          : 'Attack Opponent (3 ATK)';
    }

    const statusEl = root.querySelector('#puzzle-status');
    if (statusEl) {
      statusEl.textContent = state.status;
      statusEl.classList.toggle('is-won', state.outcome === 'won');
      statusEl.classList.toggle('is-failed', state.outcome === 'failed');
    }

    const hintBox = root.querySelector('#puzzle-hint-box');
    const hintBtn = root.querySelector('#puzzle-hint-btn');
    if (hintBox) {
      if (state.hintLevel === 0) {
        hintBox.hidden = true;
        hintBox.textContent = '';
      } else if (state.hintLevel === 1) {
        hintBox.hidden = false;
        hintBox.textContent =
          'Hint 1/2: Briar-Stag Warden needs 4 total damage to die (2 Ward + 2 HP). Persistent Knowledge {B}{B}{Y}{Y} is never spent — which card scales Caelen’s Ward first?';
      } else {
        hintBox.hidden = false;
        hintBox.textContent =
          'Hint 2/2: Play Harmonic Ward-Weave first (Caelen 2 → 5 Ward, 1 Essence left), then play Shattered Ward (5 damage kills the 2-Ward/2-HP Warden), then click Attack!';
      }
    }
    if (hintBtn) {
      hintBtn.textContent = state.hintLevel === 0 ? 'Hint (1/2)' : state.hintLevel === 1 ? 'Hint (2/2)' : 'Hints Shown';
      hintBtn.disabled = state.outcome === 'won' || state.hintLevel >= 2;
    }

    const victoryCta = root.querySelector('#puzzle-victory-cta');
    if (victoryCta) victoryCta.hidden = state.outcome !== 'won';
  }

  root.querySelector('[data-puzzle-play="ward-weave"]')?.addEventListener('click', playHarmonicWardWeave);
  root.querySelector('[data-puzzle-play="shattered-ward"]')?.addEventListener('click', playShatteredWard);
  root.querySelector('#puzzle-attack-btn')?.addEventListener('click', attackWithCaelen);
  root.querySelector('#puzzle-hint-btn')?.addEventListener('click', cycleHint);
  root.querySelector('#puzzle-reset-btn')?.addEventListener('click', resetPuzzle);

  render();
})();
