/* OMEN — Interactive Faction Showcase, 543-Card Gallery, Web Deckbuilder (Constructed & Vanguard 44+1), Modal, Web Play & Lore Cross-Links */

const CARD_DATA_URL = 'assets/omen_cards.json';
const RELEASES_URL = 'releases.json';
const NEUTRAL_CARD_BACK = 'assets/client/card-backs/omen_default_card_back.png';
const DECK_STORAGE_KEY = 'omen_web_deck_v1';
const CONSTRUCTED_MIN_MAIN = 45;
const VANGUARD_MAIN_EXACT = 44;
const MAX_SIDEBOARD_CARDS = 15;
const MAX_COPIES_PER_CARD = 3;
const VANGUARD_MAX_COPIES = 1;

const DECK_FORMAT_EXPANDED = 'EXPANDED';
const DECK_FORMAT_STANDARD = 'STANDARD';
const DECK_FORMAT_VANGUARD = 'VANGUARD';

const NUMBERED_KEYWORDS = new Set([
  'Adapt',
  'Arc',
  'Assimilate',
  'Augur',
  'Bloodrush',
  'Bulwark',
  'Daunt',
  'Debt',
  'Forecast',
  'Formation',
  'Inquest',
  'Insight',
  'Martyrdom',
  'Regenerate',
  'Revenant',
  'Shrapnel',
  'Sunder',
  'Veil'
]);
const TEXT_KEYWORDS = ['Displace', 'Lien', 'Seal'];

const IDENTITY_SYMBOL_TO_COLOR = {
  B: 'BLUE',
  G: 'GREEN',
  P: 'PURPLE',
  R: 'RED',
  Y: 'YELLOW'
};

const FACTIONS = {
  BLUE: {
    id: 'parallax',
    code: 'BLUE',
    name: 'The Parallax Institute',
    full: 'The Parallax Institute',
    colour: '#3adcf2',
    verb: 'Observes',
    motto: 'Record what cannot agree.',
    palette: '6500K clinical electric cyan · reticle glass & steel',
    mechanics: 'Insight · Forecast · Displace · Card Draw · Knowledge Scaling',
    description:
      'Clandestine observatories, teaching hospitals, and neural-optics archives measuring real anomalies that refuse ordinary physics. The Parallax Institute promises clarity and mastery of the unknown — at the cost of turning human lives into experimental subjects.',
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
    mechanics: 'Deadly · Drain · Debt · Lien · Forecast · Cancel · Death Triggers',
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
    mechanics: 'Edict · Oath · Ward · Seal · Cancel · Forecast · Transform',
    description:
      'A sunset-gold sanctuary compact uniting five Dark Low Fantasy lineages — Twilight Fae, Dusk-Vampires, Moonlit Gargoyles, Lycan Pack-Wardens, and Bog-Dryads — imposing non-locking Edict charters, fulfilling proactive Oaths, and enforcing perimeter Wards.',
    signatures: ['base.CaelenBirchWeirArchon', 'base.SovereignOfTheOldBlood', 'base.BriarStagWarden']
  }
};

const LORE_CHARACTERS = [
  { slug: 'mara-vey', name: 'Mara Vey', faction: 'BLUE', factionName: 'The Parallax Institute' },
  { slug: 'ilya-sorn', name: 'Ilya Sorn', faction: 'BLUE', factionName: 'The Parallax Institute' },
  { slug: 'nadi-rahal', name: 'Nadi Rahal', faction: 'BLUE', factionName: 'The Parallax Institute' },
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
  { key: 'BLUE+GREEN', set: 'set2', colors: ['BLUE', 'GREEN'], label: 'Xenobiology (S2)', c1: '#3adcf2', c2: '#3cd97c' },
  { key: 'BLUE+YELLOW', set: 'set2', colors: ['BLUE', 'YELLOW'], label: 'Harmonic Protocol (S2)', c1: '#3adcf2', c2: '#f8b83a' },
  { key: 'GREEN+RED', set: 'set2', colors: ['GREEN', 'RED'], label: 'Feral Insurgency (S2)', c1: '#3cd97c', c2: '#ff5a47' },
  { key: 'PURPLE+RED', set: 'set2', colors: ['PURPLE', 'RED'], label: 'Blood Debt & Fury (S2)', c1: '#bc72ff', c2: '#ff5a47' },
  { key: 'PURPLE+YELLOW', set: 'set2', colors: ['PURPLE', 'YELLOW'], label: 'Vigil of the Fallen (S2)', c1: '#bc72ff', c2: '#f8b83a' },
  { key: 'BLUE+PURPLE', set: 'set3', colors: ['BLUE', 'PURPLE'], label: 'Forbidden Archives (S3)', c1: '#3adcf2', c2: '#bc72ff' },
  { key: 'BLUE+RED', set: 'set3', colors: ['BLUE', 'RED'], label: 'Overclocked Sabotage (S3)', c1: '#3adcf2', c2: '#ff5a47' },
  { key: 'GREEN+PURPLE', set: 'set3', colors: ['GREEN', 'PURPLE'], label: 'Ossuary Nests (S3)', c1: '#3cd97c', c2: '#bc72ff' },
  { key: 'GREEN+YELLOW', set: 'set3', colors: ['GREEN', 'YELLOW'], label: 'Living Sanctuary (S3)', c1: '#3cd97c', c2: '#f8b83a' },
  { key: 'RED+YELLOW', set: 'set3', colors: ['RED', 'YELLOW'], label: 'Torch & Fang (S3)', c1: '#ff5a47', c2: '#f8b83a' }
];

const NEUTRAL = { name: 'Factionless', colour: '#b5b2c2', rim: '#b5b2c2' };
const state = { all: [], byId: new Map(), filtered: [], page: 0, pageSize: 24 };
const deckState = {
  name: 'Untitled Omen Deck',
  format: DECK_FORMAT_EXPANDED,
  vanguardId: '',
  main: {},
  sideboard: {},
  activeZone: 'main'
};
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

function isVanguardCard(card) {
  return Boolean(card && (card.supertypes || []).includes('Vanguard'));
}

function normalizeDeckFormat(rawFmt, vanguardId = '') {
  if (String(vanguardId || '').trim()) return DECK_FORMAT_VANGUARD;
  const norm = String(rawFmt || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (norm === 'VANGUARD' || norm === 'LEADER' || norm === 'VGD') return DECK_FORMAT_VANGUARD;
  if (
    norm === 'STANDARD' ||
    norm === 'SET1_STANDARD' ||
    norm === 'SET_1_STANDARD' ||
    norm === 'SET1' ||
    norm === 'BASE' ||
    norm === 'CARD_FORMAT_SET1_STANDARD'
  ) {
    return DECK_FORMAT_STANDARD;
  }
  return DECK_FORMAT_EXPANDED;
}

function cardColorIdentity(card, visited = new Set()) {
  const out = new Set();
  if (!card || card.id === 'base.UniversalCompendium' || visited.has(card.id)) return out;
  visited.add(card.id);
  for (const k of Object.keys(card.knowledgeRequirements || {})) {
    if (FACTIONS[k]) out.add(k);
  }
  const symRe = /\{([BGPRY])\}/g;
  let m;
  while ((m = symRe.exec(card.text || '')) !== null) {
    const c = IDENTITY_SYMBOL_TO_COLOR[m[1]];
    if (c) out.add(c);
  }
  if (card.transformInto && state.byId.has(card.transformInto)) {
    for (const c of cardColorIdentity(state.byId.get(card.transformInto), visited)) {
      out.add(c);
    }
  }
  return out;
}

function matchesVanguardIdentity(card, vanguardCard) {
  if (!vanguardCard) return true;
  const vId = cardColorIdentity(vanguardCard);
  for (const c of cardColorIdentity(card)) {
    if (!vId.has(c)) return false;
  }
  return true;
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
  const code = cardSetCode(card);
  if (code === 'set3') return 'SET 3';
  if (code === 'set2') return 'SET 2';
  return 'BASE SET';
}

function normalizeKeywordName(key) {
  if (key === 'FirstStrike') return 'First Strike';
  if (key === 'DoubleStrike') return 'Double Strike';
  return key;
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
    C: 'Factions/Colorless',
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
    C: 'Colorless Knowledge',
    A: 'Attack',
    H: 'Health',
    S: 'Ward'
  };
  return esc(value).replace(/\{([BGPRYCAHS]|[0-9]+)\}/g, (match, key) => {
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
