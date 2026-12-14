const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';

const ROUTES = [
  'index.html',
  'lore.html',
  'factions.html',
  'cards.html',
  'learn.html',
  'tutorial.html',
  'learn-games.html',
  'rules.html',
  'quiz.html',
  'changelog.html',
  'learn-magic.html',
  'learn-hearthstone.html',
  'learn-runeterra.html',
  'learn-eternal.html',
  'learn-flesh-and-blood.html',
  'learn-lorcana.html',
  'learn-one-piece.html',
  'learn-pokemon.html',
  'learn-riftbound.html',
  'learn-star-wars.html',
  'learn-yugioh.html'
];

const SHOT_ROUTES = ['index.html', 'cards.html', 'factions.html', 'lore.html', 'rules.html', 'changelog.html'];

(async () => {
  if (SCREENSHOT_DIR) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const launchOpts = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {};
  const browser = await chromium.launch(launchOpts);
  try {
    for (const viewport of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 }
    ]) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const errors = [];
      const http404s = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('response', res => {
        if (res.status() >= 400 && res.url().startsWith(BASE_URL)) {
          http404s.push(`${res.status()} ${res.url()}`);
        }
      });

      // 0. All 21 routes: zero overflow, landmark, SEO/OG/favicon tags
      for (const route of ROUTES) {
        await page.goto(`${BASE_URL}/${route}`, { waitUntil: 'networkidle' });
        await page.locator('main').waitFor();
        const check = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
          desc: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
          icon: document.querySelector('link[rel="icon"]')?.getAttribute('href') || '',
          ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '',
          ogImageAlt: document.querySelector('meta[property="og:image:alt"]')?.getAttribute('content') || '',
          twitterTitle: document.querySelector('meta[name="twitter:title"]')?.getAttribute('content') || ''
        }));
        assert(check.overflow, `${route} horizontal overflow at ${viewport.name}`);
        assert(check.desc.length > 20, `${route} missing meta description`);
        assert(check.canonical.startsWith('https://'), `${route} missing canonical URL`);
        assert(check.icon.includes('favicon.svg'), `${route} missing favicon.svg`);
        assert(check.ogTitle.length > 0, `${route} missing og:title`);
        assert(check.ogImageAlt.length > 10, `${route} missing og:image:alt`);
        assert(check.twitterTitle.length > 0, `${route} missing twitter:title`);

        if (SCREENSHOT_DIR && SHOT_ROUTES.includes(route)) {
          const stem = route.replace(/\.html$/, '');
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${stem}-${viewport.name}.png`),
            fullPage: false
          });
        }
      }

      // 1. Home: 5-faction hero visibility (desktop & mobile), Playable 1-Turn Tactical Puzzle Widget,
      //    Pale Court tab, hero modal, releases.json, and 6 synced emotes
      await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
      const visibleHeroCards = await page.evaluate(() =>
        [...document.querySelectorAll('.hero-fan .fan-card')].filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(el).display !== 'none';
        }).length
      );
      assert.equal(visibleHeroCards, 5, `All 5 faction hero cards must remain visible at ${viewport.name}`);

      // 1b. Playable 1-Turn Tactical Puzzle Widget: trap order -> reset -> hints -> 2-card lethal victory
      const puzzle = page.locator('#tactical-puzzle-widget');
      await puzzle.scrollIntoViewIfNeeded();
      assert.equal(await puzzle.getAttribute('data-puzzle-solved'), 'false');
      assert.equal(await page.locator('#puzzle-victory-cta').isVisible(), false, 'Victory CTA must stay hidden until lethal is found');
      assert.equal(await page.locator('#puzzle-essence').textContent(), '3 / 3');

      // Wrong order trap: Shattered Ward first leaves Briar-Stag Warden alive (2 Ward absorbs 2 dmg)
      await page.locator('[data-puzzle-play="shattered-ward"]').click();
      assert.match(await page.locator('#puzzle-status').textContent(), /absorbed/i);
      assert.equal(await page.locator('#puzzle-enemy-unit [data-stat="hp"]').textContent(), '2');
      await page.locator('#puzzle-reset-btn').click();
      assert.equal(await page.locator('#puzzle-essence').textContent(), '3 / 3');
      assert.equal(await page.locator('#puzzle-enemy-unit [data-stat="ward"]').textContent(), '2');

      // Progressive 2-tier hints
      await page.locator('#puzzle-hint-btn').click();
      assert.match(await page.locator('#puzzle-hint-box').textContent(), /Hint 1\/2/i);
      await page.locator('#puzzle-hint-btn').click();
      assert.match(await page.locator('#puzzle-hint-box').textContent(), /Hint 2\/2/i);

      // Winning 2-card sequence: Harmonic Ward-Weave ({B}{B}{Y}{Y} -> 5 Ward) -> Shattered Ward (5 dmg kills Warden) -> Attack (3 lethal)
      await page.locator('[data-puzzle-play="ward-weave"]').click();
      assert.equal(await page.locator('#puzzle-essence').textContent(), '1 / 3');
      assert.equal(await page.locator('#puzzle-ally-unit [data-stat="ward"]').textContent(), '5');
      await page.locator('[data-puzzle-play="shattered-ward"]').click();
      assert.equal(await page.locator('#puzzle-essence').textContent(), '0 / 3');
      assert.match(await page.locator('#puzzle-enemy-unit .puzzle-unit-state').textContent(), /DESTROYED/i);
      await page.locator('#puzzle-attack-btn').click();
      assert.equal(await puzzle.getAttribute('data-puzzle-solved'), 'true');
      assert.match(await page.locator('#puzzle-opp-hp').textContent(), /0 HP/i);
      assert.match(await page.locator('#puzzle-status').textContent(), /VICTORY/i);
      assert.equal(await page.locator('#puzzle-victory-cta').isVisible(), true);
      await page.locator('#puzzle-reset-btn').click();

      await page.locator('.faction-tab[data-faction-code="YELLOW"]').click();
      assert.match(await page.locator('#faction-stage').textContent(), /The Pale Court/i);
      await page.locator('.faction-tab[data-faction-code="GREEN"]').click();
      assert.match(await page.locator('#faction-stage').textContent(), /No body is owed to anyone/i);
      await page.locator('.hero-fan [data-open-card]').first().click();
      await page.locator('#card-modal.is-open').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#download-options .download-option').count(), 3);
      assert.match(await page.locator('#download-options').textContent(), /Windows[\s\S]*macOS[\s\S]*Linux/i);
      await page.locator('.emote-showcase').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const imgs = [...document.querySelectorAll('.emote-tile img')];
        return imgs.length === 6 && imgs.every(img => img.complete && img.naturalWidth > 0);
      }, null, { timeout: 10000 });
      const emoteLoadOk = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll('.emote-tile img')];
        return imgs.length === 6 && imgs.every(img => img.complete && img.naturalWidth > 0);
      });
      assert(emoteLoadOk, `All 6 emote PNGs should load cleanly on index.html (${viewport.name})`);

      // 2. Lore: 15 character dossiers, pale-court filter, and Lore -> Card modal cross-link
      await page.goto(`${BASE_URL}/lore.html`, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.character-card:not([hidden])').count(), 15);
      await page.locator('.lore-filter-btn[data-faction-filter="pale-court"]').click();
      assert.equal(await page.locator('.character-card:not([hidden])').count(), 3);
      assert.match(await page.locator('#oren-vale').textContent(), /Edda Vale/);
      await page.locator('.lore-filter-btn[data-faction-filter="all"]').click();
      assert.equal(await page.locator('.character-card:not([hidden])').count(), 15);
      await page.locator('#mara-vey [data-open-card="base.AbsoluteUnderstanding"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.match(await page.locator('#modal-title').textContent(), /Absolute Understanding/i);
      assert.match(await page.locator('.modal-flavor').textContent(), /Mara Vey/i);
      assert.equal(await page.locator('.modal-lore-chip[href="lore.html#mara-vey"]').count(), 1);
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });

      // 3. Card Gallery: Set 2 badges, flavorText search, keyword normalization, mobile <details>,
      //    Borderland/subtype/Ward filters, Transform ID history, and Web Deckbuilder (# Sideboard, ?deck=, PNG)
      await page.goto(`${BASE_URL}/cards.html`, { waitUntil: 'networkidle' });
      await page.evaluate(() => localStorage.removeItem('omen_web_deck_v1'));
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('[data-card-id]').first().waitFor();

      // Verify mobile collapsible <details> starts collapsed on 390px and open on desktop
      const advOpenInitially = await page.locator('#advanced-filters').evaluate(el => el.open);
      if (viewport.name === 'mobile') {
        assert.equal(advOpenInitially, false, 'Advanced filters <details> should start collapsed on mobile');
        await page.locator('#advanced-filters > summary').click();
      } else {
        assert.equal(advOpenInitially, true, 'Advanced filters <details> should start open on desktop');
      }

      // Set 2 filter + SET 2 modal badge + flavorText display
      await page.locator('#set-filter').selectOption('set2');
      assert.match(await page.locator('#results-count').textContent(), /67 RECORDS FOUND/i);
      await page.locator('[data-card-id="set2.AshenReclaimer"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.match(await page.locator('.modal-kicker').textContent(), /SET 2/i);
      assert.doesNotMatch(await page.locator('.modal-kicker').textContent(), /BASE SET/i);
      assert.match(await page.locator('.modal-flavor').textContent(), /leather satchel/i);
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });
      await page.locator('#reset-filters').click();

      // Search by flavorText substring
      await page.locator('#card-search').fill('leather satchel');
      await page.locator('[data-card-id="set2.AshenReclaimer"]').waitFor();
      await page.locator('#reset-filters').click();

      // Keyword normalization (First Strike) + Shrapnel / Displace / Lien / Seal / Rouse / Conclave
      await page.locator('#availability-filter').selectOption('all');
      await page.locator('#keyword-filter').selectOption('First Strike');
      await page.locator('[data-card-id="base.VeteranBreachCell"]').waitFor();
      const fsText = await page.locator('[data-card-id="base.VeteranBreachCell"]').textContent();
      assert.match(fsText, /First Strike/);
      assert.doesNotMatch(fsText, /FirstStrike/);
      await page.locator('#availability-filter').selectOption('deck');
      await page.locator('#keyword-filter').selectOption('Shrapnel');
      await page.locator('[data-card-id="base.CinderRowBreacher"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Displace');
      await page.locator('[data-card-id="base.SpatialDisplacement"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Lien');
      await page.locator('[data-card-id="base.ForeclosureWrit"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Seal');
      await page.locator('[data-card-id="base.OathstoneSeal"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Conclave');
      await page.locator('[data-card-id="base.CaelenBirchWeirArchon"]').waitFor();
      await page.locator('#reset-filters').click();

      // 10-Borderland quick filter chip + hybrid mode
      await page.locator('.borderland-chip[data-borderland="GREEN+YELLOW"]').click();
      await page.locator('[data-card-id="set3.MossGrownGargoyle"]').waitFor();
      assert.equal(await page.locator('#faction-match').inputValue(), 'hybrid');
      await page.locator('#reset-filters').click();

      // Subtype & Ward stat filter
      await page.locator('#subtype-filter').selectOption('Gargoyle');
      await page.locator('#ward-filter').selectOption('1+');
      assert((await page.locator('[data-card-id]').count()) > 0, 'Subtype + Ward filter should match Gargoyle units');
      await page.locator('#reset-filters').click();

      // Empty state & Transform modal history via card.id
      await page.locator('#card-search').fill('zzzz-no-card');
      await page.getByText('No cards match. Try clearing filters.').waitFor();
      await page.locator('#reset-filters').click();
      await page.locator('#card-search').fill('Alpha Predator');
      await page.locator('[data-card-id="base.AlphaPredator"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.equal(await page.locator('#card-modal').getAttribute('data-current-card-id'), 'base.AlphaPredator');
      await page.locator('[data-transform="base.ApexPredator"]').click();
      assert.match(await page.locator('#modal-title').textContent(), /Apex Predator/i);
      assert.match(await page.locator('.modal-kicker').textContent(), /GENERATED ONLY/i);
      assert.equal(await page.locator('#card-modal').getAttribute('data-current-card-id'), 'base.ApexPredator');
      await page.locator('[data-back-card]').click();
      assert.match(await page.locator('#modal-title').textContent(), /Alpha Predator/i);
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });
      await page.locator('#reset-filters').click();

      // Web Deckbuilder: add to Main + Sideboard, export # Sideboard code, import & 3-copy limit
      await page.locator('[data-add-main="base.AlphaPredator"]').click();
      await page.locator('#card-search').fill('Edict of Stone');
      await page.locator('[data-add-sb="base.EdictOfStone"]').click();
      await page.locator('#toggle-deckbuilder').click();
      await page.locator('#deckbuilder-drawer.is-open').waitFor();
      await page.locator('#deck-copy-btn').click();
      const exported = await page.locator('#deck-code-box').inputValue();
      assert.match(exported, /1;base\.AlphaPredator/);
      assert.match(exported, /# Sideboard/);
      assert.match(exported, /1;base\.ExclusionOrder/);

      // Import client format & test 3-copy combined limit
      await page.locator('#deck-code-box').fill('# Sunset Protocol\n3;base.AlphaPredator\n2;set2.AshenReclaimer\n# Sideboard\n2;base.EdictOfStone');
      await page.locator('#deck-import-btn').click();
      assert.match(await page.locator('#deck-tab-main').textContent(), /Main \(5\)/);
      assert.match(await page.locator('#deck-tab-sideboard').textContent(), /Sideboard \(2\/15\)/);

      // Shareable ?deck= URL permalink generation + Canvas PNG decklist image export
      await page.locator('#deck-share-btn').click();
      const shareUrl = await page.locator('#deck-share-btn').getAttribute('data-share-url');
      assert(shareUrl && shareUrl.includes('deck='), `Expected shareable ?deck= permalink URL, got: ${shareUrl}`);

      await page.locator('#deck-export-png-btn').click();
      const pngCheck = await page.evaluate(() => ({
        meta: document.querySelector('#deck-export-png-btn')?.dataset.lastExport || '',
        dataUrl: window.__omenLastDeckPng || ''
      }));
      assert(pngCheck.meta.startsWith('1200x'), `Expected 1200px PNG export metadata, got: ${pngCheck.meta}`);
      assert(pngCheck.dataUrl.startsWith('data:image/png;base64,'), 'Canvas PNG export must emit valid data:image/png URL');
      assert(pngCheck.dataUrl.length > 5000, 'Canvas PNG export must be non-trivial rendered image');

      // Round-trip ?deck= URL permalink with wiped localStorage
      await page.evaluate(() => localStorage.removeItem('omen_web_deck_v1'));
      await page.goto(shareUrl, { waitUntil: 'networkidle' });
      await page.locator('#deckbuilder-drawer.is-open').waitFor();
      assert.equal(await page.locator('#deck-name').inputValue(), 'Sunset Protocol');
      assert.match(await page.locator('#deck-tab-main').textContent(), /Main \(5\)/);
      assert.match(await page.locator('#deck-tab-sideboard').textContent(), /Sideboard \(2\/15\)/);
      assert.match(await page.locator('#deck-feedback').textContent(), /Loaded shared deck/i);

      await page.locator('#deck-code-box').fill('3;base.AlphaPredator\n# Sideboard\n1;base.AlphaPredator');
      await page.locator('#deck-import-btn').click();
      assert.match(await page.locator('#deck-feedback').textContent(), /3-copy limit/i);
      await page.locator('#deck-clear-btn').click();
      assert.equal(new URL(page.url()).searchParams.has('deck'), false, 'Clearing deck should strip ?deck= query param');
      await page.locator('#close-deckbuilder').click();

      // 4. Rules: Seal & Shrapnel search + Bo3 / 6-Pack Sealed / §13.14 coverage
      await page.goto(`${BASE_URL}/rules.html`, { waitUntil: 'networkidle' });
      assert.match(await page.locator('#formats').textContent(), /120-second/i);
      assert.match(await page.locator('#formats').textContent(), /6-Pack Sealed/i);
      assert.match(await page.locator('#damage').textContent(), /§13\.14/);
      await page.locator('#keyword-search').fill('Shrapnel');
      assert.equal(await page.locator('#keyword-list details:not([hidden])').count(), 1);
      assert.match(await page.locator('#keyword-list details:not([hidden])').textContent(), /Shrapnel N/);
      await page.locator('#keyword-search').fill('Conclave');
      assert.equal(await page.locator('#keyword-list details:not([hidden])').count(), 1);
      assert.match(await page.locator('#keyword-list details:not([hidden])').textContent(), /Conclave N/);

      // 5. Tutorial interactive widgets (Study & Ward)
      await page.goto(`${BASE_URL}/tutorial.html`, { waitUntil: 'networkidle' });
      await page.locator('[data-study-action]').click();
      assert.match(await page.locator('[data-study-state]').textContent(), /3 \/ 3/);
      await page.locator('[data-study-reset]').click();
      assert.match(await page.locator('[data-study-state]').textContent(), /2 \/ 2/);
      await page.locator('[data-ward-action]').click();
      assert.match(await page.locator('[data-ward-state]').textContent(), /Health: 4/);

      assert.deepEqual(http404s, [], `HTTP 4xx/5xx responses on ${viewport.name}: ${http404s.join('; ')}`);
      assert.deepEqual(errors, [], `Page errors on ${viewport.name}: ${errors.join('; ')}`);
      await page.close();
      console.log(`Passed viewport ${viewport.name} (${viewport.width}x${viewport.height}) across ${ROUTES.length} routes`);
    }
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
