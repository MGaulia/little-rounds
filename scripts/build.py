"""Build the standalone Little Rounds game for GitHub Pages."""

import argparse
import base64
import json
from datetime import date
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
CONTENT = ROOT / "content"
OUTPUT = ROOT / "index.html"


def asset_uri(name, mime):
    data = (SOURCE / "assets" / name).read_bytes()
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_records(folder, known):
    records = []
    for path in sorted((CONTENT / folder).glob("*.json")):
        item = read_json(path)
        if item["id"] != path.stem or item["id"] in known:
            raise ValueError(f"{path.name} needs a unique ID matching its filename.")
        known.add(item["id"])
        records.append(item)
    return records


def load_catalog():
    banks = {path.stem: read_json(path) for path in sorted((CONTENT / "cases").glob("*.json"))}
    ids = [case["id"] for bank in banks.values() for case in bank]
    known = set(ids)
    if len(known) != len(ids):
        raise ValueError("Each case must have a unique ID across all banks.")

    rotation = read_json(CONTENT / "rotation.json")
    editions = rotation["editions"]
    if not editions or set(editions[-1]["caseIds"]) != known:
        raise ValueError("The last edition in rotation.json must cover the original case banks.")
    puzzles = read_records("puzzles", known)
    for path in sorted((CONTENT / "editions").glob("*.json")):
        edition = read_json(path)
        if path.stem != edition["from"]:
            raise ValueError(f"{path.name} must match its edition's start date.")
        editions.append(edition)

    dates = [edition["from"] for edition in editions]
    if (dates != sorted(set(dates))
            or any(date.fromisoformat(start).isoformat() != start for start in dates)):
        raise ValueError("Rotation start dates must be unique, ordered YYYY-MM-DD dates.")
    for deck in [rotation["legacy"], *(edition["caseIds"] for edition in editions)]:
        if not deck or len(deck) != len(set(deck)) or not set(deck) <= known:
            raise ValueError("A rotation is empty or contains a duplicate or unknown case.")
    questions = read_records("questions", known)
    return {"banks": banks, "rotation": rotation, "puzzles": puzzles, "questions": questions}


def build():
    # Escape '<' so even a literal closing script tag in a case is safe to embed.
    catalog = json.dumps(load_catalog(), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    styles = (SOURCE / "styles.css").read_text(encoding="utf-8")
    styles = styles.replace("__SPECTRAL_FONT__", asset_uri("fonts/spectral-semibold-latin.woff2", "font/woff2"))
    styles = styles.replace("__DM_SANS_FONT__", asset_uri("fonts/dm-sans-latin.woff2", "font/woff2"))
    # The fonts travel inside the standalone page, so their licenses travel with it.
    font_licenses = "\n".join(
        path.read_text(encoding="utf-8")
        for path in sorted((SOURCE / "assets" / "fonts").glob("*-OFL.txt"))
    )
    template = Template((SOURCE / "index.html").read_text(encoding="utf-8"))
    return template.substitute(
        icon=asset_uri("mark.svg", "image/svg+xml"),
        styles=f"/*\n{font_licenses}*/\n{styles}",
        catalog=catalog,
        engine=(SOURCE / "engine.js").read_text(encoding="utf-8"),
        app=(SOURCE / "app.js").read_text(encoding="utf-8"),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if the published file differs from the sources")
    parser.add_argument("--output", type=Path, default=OUTPUT, help="write to this file (default: repository index.html)")
    args = parser.parse_args()
    page = build().encode("utf-8")
    if args.check:
        if not args.output.is_file() or args.output.read_bytes() != page:
            parser.exit(1, "The published file is out of date. Run python3 scripts/build.py.\n")
        print("Published file matches the sources.")
    else:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_bytes(page)


if __name__ == "__main__":
    main()
