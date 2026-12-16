/* ==========================================================================
   INTERACTIVE 5-FACTION SHOWCASE & RELEASE MANIFEST (index.html)
   ========================================================================== */

function renderFactionShowcase(code) {
  const stage = $('#faction-stage');
  const faction = FACTIONS[code];
  if (!stage || !faction) return;

  stage.style.setProperty('--accent', faction.colour);
  document.querySelectorAll('.faction-tab').forEach(btn => {
    const active = btn.dataset.factionCode === code;
    btn.setAttribute('aria-selected', String(active));
  });

  const sigMarkup = faction.signatures
    .map(cardId => {
      const card = state.byId.get(cardId);
      const name = card?.name || cardId.split('.')[1];
      const urls = card
        ? cardArtUrls(card, false)
        : { primary: `assets/card-images/base/${encodeURIComponent(name)}.png`, secondary: NEUTRAL_CARD_BACK, fallback: NEUTRAL_CARD_BACK };
      const kw = card ? formatKeywords(card).slice(0, 2).join(' · ') : '';
      return `<button type="button" class="sig-card" data-open-card="${esc(cardId)}" style="--accent:${faction.colour}">
        <img loading="lazy" src="${esc(urls.primary)}" data-secondary="${esc(urls.secondary)}" data-fallback="${esc(urls.fallback)}" alt="${esc(name)} card illustration">
        <div class="sig-card-meta">
          <strong>${esc(name)}</strong>
          <span>${esc(kw || (card?.types || []).join(' / ') || 'Signature card')}</span>
        </div>
      </button>`;
    })
    .join('');

  stage.innerHTML = `<div class="faction-stage-info">
      <div class="faction-stage-kicker">${esc(faction.code)} / CORE VERB: ${esc(faction.verb.toUpperCase())}</div>
      <h3>${esc(faction.full)}</h3>
      <p class="faction-stage-motto">“${esc(faction.motto)}”</p>
      <p class="faction-stage-desc">${esc(faction.description)}</p>
      <div class="faction-meta-row">
        <span class="faction-meta-chip"><b>Visual:</b> ${esc(faction.palette)}</span>
        <span class="faction-meta-chip"><b>Playstyle:</b> ${esc(faction.mechanics)}</span>
      </div>
      <div class="faction-stage-actions">
        <a class="button button-primary" href="factions.html#${esc(faction.id)}">Read dossier ↗</a>
        <a class="button button-quiet" href="cards.html?faction=${esc(faction.code)}#cards">Browse ${esc(faction.name)} cards</a>
      </div>
    </div>
    <div class="faction-signature-grid" aria-label="${esc(faction.full)} signature cards">${sigMarkup}</div>`;

  stage.querySelectorAll('[data-open-card]').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = state.byId.get(btn.dataset.openCard);
      if (card) openCard(card);
      else location.href = `cards.html?card=${encodeURIComponent(btn.dataset.openCard)}`;
    });
  });
}

async function loadReleaseManifest() {
  const host = $('#download-options');
  if (!host) return;
  try {
    const res = await fetch(RELEASES_URL, { cache: 'no-cache' });
    if (!res.ok) return;
    const manifest = await res.json();
    if (!Array.isArray(manifest.platforms)) return;

    const kicker = $('#download-kicker');
    if (kicker && manifest.channel && manifest.latestLabel) {
      kicker.innerHTML = `PLAY OR INSTALL <span>/ ${esc(manifest.latestLabel.toUpperCase())}</span>`;
    }

    host.innerHTML = manifest.platforms
      .map(
        p => `<div class="download-option">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.format)} · ${esc(manifest.latestLabel)} · ${esc(p.size)}</p>
          <a class="button button-primary" href="${esc(p.url)}">${esc(p.cta)}</a>
        </div>`
      )
      .join('');

    const notesEl = $('#download-notes');
    if (notesEl) {
      notesEl.innerHTML = `<a href="${esc(manifest.itchUrl)}" target="_blank" rel="noopener noreferrer">Play on itch.io ↗</a> ·
        <a href="${esc(manifest.changelogUrl || 'changelog.html')}">Changelog &amp; patch notes ↗</a> ·
        <a href="${esc(manifest.releaseNotesUrl)}" target="_blank" rel="noopener noreferrer">GitHub release notes ↗</a> ·
        <a href="${esc(manifest.checksumsUrl)}" target="_blank" rel="noopener noreferrer">SHA-256 checksums ↗</a> ·
        <a href="${esc(manifest.releasesUrl)}" target="_blank" rel="noopener noreferrer">All releases ↗</a>`;
    }

    const sourceNote = $('#download-source-note');
    if (sourceNote && manifest.notes) {
      sourceNote.textContent = manifest.notes;
    }
  } catch (_) {
    /* keep static fallback links */
  }
}

/* ==========================================================================
   LORE FILTERS & CARD CROSS-LINKS (lore.html)
   ========================================================================== */

function initLoreFilters() {
  const buttons = document.querySelectorAll('.lore-filter-btn[data-faction-filter]');
  if (!buttons.length) return;
  const cards = document.querySelectorAll('.character-card[data-faction]');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.factionFilter;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      cards.forEach(card => {
        card.hidden = target !== 'all' && card.dataset.faction !== target;
      });
    });
  });
}

function wireOpenCardTriggers() {
  document.querySelectorAll('[data-open-card]').forEach(el => {
    if (el.dataset.openCardBound) return;
    el.dataset.openCardBound = '1';
    el.addEventListener('click', event => {
      const card = state.byId.get(el.dataset.openCard);
      if (card && $('#card-modal')) {
        event.preventDefault();
        openCard(card);
      } else if (el.tagName === 'BUTTON') {
        location.href = `cards.html?card=${encodeURIComponent(el.dataset.openCard)}`;
      }
    });
  });
}

/* ==========================================================================
   BOOT & DATA LOAD
   ========================================================================== */

async function loadCards() {
  try {
    const response = await fetch('assets/artwork-web.json');
    if (response.ok) artManifest = await response.json();
  } catch (e) {
    console.warn('Artwork manifest unavailable', e);
  }

  try {
    const response = await fetch(CARD_DATA_URL, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Card database returned ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.cards)) throw new Error('Card database shape was unexpected');
    state.all = payload.cards;
    state.byId = new Map(state.all.map(c => [c.id, c]));

    document.querySelectorAll('[data-card-count], #stat-cards').forEach(el => {
      el.textContent = state.all.length.toLocaleString();
    });

    if ($('#faction-stage')) {
      const activeBtn = $('.faction-tab[aria-selected="true"]');
      renderFactionShowcase(activeBtn?.dataset.factionCode || 'BLUE');
    }

    wireOpenCardTriggers();

    if (!$('#card-grid')) return;

    // Populate dynamic filter dropdowns
    const types = [...new Set(state.all.flatMap(c => [...(c.types || []), ...(c.supertypes || [])]))].sort();
    $('#type-filter').insertAdjacentHTML('beforeend', types.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join(''));

    const subtypeEl = $('#subtype-filter');
    if (subtypeEl) {
      const subtypes = [...new Set(state.all.flatMap(c => c.subtypes || []))].sort();
      subtypeEl.insertAdjacentHTML('beforeend', subtypes.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join(''));
    }

    const keywords = [...new Set(state.all.flatMap(cardKeywordNames))].sort();
    $('#keyword-filter').insertAdjacentHTML('beforeend', keywords.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join(''));

    // Render 10 Borderland quick filter chips
    const borderlandHost = $('#borderland-chips');
    if (borderlandHost) {
      borderlandHost.innerHTML = BORDERLANDS.map(
        b => `<button type="button" class="borderland-chip" data-borderland="${esc(b.key)}" aria-pressed="false" style="--c1:${b.c1};--c2:${b.c2}">${esc(b.label)}</button>`
      ).join('');
      borderlandHost.querySelectorAll('.borderland-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const pair = btn.dataset.borderland.split('+');
          const alreadyActive = btn.getAttribute('aria-pressed') === 'true';
          document.querySelectorAll('input[name=faction]').forEach(cb => {
            cb.checked = !alreadyActive && pair.includes(cb.value);
          });
          $('#faction-match').value = alreadyActive ? 'any' : 'hybrid';
          state.page = 0;
          renderCards();
        });
      });
    }

    // Hydrate URL params
    const p = new URLSearchParams(location.search);
    if (p.has('q') && !p.has('card-search')) $('#card-search').value = p.get('q');
    for (const id of ARCHIVE_FILTER_IDS) {
      if (p.has(id)) {
        const el = $('#' + id);
        let rawVal = p.get(id);
        if (id === 'keyword-filter' && rawVal === 'FirstStrike') rawVal = 'First Strike';
        if (el && (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === rawVal))) {
          el.value = rawVal;
        }
      }
    }
    for (const o of document.querySelectorAll('input[name=faction]')) {
      o.checked = p.getAll('faction').includes(o.value);
    }

    // Mobile collapsible <details> disclosure for advanced filters
    const advancedDetails = $('#advanced-filters');
    if (advancedDetails && window.innerWidth <= 860) {
      const hasAdvancedParam = [
        'subtype-filter',
        'cost-filter',
        'keyword-filter',
        'knowledge-filter',
        'knowledge-color',
        'atk-filter',
        'hp-filter',
        'ward-filter'
      ].some(id => p.has(id) && p.get(id) !== 'all') || (p.has('availability-filter') && p.get('availability-filter') !== 'deck');
      advancedDetails.open = hasAdvancedParam;
    }

    let sharedDeckMsg = null;
    let sharedDeckError = false;
    if (p.has('deck')) {
      const decoded = decodeDeckPermalink(p.get('deck'));
      if (decoded.ok) {
        deckState.name = decoded.name;
        deckState.format = decoded.format || DECK_FORMAT_EXPANDED;
        deckState.vanguardId = decoded.vanguardId || '';
        deckState.main = decoded.main;
        deckState.sideboard = decoded.sideboard;
        saveDeckStorage();
        const vNote = deckState.vanguardId ? ' + Vanguard' : '';
        sharedDeckMsg = `Loaded shared ${deckState.format} deck "${deckState.name}" (${totalZoneCount(deckState.main)} Main${vNote} · ${totalZoneCount(deckState.sideboard)} Sideboard).`;
      } else {
        loadDeckStorage();
        sharedDeckMsg = decoded.error;
        sharedDeckError = true;
      }
    } else {
      loadDeckStorage();
    }
    renderDeckbuilder();
    renderCards();
    if (sharedDeckMsg) {
      setDeckFeedback(sharedDeckMsg, sharedDeckError);
      if (!sharedDeckError) toggleDeckbuilderDrawer(true);
    }

    if (p.has('card')) {
      const card = state.byId.get(p.get('card'));
      if (card) openCard(card);
      else $('#results-count').textContent += ' — linked card not found';
    }
  } catch (error) {
    if ($('#faction-stage')) renderFactionShowcase('BLUE');
    if (!$('#card-grid')) return;
    $('#results-count').textContent = 'ARCHIVE UNAVAILABLE';
    $('#card-grid').innerHTML = `<div class="empty-state">The card archive could not load. <button type="button" class="button button-quiet" onclick="location.reload()">Try again</button></div>`;
  }
}

/* ==========================================================================
   EVENT WIRING
   ========================================================================== */

if ($('#faction-stage')) {
  document.querySelectorAll('.faction-tab').forEach(btn => {
    btn.addEventListener('click', () => renderFactionShowcase(btn.dataset.factionCode));
  });
}

if ($('#card-grid')) {
  $('#card-search').addEventListener('input', () => {
    state.page = 0;
    renderCards();
  });
  ARCHIVE_FILTER_IDS.filter(id => id !== 'card-search').forEach(id => {
    const el = $('#' + id);
    if (el) {
      el.addEventListener('change', () => {
        state.page = 0;
        renderCards();
      });
    }
  });
  $('#prev-page').addEventListener('click', () => {
    state.page--;
    renderCards();
    $('#cards').scrollIntoView({ behavior: 'smooth' });
  });
  $('#next-page').addEventListener('click', () => {
    state.page++;
    renderCards();
    $('#cards').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelectorAll('input[name=faction]').forEach(el =>
    el.addEventListener('change', () => {
      state.page = 0;
      renderCards();
    })
  );
  $('#reset-filters').addEventListener('click', () => {
    $('#card-search').value = '';
    for (const id of [
      'set-filter',
      'type-filter',
      'subtype-filter',
      'cost-filter',
      'keyword-filter',
      'knowledge-filter',
      'knowledge-color',
      'atk-filter',
      'hp-filter',
      'ward-filter'
    ]) {
      const el = $('#' + id);
      if (el) el.value = 'all';
    }
    document.querySelectorAll('input[name=faction]').forEach(el => {
      el.checked = false;
    });
    $('#availability-filter').value = 'deck';
    $('#sort-filter').value = 'name';
    $('#page-size').value = '24';
    $('#view-filter').value = 'gallery';
    $('#faction-match').value = 'any';
    state.page = 0;
    renderCards();
  });
}

if ($('#deckbuilder-drawer')) {
  $('#toggle-deckbuilder')?.addEventListener('click', () => toggleDeckbuilderDrawer());
  $('#close-deckbuilder')?.addEventListener('click', () => toggleDeckbuilderDrawer(false));

  $('#deck-name')?.addEventListener('input', event => {
    deckState.name = event.target.value;
    saveDeckStorage();
    const codeBox = $('#deck-code-box');
    if (codeBox && document.activeElement !== codeBox) codeBox.value = formatDeckExport();
  });

  $('#deck-format')?.addEventListener('change', event => {
    setDeckFormat(event.target.value);
  });

  $('#deck-tab-main')?.addEventListener('click', () => {
    deckState.activeZone = 'main';
    renderDeckbuilder();
  });
  $('#deck-tab-sideboard')?.addEventListener('click', () => {
    deckState.activeZone = 'sideboard';
    renderDeckbuilder();
  });

  $('#deck-list')?.addEventListener('click', event => {
    const inc = event.target.closest('[data-deck-inc]');
    if (inc) {
      addCardToDeck(inc.dataset.deckInc, deckState.activeZone);
      return;
    }
    const dec = event.target.closest('[data-deck-dec]');
    if (dec) {
      removeCardFromDeck(dec.dataset.deckDec, deckState.activeZone);
      return;
    }
    const openBtn = event.target.closest('[data-open-deck-card]');
    if (openBtn) {
      const card = state.byId.get(openBtn.dataset.openDeckCard);
      if (card) openCard(card);
    }
  });

  $('#deck-copy-btn')?.addEventListener('click', async () => {
    const text = formatDeckExport();
    const codeBox = $('#deck-code-box');
    if (codeBox) codeBox.value = text;
    if (!text.trim() || (!Object.keys(deckState.main).length && !Object.keys(deckState.sideboard).length && !deckState.vanguardId)) {
      setDeckFeedback('Add cards before copying a decklist.', true);
      return;
    }
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      setDeckFeedback('Decklist copied (Godot DeckBuilder compatible).', false);
    } catch (_) {
      setDeckFeedback('Decklist generated in the box below — select and copy.', false);
    }
  });

  $('#deck-share-btn')?.addEventListener('click', async () => {
    if (!Object.keys(deckState.main).length && !Object.keys(deckState.sideboard).length && !deckState.vanguardId) {
      setDeckFeedback('Add cards before creating a shareable ?deck= link.', true);
      return;
    }
    const { url } = buildShareableDeckUrl(deckState);
    history.replaceState(null, '', url);
    const shareBtn = $('#deck-share-btn');
    if (shareBtn) shareBtn.dataset.shareUrl = url;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
      setDeckFeedback('Shareable ?deck= permalink copied & updated in address bar.', false);
    } catch (_) {
      setDeckFeedback('Shareable ?deck= permalink ready in your address bar.', false);
    }
  });

  $('#deck-export-png-btn')?.addEventListener('click', () => {
    const result = exportDecklistPng(deckState);
    if (!result.ok) {
      setDeckFeedback(result.error, true);
      return;
    }
    const btn = $('#deck-export-png-btn');
    if (btn) btn.dataset.lastExport = `${result.width}x${result.height}:${result.dataUrl.length}`;
    setDeckFeedback(`Exported ${result.filename} (${result.width}×${result.height} px PNG).`, false);
  });

  $('#deck-import-btn')?.addEventListener('click', () => {
    const codeBox = $('#deck-code-box');
    if (!codeBox) return;
    const parsed = parseDeckImport(codeBox.value);
    if (!parsed.ok) {
      setDeckFeedback(parsed.errors.slice(0, 2).join(' '), true);
      return;
    }
    deckState.name = parsed.name || deckState.name || 'Imported Deck';
    deckState.format = parsed.format || DECK_FORMAT_EXPANDED;
    deckState.vanguardId = parsed.vanguardId || '';
    deckState.main = parsed.main;
    deckState.sideboard = parsed.sideboard;
    saveDeckStorage();
    const vgdNote = deckState.vanguardId ? ' + Vanguard' : '';
    setDeckFeedback(
      `Imported ${deckState.format} deck: ${totalZoneCount(deckState.main)} Main${vgdNote} + ${totalZoneCount(deckState.sideboard)} Sideboard cards.`,
      false
    );
    renderDeckbuilder();
    updateCardGridDeckBadges();
  });

  $('#deck-clear-btn')?.addEventListener('click', () => {
    deckState.vanguardId = '';
    deckState.main = {};
    deckState.sideboard = {};
    saveDeckStorage();
    const u = new URL(location.href);
    if (u.searchParams.has('deck')) {
      u.searchParams.delete('deck');
      history.replaceState(null, '', u);
    }
    setDeckFeedback('Decklist cleared.', false);
    renderDeckbuilder();
    updateCardGridDeckBadges();
  });
}

if ($('#card-modal')) {
  $('#card-modal').addEventListener('click', e => {
    if (e.target.dataset.close) closeModal();
    if (e.target.dataset.transform) {
      const currentId = $('#card-modal')?.dataset.currentCardId;
      if (currentId) cardTrail.push(currentId);
      openCard(state.byId.get(e.target.dataset.transform), true);
    }
    if (e.target.hasAttribute('data-back-card')) {
      openCard(state.byId.get(cardTrail.pop()), true);
    }
    if (e.target.dataset.modalSetVanguard) {
      setDeckVanguard(e.target.dataset.modalSetVanguard);
    }
    if (e.target.dataset.modalAddMain) {
      addCardToDeck(e.target.dataset.modalAddMain, 'main');
    }
    if (e.target.dataset.modalAddSb) {
      addCardToDeck(e.target.dataset.modalAddSb, 'sideboard');
    }
  });

  document.addEventListener('keydown', e => {
    if ($('#card-modal').classList.contains('is-open')) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        const focusables = [...$('#card-modal').querySelectorAll('button,a[href],input,select,[tabindex="0"]')];
        if (!focusables.length) return;
        if (e.shiftKey && document.activeElement === focusables[0]) {
          e.preventDefault();
          focusables.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === focusables.at(-1)) {
          e.preventDefault();
          focusables[0].focus();
        }
      }
      return;
    }
    if (e.key === 'Escape' && $('#deckbuilder-drawer')?.classList.contains('is-open')) {
      toggleDeckbuilderDrawer(false);
    }
  });
}

// Fallback chrome init in case site.js was not loaded
if (!window.__omenSiteChromeInit) {
  const menuToggle = $('#menu-toggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const nav = $('.nav-links');
      const open = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
  }
  document.querySelectorAll('.nav-links a').forEach(a =>
    a.addEventListener('click', () => {
      $('.nav-links')?.classList.remove('is-open');
      menuToggle?.setAttribute('aria-expanded', 'false');
    })
  );
  if ($('#year')) $('#year').textContent = new Date().getFullYear();
}

initLoreFilters();
loadReleaseManifest();
loadCards();
