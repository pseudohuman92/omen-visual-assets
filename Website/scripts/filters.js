/* ==========================================================================
   CARD GALLERY RENDERING & DETAIL MODAL
   ========================================================================== */

function cardMarkup(card) {
  const f = factionFor(card);
  const cost = card.essenceCost == null ? '—' : card.essenceCost;
  const stats = card.printedStats;
  const ward = cardWardValue(stats);
  const statMarkup = stats
    ? `<div class="card-stats"><span><b>ATK</b> ${esc(stats.attack)}</span><span><b>HP</b> ${esc(stats.health)}</span>${ward ? `<span><b>WD</b> ${esc(ward)}</span>` : ''}</div>`
    : '';
  const kwLine = formatKeywords(card).join(' · ');
  const description = [kwLine, card.text].filter(Boolean).join('\n') || 'No additional rules text.';
  const reqText = Object.entries(card.knowledgeRequirements || {})
    .map(([k, v]) => `${k[0]}${v}`)
    .join(' ');
  const setCode = cardSetCode(card);
  const setBadge = card.generatedOnly
    ? '<span class="set-badge set-badge-gen">GENERATED</span>'
    : isVanguardCard(card)
      ? '<span class="set-badge set-badge-vanguard">VANGUARD</span>'
      : setCode === 'set3'
        ? '<span class="set-badge set-badge-3">SET 3</span>'
        : setCode === 'set2'
          ? '<span class="set-badge set-badge-2">SET 2</span>'
          : '';
  const isVgd = isVanguardCard(card);
  const isSelectedVgd = deckState.vanguardId === card.id;
  const m = deckState.main[card.id] || 0;
  const s = deckState.sideboard[card.id] || 0;
  const deckLabel = isSelectedVgd ? 'LEADER' : [m ? `M×${m}` : '', s ? `SB×${s}` : ''].filter(Boolean).join(' · ');
  const deckControls = !card.generatedOnly
    ? isVgd
      ? `<div class="card-deck-actions">
          <button type="button" class="deck-add-btn is-vanguard-btn" data-set-vanguard="${esc(card.id)}" aria-pressed="${isSelectedVgd}" aria-label="Set ${esc(card.name)} as Vanguard Leader">${isSelectedVgd ? '★ Vanguard Active' : '★ Set Vanguard'}</button>
          <span class="deck-count-pill"${deckLabel ? '' : ' hidden'}>${esc(deckLabel)}</span>
        </div>`
      : `<div class="card-deck-actions">
          <button type="button" class="deck-add-btn" data-add-main="${esc(card.id)}" aria-label="Add ${esc(card.name)} to Main Deck">+ Main</button>
          <button type="button" class="deck-add-btn" data-add-sb="${esc(card.id)}" aria-label="Add ${esc(card.name)} to Sideboard">+ SB</button>
          <span class="deck-count-pill"${deckLabel ? '' : ' hidden'}>${esc(deckLabel)}</span>
        </div>`
    : '';

  return `<article class="catalog-card" role="button" tabindex="0" data-card-id="${esc(card.id)}" style="--accent:${f.colour};--rim:${f.rim}">
    <div class="catalog-card-top">
      <span class="cost-badge" title="Essence cost">${esc(cost)}</span>
      <span class="faction-label">${esc(f.name)}</span>
    </div>
    ${cardArt(card)}
    <div class="catalog-card-body">
      <h3>${esc(card.name)}</h3>
      <div class="catalog-card-type">${esc([...(card.supertypes || []), ...(card.types || []), ...(card.subtypes || [])].join(' / '))}</div>
      <p class="catalog-card-text">${rulesMarkup(description)}</p>
      ${deckControls}
      <div class="card-footer">
        <span class="card-footer-tags">${setBadge}<span>${esc(card.generatedOnly ? 'TOKEN / EVOLVED' : reqText || 'NEUTRAL')}</span></span>
        ${statMarkup}
      </div>
    </div>
  </article>`;
}

function syncBorderlandChips(factions, factionMatch) {
  const sortedKey = [...factions].filter(f => f !== 'neutral').sort().join('+');
  document.querySelectorAll('.borderland-chip[data-borderland]').forEach(btn => {
    const active = factionMatch === 'hybrid' && sortedKey === btn.dataset.borderland;
    btn.setAttribute('aria-pressed', String(active));
  });
}

function renderActiveFilters() {
  const host = $('#active-filters');
  if (!host) return;
  host.replaceChildren();
  const add = (label, clear) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${label} ×`;
    btn.setAttribute('aria-label', `Remove ${label} filter`);
    btn.addEventListener('click', () => {
      clear();
      state.page = 0;
      renderCards();
      $('#card-search')?.focus();
    });
    host.append(btn);
  };

  for (const [id, label, def] of [
    ['card-search', 'Search', ''],
    ['set-filter', 'Set', 'all'],
    ['faction-match', 'Faction mode', 'any'],
    ['type-filter', 'Type', 'all'],
    ['subtype-filter', 'Subtype', 'all'],
    ['cost-filter', 'Essence', 'all'],
    ['keyword-filter', 'Keyword', 'all'],
    ['knowledge-color', 'Knowledge colour', 'all'],
    ['knowledge-filter', 'Knowledge', 'all'],
    ['atk-filter', 'Attack', 'all'],
    ['hp-filter', 'Health', 'all'],
    ['ward-filter', 'Ward', 'all'],
    ['availability-filter', 'Availability', 'deck']
  ]) {
    const el = $('#' + id);
    if (el && el.value !== def) {
      add(`${label}: ${el.selectedOptions?.[0]?.textContent || el.value}`, () => {
        el.value = def;
      });
    }
  }

  for (const el of document.querySelectorAll('input[name=faction]:checked')) {
    add(el.parentElement.textContent.trim(), () => {
      el.checked = false;
    });
  }
}

const ARCHIVE_FILTER_IDS = [
  'card-search',
  'set-filter',
  'type-filter',
  'subtype-filter',
  'cost-filter',
  'keyword-filter',
  'knowledge-filter',
  'knowledge-color',
  'atk-filter',
  'hp-filter',
  'ward-filter',
  'availability-filter',
  'sort-filter',
  'view-filter',
  'page-size',
  'faction-match'
];

function renderCards() {
  if (!$('#card-grid')) return;
  const q = normalise($('#card-search').value.trim());
  const setFilter = $('#set-filter') ? $('#set-filter').value : 'all';
  const type = $('#type-filter').value;
  const subtype = $('#subtype-filter') ? $('#subtype-filter').value : 'all';
  const factions = [...document.querySelectorAll('input[name=faction]:checked')].map(o => o.value);
  const factionMatch = $('#faction-match').value;
  const keyword = $('#keyword-filter').value;
  const knowledge = $('#knowledge-filter').value;
  const color = $('#knowledge-color').value;
  const atkFilter = $('#atk-filter') ? $('#atk-filter').value : 'all';
  const hpFilter = $('#hp-filter') ? $('#hp-filter').value : 'all';
  const wardFilter = $('#ward-filter') ? $('#ward-filter').value : 'all';
  const availability = $('#availability-filter').value;
  const cost = $('#cost-filter').value;
  const sortMode = $('#sort-filter').value;

  const url = new URL(location.href);
  ARCHIVE_FILTER_IDS.forEach(id => {
    const el = $('#' + id);
    if (el) url.searchParams.set(id, el.value);
  });
  url.searchParams.delete('q');
  url.searchParams.delete('faction');
  factions.forEach(v => url.searchParams.append('faction', v));
  history.replaceState(null, '', url);

  $('#card-grid').classList.toggle('list-view', $('#view-filter').value === 'list');
  state.pageSize = Number($('#page-size').value) || 24;
  syncBorderlandChips(factions, factionMatch);
  renderActiveFilters();

  const normalizedKeywordFilter = keyword === 'all' ? 'all' : normalizeKeywordName(keyword);

  state.filtered = state.all
    .filter(c => {
      if (q && !normalise(cardSearchText(c)).includes(q)) return false;
      if (setFilter !== 'all' && cardSetCode(c) !== setFilter) return false;
      if (type !== 'all' && ![...(c.types || []), ...(c.supertypes || [])].includes(type)) return false;
      if (subtype !== 'all' && !(c.subtypes || []).includes(subtype)) return false;

      const reqKeys = Object.keys(c.knowledgeRequirements || {});
      const actual = factionCode(c).split('+');
      if (factionMatch === 'hybrid') {
        if (reqKeys.length < 2) return false;
        if (factions.length) {
          const pickedColors = factions.filter(f => f !== 'neutral');
          if (pickedColors.length === 1 && !pickedColors.every(f => reqKeys.includes(f))) return false;
          if (pickedColors.length >= 2 && (reqKeys.length !== pickedColors.length || !pickedColors.every(f => reqKeys.includes(f)))) return false;
        }
      } else if (factions.length) {
        if (factionMatch === 'exact') {
          if (actual.length !== factions.length || !factions.every(f => actual.includes(f))) return false;
        } else if (!factions.some(f => actual.includes(f))) {
          return false;
        }
      }

      if (normalizedKeywordFilter !== 'all') {
        const kwNames = cardKeywordNames(c).map(k => k.toLowerCase());
        const target = normalizedKeywordFilter.toLowerCase();
        if (!kwNames.includes(target) && !new RegExp(`\\b${escapeRegex(normalizedKeywordFilter)}\\b`, 'i').test(c.text || '')) {
          return false;
        }
      }

      const k = color === 'all' ? Object.values(c.knowledgeRequirements || {}).reduce((a, b) => a + b, 0) : (c.knowledgeRequirements || {})[color] || 0;
      if (color !== 'all' && knowledge === 'all' && !k) return false;
      if (knowledge === '4+' ? k < 4 : knowledge !== 'all' && k !== Number(knowledge)) return false;

      const stats = c.printedStats || null;
      if (!matchesMinFilter(stats ? stats.attack : null, atkFilter)) return false;
      if (!matchesMinFilter(stats ? stats.health : null, hpFilter)) return false;
      if (!matchesMinFilter(cardWardValue(stats), wardFilter)) return false;

      if ((availability === 'deck' && c.generatedOnly) || (availability === 'generated' && !c.generatedOnly)) return false;
      if (cost === '5+' && (c.essenceCost ?? -1) < 5) return false;
      if (cost !== 'all' && cost !== '5+' && String(c.essenceCost) !== cost) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'cost') return (a.essenceCost ?? Infinity) - (b.essenceCost ?? Infinity) || a.name.localeCompare(b.name);
      if (sortMode === 'cost-desc') return (b.essenceCost ?? -1) - (a.essenceCost ?? -1) || a.name.localeCompare(b.name);
      if (sortMode === 'attack-desc') return (b.printedStats?.attack ?? -1) - (a.printedStats?.attack ?? -1) || a.name.localeCompare(b.name);
      if (sortMode === 'health-desc') return (b.printedStats?.health ?? -1) - (a.printedStats?.health ?? -1) || a.name.localeCompare(b.name);
      if (sortMode === 'ward-desc') return (cardWardValue(b.printedStats) ?? -1) - (cardWardValue(a.printedStats) ?? -1) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });

  const pages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
  state.page = Math.min(state.page, pages - 1);
  const start = state.page * state.pageSize;
  const current = state.filtered.slice(start, start + state.pageSize);

  $('#results-count').textContent = `${state.filtered.length.toLocaleString()} RECORD${state.filtered.length === 1 ? '' : 'S'} FOUND`;
  $('#page-indicator').textContent = `PAGE ${state.page + 1} / ${pages}`;
  $('#prev-page').disabled = state.page === 0;
  $('#next-page').disabled = state.page >= pages - 1;

  $('#card-grid').innerHTML = current.length
    ? current.map(cardMarkup).join('')
    : '<div class="empty-state">No cards match. Try clearing filters.</div>';

  $('#card-grid')
    .querySelectorAll('[data-card-id]')
    .forEach(el => {
      const open = () => openCard(state.byId.get(el.dataset.cardId));
      el.addEventListener('click', event => {
        const vgdBtn = event.target.closest('[data-set-vanguard]');
        if (vgdBtn) {
          event.stopPropagation();
          setDeckVanguard(vgdBtn.dataset.setVanguard);
          return;
        }
        const mainBtn = event.target.closest('[data-add-main]');
        if (mainBtn) {
          event.stopPropagation();
          addCardToDeck(mainBtn.dataset.addMain, 'main');
          return;
        }
        const sbBtn = event.target.closest('[data-add-sb]');
        if (sbBtn) {
          event.stopPropagation();
          addCardToDeck(sbBtn.dataset.addSb, 'sideboard');
          return;
        }
        open();
      });
      el.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === el) {
          e.preventDefault();
          open();
        }
      });
    });
}

/* ==========================================================================
   CARD DETAIL MODAL (Set 1-3 Badges, flavorText, Lore Cross-Links, ID History)
   ========================================================================== */

function openCard(card, follow = false) {
  const modal = $('#card-modal');
  if (!card || !modal) return;
  if (!follow) cardTrail = [];
  modal.dataset.currentCardId = card.id;

  if ($('#card-grid')) {
    const u = new URL(location.href);
    u.searchParams.set('card', card.id);
    history.replaceState(null, '', u);
  }

  const f = factionFor(card);
  const keys = formatKeywords(card);
  const req = Object.entries(card.knowledgeRequirements || {}).map(([k, v]) => `${k} ${v}`);
  const stats = card.printedStats;
  const setLabel = cardSetLabel(card);
  const transformTarget = card.transformInto ? state.byId.get(card.transformInto) : null;
  const transformSource = state.all.find(c => c.transformInto === card.id) || null;
  const loreChars = matchingLoreCharacters(card);
  const reqCodes = Object.keys(card.knowledgeRequirements || {}).filter(code => FACTIONS[code]);

  const panel = modal.querySelector('.modal-panel');
  if (panel) panel.style.setProperty('--accent', f.colour);

  const transformBar = transformTarget
    ? `<div class="modal-transform-bar">
        <span>Transforms into:</span>
        <button type="button" class="transform-link" data-transform="${esc(transformTarget.id)}">View ${esc(transformTarget.name)} ⇄</button>
      </div>`
    : transformSource
      ? `<div class="modal-transform-bar">
          <span>Transformed form of:</span>
          <button type="button" class="transform-link" data-transform="${esc(transformSource.id)}">View ${esc(transformSource.name)} ⇄</button>
        </div>`
      : '';

  const flavorMarkup = card.flavorText
    ? `<blockquote class="modal-flavor">“${esc(card.flavorText)}”</blockquote>`
    : '';

  const loreLinkItems = [
    ...loreChars.map(ch => `<a class="modal-lore-chip" href="lore.html#${esc(ch.slug)}">Dossier: ${esc(ch.name)} ↗</a>`),
    ...reqCodes.map(code => `<a class="modal-lore-chip" href="factions.html#${esc(FACTIONS[code].id)}">Faction: ${esc(FACTIONS[code].name)} ↗</a>`)
  ];
  const loreBar = loreLinkItems.length ? `<div class="modal-lore-links">${loreLinkItems.join('')}</div>` : '';

  const deckBar =
    $('#deckbuilder-drawer') && !card.generatedOnly
      ? isVanguardCard(card)
        ? `<div class="modal-deck-actions">
            <button type="button" class="button button-primary" data-modal-set-vanguard="${esc(card.id)}">★ Set as Vanguard Leader</button>
          </div>`
        : `<div class="modal-deck-actions">
            <button type="button" class="button button-primary" data-modal-add-main="${esc(card.id)}">+ Add to Main Deck</button>
            <button type="button" class="button button-quiet" data-modal-add-sb="${esc(card.id)}">+ Add to Sideboard</button>
          </div>`
      : '';

  const permHref = `cards.html?card=${encodeURIComponent(card.id)}`;

  $('#modal-body').innerHTML = `<div class="modal-grid">
    <div>${cardArt(card, true)}</div>
    <div>
      <div class="modal-kicker" style="--accent:${f.colour}">${esc(f.name)} / ${esc(setLabel)}${isVanguardCard(card) ? ' · VANGUARD' : ''}</div>
      <h2 class="modal-title" id="modal-title">${esc(card.name)}</h2>
      <div class="modal-sub">${esc([...(card.supertypes || []), ...(card.types || []), ...(card.subtypes || [])].join(' / '))}</div>
      <div class="modal-rule"></div>
      <div class="modal-facts">
        <div><b>${card.essenceCost == null ? '—' : esc(card.essenceCost)}</b><span>ESSENCE COST</span></div>
        <div><b>${req.length ? esc(req.join(' / ')) : '—'}</b><span>KNOWLEDGE</span></div>
        <div><b>${card.generatedOnly ? 'Generated' : isVanguardCard(card) ? 'Vanguard Leader' : cardSetCode(card) === 'set3' ? 'Set 3 Deck' : cardSetCode(card) === 'set2' ? 'Set 2 Deck' : 'Set 1 Deck'}</b><span>AVAILABILITY</span></div>
      </div>
      ${stats ? `<div class="modal-stats"><span><b>ATTACK</b> ${esc(stats.attack)}</span><span><b>HEALTH</b> ${esc(stats.health)}</span><span><b>WARD</b> ${esc(cardWardValue(stats))}</span></div>` : ''}
      ${keys.length ? `<div class="modal-tags">${keys.map(k => `<span>${esc(k)}</span>`).join('')}</div>` : ''}
      <div class="modal-rule"></div>
      <p class="modal-rules">${rulesMarkup(card.text || 'No additional rules text.')}</p>
      ${flavorMarkup}
      ${loreBar}
      ${transformBar}
      ${deckBar}
      <div class="modal-footer-links">
        ${cardTrail.length ? '<button type="button" data-back-card>← Back to previous card</button>' : ''}
        <a href="${esc(permHref)}">Permanent card link ↗</a>
      </div>
    </div>
  </div>`;

  showModal();
}

function showModal() {
  const modal = $('#card-modal');
  if (!modal) return;
  if (!modal.classList.contains('is-open')) previousFocus = document.activeElement;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.modal-close')?.focus();
}

function closeModal() {
  const modal = $('#card-modal');
  if (!modal) return;
  if ($('#card-grid')) {
    const u = new URL(location.href);
    u.searchParams.delete('card');
    history.replaceState(null, '', u);
  }
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (previousFocus && previousFocus !== document.body) previousFocus.focus();
  else $('#card-search')?.focus();
}
