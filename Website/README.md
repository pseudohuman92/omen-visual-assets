# OMEN Website

Framework-free static multi-page website for **OMEN**, aligned with the monorepo's canonical 272-card database (`Guides/omen_cards.json`), visual aesthetic guidelines (`Guides/OMEN_Visual_Aesthetic_Guidelines.md`), rules reference (`Guides/OMEN_Rules_Reference.md`), and narrative canon (`Lore/`).

## Pages & Assets

- `index.html` & `puzzle.js` — Dark Low Fantasy landing page with signature 5-faction card fan (incl. Sunset-Gold Pale Court), playable 1-turn **Interactive Tactical Puzzle Widget** (*Break the Dusk Perimeter*, teaching Ward + Persistent Knowledge `{B}{B}{Y}{Y}` + Fast Action sequencing), interactive 5-faction showcase, Wave 9–13 live systems spotlight (14 Tactical Puzzles, Set 2 & 6-Pack Sealed, Cosmetic Sanctuary & Set Boosters, Seasonal Battle Pass & Cosmetic Wildcards, Friends/Direct Challenge/Spectate, Login/OAuth + Play as Guest, Quests/Seasons/Replays, 7-tier Ranked Ladder, 7W/3L Tournament Runs, Best-of-3 sideboarding, 7 themes, 10-track soundtrack, 6 synced starter emotes), WebGL itch.io vs. native Download section (`releases.json`), and World teaser.
- `cards.html` — Visual-first 5:7 Card Gallery (`272` cards across Set 1 & Set 2) with flavor text search & display, subtype/ATK/HP/Ward/10-Borderland filters, mobile collapsible `<details>` disclosure, faction-trimmed card modal with `card.id` Transform history & Lore cross-links, and an interactive **Web Deckbuilder** exporting `# Sideboard` lists compatible with Godot `DeckBuilder.gd`, shareable compact base64url `?deck=` URL permalinks, and one-click Canvas PNG decklist image export.
- `factions.html` — Five faction dossiers (including The Pale Court's 5 lineages and Hollow Covenant's 3 Threshold Patrons) + Set 2's 10 Dual-Faction Borderlands & Choice Tomes + Cosmetic Sanctuary, 7 client themes, and 6 emotes.
- `lore.html` — World & Lore hub (The Unsealing, Meridian Discrepancy, Set 2 *Borderlands Escalation*, 7 in-world vignettes synced with the In-Client Lore Codex, interactive faction filter tabs, and all 15 canonical character dossiers cross-linked to the cards referencing them).
- `learn.html`, `tutorial.html`, `rules.html`, `learn-games.html`, `learn-*.html` — 7-lesson interactive tutorial (Study & Ward widgets), complete post-Pale-Court rules reference (`Ward`, `Rouse N`, `Conclave N`, unified non-numeric `Seal`, `Shrapnel N`, `Displace N`, `Lien N`, `6-Pack Sealed`, Bo3 sideboarding, §13.14 Ward rulings, Impulse play, Alternate Victory), and 11 formatted crossover guides generated from `data/learn_guides.json` + `templates/learn_guide.html`.
- `quiz.html` — Seven-question client-side faction affinity quiz.
- `changelog.html` & `releases.json` — Structured release manifest and Wave 9–13 patch history.
- `build_site.py`, `_partials/{head,header,footer}.html`, `templates/learn_guide.html`, `data/{pages,learn_guides}.json`, `styles/{tokens,layout,cards,codex,deckbuilder,widgets}.css`, `scripts/{catalog,deck_share,filters,api}.js` — Zero-dependency static template & asset-partial builder ensuring single-source chrome, OpenGraph/Twitter metadata, crossover guide parity, and deterministic `styles.css` + `app.js` bundles across all 21 public URLs.
- `site.js`, `favicon.svg`, `sitemap.xml`, `robots.txt` — Shared chrome helper and full SEO/OG metadata across all 21 HTML routes.

## Static Template Build & Verification

Edit shared chrome in `Website/_partials/`, route metadata in `Website/data/pages.json`, crossover guides in `Website/data/learn_guides.json` + `Website/templates/learn_guide.html`, stylesheets in `Website/styles/*.css`, or application modules in `Website/scripts/*.js`, then rebuild & verify:

```sh
python3 Website/build_site.py
python3 Website/build_site.py --check
```

## Local Assembly & Verification

From the repository root (matching `.github/workflows/pages.yml` slim artifact assembly):

```sh
# 1. Verify templates/partials are in sync, then assemble _site/ with canonical card data, used client assets only, and Card Art/
python3 Website/build_site.py --check
rm -rf _site && mkdir -p _site/assets/client/ui/omen_components/logo \
  _site/assets/client/card-backs \
  _site/assets/client/card-components/Icons/Keywords \
  _site/assets/client/backgrounds \
  _site/assets/client/ui/emotes \
  _site/assets/client/tutorial/screenshots \
  _site/assets/card-images
cp -R Website/. _site/
cp Guides/omen_cards.json _site/assets/omen_cards.json
cp Client/assets/ui/omen_components/logo/omen_nav_logo.png _site/assets/client/ui/omen_components/logo/
cp Client/assets/card-backs/omen_default_card_back.png _site/assets/client/card-backs/
cp Client/assets/backgrounds/omen_board_background.png _site/assets/client/backgrounds/
cp -R Client/assets/ui/emotes/. _site/assets/client/ui/emotes/
cp -R Client/assets/tutorial/screenshots/. _site/assets/client/tutorial/screenshots/
for icon_dir in Factions Combat EssenceCost; do
  mkdir -p "_site/assets/client/card-components/Icons/$icon_dir"
  cp -R "Client/assets/card-components/Icons/$icon_dir/." "_site/assets/client/card-components/Icons/$icon_dir/"
done
cp Client/assets/card-components/Icons/Keywords/ward.png _site/assets/client/card-components/Icons/Keywords/
find _site -type f \( -name '*.import' -o -name '*.zip' \) -delete
rm -f _site/sync-art.py

# 2. Sync all 272 card artworks directly from repo Card Art/
python3 Website/sync-art.py --dest _site --source "Card Art" --database Guides/omen_cards.json

# 3. Generate WebP thumbnails & detail images and prune unreferenced raw PNGs
python3 Website/optimise-art.py _site --prune-raw

# 4. Syntax check JS + validate template sync, links, data-fallback paths, app.js asset constants, CSS URLs, SEO/OG/favicon tags, landmarks, retired terms, and omen_cards.json parity
for file in Website/*.js Website/*.cjs; do node --check "$file"; done
python3 Website/check-site.py _site

# 5. Run Playwright smoke tests across all 21 routes (desktop 1440x900 + mobile 390x844)
python3 -m http.server 8765 --directory _site > /tmp/omen-http.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
node Website/smoke-test.cjs
```

Pass `--raw-github` to `Website/sync-art.py` only when running standalone outside a full repository checkout.
