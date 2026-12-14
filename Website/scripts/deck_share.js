/* ==========================================================================
   WEB DECKBUILDER (Client DeckClipboard.gd compatible `# Sideboard` format)
   ========================================================================== */

function totalZoneCount(map) {
  return Object.values(map).reduce((sum, n) => sum + Number(n || 0), 0);
}

function combinedCardCopies(cardId) {
  return Number(deckState.main[cardId] || 0) + Number(deckState.sideboard[cardId] || 0);
}

function saveDeckStorage() {
  try {
    localStorage.setItem(
      DECK_STORAGE_KEY,
      JSON.stringify({ name: deckState.name, main: deckState.main, sideboard: deckState.sideboard })
    );
  } catch (_) {
    /* ignore storage quota / private mode errors */
  }
}

function loadDeckStorage() {
  try {
    const raw = localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.name === 'string' && parsed.name.trim()) deckState.name = parsed.name.trim();
    if (parsed.main && typeof parsed.main === 'object') {
      for (const [id, qty] of Object.entries(parsed.main)) {
        const card = state.byId.get(id);
        const count = Math.max(0, Math.min(MAX_COPIES_PER_CARD, Number(qty) || 0));
        if (card && !card.generatedOnly && count > 0) deckState.main[id] = count;
      }
    }
    if (parsed.sideboard && typeof parsed.sideboard === 'object') {
      let sbTotal = 0;
      for (const [id, qty] of Object.entries(parsed.sideboard)) {
        const card = state.byId.get(id);
        const room = Math.min(MAX_COPIES_PER_CARD - Number(deckState.main[id] || 0), MAX_SIDEBOARD_CARDS - sbTotal);
        const count = Math.max(0, Math.min(room, Number(qty) || 0));
        if (card && !card.generatedOnly && count > 0) {
          deckState.sideboard[id] = count;
          sbTotal += count;
        }
      }
    }
  } catch (_) {
    /* ignore corrupted local storage */
  }
}

function setDeckFeedback(message, isError = false) {
  const el = $('#deck-feedback');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('is-error', isError);
}

function addCardToDeck(cardId, zone = deckState.activeZone) {
  const card = state.byId.get(cardId);
  if (!card) return false;
  if (card.generatedOnly) {
    setDeckFeedback(`${card.name} is generated-only and cannot be added to a deck.`, true);
    return false;
  }
  const targetZone = zone === 'sideboard' ? 'sideboard' : 'main';
  if (combinedCardCopies(cardId) >= MAX_COPIES_PER_CARD) {
    setDeckFeedback(`${card.name} is already at the ${MAX_COPIES_PER_CARD}-copy limit (Main + Sideboard).`, true);
    return false;
  }
  if (targetZone === 'sideboard' && totalZoneCount(deckState.sideboard) >= MAX_SIDEBOARD_CARDS) {
    setDeckFeedback(`Sideboard is full (${MAX_SIDEBOARD_CARDS} / ${MAX_SIDEBOARD_CARDS} cards).`, true);
    return false;
  }
  const bucket = deckState[targetZone];
  bucket[cardId] = (bucket[cardId] || 0) + 1;
  saveDeckStorage();
  setDeckFeedback(`Added ${card.name} to ${targetZone === 'sideboard' ? 'Sideboard' : 'Main Deck'}.`, false);
  renderDeckbuilder();
  updateCardGridDeckBadges();
  return true;
}

function removeCardFromDeck(cardId, zone) {
  const targetZone = zone === 'sideboard' ? 'sideboard' : 'main';
  const bucket = deckState[targetZone];
  if (!bucket[cardId]) return;
  bucket[cardId]--;
  if (bucket[cardId] <= 0) delete bucket[cardId];
  saveDeckStorage();
  renderDeckbuilder();
  updateCardGridDeckBadges();
}

function formatDeckExport() {
  const cleanName = String(deckState.name || '').trim().replace(/[\r\n]+/g, ' ');
  const lines = [];
  if (cleanName) lines.push(`# ${cleanName}`);

  const mainKeys = Object.keys(deckState.main)
    .filter(id => deckState.main[id] > 0)
    .sort((a, b) => a.localeCompare(b));
  for (const id of mainKeys) {
    lines.push(`${deckState.main[id]};${id}`);
  }

  const sbKeys = Object.keys(deckState.sideboard)
    .filter(id => deckState.sideboard[id] > 0)
    .sort((a, b) => a.localeCompare(b));
  if (sbKeys.length) {
    lines.push('# Sideboard');
    for (const id of sbKeys) {
      lines.push(`${deckState.sideboard[id]};${id}`);
    }
  }
  return lines.join('\n');
}

function isSideboardHeader(line) {
  const lower = line.trim().toLowerCase();
  return ['# sideboard', '#sideboard', '[sideboard]', 'sideboard', 'sideboard:', '// sideboard'].includes(lower);
}

function parseDeckCardLine(line) {
  const semi = line.indexOf(';');
  if (semi > 0) {
    const qtyStr = line.slice(0, semi).trim();
    const rest = line.slice(semi + 1).trim();
    const dot = rest.indexOf('.');
    if (/^\d+$/.test(qtyStr) && dot > 0 && dot < rest.length - 1) {
      return { valid: true, qty: Number(qtyStr), identifier: rest, isCanonical: true };
    }
    return { valid: false };
  }
  const m = line.match(/^(\d+)\s*[xX]?\s+(.+)$/);
  if (!m) return { valid: false };
  const identifier = m[2].trim();
  const isCanonical = identifier.includes('.') && !identifier.includes(' ');
  return { valid: true, qty: Number(m[1]), identifier, isCanonical };
}

function parseDeckImport(rawText) {
  const byLowerId = new Map();
  const byLowerName = new Map();
  for (const c of state.all) {
    byLowerId.set(c.id.toLowerCase(), c);
    byLowerName.set(normalise(c.name), c);
  }

  const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
  const nextMain = {};
  const nextSb = {};
  const combined = {};
  const errors = [];
  let deckName = '';
  let inSideboard = false;
  let seenContent = false;
  let sbCount = 0;

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const line = rawLine.trim();
    if (!line) return;
    if (isSideboardHeader(line)) {
      inSideboard = true;
      seenContent = true;
      return;
    }
    if (line.startsWith('//')) return;
    if (line.startsWith('#')) {
      const candidate = line.slice(1).trim();
      if (!deckName && candidate) deckName = candidate;
      seenContent = true;
      return;
    }
    if (line.toLowerCase().startsWith('name:')) {
      const candidate = line.slice(5).trim();
      if (candidate) deckName = candidate;
      seenContent = true;
      return;
    }

    const parsed = parseDeckCardLine(line);
    if (!parsed.valid) {
      if (!seenContent && !deckName && !line.includes(';') && !/^\d/.test(line)) {
        deckName = line;
        seenContent = true;
        return;
      }
      seenContent = true;
      errors.push(`Line ${lineNum}: invalid format "${line}" (expected qty;set.CardId or qty Card Name).`);
      return;
    }
    seenContent = true;

    if (parsed.qty < 1) {
      errors.push(`Line ${lineNum}: copy count must be at least 1.`);
      return;
    }

    let card = null;
    if (parsed.isCanonical) {
      const lower = parsed.identifier.toLowerCase();
      card = byLowerId.get(lower) || null;
    } else {
      card = byLowerName.get(normalise(parsed.identifier)) || null;
    }

    if (!card) {
      errors.push(`Line ${lineNum}: unknown card "${parsed.identifier}".`);
      return;
    }
    if (card.generatedOnly) {
      errors.push(`Line ${lineNum}: "${card.name}" is generated-only and cannot be included in a deck.`);
      return;
    }

    const nextTotal = (combined[card.id] || 0) + parsed.qty;
    if (nextTotal > MAX_COPIES_PER_CARD) {
      errors.push(`Line ${lineNum}: "${card.name}" exceeds ${MAX_COPIES_PER_CARD}-copy limit (${nextTotal} across Main + Sideboard).`);
      return;
    }
    if (inSideboard && sbCount + parsed.qty > MAX_SIDEBOARD_CARDS) {
      errors.push(`Line ${lineNum}: sideboard exceeds ${MAX_SIDEBOARD_CARDS}-card limit (${sbCount + parsed.qty}).`);
      return;
    }

    combined[card.id] = nextTotal;
    if (inSideboard) {
      nextSb[card.id] = (nextSb[card.id] || 0) + parsed.qty;
      sbCount += parsed.qty;
    } else {
      nextMain[card.id] = (nextMain[card.id] || 0) + parsed.qty;
    }
  });

  if (!Object.keys(nextMain).length && !Object.keys(nextSb).length && !errors.length) {
    errors.push('Deck list is empty. Paste qty;set.CardId or qty Card Name lines.');
  }

  return { ok: errors.length === 0, name: deckName, main: nextMain, sideboard: nextSb, errors };
}

function encodeBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(token) {
  const cleaned = String(token || '').trim().replace(/-/g, '+').replace(/_/g, '/');
  if (!cleaned || /[^A-Za-z0-9+/=]/.test(cleaned)) throw new Error('Invalid base64url characters');
  const pad = cleaned.length % 4 ? '='.repeat(4 - (cleaned.length % 4)) : '';
  const binary = atob(cleaned + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function compactCardId(id) {
  if (id.startsWith('base.')) return `b:${id.slice(5)}`;
  if (id.startsWith('set2.')) return `s:${id.slice(5)}`;
  if (id.startsWith('set3.')) return `t:${id.slice(5)}`;
  return id;
}

function expandCardId(token) {
  if (token.startsWith('b:')) return `base.${token.slice(2)}`;
  if (token.startsWith('s:')) return `set2.${token.slice(2)}`;
  if (token.startsWith('t:')) return `set3.${token.slice(2)}`;
  return token;
}

function encodeDeckPermalink(deck = deckState) {
  const cleanName = String(deck.name || 'Untitled Omen Deck').trim().replace(/[\r\n|]+/g, ' ').slice(0, 60);
  const serializeZone = map =>
    Object.entries(map || {})
      .filter(([, qty]) => Number(qty) > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, qty]) => `${Number(qty)}*${compactCardId(id)}`)
      .join(',');
  const payload = ['v1', cleanName, serializeZone(deck.main), serializeZone(deck.sideboard)].join('\n');
  return encodeBase64Url(payload);
}

function decodeDeckPermalink(token) {
  try {
    const raw = decodeBase64Url(token);
    const parts = raw.split('\n');
    if (parts.length < 3 || parts[0] !== 'v1') {
      return { ok: false, error: 'Unsupported ?deck= link version.' };
    }
    const name = (parts[1] || 'Shared Omen Deck').trim().slice(0, 60) || 'Shared Omen Deck';
    const nextMain = {};
    const nextSb = {};
    const combined = {};
    let sbCount = 0;

    const parseZone = (zoneStr, isSb) => {
      if (!zoneStr) return null;
      for (const entry of zoneStr.split(',')) {
        const trimmed = entry.trim();
        if (!trimmed) continue;
        const star = trimmed.indexOf('*');
        if (star <= 0) return 'Malformed card entry in ?deck= link.';
        const qty = Number(trimmed.slice(0, star));
        const cardId = expandCardId(trimmed.slice(star + 1));
        if (!Number.isInteger(qty) || qty < 1) return 'Invalid quantity in ?deck= link.';
        const card = state.byId.get(cardId);
        if (!card || card.generatedOnly) return `Unknown or non-deck card "${cardId}" in ?deck= link.`;
        const total = (combined[card.id] || 0) + qty;
        if (total > MAX_COPIES_PER_CARD) return `"${card.name}" exceeds ${MAX_COPIES_PER_CARD}-copy limit.`;
        if (isSb && sbCount + qty > MAX_SIDEBOARD_CARDS) return `Sideboard exceeds ${MAX_SIDEBOARD_CARDS}-card limit.`;
        combined[card.id] = total;
        if (isSb) {
          nextSb[card.id] = (nextSb[card.id] || 0) + qty;
          sbCount += qty;
        } else {
          nextMain[card.id] = (nextMain[card.id] || 0) + qty;
        }
      }
      return null;
    };

    const mainErr = parseZone(parts[2] || '', false);
    if (mainErr) return { ok: false, error: mainErr };
    const sbErr = parseZone(parts[3] || '', true);
    if (sbErr) return { ok: false, error: sbErr };
    if (!Object.keys(nextMain).length && !Object.keys(nextSb).length) {
      return { ok: false, error: 'Shared ?deck= link contained no cards.' };
    }
    return { ok: true, name, main: nextMain, sideboard: nextSb };
  } catch (_) {
    return { ok: false, error: 'Shared ?deck= link could not be decoded.' };
  }
}

function buildShareableDeckUrl(deck = deckState) {
  const token = encodeDeckPermalink(deck);
  const url = new URL(location.href);
  url.searchParams.set('deck', token);
  return { url: url.toString(), token };
}

function sortedDeckEntries(map) {
  return Object.entries(map || {})
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ id, qty: Number(qty), card: state.byId.get(id) }))
    .filter(e => e.card)
    .sort((a, b) => (a.card.essenceCost ?? -1) - (b.card.essenceCost ?? -1) || a.card.name.localeCompare(b.card.name));
}

function exportDecklistPng(deck = deckState) {
  const mainEntries = sortedDeckEntries(deck.main);
  const sbEntries = sortedDeckEntries(deck.sideboard);
  if (!mainEntries.length && !sbEntries.length) {
    return { ok: false, error: 'Add cards before exporting a PNG decklist.' };
  }

  const mainCount = totalZoneCount(deck.main);
  const sbCount = totalZoneCount(deck.sideboard);
  const width = 1200;
  const headerH = 176;
  const footerH = 66;
  const rowH = 34;
  const leftCols = Math.ceil(mainEntries.length / 2);
  const mainRows = Math.max(4, leftCols);
  const sbRows = sbEntries.length ? Math.ceil(sbEntries.length / 2) + 2 : 0;
  const height = Math.max(520, headerH + 56 + mainRows * rowH + sbRows * rowH + footerH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, error: 'Canvas 2D context unavailable.' };

  // Midnight obsidian background + double sunset-gold border
  ctx.fillStyle = '#0b0a18';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#f8b83a';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = '#2a2748';
  ctx.lineWidth = 1;
  ctx.strokeRect(26, 26, width - 52, height - 52);

  // Header panel
  ctx.fillStyle = '#151329';
  ctx.fillRect(36, 36, width - 72, 128);
  ctx.fillStyle = '#f8b83a';
  ctx.fillRect(36, 36, 6, 128);

  ctx.fillStyle = '#22eeff';
  ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('OMEN  //  CONSTRUCTED DECKLIST', 62, 68);

  const cleanTitle = (String(deck.name || 'Untitled Omen Deck').trim() || 'Untitled Omen Deck').slice(0, 44);
  ctx.fillStyle = '#fbf6ec';
  ctx.font = '800 42px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(cleanTitle.toUpperCase(), 62, 114);

  const legal = mainCount >= CONSTRUCTED_MIN_MAIN && sbCount <= MAX_SIDEBOARD_CARDS;
  ctx.fillStyle = legal ? '#3cd97c' : '#f8b83a';
  ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(
    `${legal ? 'CONSTRUCTED LEGAL' : 'WORK IN PROGRESS'}  ·  ${mainCount} MAIN  ·  ${sbCount}/${MAX_SIDEBOARD_CARDS} SIDEBOARD`,
    62,
    144
  );

  // Mini Essence Curve on right side of header
  const buckets = [0, 0, 0, 0, 0, 0, 0];
  for (const e of mainEntries) {
    if (e.card.essenceCost != null) {
      buckets[Math.min(6, Math.max(0, Number(e.card.essenceCost)))] += e.qty;
    }
  }
  const peak = Math.max(1, ...buckets);
  const curveX = width - 300;
  const curveBaseY = 136;
  const barW = 24;
  const barGap = 10;
  ctx.fillStyle = '#a6a3bd';
  ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('ESSENCE CURVE', curveX, 58);
  ['0', '1', '2', '3', '4', '5', '6+'].forEach((lbl, idx) => {
    const bx = curveX + idx * (barW + barGap);
    const bh = Math.round((buckets[idx] / peak) * 56);
    ctx.fillStyle = '#1e1b38';
    ctx.fillRect(bx, curveBaseY - 58, barW, 58);
    if (bh > 0) {
      ctx.fillStyle = '#f8b83a';
      ctx.fillRect(bx, curveBaseY - bh, barW, bh);
    }
    ctx.fillStyle = '#eae4d9';
    ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(lbl, bx + (lbl.length > 1 ? 4 : 8), curveBaseY + 14);
  });

  // Helper to draw two-column card rows
  const drawSection = (heading, entries, startY) => {
    ctx.fillStyle = '#f8b83a';
    ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(heading, 44, startY);
    ctx.fillStyle = '#2a2748';
    ctx.fillRect(44, startY + 8, width - 88, 1);

    const colW = (width - 112) / 2;
    const rowsPerCol = Math.ceil(entries.length / 2);
    entries.forEach((entry, i) => {
      const col = i < rowsPerCol ? 0 : 1;
      const row = col === 0 ? i : i - rowsPerCol;
      const x = 44 + col * (colW + 24);
      const y = startY + 20 + row * rowH;
      const f = factionFor(entry.card);

      ctx.fillStyle = '#151329';
      ctx.fillRect(x, y, colW, rowH - 6);
      ctx.fillStyle = f.colour;
      ctx.fillRect(x, y, 4, rowH - 6);

      // Cost pill
      ctx.fillStyle = '#1e1b38';
      ctx.fillRect(x + 12, y + 4, 24, 20);
      ctx.fillStyle = '#fbf6ec';
      ctx.font = '700 13px ui-monospace, Menlo, Consolas, monospace';
      const costStr = entry.card.essenceCost == null ? 'T' : String(entry.card.essenceCost);
      ctx.fillText(costStr, x + (costStr.length > 1 ? 16 : 20), y + 19);

      // Card name
      ctx.fillStyle = '#eae4d9';
      ctx.font = '600 15px "Barlow", system-ui, sans-serif';
      const maxName = entry.card.name.length > 34 ? `${entry.card.name.slice(0, 32)}…` : entry.card.name;
      ctx.fillText(maxName, x + 46, y + 19);

      // Quantity
      ctx.fillStyle = '#22eeff';
      ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(`×${entry.qty}`, x + colW - 34, y + 19);
    });
    return startY + 24 + rowsPerCol * rowH;
  };

  let nextY = drawSection(`MAIN DECK (${mainCount})`, mainEntries, headerH + 22);
  if (sbEntries.length) {
    drawSection(`SIDEBOARD (${sbCount} / ${MAX_SIDEBOARD_CARDS})`, sbEntries, nextY + 18);
  }

  // Footer branding
  ctx.fillStyle = '#2a2748';
  ctx.fillRect(44, height - 56, width - 88, 1);
  ctx.fillStyle = '#a6a3bd';
  ctx.font = '600 12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('OMEN — MADE TO BE PLAYED. NOT PURCHASED.  ·  pseudohuman92.github.io/omen-card-game', 44, height - 34);

  const dataUrl = canvas.toDataURL('image/png');
  const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'omen-deck';
  const filename = `${slug}-omen-deck.png`;

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.__omenLastDeckPng = dataUrl;
  return { ok: true, dataUrl, width, height, filename };
}

function updateCardGridDeckBadges() {
  if (!$('#card-grid')) return;
  $('#card-grid')
    .querySelectorAll('.catalog-card[data-card-id]')
    .forEach(el => {
      const id = el.dataset.cardId;
      const m = deckState.main[id] || 0;
      const s = deckState.sideboard[id] || 0;
      const badge = el.querySelector('.deck-count-pill');
      if (badge) {
        if (m || s) {
          badge.hidden = false;
          badge.textContent = [m ? `M×${m}` : '', s ? `SB×${s}` : ''].filter(Boolean).join(' · ');
        } else {
          badge.hidden = true;
          badge.textContent = '';
        }
      }
    });
}

function renderDeckbuilder() {
  const drawer = $('#deckbuilder-drawer');
  const toggleBtn = $('#toggle-deckbuilder');
  const mainCount = totalZoneCount(deckState.main);
  const sbCount = totalZoneCount(deckState.sideboard);

  if (toggleBtn) {
    toggleBtn.textContent = `Deckbuilder (${mainCount}/${CONSTRUCTED_MIN_MAIN} · SB ${sbCount}/${MAX_SIDEBOARD_CARDS})`;
  }
  if (!drawer) return;

  const nameInput = $('#deck-name');
  if (nameInput && nameInput.value !== deckState.name) nameInput.value = deckState.name;

  const mainTab = $('#deck-tab-main');
  const sbTab = $('#deck-tab-sideboard');
  if (mainTab) {
    mainTab.textContent = `Main (${mainCount})`;
    mainTab.setAttribute('aria-selected', String(deckState.activeZone === 'main'));
  }
  if (sbTab) {
    sbTab.textContent = `Sideboard (${sbCount}/${MAX_SIDEBOARD_CARDS})`;
    sbTab.setAttribute('aria-selected', String(deckState.activeZone === 'sideboard'));
  }

  const legalBadge = $('#deck-legality');
  if (legalBadge) {
    const okMain = mainCount >= CONSTRUCTED_MIN_MAIN;
    const okSb = sbCount <= MAX_SIDEBOARD_CARDS;
    if (okMain && okSb) {
      legalBadge.textContent = `CONSTRUCTED LEGAL · ${mainCount} MAIN / ${sbCount} SIDEBOARD`;
      legalBadge.className = 'deck-legality is-legal';
    } else {
      const need = Math.max(0, CONSTRUCTED_MIN_MAIN - mainCount);
      legalBadge.textContent = `NEED ${need} MORE MAIN CARD${need === 1 ? '' : 'S'} (${mainCount}/${CONSTRUCTED_MIN_MAIN} MIN · SB ${sbCount}/${MAX_SIDEBOARD_CARDS})`;
      legalBadge.className = 'deck-legality';
    }
  }

  // Essence curve (Main deck)
  const curveEl = $('#deck-curve');
  if (curveEl) {
    const buckets = [0, 0, 0, 0, 0, 0, 0];
    let tomeCount = 0;
    for (const [id, qty] of Object.entries(deckState.main)) {
      const card = state.byId.get(id);
      if (!card) continue;
      if (card.essenceCost == null) {
        tomeCount += qty;
      } else {
        const idx = Math.min(6, Math.max(0, Number(card.essenceCost)));
        buckets[idx] += qty;
      }
    }
    const peak = Math.max(1, ...buckets);
    const labels = ['0', '1', '2', '3', '4', '5', '6+'];
    curveEl.innerHTML = `<div class="curve-bars">${buckets
      .map(
        (count, i) => `<div class="curve-col">
          <span class="curve-num">${count || ''}</span>
          <div class="curve-track"><span class="curve-fill" style="height:${Math.round((count / peak) * 100)}%"></span></div>
          <span class="curve-label">${labels[i]}</span>
        </div>`
      )
      .join('')}</div>${tomeCount ? `<div class="curve-meta">Study Tomes in Main Deck: <b>${tomeCount}</b></div>` : ''}`;
  }

  // Active zone entries
  const listEl = $('#deck-list');
  if (listEl) {
    const activeMap = deckState.activeZone === 'sideboard' ? deckState.sideboard : deckState.main;
    const entries = Object.entries(activeMap)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty, card: state.byId.get(id) }))
      .filter(e => e.card)
      .sort((a, b) => (a.card.essenceCost ?? -1) - (b.card.essenceCost ?? -1) || a.card.name.localeCompare(b.card.name));

    if (!entries.length) {
      listEl.innerHTML = `<div class="deck-empty">No cards in ${deckState.activeZone === 'sideboard' ? 'Sideboard' : 'Main Deck'} yet. Click <b>+ Main</b> or <b>+ SB</b> on any deck card in the gallery.</div>`;
    } else {
      listEl.innerHTML = entries
        .map(({ id, qty, card }) => {
          const f = factionFor(card);
          const cost = card.essenceCost == null ? 'T' : card.essenceCost;
          return `<div class="deck-row" style="--accent:${f.colour}">
            <span class="deck-row-cost">${esc(cost)}</span>
            <button type="button" class="deck-row-name" data-open-deck-card="${esc(id)}">${esc(card.name)}</button>
            <div class="deck-row-qty">
              <button type="button" data-deck-dec="${esc(id)}" aria-label="Remove one ${esc(card.name)}">−</button>
              <span>${qty}</span>
              <button type="button" data-deck-inc="${esc(id)}" aria-label="Add one ${esc(card.name)}">+</button>
            </div>
          </div>`;
        })
        .join('');
    }
  }

  // Keep export textarea synced when not actively focused for typing import
  const codeBox = $('#deck-code-box');
  if (codeBox && document.activeElement !== codeBox) {
    codeBox.value = formatDeckExport();
  }
}

function toggleDeckbuilderDrawer(forceOpen) {
  const drawer = $('#deckbuilder-drawer');
  const toggleBtn = $('#toggle-deckbuilder');
  if (!drawer) return;
  const open = typeof forceOpen === 'boolean' ? forceOpen : !drawer.classList.contains('is-open');
  drawer.classList.toggle('is-open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open));
  if (open) renderDeckbuilder();
}
