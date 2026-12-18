#!/usr/bin/env python3
"""Synchronise canonical card artwork from the repository Card Art/ directory (with optional raw-GitHub fallback)."""
import argparse
import json
import os
import pathlib
import shutil
import unicodedata
import urllib.parse
import urllib.request

PNG_SIG = b'\x89PNG\r\n\x1a\n'
RAW_GITHUB_BASE = 'https://raw.githubusercontent.com/pseudohuman92/omen-visual-assets/main/Card%20Art'


def is_valid_png(path: pathlib.Path) -> bool:
    if not path.is_file():
        return False
    with path.open('rb') as handle:
        return handle.read(8) == PNG_SIG


def candidate_keys(card: dict) -> list[str]:
    set_name, stable = card['id'].split('.', 1)
    return [
        f'{set_name}/{card["name"]}.png',
        f'{set_name}/{stable}.png',
        f'{set_name}/{card["id"]}.png',
    ]


def norm_key(value: str) -> str:
    return '/'.join(
        ''.join(ch for ch in unicodedata.normalize('NFKC', part).casefold() if ch.isalnum())
        for part in value.split('/')
    )


def match_entry(entries: list[tuple[str, pathlib.Path]], card: dict) -> pathlib.Path | None:
    keys = candidate_keys(card)
    for key in keys:
        folded = key.casefold()
        hits = [src for rel, src in entries if rel.casefold() == folded or rel.casefold().endswith('/' + folded)]
        if len(set(hits)) == 1:
            return hits[0]
    for key in keys:
        nk = norm_key(key)
        hits = [src for rel, src in entries if norm_key(rel) == nk or norm_key(rel).endswith('/' + nk)]
        if len(set(hits)) == 1:
            return hits[0]
    return None


def download_raw_github(rel_path: str, timeout: int = 30) -> bytes:
    encoded = '/'.join(urllib.parse.quote(part) for part in rel_path.split('/'))
    url = f'{RAW_GITHUB_BASE}/{encoded}'
    with urllib.request.urlopen(url, timeout=timeout) as resp:
        data = resp.read()
    if not data.startswith(PNG_SIG):
        raise ValueError(f'Not a valid PNG: {url}')
    return data


def main() -> int:
    script_dir = pathlib.Path(__file__).resolve().parent
    repo_root = script_dir.parent

    parser = argparse.ArgumentParser(description='Sync OMEN card artwork into Website assets/card-images/.')
    parser.add_argument('--dest', type=pathlib.Path, default=script_dir, help='Target website directory (default: Website/)')
    parser.add_argument('--source', type=pathlib.Path, default=repo_root / 'Card Art', help='Local Card Art/ source directory')
    parser.add_argument(
        '--database',
        type=pathlib.Path,
        default=pathlib.Path(os.environ.get('OMEN_CARD_DATABASE', (repo_root / 'Guides/omen_cards.json') if (repo_root / 'Guides/omen_cards.json').is_file() else (repo_root.parent / 'Guides/omen_cards.json'))),
        help='Path to omen_cards.json',
    )
    parser.add_argument(
        '--raw-github',
        action='store_true',
        help='Allow fallback download from raw.githubusercontent.com/pseudohuman92/omen-visual-assets/main/Card Art/',
    )
    args = parser.parse_args()

    dest_root = args.dest.resolve()
    images_dir = dest_root / 'assets/card-images'
    images_dir.mkdir(parents=True, exist_ok=True)

    db_path = args.database
    if not db_path.is_file():
        db_path = dest_root / 'assets/omen_cards.json'
    cards = json.loads(db_path.read_text(encoding='utf-8'))['cards']

    source_entries: list[tuple[str, pathlib.Path]] = []
    if args.source.is_dir():
        for subdir in ('base', 'set2', 'set3', 'token', 'placeholders'):
            folder = args.source / subdir
            if folder.is_dir():
                for png in folder.rglob('*.png'):
                    source_entries.append((png.relative_to(args.source).as_posix(), png))

    existing_entries = [(p.relative_to(images_dir).as_posix(), p) for p in images_dir.rglob('*.png')]
    report: dict[str, dict] = {}

    for card in cards:
        rel_target = candidate_keys(card)[0]
        target = images_dir / rel_target
        if is_valid_png(target):
            report[card['id']] = {'status': 'cached', 'path': rel_target}
            continue

        src = match_entry(source_entries, card) or match_entry(existing_entries, card)
        if src and is_valid_png(src):
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, target)
            report[card['id']] = {'status': 'synced-local', 'source': src.name, 'path': rel_target}
            continue

        if args.raw_github:
            try:
                data = download_raw_github(rel_target)
                target.parent.mkdir(parents=True, exist_ok=True)
                tmp = target.with_suffix('.tmp')
                tmp.write_bytes(data)
                tmp.replace(target)
                report[card['id']] = {'status': 'synced-raw-github', 'path': rel_target}
                continue
            except Exception as exc:
                report[card['id']] = {'status': 'download-error', 'error': str(exc)}
                continue

        report[card['id']] = {'status': 'missing', 'candidates': candidate_keys(card)}

    missing = sum(not is_valid_png(images_dir / candidate_keys(c)[0]) for c in cards)
    manifest = {
        'total': len(cards),
        'available': len(cards) - missing,
        'missing': missing,
        'source': str(args.source),
        'rawGithubFallback': args.raw_github,
        'cards': report,
    }
    (dest_root / 'assets/artwork-sync.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    print(f'Artwork available: {len(cards) - missing} of {len(cards)}')
    return 1 if missing else 0


if __name__ == '__main__':
    raise SystemExit(main())
