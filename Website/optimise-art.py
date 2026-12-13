"""Generate web-only WebP derivatives (and optionally prune unreferenced raw PNGs); never modify original client assets."""
import argparse
import json
import re
from pathlib import Path
from urllib.parse import unquote
from PIL import Image


def referenced_card_images(root: Path) -> set[Path]:
    """Return raw assets/card-images/*.png paths explicitly referenced in static HTML."""
    kept: set[Path] = set()
    pattern = re.compile(r'assets/card-images/[^\s"\'<>)]+\.png', re.IGNORECASE)
    for html_path in root.rglob('*.html'):
        text = html_path.read_text(encoding='utf-8', errors='ignore')
        for raw in pattern.findall(text):
            kept.add((root / unquote(raw)).resolve())
    return kept


def main() -> int:
    parser = argparse.ArgumentParser(description='Generate optimised WebP card illustrations for OMEN Website.')
    parser.add_argument('site_root', nargs='?', default='_site', help='Assembled website directory (default: _site)')
    parser.add_argument(
        '--prune-raw',
        action='store_true',
        help='Remove redundant raw assets/card-images/*.png files once WebP derivatives exist (keeping any PNGs directly referenced in static HTML).',
    )
    args = parser.parse_args()

    root = Path(args.site_root).resolve()
    assets = root / 'assets'
    cards = json.loads((assets / 'omen_cards.json').read_text(encoding='utf-8'))['cards']
    manifest: dict[str, dict[str, str]] = {}

    for card in cards:
        src = assets / 'card-images' / card['id'].split('.')[0] / (card['name'] + '.png')
        if not src.is_file():
            continue
        entry: dict[str, str] = {}
        with Image.open(src) as im:
            for kind, width in [('thumb', 420), ('detail', 1200)]:
                dst = assets / 'web-art' / kind / (card['id'] + '.webp')
                dst.parent.mkdir(parents=True, exist_ok=True)
                image = im.copy()
                image.thumbnail((width, width * 2))
                image.save(dst, 'WEBP', quality=82, method=4)
                entry[kind] = dst.relative_to(root).as_posix()
        manifest[card['id']] = entry

    (assets / 'artwork-web.json').write_text(json.dumps(manifest), encoding='utf-8')

    pruned = 0
    if args.prune_raw:
        kept_raw = referenced_card_images(root)
        images_dir = assets / 'card-images'
        if images_dir.is_dir():
            for png in sorted(images_dir.rglob('*.png')):
                if png.resolve() not in kept_raw:
                    png.unlink()
                    pruned += 1
            for sub in sorted(images_dir.rglob('*'), reverse=True):
                if sub.is_dir() and not any(sub.iterdir()):
                    sub.rmdir()

    print(f'Optimised card illustrations: {len(manifest)} (pruned raw PNGs: {pruned})')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
