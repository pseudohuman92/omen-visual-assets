---
name: Omen website
description: Made to be played. Not purchased.
colors:
  primary: "#f8b83a"
  primary-hover: "#ffd166"
  ember: "#d44d3a"
  background: "#0b0a18"
  panel: "#151329"
  panel-raised: "#1e1b38"
  paper: "#eae4d9"
  muted: "#a6a3bd"
  focus: "#22eeff"
  parallax: "#3adcf2"
  strain: "#3cd97c"
  covenant: "#bc72ff"
  ash: "#ff5a47"
  pale-court: "#f8b83a"
  neutral: "#b5b2c2"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(40px, 5vw, 78px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
  label:
    fontFamily: "Barlow, Arial, sans-serif"
    fontSize: "14px"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
spacing:
  compact: "8px"
  standard: "16px"
  group: "24px"
  section-gap: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#0b0a18"
    height: "48px"
    padding: "0 21px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-quiet:
    textColor: "#eae4d9"
  archive-control:
    backgroundColor: "{colors.panel-raised}"
    textColor: "#fbf6ec"
    height: "44px"
    padding: "10px"
---

# Design System: Omen website

## Overview

**Creative North Star: "The Occult Industrial Field Manual"**

A contemporary occult-industrial field manual: grounded, cinematic and restrained. The world is atmospheric; the game is understandable; the interface is effortless. Use original client imagery and the shared visual language in Guides/OMEN_Visual_Aesthetic_Guidelines.md. Preserve moral ambiguity and modern realism rather than generic medieval fantasy.

The homepage persuades, the archive operates, and learning pages teach. Visual density follows the task, not a single repeated layout. Preserve the existing identity while improving clarity.

**Key Characteristics:**
- Authentic game imagery
- Condensed editorial typography
- Midnight-indigo obsidian surfaces and warm parchment text
- Vibrant Sunset-Gold CTAs and jewel-toned faction accents
- Accessible, predictable interaction

The frontmatter records representative values from Website/styles.css and Website/app.js; prose establishes forward-looking requirements. Where legacy CSS conflicts with these requirements, correct it during implementation rather than treating drift as a new standard.

## Colors

Radiant Sunset-Gold (`#f8b83a` / `#e8a638`) paired with deep obsidian ink (`#0b0a18`) leads primary actions; warm parchment on midnight-indigo obsidian (`#0b0a18` / `#151329`) establishes the reading surface. Electric cyan (`#22eeff`) identifies keyboard focus and interactive links. Muted slate text (`#a6a3bd`) is secondary only and passes WCAG AA contrast checks.

Faction accents retain their canonical identity: Parallax (electric telemetry cyan `#3adcf2`), The Primordial Strain (vivid emerald-verdigris `#3cd97c`), The Hollow Covenant (royal mortuary amethyst `#bc72ff`), The Ash Front (blazing ember crimson `#ff5a47`), The Pale Court (vibrant Sunset-Gold `#f8b83a` / `#e8a638`), and factionless (warm silver-slate `#b5b2c2`). Use original insignia and text alongside colour. Faction red is not interchangeable with error or primary-action semantics.

**The Colour Discipline Rule.** Keep the midnight-obsidian foundation disciplined; jewel-toned faction colour identifies content rather than washing entire screens. Target WCAG AA contrast (4.5:1 normal text, 3:1 large text and relevant control boundaries); adjust foregrounds where existing tokens fail.

## Typography

Barlow Condensed is the display voice; Barlow is the reading and interaction voice. Monospace is reserved for numerical or technical data, not decorative dossier labels.

Use compact responsive display headings with natural wrapping, 700–800 weight and approximately 1 line height. Body text must be 16–18px with comfortable line spacing; aim for 65–75 characters per line in rules and lore. Navigation and controls should be 14–16px; metadata 12–14px, never at the expense of readability. Keep headings concise and avoid excessive uppercase or tracking. Original logos are exempt from prose casing.

## Layout

Use the existing responsive grid and spacing rhythm. The homepage uses asymmetric text and authentic gameplay imagery (2:3 desktop columns, single column at 850px). Section containers use generous horizontal gutters, reduced on narrow screens. Keep the main action visible and avoid fixed-height text containers.

The archive prioritises search, faction selection and card type; advanced filters use disclosure. Learning paths separate beginner lessons, crossover guides and rules reference. Faction showcases pair representative artwork with concise strategic explanation. Preserve deep links and predictable navigation. At 480px and below, allow single-column card layouts; never require horizontal scrolling for core tasks.

## Elevation & Depth

Use tonal separation, restrained borders and original atmospheric imagery. Keep reading and operational surfaces flat by default. Hero overlays may darken artwork for legibility but must not obscure text or create duplicate background copy. Reserve stronger separation for dialogs and genuinely overlapping layers. Motion should communicate state, not decorate; respect prefers-reduced-motion.

## Shapes

Prefer restrained rectilinear forms, thin borders and the existing card artwork proportions (5:7). Avoid arbitrary pill-shaped containers and repeated nested panels. Controls must have at least 44px usable targets; allow height to grow when labels wrap.

## Components

### Buttons and navigation
Primary buttons use rust with warm light text, quiet links use restrained text emphasis. Preserve visible focus, hover and disabled states. Use links for navigation and buttons for actions. Sticky navigation must not obscure anchored headings; mobile menus must expose expanded state.

### Archive filters and cards
Use labelled search, faction checkboxes with original insignia, advanced disclosure, sort and gallery/list controls. Show active selection without relying on colour alone. Preserve shareable filter and card URLs. Cards expose name, type, Essence, Knowledge, abilities and availability; generated-only cards are clearly distinguished. Use original art and appropriate card-back fallbacks. Render recognised card symbols with accessible equivalents. Announce result counts, not entire result grids.

### Dialogs
Card detail dialogs must have an accessible name, Escape dismissal, focus containment and restoration. Transformation navigation must support returning to the previous card. Provide meaningful recovery for invalid links and unavailable data.

### Learning and faction components
Use native expandable explanations, authentic tutorial screenshots, clear captions and verified card examples. Preserve all crossover guides and the full rules reference. Quiz progress and results must remain readable and link to the corresponding faction gameplay showcase.

## Do's and Don'ts

### Do
- Do use Impeccable for website design.
- Do write Omen in prose, not OMEN; preserve original logo artwork.
- Do use original client imagery and verify asset paths in the merged repository.
- Do keep approved design separate from verified runtime and check card examples against Guides/omen_cards.json and rules against Guides/OMEN_Rules_Reference.md.
- Do test desktop, tablet and mobile, keyboard navigation, focus, contrast, reduced motion, empty and error states before shipping.
- Do run Website/check-site.py against the assembled site and validate JavaScript and deployment changes.
- Do preserve free access, no dedicated resource cards and unlimited AI draft messaging without overstating implementation.

### Don't
- Don't introduce fictional artwork or gameplay claims.
- Don't use generic medieval fantasy, neon gradients, decorative glass, excessive panels or scrolling tickers.
- Don't hide essential information behind hover, rely on colour alone, or clip text behind backgrounds.
- Don't append competing CSS overrides when an existing rule can be corrected.
- Don't claim browser, accessibility or deployment verification without actual evidence.
