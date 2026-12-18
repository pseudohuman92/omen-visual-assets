#!/usr/bin/env python3
"""Validate assembled OMEN website links, data-fallback paths, JS asset constants, WebP art, emotes, SEO/OG tags, CSS fallbacks, landmarks, Pale Court Decrees & Oaths canon, Vanguard support, and 548-card omen_cards.json parity."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
import json
import re
import sys

FORBIDDEN_PATTERNS = [
    (re.compile(r'visitor-godot-client', re.I), 'obsolete visitor-godot-client reference'),
    (re.compile(r'Visitor(%20|\s|-|_)[^"\')\s]*Card(%20|\s|_)Back', re.I), 'legacy Visitor card-back placeholder'),
    (re.compile(r'drive\.google\.com|drive\.usercontent\.google\.com|1WSF5v_nwU24isfVdMM6Vt4LBmwcoqtDA', re.I), 'retired Google Drive reference'),
    (re.compile(r'Adapt and Harvest require', re.I), 'stale Adapt/Harvest implementation disclaimer'),
    (re.compile(r'Research and Graft', re.I), 'retired Research/Graft disclaimer'),
    (re.compile(r'Research is retired', re.I), 'stale Research retirement note'),
    (re.compile(r'runtime migration is pending|pending runtime migration', re.I), 'stale runtime migration disclaimer'),
    (re.compile(r'implementation has not been independently verified', re.I), 'stale implementation verification disclaimer'),
    (re.compile(r'\bAegis\s+Directorate\b', re.I), 'retired Aegis Directorate faction name'),
    (re.compile(r'\bAegis\b(?!Commander|Marshal|SectorDirector)', re.I), 'retired Aegis faction reference'),
    (re.compile(r'\bLockdown\b(?!\")', re.I), 'retired Lockdown keyword (use Seal)'),
    (re.compile(r'\bMobilize\b', re.I), 'retired Mobilize keyword (retired — use Edict/Oath)'),
    (re.compile(r'\bCommand\s+\d+\b|\bCommand\s+N\b', re.I), 'retired Command N keyword (retired — use Edict/Oath)'),
    (re.compile(r'\bRouse\s+\d+\b|\bRouse\s+N\b|\bRouse\b', re.I), 'retired Rouse keyword (use Edict/Oath)'),
    (re.compile(r'\bConclave\s+\d+\b|\bConclave\s+N\b|\bContainment\s+Conclave\b|\bConclave\b', re.I), 'retired Conclave keyword (use Edict/Oath)'),
    (re.compile(r'\bRetaliate\b', re.I), 'retired Retaliate keyword (use Edict/Oath)'),
    (re.compile(r'\bSuppress(?:es|ed|ing)?\b|suppression\s+counter', re.I), 'retired Suppress keyword (use Seal)'),
    (re.compile(r'Card(%20|\s)Back\.png', re.I), 'broken legacy Card Back.png fallback'),
    (re.compile(r'(Aegis(%20|\s)Commander|Guardian(%20|\s)Drone|Recon(%20|\s)Drone)\.png', re.I), 'deleted pre-rename Aegis PNG path'),
    (re.compile(r'#c4a34f\b', re.I), 'retired Aegis muted-gold hex #c4a34f (use Sunset Gold #f8b83a / #e8a638)'),
    (re.compile(r'tactical-puzzle-widget|puzzle\.js|\.puzzle-', re.I), 'retired 1-turn tactical puzzle preview widget'),
    (re.compile(r'github\.com/pseudohuman92/omen-card-game/releases|OMEN-Windows\.exe|OMEN-macOS\.zip|OMEN-Linux\.x86_64|Desktop Releases', re.I), 'retired desktop binary download/release link'),
    (re.compile(r'#download\b|download-options|download-option|download-section|download-notes', re.I), 'retired #download desktop section reference'),
]

HTML_ONLY_FORBIDDEN_PATTERNS = [
    (re.compile(r'\bShields?\b', re.I), 'retired Shield stat/term (use Ward)'),
    (re.compile(r'\bshield-filter\b|\bshield-desc\b|\bdata-shield\b', re.I), 'retired shield DOM/filter identifier (use ward)'),
    (re.compile(r'\bCommand\s+formations\b|\bCommand\s+bonuses\b|\bCommand\s+readiness\b|\bContainment\s+Command\b', re.I), 'retired Command faction terminology (use Edict/Oath)'),
]

CSS_URL_RE = re.compile(r'url\(\s*["\']?([^"\')]+)["\']?\s*\)')
JS_ASSET_LITERAL_RE = re.compile(r'["\'](assets/[A-Za-z0-9_./%-]+\.(?:png|jpe?g|webp|svg|json))["\']')
JS_ICON_MAP_RE = re.compile(r"['\"]((?:Factions|Combat|Keywords|EssenceCost)/[A-Za-z0-9_-]+)['\"]")

EXPECTED_EMOTES = [
    'emote_adapt.png',
    'emote_gg.png',
    'emote_salute.png',
    'emote_shock.png',
    'emote_thinking.png',
    'emote_well_played.png',
]


class Page(HTMLParser):
    def __init__(self, path: Path):
        super().__init__()
        self.text = path.read_text(encoding='utf-8')
        self.lines = len(self.text.splitlines())
        self.ids: set[str] = set()
        self.links: list[str] = []
        self.fallback_links: list[str] = []
        self.card_refs: list[str] = []
        self.titles: list[str] = []
        self.h1s: list[str] = []
        self.meta_names: dict[str, str] = {}
        self.meta_props: dict[str, str] = {}
        self.canonical: str | None = None
        self.icon_href: str | None = None
        self.scripts: list[str] = []
        self._in_title = False
        self._in_h1 = False
        self._buf: list[str] = []
        self.feed(self.text)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        attr_map = dict(attrs)
        if 'id' in attr_map and attr_map['id']:
            self.ids.add(attr_map['id'])
        if tag in ('a', 'link') and attr_map.get('href'):
            self.links.append(attr_map['href'])
        if tag == 'link':
            rel = (attr_map.get('rel') or '').lower().split()
            if 'canonical' in rel and attr_map.get('href'):
                self.canonical = attr_map['href']
            if 'icon' in rel and attr_map.get('href'):
                self.icon_href = attr_map['href']
        if tag == 'meta':
            content = (attr_map.get('content') or '').strip()
            if attr_map.get('name'):
                self.meta_names[attr_map['name'].lower()] = content
            if attr_map.get('property'):
                self.meta_props[attr_map['property'].lower()] = content
        if tag in ('img', 'script') and attr_map.get('src'):
            self.links.append(attr_map['src'])
        if tag == 'img':
            for fb_attr in ('data-fallback', 'data-secondary'):
                if attr_map.get(fb_attr):
                    self.fallback_links.append(attr_map[fb_attr])
        if tag == 'script' and attr_map.get('src'):
            self.scripts.append(attr_map['src'])
        if attr_map.get('data-open-card'):
            self.card_refs.append(attr_map['data-open-card'])
        if tag == 'title':
            self._in_title = True
            self._buf = []
        elif tag == 'h1':
            self._in_h1 = True
            self._buf = []

    def handle_endtag(self, tag: str):
        if tag == 'title' and self._in_title:
            self.titles.append(''.join(self._buf).strip())
            self._in_title = False
        elif tag == 'h1' and self._in_h1:
            self.h1s.append(''.join(self._buf).strip())
            self._in_h1 = False

    def handle_data(self, data: str):
        if self._in_title or self._in_h1:
            self._buf.append(data)


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else '_site').resolve()
    website_src = Path(__file__).resolve().parent
    repo_root = website_src.parent
    guides_db = repo_root / 'Guides/omen_cards.json'
    if not guides_db.is_file():
        guides_db = repo_root.parent / 'Guides/omen_cards.json'
    site_db = root / 'assets/omen_cards.json'

    pages = {p.resolve(): Page(p) for p in sorted(root.glob('*.html'))}
    errors: list[str] = []

    if not pages:
        errors.append(f'No HTML pages found under {root}')

    # 0. Verify Website/build_site.py partials, templates, and JSON data are 100% synced with committed HTML.
    if (website_src / 'build_site.py').is_file():
        if str(website_src) not in sys.path:
            sys.path.insert(0, str(website_src))
        import build_site

        for drift_err in build_site.check_site(website_src):
            errors.append(f'build_site.py --check: {drift_err}')

    # 1. Dynamic omen_cards.json parity & 548-card WebP art + emote coverage.
    valid_card_ids: set[str] = set()
    if not site_db.is_file():
        errors.append(f'Missing {site_db.relative_to(root)}')
    else:
        site_cards = json.loads(site_db.read_text(encoding='utf-8')).get('cards', [])
        valid_card_ids = {c['id'] for c in site_cards}
        if guides_db.is_file():
            guides_cards = json.loads(guides_db.read_text(encoding='utf-8')).get('cards', [])
            guides_ids = {c['id'] for c in guides_cards}
            if len(site_cards) != len(guides_cards) or valid_card_ids != guides_ids:
                errors.append(
                    f'omen_cards.json drift: site has {len(site_cards)} cards, Guides/omen_cards.json has {len(guides_cards)}'
                )

        web_manifest_path = root / 'assets/artwork-web.json'
        if not web_manifest_path.is_file():
            errors.append('Missing assets/artwork-web.json (run Website/optimise-art.py)')
        else:
            web_manifest = json.loads(web_manifest_path.read_text(encoding='utf-8'))
            missing_art = sorted(valid_card_ids - set(web_manifest.keys()))
            if missing_art:
                errors.append(
                    f'artwork-web.json missing {len(missing_art)} cards (first 5: {", ".join(missing_art[:5])})'
                )
            else:
                for cid, entry in web_manifest.items():
                    for kind in ('thumb', 'detail'):
                        rel = entry.get(kind)
                        if not rel or not (root / rel).is_file():
                            errors.append(f'Missing optimised WebP {kind} for {cid}: {rel}')

    emotes_dir = root / 'assets/client/ui/emotes'
    for emote_file in EXPECTED_EMOTES:
        if not (emotes_dir / emote_file).is_file():
            errors.append(f'Missing synced emote asset assets/client/ui/emotes/{emote_file}')

    # 2. HTML links, data-fallback paths, anchors, landmarks, SEO/OG/favicon tags, nav parity, and card IDs.
    fallback_checked = 0
    for path, page in pages.items():
        if not any(page.titles):
            errors.append(f'{path.name}: missing non-empty <title>')
        if not any(page.h1s):
            errors.append(f'{path.name}: missing non-empty <h1> landmark')
        if 'lore.html' not in page.links:
            errors.append(f'{path.name}: missing lore.html navigation link')
        if 'meta.html' not in page.links:
            errors.append(f'{path.name}: missing meta.html navigation link')
        expected_cta = '#play' if path.name == 'index.html' else 'index.html#play'
        if expected_cta not in page.links:
            errors.append(f'{path.name}: missing Play Free {expected_cta} navigation link')
        if 'https://pseudohuman.itch.io/omen' not in page.links:
            errors.append(f'{path.name}: missing live WebGL itch.io link')
        if not page.meta_names.get('description'):
            errors.append(f'{path.name}: missing non-empty <meta name="description">')
        if not page.canonical or not page.canonical.startswith('https://'):
            errors.append(f'{path.name}: missing absolute <link rel="canonical">')
        if not page.icon_href:
            errors.append(f'{path.name}: missing <link rel="icon">')
        for og_key in ('og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:locale'):
            if not page.meta_props.get(og_key):
                errors.append(f'{path.name}: missing <meta property="{og_key}">')
        for tw_key in ('twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt'):
            if not page.meta_names.get(tw_key):
                errors.append(f'{path.name}: missing <meta name="{tw_key}">')
        if 'site.js' not in page.scripts:
            errors.append(f'{path.name}: missing shared site.js script')
        if re.search(r"getElementById\(\s*['\"]menu-toggle['\"]\s*\)", page.text):
            errors.append(f'{path.name}: duplicated inline #menu-toggle script (use site.js)')
        if path.name.startswith('learn-') and path.name != 'learn-games.html' and page.lines < 80:
            errors.append(f'{path.name}: crossover page appears minified ({page.lines} lines)')

        for link in page.links:
            u = urlsplit(link)
            if u.scheme or u.netloc:
                continue
            dest = (path.parent / unquote(u.path)).resolve() if u.path else path
            if dest.is_dir():
                dest = dest / 'index.html'
            if not dest.exists():
                errors.append(f'{path.name}: missing local asset/link {link}')
            elif u.fragment and dest in pages and unquote(u.fragment) not in pages[dest].ids:
                errors.append(f'{path.name}: missing anchor {link}')
            if valid_card_ids and u.query:
                for cid in parse_qs(u.query).get('card', []):
                    if cid not in valid_card_ids:
                        errors.append(f'{path.name}: unknown card ID in link ?card={cid}')

        for fb in page.fallback_links:
            fallback_checked += 1
            u = urlsplit(fb)
            if u.scheme or u.netloc:
                continue
            dest = (path.parent / unquote(u.path)).resolve()
            if not dest.is_file():
                errors.append(f'{path.name}: missing data-fallback asset {fb}')

        for cid in page.card_refs:
            if valid_card_ids and cid not in valid_card_ids:
                errors.append(f'{path.name}: unknown data-open-card={cid}')

    # 2b. Validate JS asset constants (e.g. NEUTRAL_CARD_BACK, rule-icon paths, quiz faction icons).
    js_assets_checked = 0
    for js_path in sorted(root.glob('*.js')):
        js_text = js_path.read_text(encoding='utf-8', errors='ignore')
        for rel_asset in sorted(set(JS_ASSET_LITERAL_RE.findall(js_text))):
            js_assets_checked += 1
            dest = (root / unquote(rel_asset)).resolve()
            if not dest.is_file():
                errors.append(f'{js_path.name}: missing JS asset constant {rel_asset}')
        for icon_rel in sorted(set(JS_ICON_MAP_RE.findall(js_text))):
            js_assets_checked += 1
            dest = (root / 'assets/client/card-components/Icons' / f'{icon_rel}.png').resolve()
            if not dest.is_file():
                errors.append(f'{js_path.name}: missing rule icon asset assets/client/card-components/Icons/{icon_rel}.png')
    for faction_png in ('Blue.png', 'Green.png', 'Purple.png', 'Red.png', 'Yellow.png', 'Colorless.png'):
        js_assets_checked += 1
        if not (root / 'assets/client/card-components/Icons/Factions' / faction_png).is_file():
            errors.append(f'Missing faction icon assets/client/card-components/Icons/Factions/{faction_png}')
    for cost_num in range(0, 11):
        js_assets_checked += 1
        if not (root / 'assets/client/card-components/Icons/EssenceCost' / f'{cost_num}.png').is_file():
            errors.append(f'Missing essence cost icon assets/client/card-components/Icons/EssenceCost/{cost_num}.png')

    # 3. SEO sitemap.xml, robots.txt & releases.json manifest checks.
    robots_path = root / 'robots.txt'
    sitemap_path = root / 'sitemap.xml'
    releases_path = root / 'releases.json'
    if not robots_path.is_file() or 'sitemap.xml' not in robots_path.read_text(encoding='utf-8'):
        errors.append('Missing or invalid robots.txt (must reference sitemap.xml)')
    if not sitemap_path.is_file():
        errors.append('Missing sitemap.xml')
    else:
        sm_text = sitemap_path.read_text(encoding='utf-8')
        for path in pages:
            expected_loc = 'omen-visual-assets/</loc>' if path.name == 'index.html' else f'/{path.name}</loc>'
            if expected_loc not in sm_text:
                errors.append(f'sitemap.xml missing route for {path.name}')
    if not releases_path.is_file():
        errors.append('Missing releases.json manifest')
    else:
        rel_data = json.loads(releases_path.read_text(encoding='utf-8'))
        if rel_data.get('itchUrl') != 'https://pseudohuman.itch.io/omen':
            errors.append('releases.json must preserve canonical itchUrl https://pseudohuman.itch.io/omen')
        web_play = rel_data.get('webPlay')
        if not isinstance(web_play, dict) or not web_play.get('title') or not web_play.get('cta'):
            errors.append('releases.json must define webPlay.title and webPlay.cta metadata')
        for retired_key in ('platforms', 'releasesUrl', 'releaseNotesUrl', 'checksumsUrl', 'nativeNote'):
            if retired_key in rel_data:
                errors.append(f'releases.json must not contain retired desktop download key "{retired_key}"')

    # 4. CSS url(...) integrity & color-mix() solid fallback check.
    for css_path in sorted(root.rglob('*.css')):
        css_text = css_path.read_text(encoding='utf-8')
        url_base = root if css_path.parent.name == 'styles' else css_path.parent
        for raw_url in CSS_URL_RE.findall(css_text):
            u = urlsplit(raw_url)
            if u.scheme or u.netloc or raw_url.startswith('data:'):
                continue
            target = (url_base / unquote(u.path)).resolve()
            if not target.exists():
                errors.append(f'{css_path.name}: missing CSS url({raw_url})')

        for block in css_text.split('}'):
            if 'color-mix(' in block:
                bg_decls = re.findall(r'\bbackground\s*:\s*([^;]+);', block)
                if len(bg_decls) < 2 or 'color-mix(' in bg_decls[0]:
                    errors.append(f'{css_path.name}: color-mix() rule missing preceding solid background fallback')

    # 5. Forbidden/retired terms across HTML, CSS, JS, templates/partials/JSON, styles/scripts partials, and Website/sync-art.py.
    scan_files = [
        *sorted(root.glob('*.html')),
        *sorted(root.glob('*.css')),
        *sorted(root.glob('*.js')),
        *sorted((website_src / '_partials').glob('*.html')),
        *sorted((website_src / 'templates').glob('*.html')),
        *sorted((website_src / 'data').glob('*.json')),
        *sorted((website_src / 'styles').glob('*.css')),
        *sorted((website_src / 'scripts').glob('*.js')),
    ]
    sync_script = website_src / 'sync-art.py'
    if sync_script.is_file():
        scan_files.append(sync_script)

    for file_path in scan_files:
        text = file_path.read_text(encoding='utf-8', errors='ignore')
        for pattern, label in FORBIDDEN_PATTERNS:
            if pattern.search(text):
                errors.append(f'{file_path.name}: forbidden {label}')
        if file_path.suffix in ('.html', '.css'):
            for pattern, label in HTML_ONLY_FORBIDDEN_PATTERNS:
                if pattern.search(text):
                    errors.append(f'{file_path.name}: forbidden {label}')

    if (root / 'puzzle.js').exists() or (website_src / 'puzzle.js').exists():
        errors.append('puzzle.js must be removed from Website/')

    # 6. Domain, Pale Court Decrees & Oaths, Vanguard, WebGL Play, The Parallax Institute, Deck Sharing & Meta checks.
    factions_page = root / 'factions.html'
    if factions_page.is_file():
        ftext = factions_page.read_text(encoding='utf-8')
        ash_match = re.search(r'<section[^>]*id="ash"[^>]*>.*?</section>', ftext, re.S)
        if ash_match and re.search(r'\bTrample\b', ash_match.group(0), re.I):
            errors.append('factions.html: Ash Front section mentions Trample (violates color-pie invariant)')
        pc_match = re.search(r'<section[^>]*id="pale-court"[^>]*>.*?</section>', ftext, re.S)
        if not pc_match:
            errors.append('factions.html: missing id="pale-court" section')
        else:
            if re.search(r'\bVigilance\b', pc_match.group(0), re.I):
                errors.append('factions.html: Pale Court section mentions Vigilance (violates color-pie invariant)')
            for required_kw in ('Edict', 'Oath'):
                if required_kw not in pc_match.group(0):
                    errors.append(f'factions.html: Pale Court section missing "{required_kw}"')
            for lineage in ('Twilight Fae', 'Dusk-Vampires', 'Moonlit Gargoyles', 'Lycan Pack-Wardens', 'Bog-Dryads'):
                if lineage not in pc_match.group(0):
                    errors.append(f'factions.html: Pale Court section missing lineage "{lineage}"')

    index_page = root / 'index.html'
    if index_page.is_file():
        itext = index_page.read_text(encoding='utf-8')
        if 'v0.1.0-prerelease' in itext:
            errors.append('index.html: hardcoded v0.1.0-prerelease metadata should load from releases.json')
        for required_term in (
            'Pale Court',
            'Vanguard',
            'Set 3',
            'Edict',
            'Oath',
            'Tactical Puzzles',
            'id="play"',
            'https://pseudohuman.itch.io/omen',
            '6-Pack Sealed',
            'Cosmetic Sanctuary',
            'Battle Pass',
            'Direct Challenge',
            'Soundtrack',
            'Ranked Ladder',
            'Best-of-3',
            'High-Contrast',
            'emote_salute.png',
            'meta.html',
        ):
            if required_term not in itext:
                errors.append(f'index.html: missing required spotlight "{required_term}"')

    cards_page = root / 'cards.html'
    if cards_page.is_file():
        ctext = cards_page.read_text(encoding='utf-8')
        for required_id in ('deck-format', 'deck-vanguard-slot', 'deck-share-btn', 'deck-export-png-btn'):
            if f'id="{required_id}"' not in ctext:
                errors.append(f'cards.html: missing required deckbuilder/Vanguard control #{required_id}')
        if not re.search(r'<input[^>]*value="BLUE"[^>]*>.*?The Parallax Institute</label>', ctext):
            errors.append('cards.html: BLUE faction filter pill must read "The Parallax Institute"')

    app_js = root / 'app.js'
    if app_js.is_file():
        atext = app_js.read_text(encoding='utf-8')
        if "name: 'The Parallax Institute'" not in atext:
            errors.append('app.js: FACTIONS.BLUE.name must be "The Parallax Institute"')
        if atext.count("factionName: 'The Parallax Institute'") != 3:
            errors.append('app.js: all 3 Blue LORE_CHARACTERS must use factionName "The Parallax Institute"')

    rules_page = root / 'rules.html'
    if rules_page.is_file():
        rtext = rules_page.read_text(encoding='utf-8')
        for required_term in (
            'Edict',
            'Oath',
            'Vanguard',
            '44',
            'Shrapnel N',
            'Displace N',
            'Lien N',
            'Seal',
            'Ward',
            '6-Pack Sealed',
            '120-second',
            '§13.14',
            'Impulse play',
            'Alternate victory',
        ):
            if required_term not in rtext:
                errors.append(f'rules.html: missing canonical rules coverage "{required_term}"')

    meta_page = root / 'meta.html'
    if meta_page.is_file():
        mtext = meta_page.read_text(encoding='utf-8')
        if '<style>' in mtext.lower():
            errors.append('meta.html: inline <style> should live in Website/styles/meta.css')

    lore_page = pages.get((root / 'lore.html').resolve())
    if lore_page:
        if len(lore_page.card_refs) < 15:
            errors.append(f'lore.html: expected >=15 character-to-card data-open-card links, found {len(lore_page.card_refs)}')
        for vignette_title in (
            'Telemetry Log 6500K',
            'Fen-Bell and Oathstone',
            'The Censer Audit',
            'Canal Four Triage Slate',
            'Minutes of Assembly Forty-Two',
            'The Borderland Checkpoint',
            'Eclipse Over Meridian',
        ):
            if vignette_title not in lore_page.text:
                errors.append(f'lore.html: missing vignette "{vignette_title}"')
        for required_lore in (
            'Explore The Parallax Institute gameplay',
            'Vignette 01 · The Parallax Institute',
            'The Parallax Institute (3)</button>',
        ):
            if required_lore not in lore_page.text:
                errors.append(f'lore.html: missing standardized Parallax reference "{required_lore}"')
        if lore_page.text.count('<span class="character-faction">The Parallax Institute</span>') != 3:
            errors.append('lore.html: expected 3 character cards labeled "The Parallax Institute"')

    print(
        f'Checked {len(pages)} HTML pages, {len(valid_card_ids)} cards, '
        f'{fallback_checked} data-fallback attrs, {js_assets_checked} JS asset refs; {len(errors)} problems'
    )
    for error in errors:
        print(error)
    return 1 if errors else 0


if __name__ == '__main__':
    raise SystemExit(main())
