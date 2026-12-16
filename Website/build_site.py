#!/usr/bin/env python3
"""Zero-dependency static template & asset-partial builder + drift checker for the OMEN Website.

Single sources of truth:
  - Website/_partials/{head,header,footer}.html  (shared chrome & SEO/OG/Twitter tags)
  - Website/data/pages.json                      (metadata & script config for 10 primary routes)
  - Website/data/learn_guides.json               (structured content for 11 TCG crossover guides)
  - Website/templates/learn_guide.html           (shared template rendering all 11 learn-*.html routes)
  - Website/styles/*.css                         (modular CSS partials assembled into Website/styles.css)
  - Website/scripts/*.js                         (modular JS partials assembled into Website/app.js)

All 21 public .html routes stay URL-identical at Website/*.html for GitHub Pages (pages.yml).

Usage:
    python3 Website/build_site.py          # Render partials, crossover guides, styles.css & app.js in place
    python3 Website/build_site.py --check  # Verify all 21 HTML routes + styles.css + app.js match sources
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path
from typing import Any

SITE_BASE_URL = "https://pseudohuman92.github.io/omen-card-game"
DEFAULT_OG_IMAGE = f"{SITE_BASE_URL}/assets/client/tutorial/screenshots/01-board-overview.jpg"
DEFAULT_OG_IMAGE_ALT = "Omen Dark Low Fantasy competitive digital card game battlefield"

STYLE_PARTIALS: tuple[str, ...] = (
    "tokens.css",
    "layout.css",
    "cards.css",
    "codex.css",
    "deckbuilder.css",
    "widgets.css",
    "meta.css",
)
SCRIPT_PARTIALS: tuple[str, ...] = (
    "catalog.js",
    "deck_share.js",
    "filters.js",
    "api.js",
)

CARD_MODAL_HTML = """

  <div class="modal" id="card-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-backdrop" data-close="true"></div>
    <div class="modal-panel">
      <button class="modal-close" type="button" data-close="true" aria-label="Close">×</button>
      <div id="modal-body"></div>
    </div>
  </div>"""

UNEXPANDED_TOKEN_RE = re.compile(r"\{\{[A-Z0-9_]+\}\}")


def _escape_attr(value: str) -> str:
    return html.escape(value, quote=True)


def _escape_text(value: str) -> str:
    return html.escape(value, quote=False)


def _render_template(template: str, mapping: dict[str, str], label: str) -> str:
    rendered = template
    for key, value in mapping.items():
        rendered = rendered.replace(f"{{{{{key}}}}}", value)
    leftover = UNEXPANDED_TOKEN_RE.findall(rendered)
    if leftover:
        raise ValueError(f"Unexpanded template placeholder(s) in {label}: {sorted(set(leftover))}")
    return rendered


def _load_partials(website_dir: Path) -> dict[str, str]:
    partials_dir = website_dir / "_partials"
    partials: dict[str, str] = {}
    for name in ("head", "header", "footer"):
        path = partials_dir / f"{name}.html"
        if not path.is_file():
            raise FileNotFoundError(f"Missing required partial: {path}")
        partials[name] = path.read_text(encoding="utf-8").rstrip("\n")
    return partials


def _render_head(partials: dict[str, str], meta: dict[str, Any]) -> str:
    extra_styles = "".join(
        f'\n  <link rel="stylesheet" href="{_escape_attr(css)}">'
        for css in meta.get("extra_styles", [])
    )
    return _render_template(
        partials["head"],
        {
            "TITLE": _escape_text(meta["title"]),
            "DESCRIPTION": _escape_attr(meta["description"]),
            "CANONICAL_URL": _escape_attr(meta["canonical_url"]),
            "OG_TITLE": _escape_attr(meta.get("og_title") or meta["title"]),
            "OG_DESCRIPTION": _escape_attr(meta.get("og_description") or meta["description"]),
            "OG_IMAGE": _escape_attr(meta.get("og_image") or DEFAULT_OG_IMAGE),
            "OG_IMAGE_ALT": _escape_attr(meta.get("og_image_alt") or DEFAULT_OG_IMAGE_ALT),
            "TWITTER_TITLE": _escape_attr(meta.get("twitter_title") or meta.get("og_title") or meta["title"]),
            "TWITTER_DESCRIPTION": _escape_attr(
                meta.get("twitter_description") or meta.get("og_description") or meta["description"]
            ),
            "EXTRA_STYLES": extra_styles,
        },
        label=f"head:{meta['filename']}",
    )


def _render_header(partials: dict[str, str], meta: dict[str, Any]) -> str:
    is_home = bool(meta.get("is_home"))
    nav_active = meta.get("nav_active")
    current_attr = ' aria-current="page"'
    return _render_template(
        partials["header"],
        {
            "BRAND_HREF": "#top" if is_home else "index.html",
            "CTA_HREF": "#download" if is_home else "index.html#download",
            "CURRENT_LORE": current_attr if nav_active == "lore.html" else "",
            "CURRENT_QUIZ": current_attr if nav_active == "quiz.html" else "",
            "CURRENT_FACTIONS": current_attr if nav_active == "factions.html" else "",
            "CURRENT_LEARN": current_attr if nav_active == "learn.html" else "",
            "CURRENT_CARDS": current_attr if nav_active == "cards.html" else "",
            "CURRENT_META": current_attr if nav_active == "meta.html" else "",
        },
        label=f"header:{meta['filename']}",
    )


def _render_scripts(scripts: list[dict[str, Any]]) -> str:
    lines: list[str] = []
    for entry in scripts:
        if "inline" in entry:
            lines.append(f"  <script>{entry['inline']}</script>")
        else:
            defer = " defer" if entry.get("defer") else ""
            lines.append(f'  <script src="{_escape_attr(entry["src"])}"{defer}></script>')
    return "\n\n" + "\n".join(lines) if lines else ""


def _render_footer(partials: dict[str, str], meta: dict[str, Any]) -> str:
    is_home = bool(meta.get("is_home"))
    modal_block = CARD_MODAL_HTML if meta.get("has_card_modal") else ""
    scripts_block = _render_scripts(meta.get("scripts", [{"src": "site.js"}]))
    return _render_template(
        partials["footer"],
        {
            "FOOTER_BRAND_HREF": "#top" if is_home else "index.html",
            "MODAL_BLOCK": modal_block,
            "SCRIPTS_BLOCK": scripts_block,
        },
        label=f"footer:{meta['filename']}",
    )


def _render_comparison_cards(items: list[dict[str, str]]) -> str:
    blocks: list[str] = []
    for item in items:
        blocks.append(
            "            <article class=\"comparison-card\">\n"
            "              <details class=\"comparison-detail\">\n"
            f"                <summary><span class=\"comparison-title\">{_escape_text(item['title'])}</span>"
            f"<span class=\"comparison-summary\">{_escape_text(item['summary'])}</span>"
            "<span class=\"comparison-action\">Explanation &amp; example</span></summary>\n"
            "                <div class=\"comparison-expanded\">\n"
            f"                  <p>{_escape_text(item['explanation'])}</p>\n"
            f"                  <p class=\"comparison-example\"><b>Example:</b> {_escape_text(item['example'])}</p>\n"
            "                </div>\n"
            "              </details>\n"
            "            </article>"
        )
    return "\n".join(blocks)


def _render_crossover_grid_items(guides: list[dict[str, Any]], exclude_filename: str | None = None, indent: str = "        ") -> str:
    blocks: list[str] = []
    for guide in guides:
        if exclude_filename and guide["filename"] == exclude_filename:
            continue
        blocks.append(
            f"{indent}<article>\n"
            f'{indent}  <h3><a href="{_escape_attr(guide["filename"])}">{_escape_text(guide["game_name"])} ↗</a></h3>\n'
            f"{indent}  <p>{_escape_text(guide['subtitle'])}</p>\n"
            f"{indent}</article>"
        )
    return "\n".join(blocks)


def _render_learn_guide(
    partials: dict[str, str],
    guide_template: str,
    guide: dict[str, Any],
    all_guides: list[dict[str, Any]],
) -> str:
    title = f"Learn Omen from {guide['game_name']} — Omen"
    meta: dict[str, Any] = {
        "filename": guide["filename"],
        "title": title,
        "description": guide["description"],
        "canonical_url": f"{SITE_BASE_URL}/{guide['filename']}",
        "og_title": title,
        "og_description": guide["description"],
        "og_image": DEFAULT_OG_IMAGE,
        "og_image_alt": DEFAULT_OG_IMAGE_ALT,
        "twitter_title": title,
        "twitter_description": guide["description"],
        "extra_styles": ["learn.css"],
        "nav_active": "learn.html",
        "is_home": False,
        "has_card_modal": False,
        "scripts": [{"src": "site.js"}],
    }
    first_paragraphs = "\n".join(f"          <p>{_escape_text(p)}</p>" for p in guide["first_turns"])
    rendered = _render_template(
        guide_template,
        {
            "HEAD": _render_head(partials, meta),
            "HEADER": _render_header(partials, meta),
            "FOOTER": _render_footer(partials, meta),
            "GAME_NAME": _escape_text(guide["game_name"]),
            "SUBTITLE": _escape_text(guide["subtitle"]),
            "SIMILARITIES_CARDS": _render_comparison_cards(guide["similarities"]),
            "DIFFERENCES_CARDS": _render_comparison_cards(guide["differences"]),
            "HABITS_TITLE": _escape_text(guide.get("habits_title") or "Change your habits"),
            "HABITS_BODY": _escape_text(guide["habits_body"]),
            "FIRST_TURNS_PARAGRAPHS": first_paragraphs,
            "NEXT_BODY": _escape_text(guide["next_body"]),
            "SOURCE_NOTE_HTML": guide["source_note_html"],
            "OTHER_GUIDES_CARDS": _render_crossover_grid_items(all_guides, exclude_filename=guide["filename"], indent="            "),
        },
        label=f"guide:{guide['filename']}",
    )
    return rendered.rstrip("\n") + "\n"


def _replace_marker_block(text: str, name: str, content: str) -> tuple[str, bool]:
    start_marker = f"<!-- @partial:{name} -->"
    end_marker = f"<!-- /@partial:{name} -->"
    pattern = re.compile(
        rf"{re.escape(start_marker)}.*?{re.escape(end_marker)}",
        re.DOTALL,
    )
    replacement = f"{start_marker}\n{content}\n{end_marker}"
    new_text, count = pattern.subn(lambda _m: replacement, text, count=1)
    return new_text, count == 1


def _bootstrap_primary_page_markers(text: str, filename: str) -> str:
    """Wrap <head>, <header>, <footer> (and learn-games grid) with @partial markers if missing."""
    out = text
    if "<!-- @partial:head -->" not in out:
        out = re.sub(
            r"<!doctype html>.*?</head>",
            "<!-- @partial:head -->\n<!-- /@partial:head -->",
            out,
            count=1,
            flags=re.DOTALL | re.IGNORECASE,
        )
    if "<!-- @partial:header -->" not in out:
        out = re.sub(
            r"[ \t]*<header class=\"topbar\">.*?</header>",
            "<!-- @partial:header -->\n<!-- /@partial:header -->",
            out,
            count=1,
            flags=re.DOTALL,
        )
    if "<!-- @partial:footer -->" not in out:
        out = re.sub(
            r"[ \t]*<footer class=\"footer\">.*?</html>\s*$",
            "<!-- @partial:footer -->\n<!-- /@partial:footer -->\n",
            out,
            count=1,
            flags=re.DOTALL,
        )
    if filename == "learn-games.html" and "<!-- @partial:crossover_grid -->" not in out:
        out = re.sub(
            r"(<div class=\"learn-grid guide-links\">).*?(</div>)",
            r"\1\n<!-- @partial:crossover_grid -->\n<!-- /@partial:crossover_grid -->\n      \2",
            out,
            count=1,
            flags=re.DOTALL,
        )
    return out


def _sync_asset_bundle(
    web: Path,
    subdir: str,
    partials: tuple[str, ...],
    output_name: str,
    *,
    check: bool,
    banner: str,
    errors: list[str],
) -> None:
    """Deterministically concatenate ordered CSS/JS partials into ``output_name`` or verify sync."""
    part_dir = web / subdir
    if not part_dir.is_dir():
        return
    chunks: list[str] = []
    missing: list[str] = []
    for fname in partials:
        part_path = part_dir / fname
        if not part_path.is_file():
            missing.append(f"{subdir}/{fname}")
        else:
            chunks.append(part_path.read_text(encoding="utf-8").rstrip("\n"))
    if missing:
        errors.append(f"{output_name}: missing source partial(s): {', '.join(missing)}")
        return
    ext = Path(output_name).suffix
    unmanaged = sorted({p.name for p in part_dir.glob(f"*{ext}")} - set(partials))
    if unmanaged:
        errors.append(f"{subdir}/: unmanaged partial(s) not listed in build_site.py: {', '.join(unmanaged)}")

    expected = f"{banner}\n\n" + "\n\n".join(chunks) + "\n"
    target = web / output_name
    if check:
        if not target.is_file():
            errors.append(f"{output_name}: missing generated asset bundle (run `python3 Website/build_site.py`)")
        elif target.read_text(encoding="utf-8") != expected:
            errors.append(
                f"{output_name}: out of sync with Website/{subdir}/ partials (run `python3 Website/build_site.py`)"
            )
    else:
        if not target.is_file() or target.read_text(encoding="utf-8") != expected:
            target.write_text(expected, encoding="utf-8")


def build_site(website_dir: Path | None = None, *, check: bool = False) -> tuple[list[str], int]:
    """Build or verify all 21 HTML pages plus modular CSS/JS bundles under ``website_dir``.

    Returns ``(errors, page_count)``.
    """
    web = (website_dir or Path(__file__).resolve().parent).resolve()
    partials = _load_partials(web)
    pages_data = json.loads((web / "data/pages.json").read_text(encoding="utf-8"))["pages"]
    guides_data = json.loads((web / "data/learn_guides.json").read_text(encoding="utf-8"))["guides"]
    guide_template = (web / "templates/learn_guide.html").read_text(encoding="utf-8").rstrip("\n")

    errors: list[str] = []
    managed_files: set[str] = set()

    # 1. Primary pages (partial-injected chrome & SEO metadata)
    for page_meta in pages_data:
        fname = page_meta["filename"]
        managed_files.add(fname)
        target = web / fname
        if not target.is_file():
            errors.append(f"{fname}: missing primary HTML file")
            continue
        original = target.read_text(encoding="utf-8")
        working = original if check else _bootstrap_primary_page_markers(original, fname)

        blocks: list[tuple[str, str]] = [
            ("head", _render_head(partials, page_meta)),
            ("header", _render_header(partials, page_meta)),
            ("footer", _render_footer(partials, page_meta)),
        ]
        if fname == "learn-games.html":
            blocks.append(("crossover_grid", _render_crossover_grid_items(guides_data, indent="        ")))

        missing_marker = False
        for block_name, rendered in blocks:
            working, found = _replace_marker_block(working, block_name, rendered)
            if not found:
                errors.append(f"{fname}: missing <!-- @partial:{block_name} --> markers")
                missing_marker = True

        if missing_marker:
            continue
        working = working.rstrip("\n") + "\n"
        if check:
            if working != original:
                errors.append(
                    f"{fname}: generated partial output is out of sync with Website/_partials/ or Website/data/ "
                    "(run `python3 Website/build_site.py`)"
                )
        elif working != original:
            target.write_text(working, encoding="utf-8")

    # 2. Crossover guides (100% generated from learn_guide.html + learn_guides.json)
    for guide in guides_data:
        fname = guide["filename"]
        managed_files.add(fname)
        target = web / fname
        expected = _render_learn_guide(partials, guide_template, guide, guides_data)
        if check:
            if not target.is_file():
                errors.append(f"{fname}: missing generated crossover guide")
            elif target.read_text(encoding="utf-8") != expected:
                errors.append(
                    f"{fname}: out of sync with Website/data/learn_guides.json & Website/templates/learn_guide.html "
                    "(run `python3 Website/build_site.py`)"
                )
        else:
            if not target.is_file() or target.read_text(encoding="utf-8") != expected:
                target.write_text(expected, encoding="utf-8")

    # 3. Verify no unmanaged root *.html routes exist in Website/
    actual_root_html = {p.name for p in web.glob("*.html")}
    unmanaged = sorted(actual_root_html - managed_files)
    if unmanaged:
        errors.append(f"Unmanaged root HTML route(s) not listed in Website/data/: {', '.join(unmanaged)}")

    # 4. Assemble or verify modular CSS (styles/*.css -> styles.css) and JS (scripts/*.js -> app.js) bundles
    _sync_asset_bundle(
        web,
        "styles",
        STYLE_PARTIALS,
        "styles.css",
        check=check,
        banner="/* AUTO-GENERATED by Website/build_site.py from styles/*.css — edit partials, then run build_site.py */",
        errors=errors,
    )
    _sync_asset_bundle(
        web,
        "scripts",
        SCRIPT_PARTIALS,
        "app.js",
        check=check,
        banner="/* AUTO-GENERATED by Website/build_site.py from scripts/*.js — edit partials, then run build_site.py */",
        errors=errors,
    )

    return errors, len(managed_files)


def check_site(website_dir: Path | None = None) -> list[str]:
    """Return any template/partial synchronization errors for ``website_dir``."""
    errors, _ = build_site(website_dir, check=True)
    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build or verify OMEN static website HTML from partials & templates.")
    parser.add_argument("--check", action="store_true", help="Verify generated HTML is 100% in sync without writing.")
    parser.add_argument("--dir", type=Path, default=None, help="Website directory (defaults to Website/).")
    args = parser.parse_args(argv)

    errors, count = build_site(args.dir, check=args.check)
    mode = "Checked" if args.check else "Built"
    print(f"{mode} {count} OMEN website HTML routes from partials & templates; {len(errors)} drift issue(s)")
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
