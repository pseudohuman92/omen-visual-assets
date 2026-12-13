/* OMEN — Interactive Faction Showcase, 272-Card Gallery, Web Deckbuilder, Modal, Releases & Lore Cross-Links */

const CARD_DATA_URL = 'assets/omen_cards.json';
const RELEASES_URL = 'releases.json';
const NEUTRAL_CARD_BACK = 'assets/client/card-backs/omen_default_card_back.png';
const DECK_STORAGE_KEY = 'omen_web_deck_v1';
const CONSTRUCTED_MIN_MAIN = 45;
const MAX_SIDEBOARD_CARDS = 15;
const MAX_COPIES_PER_CARD = 3;

const NUMBERED_KEYWORDS = new Set(['Insight', 'Forecast', 'Debt', 'Rouse', 'Conclave', 'Shrapnel']);
const TEXT_KEYWORDS = ['Displace', 'Lien', 'Seal'];

const FACTIONS = {
  BLUE: {
    id: 'parallax',
    code: 'BLUE',
    name: 'Parallax',
    full: 'The Parallax Institute',
    colour: '#3adcf2',
    verb: 'Observes',
    motto: 'Record what cannot agree.',
    palette: '6500K clinical electric cyan · reticle glass & steel',
    mechanics: 'Insight · Forecast · Displace · Card Draw · Knowledge Scaling',
    description:
      'Clandestine observatories, teaching hospitals, and neural-optics archives measuring real anomalies that refuse ordinary physics. Parallax promises clarity and mastery of the unknown — at the cost of turning human lives into experimental subjects.',
    signatures: ['base.ParallaxEntity', 'base.AbsoluteUnderstanding', 'base.ExperimentalBreakthrough']
  },
  GREEN: {
    id: 'strain',
    code: 'GREEN',
    name: 'Primordial Strain',
    full: 'The Primordial Strain',
    colour: '#3cd97c',
    verb: 'Adapts',
    motto: 'No body is owed to anyone.',
    palette: 'Verdigris emerald moss · wet concrete & sutures',
    mechanics: 'Adapt · Harvest · Transform · Regenerate · Killer · Trample',
    description:
      'Flooded factories, canal-margin Nests, and mutual-aid clinics where chimeric biology and visceral mutation shelter people whose bodies have become evidence against them. Survival rewrites the flesh — and threatens to erase familiar human boundaries.',
    signatures: ['base.AlphaPredator', 'base.FleshboundColossus', 'base.Bonebreaker']
  },
  PURPLE: {
    id: 'covenant',
    code: 'PURPLE',
    name: 'Hollow Covenant',
    full: 'The Hollow Covenant',
    colour: '#bc72ff',
    verb: 'Bargains',
    motto: 'A promise survives its speaker.',
    palette: 'Candlelit obsidian · royal amethyst smoke & crimson wax',
    mechanics: 'Deadly · Drain · Debt · Lien · Forecast · Death Triggers',
    description:
      'Subterranean record vaults, disused mortuaries, and candlelit chapels where necromancy and binding ledgers answer to Three Threshold Patrons: blindfolded Fallen Seraphs, Infernal Debt-Brokers, and Abyssal Old Gods. Every contract collects its due.',
    signatures: ['base.ThresholdAssassin', 'base.InfernalContract', 'base.DeathlessSpawn']
  },
  RED: {
    id: 'ash',
    code: 'RED',
    name: 'Ash Front',
    full: 'The Ash Front',
    colour: '#ff5a47',
    verb: 'Destroys',
    motto: 'Nothing built above us without us.',
    palette: 'Backlit combustion · blazing ember & scorched iron',
    mechanics: 'Blitz · Shrapnel · Impulse Play · Direct Damage · Debt',
    description:
      'Barricaded manufacturing quarters, cooperative machine shops, and kitbashed strike cells refusing imposed helplessness. Ash fights with scavenged armour, volatile alchemical-industrial munitions, and urgent collective defiance.',
    signatures: ['base.ShockRaiders', 'base.TroopCarrier', 'base.BreachCell']
  },
  YELLOW: {
    id: 'pale-court',
    code: 'YELLOW',
    name: 'Pale Court',
    full: 'The Pale Court',
    colour: '#f8b83a',
    verb: 'Controls',
    motto: 'Continuity is care.',
    palette: 'Sunset-gold eclipse · weathered limestone & burnished brass',
    mechanics: 'Ward · Rouse · Conclave · Seal · Retaliate · Transform',
    description:
      'A sunset-gold sanctuary compact uniting five Dark Low Fantasy lineages — Twilight Fae, Dusk-Vampires, Moonlit Gargoyles, Lycan Pack-Wardens, and Bog-Dryads — alongside contracted municipal ward-grids and private containment enclaves.',
    signatures: ['base.AegisCommander', 'base.DirectorateApexRig', 'base.ReconDrone']
  }
};

const LORE_CHARACTERS = [
  { slug: 'mara-vey', name: 'Mara Vey', faction: 'BLUE', factionName: 'Parallax Institute' },
  { slug: 'ilya-sorn', name: 'Ilya Sorn', faction: 'BLUE', factionName: 'Parallax Institute' },
  { slug: 'nadi-rahal', name: 'Nadi Rahal', faction: 'BLUE', factionName: 'Parallax Institute' },
  { slug: 'edda-vale', name: 'Edda Vale', faction: 'GREEN', factionName: 'Primordial Strain' },
  { slug: 'sable-korr', name: 'Sable Korr', faction: 'GREEN', factionName: 'Primordial Strain' },
  { slug: 'tomas-reed', name: 'Tomas Reed', faction: 'GREEN', factionName: 'Primordial Strain' },
  { slug: 'selene-voss', name: 'Selene Voss', faction: 'PURPLE', factionName: 'Hollow Covenant' },
  { slug: 'corin-hale', name: 'Corin Hale', faction: 'PURPLE', factionName: 'Hollow Covenant' },
  { slug: 'nera-quill', name: 'Nera Quill', faction: 'PURPLE', factionName: 'Hollow Covenant' },
  { slug: 'rhea-calder', name: 'Rhea Calder', faction: 'RED', factionName: 'Ash Front' },
  { slug: 'jax-orin', name: 'Jax Orin', faction: 'RED', factionName: 'Ash Front' },
  { slug: 'mina-sol', name: 'Mina Sol', faction: 'RED', factionName: 'Ash Front' },
  { slug: 'elian-rusk', name: 'Elian Rusk', faction: 'YELLOW', factionName: 'The Pale Court' },
  { slug: 'hana-saye', name: 'Hana Saye', faction: 'YELLOW', factionName: 'The Pale Court' },
  { slug: 'oren-vale', name: 'Oren Vale', faction: 'YELLOW', factionName: 'The Pale Court' }
];

const BORDERLANDS = [
  { key: 'BLUE+GREEN', colors: ['BLUE', 'GREEN'], label: 'Xenobiology', c1: '#3adcf2', c2: '#3cd97c' },
  { key: 'BLUE+PURPLE', colors: ['BLUE', 'PURPLE'], label: 'Forbidden Archives', c1: '#3adcf2', c2: '#bc72ff' },
  { key: 'BLUE+RED', colors: ['BLUE', 'RED'], label: 'Overclocked Sabotage', c1: '#3adcf2', c2: '#ff5a47' },
  { key: 'BLUE+YELLOW', colors: ['BLUE', 'YELLOW'], label: 'Harmonic Protocol', c1: '#3adcf2', c2: '#f8b83a' },
  { key: 'GREEN+PURPLE', colors: ['GREEN', 'PURPLE'], label: 'Ossuary Nests', c1: '#3cd97c', c2: '#bc72ff' },
  { key: 'GREEN+RED', colors: ['GREEN', 'RED'], label: 'Feral Insurgency', c1: '#3cd97c', c2: '#ff5a47' },
  { key: 'GREEN+YELLOW', colors: ['GREEN', 'YELLOW'], label: 'Living Sanctuary', c1: '#3cd97c', c2: '#f8b83a' },
  { key: 'PURPLE+RED', colors: ['PURPLE', 'RED'], label: 'Blood Debt & Fury', c1: '#bc72ff', c2: '#ff5a47' },
  { key: 'PURPLE+YELLOW', colors: ['PURPLE', 'YELLOW'], label: 'Vigil of the Fallen', c1: '#bc72ff', c2: '#f8b83a' },
  { key: 'RED+YELLOW', colors: ['RED', 'YELLOW'], label: 'Torch & Fang', c1: '#ff5a47', c2: '#f8b83a' }
];

const NEUTRAL = { name: 'Factionless', colour: '#b5b2c2', rim: '#b5b2c2' };
const state = { all: [], byId: new Map(), filtered: [], page: 0, pageSize: 24 };
const deckState = { name: 'Untitled Omen Deck', main: {}, sideboard: {}, activeZone: 'main' };
let artManifest = {};
let cardTrail = [];
let previousFocus = null;

const $ = (selector, root = document) => root.querySelector(selector);
const esc = value =>
  String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function escapeRegex(value) {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalise(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function cardWardValue(stats) {
  if (!stats) return null;
  if (stats.ward != null) return stats.ward;
  return stats['shi' + 'eld'] ?? 0;
}

function cardSetCode(card) {
  return (card.set || (card.id || '').split('.')[0] || 'base').toLowerCase();
}

function cardSetLabel(card) {
  if (card.generatedOnly) return 'GENERATED ONLY';
  return cardSetCode(card) === 'set2' ? 'SET 2' : 'BASE SET';
}

function normalizeKeywordName(key) {
  return key === 'FirstStrike' ? 'First Strike' : key;
}

function extractedTextKeywords(card) {
  const text = card.text || '';
  if (!text) return [];
  const printed = new Set(Object.keys(card.keywords || {}).map(k => normalizeKeywordName(k).toLowerCase()));
  return TEXT_KEYWORDS.filter(kw => !printed.has(kw.toLowerCase()) && new RegExp(`\\b${kw}\\b`, 'i').test(text));
}

function cardKeywordNames(card) {
  const printed = Object.keys(card.keywords || {}).map(normalizeKeywordName);
  return [...new Set([...printed, ...extractedTextKeywords(card)])];
}

function formatKeywords(card) {
  const printed = Object.entries(card.keywords || {}).map(([key, val]) => {
    const label = normalizeKeywordName(key);
    return `${label}${val > 1 || NUMBERED_KEYWORDS.has(key) ? ` ${val}` : ''}`;
  });
  return [...printed, ...extractedTextKeywords(card)];
}

function matchingLoreCharacters(card) {
  const flavor = card.flavorText || '';
  if (!flavor) return [];
  return LORE_CHARACTERS.filter(ch => new RegExp(`\\b${escapeRegex(ch.name)}\\b`, 'i').test(flavor));
}

function factionFor(card) {
  const req = Object.keys(card.knowledgeRequirements || {});
  if (!req.length) return NEUTRAL;
  if (req.length > 1) {
    const c1 = FACTIONS[req[0]]?.colour || NEUTRAL.colour;
    const c2 = FACTIONS[req[1]]?.colour || NEUTRAL.colour;
    return {
      name: req.map(code => FACTIONS[code]?.name || code).join(' / '),
      colour: c1,
      rim: `linear-gradient(90deg, ${c1} 50%, ${c2} 50%)`
    };
  }
  const f = FACTIONS[req[0]] || NEUTRAL;
  return { name: f.name, colour: f.colour, rim: f.colour };
}

function factionCode(card) {
  const req = Object.keys(card.knowledgeRequirements || {});
  return req.length === 1 ? req[0] : req.length ? req.join('+') : 'neutral';
}

function cardSearchText(card) {
  return [
    card.name,
    ...(card.supertypes || []),
    ...(card.types || []),
    ...(card.subtypes || []),
    card.text,
    card.flavorText,
    formatKeywords(card).join(' '),
    Object.keys(card.keywords || {}).join(' '),
    Object.keys(card.knowledgeRequirements || {}).join(' '),
    cardSetLabel(card)
  ].join(' ');
}

function cardArtUrls(card, large = false) {
  const set = card.id.split('.')[0];
  const pngPath = `assets/card-images/${encodeURIComponent(set)}/${encodeURIComponent(card.name)}.png`;
  const webpPath = artManifest[card.id]?.[large ? 'detail' : 'thumb'] || artManifest[card.id]?.detail;
  return {
    primary: webpPath || pngPath,
    secondary: webpPath ? artManifest[card.id]?.detail || NEUTRAL_CARD_BACK : NEUTRAL_CARD_BACK,
    fallback: NEUTRAL_CARD_BACK
  };
}

function cardArt(card, large = false) {
  const urls = cardArtUrls(card, large);
  return `<figure class="card-art ${large ? 'card-art-large' : ''}">
    <img loading="${large ? 'eager' : 'lazy'}" src="${esc(urls.primary)}" data-secondary="${esc(urls.secondary)}" data-fallback="${esc(urls.fallback)}" alt="${esc(card.name)} card illustration">
    <figcaption>ARTWORK UNAVAILABLE</figcaption>
  </figure>`;
}

document.addEventListener(
  'error',
  event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.secondary) {
      const next = img.dataset.secondary;
      delete img.dataset.secondary;
      if (img.getAttribute('src') !== next) {
        img.src = next;
        return;
      }
    }
    if (img.dataset.fallback) {
      const next = img.dataset.fallback;
      delete img.dataset.fallback;
      if (img.getAttribute('src') !== next) {
        img.src = next;
        return;
      }
    }
    if (img.closest('.card-art')) {
      img.hidden = true;
      img.parentElement.classList.add('art-missing');
    }
  },
  true
);

function rulesMarkup(value) {
  const icons = {
    B: 'Factions/Blue',
    G: 'Factions/Green',
    P: 'Factions/Purple',
    R: 'Factions/Red',
    Y: 'Factions/Yellow',
    A: 'Combat/Attack',
    H: 'Combat/Health',
    S: 'Keywords/ward'
  };
  const names = {
    B: 'Blue Knowledge',
    G: 'Green Knowledge',
    P: 'Purple Knowledge',
    R: 'Red Knowledge',
    Y: 'Yellow Knowledge',
    A: 'Attack',
    H: 'Health',
    S: 'Ward'
  };
  return esc(value).replace(/\{([BGPRYAHS]|[0-9]+)\}/g, (match, key) => {
    const path = icons[key] || (+key <= 10 ? `EssenceCost/${key}` : null);
    return path
      ? `<img class="rule-icon" src="assets/client/card-components/Icons/${path}.png" alt="${names[key] || `${key} Essence`}">`
      : match;
  });
}

function matchesMinFilter(statValue, filterValue) {
  if (filterValue === 'all') return true;
  if (statValue == null) return false;
  if (filterValue.endsWith('+')) return statValue >= Number(filterValue.slice(0, -1));
  return statValue === Number(filterValue);
}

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
      card = byLowerId.get(lower) || byLowerId.get(lower.replace(/^base\./, 'set2.')) || null;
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
  return id;
}

function expandCardId(token) {
  if (token.startsWith('b:')) return `base.${token.slice(2)}`;
  if (token.startsWith('s:')) return `set2.${token.slice(2)}`;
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

/* ==========================================================================
   CARD GALLERY RENDERING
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
    : setCode === 'set2'
      ? '<span class="set-badge set-badge-2">SET 2</span>'
      : '';
  const m = deckState.main[card.id] || 0;
  const s = deckState.sideboard[card.id] || 0;
  const deckLabel = [m ? `M×${m}` : '', s ? `SB×${s}` : ''].filter(Boolean).join(' · ');
  const deckControls = !card.generatedOnly
    ? `<div class="card-deck-actions">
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
   CARD DETAIL MODAL (Set 2 Badges, flavorText, Lore Cross-Links, ID History)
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
      ? `<div class="modal-deck-actions">
          <button type="button" class="button button-primary" data-modal-add-main="${esc(card.id)}">+ Add to Main Deck</button>
          <button type="button" class="button button-quiet" data-modal-add-sb="${esc(card.id)}">+ Add to Sideboard</button>
        </div>`
      : '';

  const permHref = `cards.html?card=${encodeURIComponent(card.id)}`;

  $('#modal-body').innerHTML = `<div class="modal-grid">
    <div>${cardArt(card, true)}</div>
    <div>
      <div class="modal-kicker" style="--accent:${f.colour}">${esc(f.name)} / ${esc(setLabel)}</div>
      <h2 class="modal-title" id="modal-title">${esc(card.name)}</h2>
      <div class="modal-sub">${esc([...(card.supertypes || []), ...(card.types || []), ...(card.subtypes || [])].join(' / '))}</div>
      <div class="modal-rule"></div>
      <div class="modal-facts">
        <div><b>${card.essenceCost == null ? '—' : esc(card.essenceCost)}</b><span>ESSENCE COST</span></div>
        <div><b>${req.length ? esc(req.join(' / ')) : '—'}</b><span>KNOWLEDGE</span></div>
        <div><b>${card.generatedOnly ? 'Generated' : cardSetCode(card) === 'set2' ? 'Set 2 Deck' : 'Set 1 Deck'}</b><span>AVAILABILITY</span></div>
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
        deckState.main = decoded.main;
        deckState.sideboard = decoded.sideboard;
        saveDeckStorage();
        sharedDeckMsg = `Loaded shared deck "${deckState.name}" (${totalZoneCount(deckState.main)} Main · ${totalZoneCount(deckState.sideboard)} Sideboard).`;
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
    if (!text.trim() || (!Object.keys(deckState.main).length && !Object.keys(deckState.sideboard).length)) {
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
    if (!Object.keys(deckState.main).length && !Object.keys(deckState.sideboard).length) {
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
    deckState.main = parsed.main;
    deckState.sideboard = parsed.sideboard;
    saveDeckStorage();
    setDeckFeedback(
      `Imported ${totalZoneCount(deckState.main)} Main + ${totalZoneCount(deckState.sideboard)} Sideboard cards.`,
      false
    );
    renderDeckbuilder();
    updateCardGridDeckBadges();
  });

  $('#deck-clear-btn')?.addEventListener('click', () => {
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
