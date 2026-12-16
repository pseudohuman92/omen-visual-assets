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
  'meta.html',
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

const SHOT_ROUTES = ['index.html', 'cards.html', 'factions.html', 'meta.html', 'lore.html', 'rules.html', 'changelog.html'];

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

      // 0. All 22 routes: zero overflow, landmark, SEO/OG/favicon tags & #play CTA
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
          twitterTitle: document.querySelector('meta[name="twitter:title"]')?.getAttribute('content') || '',
          navCtaHref: document.querySelector('header .nav-cta')?.getAttribute('href') || ''
        }));
        assert(check.overflow, `${route} horizontal overflow at ${viewport.name}`);
        assert(check.desc.length > 20, `${route} missing meta description`);
        assert(check.canonical.startsWith('https://'), `${route} missing canonical URL`);
        assert(check.icon.includes('favicon.svg'), `${route} missing favicon.svg`);
        assert(check.ogTitle.length > 0, `${route} missing og:title`);
        assert(check.ogImageAlt.length > 10, `${route} missing og:image:alt`);
        assert(check.twitterTitle.length > 0, `${route} missing twitter:title`);
        assert.equal(check.navCtaHref, route === 'index.html' ? '#play' : 'index.html#play', `${route} Play Free CTA must point to #play`);

        if (SCREENSHOT_DIR && SHOT_ROUTES.includes(route)) {
          const stem = route.replace(/\.html$/, '');
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${stem}-${viewport.name}.png`),
            fullPage: false
          });
        }
      }

      // 1. Home: 5-faction hero visibility (desktop & mobile), Pale Court tab, 10 Vanguard gallery,
      //    hero modal, #play itch.io WebGL manifest, 6 synced emotes, and zero puzzle/download regressions
      await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
      const visibleHeroCards = await page.evaluate(() =>
        [...document.querySelectorAll('.hero-fan .fan-card')].filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && getComputedStyle(el).display !== 'none';
        }).length
      );
      assert.equal(visibleHeroCards, 5, `All 5 faction hero cards must remain visible at ${viewport.name}`);
      assert.equal(await page.locator('.vanguard-grid .vanguard-card').count(), 10, 'Homepage must showcase all 10 Vanguard Leaders');
      assert.equal(await page.locator('#tactical-puzzle-widget').count(), 0, 'Tactical puzzle preview widget must be removed');
      assert.equal(await page.locator('script[src="puzzle.js"]').count(), 0, 'puzzle.js must not be wired on index.html');
      assert.equal(await page.locator('#download, #download-options').count(), 0, 'Desktop download section must be removed');
      assert.equal(await page.locator('a[href*="github.com/pseudohuman92/omen-card-game/releases"]').count(), 0, 'Desktop release links must be removed');

      await page.locator('.faction-tab[data-faction-code="YELLOW"]').click();
      assert.match(await page.locator('#faction-stage').textContent(), /The Pale Court/i);
      assert.match(await page.locator('#faction-stage').textContent(), /Edict/i);
      assert.match(await page.locator('#faction-stage').textContent(), /Oath/i);
      await page.locator('.faction-tab[data-faction-code="GREEN"]').click();
      assert.match(await page.locator('#faction-stage').textContent(), /No body is owed to anyone/i);
      await page.locator('.hero-fan [data-open-card]').first().click();
      await page.locator('#card-modal.is-open').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });

      await page.locator('#play').scrollIntoViewIfNeeded();
      assert.equal(await page.locator('#webplay-banner a[href="https://pseudohuman.itch.io/omen"]').count(), 1);
      assert.match(await page.locator('#webplay-banner').textContent(), /Play on itch\.io/i);
      assert.doesNotMatch(await page.locator('#play').textContent(), /Windows|macOS|Linux|Download Client/i);

      await page.locator('.emote-showcase').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const imgs = [...document.querySelectorAll('.emote-tile img:not([hidden])')];
        return imgs.length === 6 && imgs.every(img => img.complete && img.naturalWidth > 0);
      }, null, { timeout: 10000 });

      // 2. Lore: 15 character dossiers, The Parallax Institute standardization, pale-court filter, and Lore -> Card modal cross-link
      await page.goto(`${BASE_URL}/lore.html`, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('.character-card:not([hidden])').count(), 15);
      assert.match(await page.locator('#faction-lore a[href="factions.html#parallax"]').textContent(), /Explore The Parallax Institute gameplay/i);
      assert.match(await page.locator('#escalation').textContent(), /Vignette 01 · The Parallax Institute/);
      assert.match(await page.locator('.lore-filter-btn[data-faction-filter="parallax"]').textContent(), /The Parallax Institute \(3\)/);
      await page.locator('.lore-filter-btn[data-faction-filter="parallax"]').click();
      assert.equal(await page.locator('.character-card:not([hidden])').count(), 3);
      assert.equal(await page.locator('#mara-vey .character-faction').textContent(), 'The Parallax Institute');
      assert.equal(await page.locator('#ilya-sorn .character-faction').textContent(), 'The Parallax Institute');
      assert.equal(await page.locator('#nadi-rahal .character-faction').textContent(), 'The Parallax Institute');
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

      // 3. Card Gallery: The Parallax Institute pill/labels, Set 2 & Set 3 (132 each), Edict & Oath filters, Vanguard Deckbuilder (44+1), ?deck=, PNG
      await page.goto(`${BASE_URL}/cards.html`, { waitUntil: 'networkidle' });
      await page.evaluate(() => localStorage.removeItem('omen_web_deck_v1'));
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('[data-card-id]').first().waitFor();
      assert.equal((await page.locator('.faction-pill:has(input[value="BLUE"])').textContent()).trim(), 'The Parallax Institute');

      await page.locator('#card-search').fill('Parallax Entity');
      await page.locator('[data-card-id="base.ParallaxEntity"]').waitFor();
      assert.equal((await page.locator('[data-card-id="base.ParallaxEntity"] h3').textContent()).trim(), 'Parallax Entity');
      assert.equal((await page.locator('[data-card-id="base.ParallaxEntity"] .faction-label').textContent()).trim(), 'The Parallax Institute');
      await page.locator('[data-card-id="base.ParallaxEntity"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.match(await page.locator('.modal-kicker').textContent(), /The Parallax Institute/i);
      assert.equal((await page.locator('.modal-lore-chip[href="factions.html#parallax"]').textContent()).trim(), 'Faction: The Parallax Institute ↗');
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });
      await page.locator('#reset-filters').click();

      const advOpenInitially = await page.locator('#advanced-filters').evaluate(el => el.open);
      if (viewport.name === 'mobile') {
        assert.equal(advOpenInitially, false, 'Advanced filters <details> should start collapsed on mobile');
        await page.locator('#advanced-filters > summary').click();
      } else {
        assert.equal(advOpenInitially, true, 'Advanced filters <details> should start open on desktop');
      }

      await page.locator('#set-filter').selectOption('set2');
      assert.match(await page.locator('#results-count').textContent(), /132 RECORDS FOUND/i);
      await page.locator('[data-card-id="set2.AshenReclaimer"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.match(await page.locator('.modal-kicker').textContent(), /SET 2/i);
      assert.match(await page.locator('.modal-flavor').textContent(), /leather satchel/i);
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });

      await page.locator('#set-filter').selectOption('set3');
      assert.match(await page.locator('#results-count').textContent(), /132 RECORDS FOUND/i);
      await page.locator('#reset-filters').click();

      await page.locator('#card-search').fill('leather satchel');
      await page.locator('[data-card-id="set2.AshenReclaimer"]').waitFor();
      await page.locator('#reset-filters').click();

      // Keyword checks including Edict & Oath
      await page.locator('#availability-filter').selectOption('all');
      await page.locator('#keyword-filter').selectOption('First Strike');
      await page.locator('[data-card-id="base.VeteranBreachCell"]').waitFor();
      const fsText = await page.locator('[data-card-id="base.VeteranBreachCell"]').textContent();
      assert.match(fsText, /First Strike/);
      await page.locator('#availability-filter').selectOption('deck');
      await page.locator('#keyword-filter').selectOption('Edict');
      await page.locator('[data-card-id="base.BriarStagWarden"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Oath');
      await page.locator('[data-card-id="base.CaelenBirchWeirArchon"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Shrapnel');
      await page.locator('[data-card-id="base.CinderRowBreacher"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Displace');
      await page.locator('[data-card-id="base.SpatialDisplacement"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Lien');
      await page.locator('[data-card-id="base.ForeclosureWrit"]').waitFor();
      await page.locator('#keyword-filter').selectOption('Seal');
      await page.locator('[data-card-id="base.OathstoneSeal"]').waitFor();
      await page.locator('#reset-filters').click();

      // 10-Borderland quick filter chip + hybrid mode
      await page.locator('.borderland-chip[data-borderland="GREEN+YELLOW"]').click();
      await page.locator('[data-card-id="set3.MossGrownGargoyle"]').waitFor();
      assert.equal(await page.locator('#faction-match').inputValue(), 'hybrid');
      await page.locator('#reset-filters').click();

      // Subtype & Ward filter
      await page.locator('#subtype-filter').selectOption('Gargoyle');
      await page.locator('#ward-filter').selectOption('1+');
      assert((await page.locator('[data-card-id]').count()) > 0, 'Subtype + Ward filter should match Gargoyle units');
      await page.locator('#reset-filters').click();

      // Empty state & Transform modal history
      await page.locator('#card-search').fill('zzzz-no-card');
      await page.getByText('No cards match. Try clearing filters.').waitFor();
      await page.locator('#reset-filters').click();
      await page.locator('#card-search').fill('Alpha Predator');
      await page.locator('[data-card-id="base.AlphaPredator"]').click();
      await page.locator('#card-modal.is-open').waitFor();
      assert.equal(await page.locator('#card-modal').getAttribute('data-current-card-id'), 'base.AlphaPredator');
      await page.locator('[data-transform="base.ApexPredator"]').click();
      assert.match(await page.locator('#modal-title').textContent(), /Apex Predator/i);
      await page.locator('[data-back-card]').click();
      assert.match(await page.locator('#modal-title').textContent(), /Alpha Predator/i);
      await page.keyboard.press('Escape');
      await page.locator('#card-modal.is-open').waitFor({ state: 'hidden' });
      await page.locator('#reset-filters').click();

      // Web Deckbuilder: Constructed export & Vanguard (44+1) + Strict Color Identity + v2 ?deck= round-trip
      await page.locator('[data-add-main="base.AlphaPredator"]').click();
      await page.locator('#card-search').fill('Edict of Stone');
      await page.locator('[data-add-sb="base.EdictOfStone"]').click();
      await page.locator('#toggle-deckbuilder').click();
      await page.locator('#deckbuilder-drawer.is-open').waitFor();
      await page.locator('#deck-copy-btn').click();
      const exported = await page.locator('#deck-code-box').inputValue();
      assert.match(exported, /1;base\.AlphaPredator/);
      assert.match(exported, /# Sideboard/);
      assert.match(exported, /1;base\.EdictOfStone/);

      await page.locator('#deck-code-box').fill('# Sunset Protocol\n3;base.AlphaPredator\n2;set2.AshenReclaimer\n# Sideboard\n2;base.EdictOfStone');
      await page.locator('#deck-import-btn').click();
      assert.match(await page.locator('#deck-tab-main').textContent(), /Main \(5\)/);
      assert.match(await page.locator('#deck-tab-sideboard').textContent(), /Sideboard \(2\/15\)/);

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

      // Switch to Vanguard (44+1), select Dr. Mara Vey, test 1-copy Singleton limit and off-color rejection
      await page.locator('#deck-clear-btn').click();
      await page.locator('#close-deckbuilder').click();
      await page.locator('#reset-filters').click();
      await page.locator('#type-filter').selectOption('Vanguard');
      await page.locator('[data-set-vanguard="base.DrMaraVeyMethodsConvenor"]').click();
      await page.locator('#toggle-deckbuilder').click();
      await page.locator('#deckbuilder-drawer.is-open').waitFor();
      assert.equal(await page.locator('#deck-format').inputValue(), 'VANGUARD');
      assert.match(await page.locator('#deck-vanguard-slot').textContent(), /Dr\. Mara Vey/i);

      await page.locator('#deck-code-box').fill('# Blue Vanguard\n# FORMAT VANGUARD\n# VANGUARD base.DrMaraVeyMethodsConvenor\n1;base.FieldObserver\n1;base.UniversalCompendium');
      await page.locator('#deck-import-btn').click();
      assert.match(await page.locator('#deck-tab-main').textContent(), /Main \(2\/44\)/);

      await page.locator('#deck-share-btn').click();
      const vgdShareUrl = await page.locator('#deck-share-btn').getAttribute('data-share-url');
      await page.evaluate(() => localStorage.removeItem('omen_web_deck_v1'));
      await page.goto(vgdShareUrl, { waitUntil: 'networkidle' });
      await page.locator('#deckbuilder-drawer.is-open').waitFor();
      assert.equal(await page.locator('#deck-format').inputValue(), 'VANGUARD');
      assert.match(await page.locator('#deck-vanguard-slot').textContent(), /Dr\. Mara Vey/i);

      // Verify 1-copy Singleton cap in Vanguard
      await page.locator('#deck-code-box').fill('# FORMAT VANGUARD\n# VANGUARD base.DrMaraVeyMethodsConvenor\n2;base.FieldObserver');
      await page.locator('#deck-import-btn').click();
      assert.match(await page.locator('#deck-feedback').textContent(), /1-copy limit/i);

      await page.locator('#deck-clear-btn').click();
      assert.equal(new URL(page.url()).searchParams.has('deck'), false, 'Clearing deck should strip ?deck= query param');
      await page.locator('#close-deckbuilder').click();

      // 4. Meta Analytics page
      await page.goto(`${BASE_URL}/meta.html`, { waitUntil: 'networkidle' });
      assert.equal(await page.locator('#faction-standings-body tr').count(), 5);
      assert.equal(await page.locator('#matchup-matrix-body tr').count(), 5);
      assert.equal(await page.locator('#top-cards-body tr').count(), 6);
      const openBefore = await page.locator('#hg-open-out').textContent();
      await page.locator('[data-hg-deck="44"]').click();
      assert.equal(await page.locator('#hg-deck').inputValue(), '44');
      assert.notEqual(await page.locator('#hg-open-out').textContent(), openBefore);

      // 5. Rules: Edict, Oath, Vanguard, Shrapnel search + 6-Pack Sealed + §13.14 coverage
      await page.goto(`${BASE_URL}/rules.html`, { waitUntil: 'networkidle' });
      assert.match(await page.locator('#formats').textContent(), /OMEN Vanguard Format/i);
      assert.match(await page.locator('#formats').textContent(), /120-second/i);
      assert.match(await page.locator('#formats').textContent(), /6-Pack Sealed/i);
      assert.match(await page.locator('#damage').textContent(), /§13\.14/);
      await page.locator('#keyword-search').fill('Shrapnel');
      assert.equal(await page.locator('#keyword-list details:not([hidden])').count(), 1);
      await page.locator('#keyword-search').fill('Edict');
      assert.equal(await page.locator('#keyword-list details:not([hidden]) summary', { hasText: /^Edict$/ }).count(), 1);
      await page.locator('#keyword-search').fill('Oath');
      assert.equal(await page.locator('#keyword-list details:not([hidden]) summary', { hasText: /^Oath$/ }).count(), 1);

      // 6. Tutorial interactive widgets (Study & Ward)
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
