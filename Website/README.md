# OMEN Website

Framework-free static multi-page website for **OMEN**, aligned with the monorepo's canonical 543-card database (`Guides/omen_cards.json`), visual aesthetic guidelines (`Guides/OMEN_Visual_Aesthetic_Guidelines.md`), rules reference (`Guides/OMEN_Rules_Reference.md`), and narrative canon (`Lore/`).

## Pages & Assets

- `index.html` & `puzzle.js` — Elevated Dark Low Fantasy landing page with signature 5-faction perspective card fan, metric hero ledger (`543` cards / `3` sets / `10` Vanguards), playable 1-turn **Interactive Tactical Puzzle Widget** (*Break the Dusk Perimeter*, teaching Ward + Persistent Knowledge `{B}{B}{Y}{Y}` + Fast Action sequencing), interactive 5-faction showcase (Pale Court Decrees & Oaths: `Edict` & `Oath`), full **10-Vanguard Leader** & 3-Set showcase, focused design pillars & arena cards, 6 starter emotes, WebGL itch.io vs. native Download section (`releases.json`), and World teaser.
- `cards.html` — Visual-first 5:7 Card Gallery (`543` cards across Set 1 Base, Set 2 Allied Borderlands & Set 3 Enemy Borderlands) with flavor text search & display, subtype/ATK/HP/Ward/Vanguard/10-Borderland filters, mobile collapsible `<details>` disclosure, faction-trimmed card modal with `card.id` Transform history & Lore cross-links, and an interactive **Web Deckbuilder** supporting **Expanded (45+)**, **Standard (Set 1)**, and **Vanguard (44+1 · Singleton · Strict Color Identity)** lists compatible with Godot `DeckSideboardFile.gd`, shareable compact `?deck=` URL permalinks (`v1`/`v2`), and one-click 1200px Canvas PNG decklist export.
- `factions.html` — Five faction dossiers (including The Pale Court's 5 lineages with `Edict` & `Oath` Decrees and Hollow Covenant's 3 Threshold Patrons), full clickable **10 Vanguard Leaders** showcase, Set 2's 5 Allied vs Set 3's 5 Enemy Dual-Faction Borderlands & 10 Choice Tomes, and Cosmetic Sanctuary / 7 client themes / 6 starter emotes.
- `meta.html` — Unified **Global Meta Analytics** hub (styled via `styles/meta.css`) displaying live/baseline faction standings, Play/Draw splits, 5×5 matchup matrix, top meta cards, Constructed/Vanguard/Draft & Sealed selectors, and an interactive hypergeometric draw-odds calculator.
- `lore.html` — World & Lore hub (The Unsealing, Meridian Discrepancy, Set 2 & 3 Borderlands Escalation, 10 Vanguard Leaders, 7 in-world vignettes synced with the In-Client Lore Codex, interactive faction filter tabs, and all 15 canonical character dossiers cross-linked to the cards referencing them).
- `learn.html`, `tutorial.html`, `rules.html`, `learn-games.html`, `learn-*.html` — 7-lesson interactive tutorial (Study & Ward widgets), complete rules reference (`OMEN Vanguard 44+1`, `Edict`, `Oath`, `Ward`, unified non-numeric `Seal`, `Shrapnel N`, `Displace N`, `Lien N`, `6-Pack Sealed`, Bo3 sideboarding, §13.14 Ward rulings, Impulse play, Alternate Victory, Set 2–3 keywords), and 11 formatted crossover guides generated from `data/learn_guides.json` + `templates/learn_guide.html`.
- `quiz.html` — Seven-question client-side faction affinity quiz.
- `changelog.html` & `releases.json` — Structured release manifest and v4 / Set 1–3 patch history.
- `build_site.py`, `_partials/{head,header,footer}.html`, `templates/learn_guide.html`, `data/{pages,learn_guides}.json`, `styles/{tokens,layout,cards,codex,deckbuilder,widgets,meta}.css`, `scripts/{catalog,deck_share,filters,api}.js` — Zero-dependency static template & asset-partial builder ensuring single-source chrome, OpenGraph/Twitter metadata, crossover guide parity, and deterministic `styles.css` + `app.js` bundles across all 22 public URLs.
- `site.js`, `favicon.svg`, `sitemap.xml`, `robots.txt` — Shared chrome helper and full SEO/OG metadata across all 22 HTML routes.

## Static Template Build & Verification

Edit shared chrome in `Website/_partials/`, route metadata in `Website/data/pages.json`, crossover guides in `Website/data/learn_guides.json` + `Website/templates/learn_guide.html`, stylesheets in `Website/styles/*.css`, or application modules in `Website/scripts/*.js`, then rebuild & verify:

```sh
python3 Website/build_site.py
python3 Website/build_site.py --check
```

## Local Assembly & Verification

From the monorepo root (matching `.github/workflows/pages.yml` slim artifact assembly):

```sh
# 1. Verify templates/partials are in sync, then assemble _site/ with canonical 543-card database, client assets, and Card Art/
python3 VisualAssets/Website/build_site.py --check
rm -rf /tmp/omen-site && mkdir -p /tmp/omen-site/assets/client/ui/omen_components/logo \
  /tmp/omen-site/assets/client/card-backs \
  /tmp/omen-site/assets/client/card-components/Icons/Keywords \
  /tmp/omen-site/assets/client/backgrounds \
  /tmp/omen-site/assets/client/ui/emotes \
  /tmp/omen-site/assets/client/tutorial/screenshots \
  /tmp/omen-site/assets/card-images
cp -R VisualAssets/Website/. /tmp/omen-site/
cp Guides/omen_cards.json /tmp/omen-site/assets/omen_cards.json
cp Client/assets/ui/omen_components/logo/omen_nav_logo.png /tmp/omen-site/assets/client/ui/omen_components/logo/
cp Client/assets/card-backs/omen_default_card_back.png /tmp/omen-site/assets/client/card-backs/
cp Client/assets/backgrounds/omen_board_background.png /tmp/omen-site/assets/client/backgrounds/
cp -R VisualAssets/client-assets/ui/emotes/. /tmp/omen-site/assets/client/ui/emotes/
cp -R Client/assets/ui/emotes/. /tmp/omen-site/assets/client/ui/emotes/
cp -R VisualAssets/client-assets/tutorial/screenshots/. /tmp/omen-site/assets/client/tutorial/screenshots/
for icon_dir in Factions Combat EssenceCost; do
  mkdir -p "/tmp/omen-site/assets/client/card-components/Icons/$icon_dir"
  cp -R "Client/assets/card-components/Icons/$icon_dir/." "/tmp/omen-site/assets/client/card-components/Icons/$icon_dir/"
done
cp Client/assets/card-components/Icons/Keywords/ward.png /tmp/omen-site/assets/client/card-components/Icons/Keywords/
find /tmp/omen-site -type f \( -name '*.import' -o -name '*.zip' \) -delete
rm -f /tmp/omen-site/sync-art.py

# 2. Sync all 543 card artworks directly from VisualAssets/Card Art/
python3 VisualAssets/Website/sync-art.py --dest /tmp/omen-site --source "VisualAssets/Card Art" --database Guides/omen_cards.json

# 3. Generate WebP thumbnails & detail images and prune unreferenced raw PNGs
python3 VisualAssets/Website/optimise-art.py /tmp/omen-site --prune-raw

# 4. Syntax check JS + validate template sync, links, WebP assets, SEO/OG/favicon tags, landmarks, retired terms, and 543-card parity
for file in VisualAssets/Website/*.js VisualAssets/Website/*.cjs VisualAssets/Website/scripts/*.js; do node --check "$file"; done
python3 VisualAssets/Website/check-site.py /tmp/omen-site

# 5. Run Playwright smoke tests across all 22 routes (desktop 1440x900 + mobile 390x844)
python3 -m http.server 8765 --directory /tmp/omen-site > /tmp/omen-http.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
node VisualAssets/Website/smoke-test.cjs
```

Pass `--raw-github` to `Website/sync-art.py` only when running standalone outside a full repository checkout.
