/* ==========================================================================
   WEB DECKBUILDER (Client DeckSideboardFile.gd compatible `# FORMAT`, `# VANGUARD`, `# Sideboard`)
   ========================================================================== */

function totalZoneCount(map) {
  return Object.values(map).reduce((sum, n) => sum + Number(n || 0), 0);
}

function combinedCardCopies(cardId) {
  return Number(deckState.main[cardId] || 0) + Number(deckState.sideboard[cardId] || 0);
}

function deckCopyLimit(format = deckState.format) {
  return normalizeDeckFormat(format, deckState.vanguardId) === DECK_FORMAT_VANGUARD ? VANGUARD_MAX_COPIES : MAX_COPIES_PER_CARD;
}

function saveDeckStorage() {
  try {
    localStorage.setItem(
      DECK_STORAGE_KEY,
      JSON.stringify({
        name: deckState.name,
        format: deckState.format,
        vanguardId: deckState.vanguardId,
        main: deckState.main,
        sideboard: deckState.sideboard
      })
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
    const candidateVgd = typeof parsed.vanguardId === 'string' ? parsed.vanguardId.trim() : '';
    const vgdCard = candidateVgd ? state.byId.get(candidateVgd) : null;
    deckState.vanguardId = vgdCard && isVanguardCard(vgdCard) && !vgdCard.generatedOnly ? vgdCard.id : '';
    deckState.format = normalizeDeckFormat(parsed.format, deckState.vanguardId);
    const maxCap = deckCopyLimit(deckState.format);
    if (parsed.main && typeof parsed.main === 'object') {
      for (const [id, qty] of Object.entries(parsed.main)) {
        const card = state.byId.get(id);
        const count = Math.max(0, Math.min(maxCap, Number(qty) || 0));
        if (card && !card.generatedOnly && !isVanguardCard(card) && count > 0) deckState.main[id] = count;
      }
    }
    if (parsed.sideboard && typeof parsed.sideboard === 'object') {
      let sbTotal = 0;
      for (const [id, qty] of Object.entries(parsed.sideboard)) {
        const card = state.byId.get(id);
        const room = Math.min(maxCap - Number(deckState.main[id] || 0), MAX_SIDEBOARD_CARDS - sbTotal);
        const count = Math.max(0, Math.min(room, Number(qty) || 0));
        if (card && !card.generatedOnly && !isVanguardCard(card) && count > 0) {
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

function setDeckFormat(nextFormat) {
  const norm = normalizeDeckFormat(nextFormat);
  deckState.format = norm;
  if (norm !== DECK_FORMAT_VANGUARD && deckState.vanguardId) {
    deckState.vanguardId = '';
  }
  saveDeckStorage();
  const label = norm === DECK_FORMAT_VANGUARD ? 'Vanguard (44+1)' : norm === DECK_FORMAT_STANDARD ? 'Standard (Set 1)' : 'Expanded (Set 1–3)';
  setDeckFeedback(`Switched deck format to ${label}.`, false);
  renderDeckbuilder();
  updateCardGridDeckBadges();
}

function setDeckVanguard(cardId) {
  if (!cardId) {
    deckState.vanguardId = '';
    saveDeckStorage();
    setDeckFeedback('Cleared Vanguard Leader selection.', false);
    renderDeckbuilder();
    updateCardGridDeckBadges();
    return true;
  }
  const card = state.byId.get(cardId);
  if (!card || !isVanguardCard(card) || card.generatedOnly) {
    setDeckFeedback('Selected card is not an eligible Vanguard Leader.', true);
    return false;
  }
  deckState.format = DECK_FORMAT_VANGUARD;
  deckState.vanguardId = card.id;
  delete deckState.main[card.id];
  delete deckState.sideboard[card.id];
  saveDeckStorage();
  setDeckFeedback(`Set ${card.name} as Vanguard Leader (44+1, Singleton, Strict Color Identity).`, false);
  renderDeckbuilder();
  updateCardGridDeckBadges();
  return true;
}

function addCardToDeck(cardId, zone = deckState.activeZone) {
  const card = state.byId.get(cardId);
  if (!card) return false;
  if (card.generatedOnly) {
    setDeckFeedback(`${card.name} is generated-only and cannot be added to a deck.`, true);
    return false;
  }
  if (isVanguardCard(card)) {
    setDeckFeedback(`${card.name} is a Vanguard — click Set Vanguard instead of adding to Main Deck.`, true);
    return false;
  }
  if (deckState.format === DECK_FORMAT_STANDARD && cardSetCode(card) !== 'base') {
    setDeckFeedback(`${card.name} is from ${cardSetLabel(card)} and is not legal in Set 1 Standard.`, true);
    return false;
  }
  if (deckState.format === DECK_FORMAT_VANGUARD && deckState.vanguardId) {
    const vgdCard = state.byId.get(deckState.vanguardId);
    if (vgdCard && !matchesVanguardIdentity(card, vgdCard)) {
      setDeckFeedback(`${card.name} falls outside ${vgdCard.name}'s Color Identity.`, true);
      return false;
    }
  }
  const targetZone = zone === 'sideboard' ? 'sideboard' : 'main';
  const cap = deckCopyLimit();
  if (combinedCardCopies(cardId) >= cap) {
    setDeckFeedback(`${card.name} is already at the ${cap}-copy limit (Main + Sideboard).`, true);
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
  const normFmt = normalizeDeckFormat(deckState.format, deckState.vanguardId);
  const lines = [];
  if (cleanName) lines.push(`# ${cleanName}`);
  lines.push(`# FORMAT ${normFmt}`);
  if (normFmt === DECK_FORMAT_VANGUARD && deckState.vanguardId) {
    lines.push(`# VANGUARD ${deckState.vanguardId}`);
  }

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

function parseFormatHeader(trimmedLine) {
  const s = trimmedLine.trim();
  const lower = s.toLowerCase();
  for (const prefix of ['# format:', '# format ', '#format:', '#format ', '// format:', '// format ', 'format:']) {
    if (lower.startsWith(prefix)) {
      const val = s.slice(prefix.length).trim();
      return val ? normalizeDeckFormat(val) : '';
    }
  }
  return '';
}

function parseVanguardHeader(trimmedLine) {
  const s = trimmedLine.trim();
  const lower = s.toLowerCase();
  for (const prefix of ['# vanguard:', '# vanguard ', '#vanguard:', '#vanguard ', '# leader:', '# leader ', '#leader:', '#leader ', 'vanguard:', 'leader:']) {
    if (lower.startsWith(prefix)) {
      return s.slice(prefix.length).trim();
    }
  }
  return '';
}

function parseDeckCardLine(line) {
  const semi = line.indexOf(';');
  if (semi > 0) {
    const qtyStr = line.slice(0, semi).trim();
    const rawRest = line.slice(semi + 1).trim();
    const pipe = rawRest.indexOf('|');
    const rest = (pipe > 0 ? rawRest.slice(0, pipe) : rawRest).trim();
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

  const resolveCard = identifier => {
    const clean = String(identifier || '').trim();
    if (!clean) return null;
    if (clean.includes('.') && !clean.includes(' ')) {
      return byLowerId.get(clean.toLowerCase()) || null;
    }
    return byLowerName.get(normalise(clean)) || null;
  };

  const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
  let rawFormat = '';
  let rawVanguard = '';
  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (!t) continue;
    const fmt = parseFormatHeader(t);
    if (fmt) rawFormat = fmt;
    const vgd = parseVanguardHeader(t);
    if (vgd) rawVanguard = vgd;
  }

  const vanguardCard = rawVanguard ? resolveCard(rawVanguard) : null;
  const errors = [];
  if (rawVanguard && (!vanguardCard || !isVanguardCard(vanguardCard) || vanguardCard.generatedOnly)) {
    errors.push(`Unknown or invalid Vanguard Leader "${rawVanguard}".`);
  }
  const targetFormat = normalizeDeckFormat(rawFormat, vanguardCard ? vanguardCard.id : rawVanguard);
  const maxCap = targetFormat === DECK_FORMAT_VANGUARD ? VANGUARD_MAX_COPIES : MAX_COPIES_PER_CARD;

  const nextMain = {};
  const nextSb = {};
  const combined = {};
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
    if (parseFormatHeader(line) || parseVanguardHeader(line)) {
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

    const card = parsed.isCanonical ? byLowerId.get(parsed.identifier.toLowerCase()) || null : byLowerName.get(normalise(parsed.identifier)) || null;
    if (!card) {
      errors.push(`Line ${lineNum}: unknown card "${parsed.identifier}".`);
      return;
    }
    if (card.generatedOnly) {
      errors.push(`Line ${lineNum}: "${card.name}" is generated-only and cannot be included in a deck.`);
      return;
    }
    if (isVanguardCard(card)) {
      errors.push(`Line ${lineNum}: "${card.name}" is a Vanguard Leader and belongs in # VANGUARD.`);
      return;
    }
    if (targetFormat === DECK_FORMAT_STANDARD && cardSetCode(card) !== 'base') {
      errors.push(`Line ${lineNum}: "${card.name}" (${cardSetLabel(card)}) is not legal in Standard.`);
      return;
    }
    if (targetFormat === DECK_FORMAT_VANGUARD && vanguardCard && !matchesVanguardIdentity(card, vanguardCard)) {
      errors.push(`Line ${lineNum}: "${card.name}" violates ${vanguardCard.name}'s Color Identity.`);
      return;
    }

    const nextTotal = (combined[card.id] || 0) + parsed.qty;
    if (nextTotal > maxCap) {
      errors.push(`Line ${lineNum}: "${card.name}" exceeds ${maxCap}-copy limit (${nextTotal} across Main + Sideboard).`);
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

  if (!Object.keys(nextMain).length && !Object.keys(nextSb).length && !vanguardCard && !errors.length) {
    errors.push('Deck list is empty. Paste qty;set.CardId or qty Card Name lines.');
  }

  return {
    ok: errors.length === 0,
    name: deckName,
    format: targetFormat,
    vanguardId: vanguardCard ? vanguardCard.id : '',
    main: nextMain,
    sideboard: nextSb,
    errors
  };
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
  if (!id) return '';
  if (id.startsWith('base.')) return `b:${id.slice(5)}`;
  if (id.startsWith('set2.')) return `s:${id.slice(5)}`;
  if (id.startsWith('set3.')) return `t:${id.slice(5)}`;
  return id;
}

function expandCardId(token) {
  if (!token) return '';
  if (token.startsWith('b:')) return `base.${token.slice(2)}`;
  if (token.startsWith('s:')) return `set2.${token.slice(2)}`;
  if (token.startsWith('t:')) return `set3.${token.slice(2)}`;
  return token;
}

function encodeDeckPermalink(deck = deckState) {
  const cleanName = String(deck.name || 'Untitled Omen Deck').trim().replace(/[\r\n|]+/g, ' ').slice(0, 60);
  const normFmt = normalizeDeckFormat(deck.format, deck.vanguardId);
  const serializeZone = map =>
    Object.entries(map || {})
      .filter(([, qty]) => Number(qty) > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, qty]) => `${Number(qty)}*${compactCardId(id)}`)
      .join(',');
  if (normFmt === DECK_FORMAT_EXPANDED && !deck.vanguardId) {
    const payload = ['v1', cleanName, serializeZone(deck.main), serializeZone(deck.sideboard)].join('\n');
    return encodeBase64Url(payload);
  }
  const payload = ['v2', cleanName, normFmt, compactCardId(deck.vanguardId || ''), serializeZone(deck.main), serializeZone(deck.sideboard)].join('\n');
  return encodeBase64Url(payload);
}

function decodeDeckPermalink(token) {
  try {
    const raw = decodeBase64Url(token);
    const parts = raw.split('\n');
    const ver = parts[0];
    if ((ver !== 'v1' && ver !== 'v2') || parts.length < 3) {
      return { ok: false, error: 'Unsupported ?deck= link version.' };
    }
    const name = (parts[1] || 'Shared Omen Deck').trim().slice(0, 60) || 'Shared Omen Deck';
    let fmt = DECK_FORMAT_EXPANDED;
    let vanguardId = '';
    let mainStr = '';
    let sbStr = '';

    if (ver === 'v2') {
      vanguardId = expandCardId((parts[3] || '').trim());
      fmt = normalizeDeckFormat(parts[2] || '', vanguardId);
      mainStr = parts[4] || '';
      sbStr = parts[5] || '';
      if (vanguardId) {
        const vgdCard = state.byId.get(vanguardId);
        if (!vgdCard || !isVanguardCard(vgdCard) || vgdCard.generatedOnly) {
          return { ok: false, error: `Unknown Vanguard "${vanguardId}" in ?deck= link.` };
        }
      }
    } else {
      mainStr = parts[2] || '';
      sbStr = parts[3] || '';
    }

    const cap = fmt === DECK_FORMAT_VANGUARD ? VANGUARD_MAX_COPIES : MAX_COPIES_PER_CARD;
    const vanguardCard = vanguardId ? state.byId.get(vanguardId) : null;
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
        if (!card || card.generatedOnly || isVanguardCard(card)) return `Unknown or non-deck card "${cardId}" in ?deck= link.`;
        if (fmt === DECK_FORMAT_STANDARD && cardSetCode(card) !== 'base') {
          return `"${card.name}" (${cardSetLabel(card)}) is not legal in Standard.`;
        }
        if (fmt === DECK_FORMAT_VANGUARD && vanguardCard && !matchesVanguardIdentity(card, vanguardCard)) {
          return `"${card.name}" falls outside ${vanguardCard.name}'s Color Identity.`;
        }
        const total = (combined[card.id] || 0) + qty;
        if (total > cap) return `"${card.name}" exceeds ${cap}-copy limit.`;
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

    const mainErr = parseZone(mainStr, false);
    if (mainErr) return { ok: false, error: mainErr };
    const sbErr = parseZone(sbStr, true);
    if (sbErr) return { ok: false, error: sbErr };
    if (!Object.keys(nextMain).length && !Object.keys(nextSb).length && !vanguardId) {
      return { ok: false, error: 'Shared ?deck= link contained no cards.' };
    }
    return { ok: true, name, format: fmt, vanguardId, main: nextMain, sideboard: nextSb };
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

function evaluateDeckStatus(deck = deckState) {
  const normFmt = normalizeDeckFormat(deck.format, deck.vanguardId);
  const mainCount = totalZoneCount(deck.main);
  const sbCount = totalZoneCount(deck.sideboard);
  const cap = normFmt === DECK_FORMAT_VANGUARD ? VANGUARD_MAX_COPIES : MAX_COPIES_PER_CARD;
  const vanguardCard = deck.vanguardId ? state.byId.get(deck.vanguardId) : null;
  const warnings = [];

  for (const [id] of [...Object.entries(deck.main), ...Object.entries(deck.sideboard)]) {
    const card = state.byId.get(id);
    if (!card) continue;
    if (combinedCardCopies(id) > cap) {
      warnings.push(`${card.name} > ${cap} copies`);
    }
    if (normFmt === DECK_FORMAT_STANDARD && cardSetCode(card) !== 'base') {
      warnings.push(`${card.name} (${cardSetLabel(card)}) not Base`);
    }
    if (normFmt === DECK_FORMAT_VANGUARD && vanguardCard && !matchesVanguardIdentity(card, vanguardCard)) {
      warnings.push(`${card.name} outside Color Identity`);
    }
  }

  if (normFmt === DECK_FORMAT_VANGUARD) {
    const legal = Boolean(vanguardCard) && mainCount === VANGUARD_MAIN_EXACT && sbCount <= MAX_SIDEBOARD_CARDS && warnings.length === 0;
    return { normFmt, mainCount, sbCount, vanguardCard, warnings, legal };
  }
  const legal = mainCount >= CONSTRUCTED_MIN_MAIN && sbCount <= MAX_SIDEBOARD_CARDS && warnings.length === 0;
  return { normFmt, mainCount, sbCount, vanguardCard: null, warnings, legal };
}

function exportDecklistPng(deck = deckState) {
  const mainEntries = sortedDeckEntries(deck.main);
  const sbEntries = sortedDeckEntries(deck.sideboard);
  const status = evaluateDeckStatus(deck);
  if (!mainEntries.length && !sbEntries.length && !status.vanguardCard) {
    return { ok: false, error: 'Add cards before exporting a PNG decklist.' };
  }

  const width = 1200;
  const headerH = status.vanguardCard ? 202 : 176;
  const footerH = 66;
  const rowH = 34;
  const leftCols = Math.ceil(mainEntries.length / 2);
  const mainRows = Math.max(4, leftCols);
  const sbRows = sbEntries.length ? Math.ceil(sbEntries.length / 2) + 2 : 0;
  const height = Math.max(540, headerH + 56 + mainRows * rowH + sbRows * rowH + footerH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, error: 'Canvas 2D context unavailable.' };

  ctx.fillStyle = '#080714';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#f8b83a';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = '#272446';
  ctx.lineWidth = 1;
  ctx.strokeRect(26, 26, width - 52, height - 52);

  ctx.fillStyle = '#141228';
  ctx.fillRect(36, 36, width - 72, headerH - 48);
  ctx.fillStyle = '#f8b83a';
  ctx.fillRect(36, 36, 6, headerH - 48);

  const fmtHeader =
    status.normFmt === DECK_FORMAT_VANGUARD
      ? 'OMEN  //  VANGUARD DECKLIST (44+1)'
      : status.normFmt === DECK_FORMAT_STANDARD
        ? 'OMEN  //  SET 1 STANDARD DECKLIST'
        : 'OMEN  //  EXPANDED CONSTRUCTED DECKLIST';
  ctx.fillStyle = '#22eeff';
  ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(fmtHeader, 62, 68);

  const cleanTitle = (String(deck.name || 'Untitled Omen Deck').trim() || 'Untitled Omen Deck').slice(0, 44);
  ctx.fillStyle = '#fbf6ec';
  ctx.font = '800 42px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(cleanTitle.toUpperCase(), 62, 114);

  const statusLine = status.vanguardCard
    ? `${status.legal ? 'VANGUARD LEGAL' : 'WORK IN PROGRESS'}  ·  ${status.mainCount}/${VANGUARD_MAIN_EXACT} MAIN + 1 VANGUARD  ·  ${status.sbCount}/${MAX_SIDEBOARD_CARDS} SB`
    : `${status.legal ? `${status.normFmt} LEGAL` : 'WORK IN PROGRESS'}  ·  ${status.mainCount} MAIN  ·  ${status.sbCount}/${MAX_SIDEBOARD_CARDS} SIDEBOARD`;
  ctx.fillStyle = status.legal ? '#3cd97c' : '#f8b83a';
  ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(statusLine, 62, 144);

  if (status.vanguardCard) {
    ctx.fillStyle = '#eae4d9';
    ctx.font = '600 15px "Barlow", system-ui, sans-serif';
    ctx.fillText(`Vanguard Leader: ${status.vanguardCard.name}`, 62, 172);
  }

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
    ctx.fillStyle = '#1c1936';
    ctx.fillRect(bx, curveBaseY - 58, barW, 58);
    if (bh > 0) {
      ctx.fillStyle = '#f8b83a';
      ctx.fillRect(bx, curveBaseY - bh, barW, bh);
    }
    ctx.fillStyle = '#eae4d9';
    ctx.font = '600 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(lbl, bx + (lbl.length > 1 ? 4 : 8), curveBaseY + 14);
  });

  const drawSection = (heading, entries, startY) => {
    ctx.fillStyle = '#f8b83a';
    ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(heading, 44, startY);
    ctx.fillStyle = '#272446';
    ctx.fillRect(44, startY + 8, width - 88, 1);

    const colW = (width - 112) / 2;
    const rowsPerCol = Math.ceil(entries.length / 2);
    entries.forEach((entry, i) => {
      const col = i < rowsPerCol ? 0 : 1;
      const row = col === 0 ? i : i - rowsPerCol;
      const x = 44 + col * (colW + 24);
      const y = startY + 20 + row * rowH;
      const f = factionFor(entry.card);

      ctx.fillStyle = '#141228';
      ctx.fillRect(x, y, colW, rowH - 6);
      ctx.fillStyle = f.colour;
      ctx.fillRect(x, y, 4, rowH - 6);

      ctx.fillStyle = '#1c1936';
      ctx.fillRect(x + 12, y + 4, 24, 20);
      ctx.fillStyle = '#fbf6ec';
      ctx.font = '700 13px ui-monospace, Menlo, Consolas, monospace';
      const costStr = entry.card.essenceCost == null ? 'T' : String(entry.card.essenceCost);
      ctx.fillText(costStr, x + (costStr.length > 1 ? 16 : 20), y + 19);

      ctx.fillStyle = '#eae4d9';
      ctx.font = '600 15px "Barlow", system-ui, sans-serif';
      const maxName = entry.card.name.length > 34 ? `${entry.card.name.slice(0, 32)}…` : entry.card.name;
      ctx.fillText(maxName, x + 46, y + 19);

      ctx.fillStyle = '#22eeff';
      ctx.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(`×${entry.qty}`, x + colW - 34, y + 19);
    });
    return startY + 24 + rowsPerCol * rowH;
  };

  let nextY = drawSection(`MAIN DECK (${status.mainCount})`, mainEntries, headerH + 22);
  if (sbEntries.length) {
    drawSection(`SIDEBOARD (${status.sbCount} / ${MAX_SIDEBOARD_CARDS})`, sbEntries, nextY + 18);
  }

  ctx.fillStyle = '#272446';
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
      const vBtn = el.querySelector('[data-set-vanguard]');
      if (vBtn) {
        const active = deckState.vanguardId === id;
        vBtn.setAttribute('aria-pressed', String(active));
        vBtn.textContent = active ? '★ Vanguard Active' : '★ Set Vanguard';
      }
      const m = deckState.main[id] || 0;
      const s = deckState.sideboard[id] || 0;
      const badge = el.querySelector('.deck-count-pill');
      if (badge) {
        if (deckState.vanguardId === id) {
          badge.hidden = false;
          badge.textContent = 'LEADER';
        } else if (m || s) {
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
  const status = evaluateDeckStatus(deckState);

  if (toggleBtn) {
    if (status.normFmt === DECK_FORMAT_VANGUARD) {
      const vMark = status.vanguardCard ? '1' : '0';
      toggleBtn.textContent = `Deckbuilder (${status.mainCount}/${VANGUARD_MAIN_EXACT} + V:${vMark} · SB ${status.sbCount}/${MAX_SIDEBOARD_CARDS})`;
    } else {
      toggleBtn.textContent = `Deckbuilder (${status.mainCount}/${CONSTRUCTED_MIN_MAIN} · SB ${status.sbCount}/${MAX_SIDEBOARD_CARDS})`;
    }
  }
  if (!drawer) return;

  const nameInput = $('#deck-name');
  if (nameInput && nameInput.value !== deckState.name) nameInput.value = deckState.name;

  const formatSelect = $('#deck-format');
  if (formatSelect && formatSelect.value !== status.normFmt) formatSelect.value = status.normFmt;

  const titleEl = $('#deck-drawer-title');
  if (titleEl) {
    titleEl.textContent =
      status.normFmt === DECK_FORMAT_VANGUARD
        ? 'Vanguard Deck (44+1)'
        : status.normFmt === DECK_FORMAT_STANDARD
          ? 'Standard Deck (Set 1)'
          : 'Expanded Deck';
  }

  const vgdSlot = $('#deck-vanguard-slot');
  if (vgdSlot) {
    vgdSlot.hidden = status.normFmt !== DECK_FORMAT_VANGUARD;
    if (!vgdSlot.hidden) {
      if (status.vanguardCard) {
        const urls = cardArtUrls(status.vanguardCard, false);
        const cols = [...cardColorIdentity(status.vanguardCard)].map(c => FACTIONS[c]?.name || c).join(' / ') || 'Colorless';
        vgdSlot.innerHTML = `<div class="deck-vanguard-header"><span>VANGUARD LEADER (SINGLETON)</span><span>${esc(cols)}</span></div>
          <div class="deck-vanguard-card">
            <img src="${esc(urls.primary)}" data-secondary="${esc(urls.secondary)}" data-fallback="${esc(urls.fallback)}" alt="${esc(status.vanguardCard.name)}">
            <div>
              <strong>${esc(status.vanguardCard.name)}</strong>
              <span>Cost ${esc(status.vanguardCard.essenceCost)} · 35 Starting HP</span>
            </div>
            <button type="button" class="deck-vanguard-btn" id="deck-clear-vanguard-btn">Change</button>
          </div>`;
        vgdSlot.querySelector('#deck-clear-vanguard-btn')?.addEventListener('click', () => {
          setDeckVanguard('');
        });
      } else {
        vgdSlot.innerHTML = `<div class="deck-vanguard-header"><span>VANGUARD LEADER (REQUIRED)</span><span>0 / 1 SELECTED</span></div>
          <div class="deck-vanguard-empty">
            <span>Choose 1 of the 15 Vanguard Leaders (or any non-generated Unit) from the gallery.</span>
            <button type="button" class="deck-vanguard-btn" id="deck-pick-vanguard-btn">Filter Vanguards</button>
          </div>`;
        vgdSlot.querySelector('#deck-pick-vanguard-btn')?.addEventListener('click', () => {
          const tf = $('#type-filter');
          if (tf) tf.value = 'Vanguard';
          state.page = 0;
          renderCards();
          if (window.innerWidth <= 860) toggleDeckbuilderDrawer(false);
        });
      }
    }
  }

  const mainTab = $('#deck-tab-main');
  const sbTab = $('#deck-tab-sideboard');
  if (mainTab) {
    mainTab.textContent = status.normFmt === DECK_FORMAT_VANGUARD ? `Main (${status.mainCount}/${VANGUARD_MAIN_EXACT})` : `Main (${status.mainCount})`;
    mainTab.setAttribute('aria-selected', String(deckState.activeZone === 'main'));
  }
  if (sbTab) {
    sbTab.textContent = `Sideboard (${status.sbCount}/${MAX_SIDEBOARD_CARDS})`;
    sbTab.setAttribute('aria-selected', String(deckState.activeZone === 'sideboard'));
  }

  const legalBadge = $('#deck-legality');
  if (legalBadge) {
    if (status.warnings.length) {
      legalBadge.textContent = `CHECK RULES: ${status.warnings.slice(0, 2).join(' · ').toUpperCase()}`;
      legalBadge.className = 'deck-legality is-warning';
    } else if (status.legal) {
      legalBadge.textContent =
        status.normFmt === DECK_FORMAT_VANGUARD
          ? `VANGUARD LEGAL · ${status.mainCount}/44 MAIN + 1 VANGUARD / ${status.sbCount} SB`
          : `${status.normFmt} LEGAL · ${status.mainCount} MAIN / ${status.sbCount} SIDEBOARD`;
      legalBadge.className = 'deck-legality is-legal';
    } else if (status.normFmt === DECK_FORMAT_VANGUARD) {
      const diff = VANGUARD_MAIN_EXACT - status.mainCount;
      const vMsg = status.vanguardCard ? '1 VANGUARD' : 'NEED 1 VANGUARD';
      const mMsg =
        diff > 0
          ? `NEED ${diff} MORE MAIN (${status.mainCount}/44)`
          : diff < 0
            ? `REMOVE ${Math.abs(diff)} MAIN (${status.mainCount}/44 EXACT)`
            : '44/44 MAIN';
      legalBadge.textContent = `${mMsg} · ${vMsg} · SB ${status.sbCount}/${MAX_SIDEBOARD_CARDS}`;
      legalBadge.className = 'deck-legality';
    } else {
      const need = Math.max(0, CONSTRUCTED_MIN_MAIN - status.mainCount);
      legalBadge.textContent = `NEED ${need} MORE MAIN CARD${need === 1 ? '' : 'S'} (${status.mainCount}/${CONSTRUCTED_MIN_MAIN} MIN · SB ${status.sbCount}/${MAX_SIDEBOARD_CARDS})`;
      legalBadge.className = 'deck-legality';
    }
  }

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
