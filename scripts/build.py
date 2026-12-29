"""Build Little Rounds as a standalone page or a hosted site."""

import argparse
import base64
import hashlib
import json
from datetime import date
from html import escape
from pathlib import Path
from string import Template

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
CONTENT = ROOT / "content"
OUTPUT = ROOT / "index.html"
CATALOG_DAILY_FROM = "2026-12-08"
FONTS = (
    ("Bricolage Grotesque", "bricolage-grotesque", "500 800"),
    ("DM Sans", "dm-sans", "400 700"),
)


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
    if dates[-1] >= CATALOG_DAILY_FROM:
        raise ValueError("New puzzles are published immediately. Remove the dated rollout edition.")
    rotation["catalogFrom"] = CATALOG_DAILY_FROM
    for deck in [rotation["legacy"], *(edition["caseIds"] for edition in editions)]:
        if not deck or len(deck) != len(set(deck)) or not set(deck) <= known:
            raise ValueError("A rotation is empty or contains a duplicate or unknown case.")
    questions = read_records("questions", known)
    return {"banks": banks, "rotation": rotation, "puzzles": puzzles, "questions": questions}


def load_learning(catalog):
    """Attach editorial notes by ID without duplicating the questions in the hosted game."""
    folder = CONTENT / "learning"
    puzzles = [case for bank in catalog["banks"].values() for case in bank] + catalog["puzzles"]
    puzzle_ids = {item["id"] for item in puzzles}
    items = puzzles + catalog["questions"]
    known = {item["id"] for item in items}
    learning = {}
    for name, ids in (("puzzles", puzzle_ids), ("questions", known - puzzle_ids)):
        batch = read_json(folder / f"{name}.json")
        if set(batch) != ids:
            raise ValueError(f"Check learning notes in {name}.json for {sorted(set(batch) ^ ids)}")
        learning.update(batch)
    for item in items:
        key = item["id"]
        question = item["followup"]
        entry = learning[key]
        related = entry["related"]
        pool = puzzle_ids if key in puzzle_ids else known
        if len(related) != 2 or len(set(related)) != 2 or not set(related) <= pool - {key}:
            raise ValueError(f"{key} needs two distinct related items")
        if key in puzzle_ids and entry.get("clue") not in range(1, 6):
            raise ValueError(f"{key} needs a distinguishing clue")
        reasons = entry["reasons"]
        if len(reasons) != len(question["options"]) or reasons[question["correct"]] is not None:
            raise ValueError(f"Check the order of the choice notes for {key}")
        for i, reason in enumerate(reasons):
            if i != question["correct"] and (not isinstance(reason, str) or not reason.strip()):
                raise ValueError(f"{key} needs a reason for choice {i + 1}")
    return learning


def json_bytes(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").encode("utf-8")


def choice_keys(catalog):
    """Keep published numeric keys stable. New options use a key independent of position."""
    legacy = read_json(CONTENT / "legacy-choices.json")
    changed = {}
    items = [case for bank in catalog["banks"].values() for case in bank]
    for item in items + catalog["puzzles"] + catalog["questions"]:
        key = item["id"]
        original = legacy.get(key, [])
        question = item["followup"]
        keys = []
        for index, text in enumerate(question["options"]):
            # A changed verdict must not silently regrade the original response.
            identity = [key, text, index == question["correct"]]
            digest = hashlib.sha256(json_bytes(identity)).hexdigest()[:16]
            keys.append(original.index(digest) if digest in original else digest)
        if len(keys) != 3 or len(set(keys)) != 3:
            raise ValueError(f"{key} needs three distinct choice keys")
        if keys != [0, 1, 2]:
            changed[key] = keys
    return changed


ORIGIN = "https://playlittlerounds.com"
PAGES = {
    "/": (
        "Little Rounds · Daily pediatric physiotherapy puzzle",
        "Little Rounds is a free daily puzzle dedicated to pediatric physiotherapy. Solve a fictional case in up to five clues, then choose the next step for the child.",
    ),
    "/how-to-play/": (
        "How to play Little Rounds · Pediatric physiotherapy puzzle",
        "Read a family’s question and the first clue from Little Rounds. See how guesses affect your score and what happens in the follow-up.",
    ),
    "/about/": (
        "About Little Rounds · A daily game for pediatric physiotherapists",
        "See how clinicians and students use Little Rounds to practice pediatric physiotherapy, discuss a family’s question and check the evidence behind a decision.",
    ),
    "/examples/": (
        "Pediatric physiotherapy case examples · Little Rounds",
        "Practice clinical reasoning with two fictional cases. Identify a baby’s hand movement and compare two children’s effort on the same bike ride.",
    ),
}


def page_head(path, hosted):
    title, description = PAGES[path]
    url = ORIGIN + path
    discovery = ""
    if hosted:
        site_id = ORIGIN + "/#website"
        page = {
            "@type": "AboutPage" if path == "/about/" else "WebPage",
            "name": title, "url": url, "description": description, "inLanguage": "en",
            "isPartOf": {"@id": site_id},
        }
        graph = [page]
        game_id = ORIGIN + "/#game"
        if path == "/":
            graph.append({"@type": "WebSite", "@id": site_id, "url": url, "name": "Little Rounds"})
            page["mainEntity"] = {
                "@type": "Game", "@id": game_id, "name": "Little Rounds", "url": url,
                "description": description, "isAccessibleForFree": True, "inLanguage": "en",
                "audience": {"@type": "Audience", "audienceType": "Pediatric physical therapists and students"},
                "sameAs": "https://github.com/MGaulia/little-rounds",
                "subjectOf": [{"@id": ORIGIN + route} for route in PAGES if route != "/"],
            }
        else:
            page.update({"@id": url, "about": {"@id": game_id}})
            if path == "/about/":
                page["mainEntity"] = {"@id": game_id}
        data = json_bytes({"@context": "https://schema.org", "@graph": graph}).decode("utf-8")
        discovery = (f'<link rel="canonical" href="{url}">\n'
                     '  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">\n'
                     '  <link rel="manifest" href="/manifest.webmanifest">\n'
                     '  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n'
                     '  <meta name="apple-mobile-web-app-title" content="Little Rounds">\n'
                     f'  <script type="application/ld+json">{data}</script>')
        if path == "/":
            discovery += '\n  <meta name="google-site-verification" content="QocEVUC0Ta_x7lbZ-fRD24_BFb3zkUHuo8mwYmCUg8c" />'
            discovery += '\n  <link rel="help" href="/how-to-play/">'
            discovery += '\n  <link rel="privacy-policy" href="/how-to-play/#privacy">'
    return Template((SOURCE / "page-head.html").read_text(encoding="utf-8")).substitute(
        title=escape(title), description=escape(description), url=url, discovery=discovery,
        favicon="/favicon.svg" if hosted else asset_uri("mark.svg", "image/svg+xml"),
        image=ORIGIN + "/little-rounds.jpg?v=soft-blocks",
        alt="Little Rounds, a daily puzzle for pediatric physios. A child jumps to catch a red ball.",
    ).rstrip()


def public_assets(fonts, styles):
    """Only public documents belong in the sitemap. Game states share the home URL."""
    sitemap = "\n".join(f"  <url><loc>{ORIGIN}{path}</loc></url>" for path in PAGES)
    assets = {
        "favicon.svg": (SOURCE / "assets" / "mark.svg").read_bytes(),
        "robots.txt": f"User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n".encode(),
        "sitemap.xml": ('<?xml version="1.0" encoding="UTF-8"?>\n'
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                        f'{sitemap}\n</urlset>\n').encode(),
    }
    # All public pages install the same game.
    icons = [
        {"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ]
    assets["manifest.webmanifest"] = json_bytes({
        "name": "Little Rounds", "short_name": "Little Rounds", "description": PAGES["/"][1],
        "id": "/", "start_url": "/", "scope": "/", "display": "standalone",
        "theme_color": "#fffcff", "background_color": "#fffcff", "icons": icons,
    })
    for name in ["apple-touch-icon.png", *(icon["src"].lstrip("/") for icon in icons)]:
        assets[name] = (SOURCE / "assets" / name).read_bytes()
    reading_page = Template((SOURCE / "reading-page.html").read_text(encoding="utf-8"))
    for path in PAGES:
        if path == "/":
            continue
        slug = path.strip("/")
        content = (SOURCE / f"{slug}.html").read_text(encoding="utf-8")
        nav_url, nav_label = "/how-to-play/", "How to play"
        if path == "/how-to-play/":
            nav_url, nav_label = "#privacy", "Privacy"
            sample = read_json(CONTENT / "puzzles" / "pediatric-balance-scale.json")
            content = Template(content).substitute(
                sample_question=escape(sample["question"]), sample_clue=escape(sample["clues"][0]["text"]),
            )
        assets[f"{slug}/index.html"] = reading_page.substitute(
            head=page_head(path, True), fonts=fonts, styles=styles, content=content.rstrip(),
            nav_url=nav_url, nav_label=nav_label,
        ).encode("utf-8")
    return assets


def daily_covers(catalog, assets, hosted):
    """Keep the cover with the saved puzzle, independent of rotation order."""
    titles = read_json(CONTENT / "covers.json")
    expected = {p["id"] for bank in catalog["banks"].values() for p in bank}
    expected.update(p["id"] for p in catalog["puzzles"])
    folder = SOURCE / "assets" / "covers"
    for label, ids in (("titles", set(titles)), ("illustrations", {p.stem for p in folder.glob("*.webp")})):
        if ids != expected:
            raise ValueError(f"Check daily cover {label} for {sorted(ids ^ expected)}")

    covers = {}
    for key, title in titles.items():
        if not isinstance(title, str) or not title.strip():
            raise ValueError(f"{key} needs a daily cover title.")
        if hosted:
            image = (folder / f"{key}.webp").read_bytes()
            name = f"covers/{hashlib.sha256(image).hexdigest()[:12]}.webp"
            assets[name] = image
            src = "/" + name
        else:
            src = asset_uri(f"covers/{key}.webp", "image/webp")
        covers[key] = {"title": title, "src": src}
    return covers


def build(hosted=False):
    catalog = load_catalog()
    catalog["learning"] = load_learning(catalog)
    # Progress can be saved before the standalone Clinic questions are fetched.
    catalog["choiceKeys"] = choice_keys(catalog)
    assets = {}
    catalog["covers"] = daily_covers(catalog, assets, hosted)
    if hosted:
        assets["little-rounds.jpg"] = (SOURCE / "assets" / "little-rounds.jpg").read_bytes()
        questions = catalog.pop("questions")
        for question in questions:
            question["learning"] = catalog["learning"].pop(question["id"])
        question_file = json_bytes(questions)
        name = f"clinic-questions.{hashlib.sha256(question_file).hexdigest()[:12]}.json"
        assets[name] = question_file
        catalog.update(questionFile=name, questionIds=[question["id"] for question in questions])

    font_rules = []
    for family, slug, weights in FONTS:
        font_path = f"fonts/{slug}.woff2"
        license_path = f"fonts/{slug}-OFL.txt"
        if hosted:
            for path in (font_path, license_path):
                assets[path] = (SOURCE / "assets" / path).read_bytes()
            url = "/" + font_path
        else:
            url = asset_uri(font_path, "font/woff2")
        font_rules.append(
            f'@font-face {{ font-family: "{family}"; src: url("{url}") format("woff2"); '
            f'font-style: normal; font-weight: {weights}; font-display: swap; }}'
        )

    template = Template((SOURCE / "index.html").read_text(encoding="utf-8"))
    fonts = "\n".join(font_rules)
    styles = (SOURCE / "styles.css").read_text(encoding="utf-8")
    if hosted:
        assets.update(public_assets(fonts, styles))
    page = template.substitute(
        head=page_head("/", hosted),
        help_link='<a href="/how-to-play/">How to play Little Rounds</a>' if hosted else "",
        guide_links=(
            '<p class="guide-links">'
            '<a href="/how-to-play/#sample-case" target="_blank" rel="noopener noreferrer">Sample case and scoring'
            '<span class="sr"> (opens in a new tab)</span></a>'
            '<a href="/how-to-play/#privacy" target="_blank" rel="noopener noreferrer">Privacy and how to opt out'
            '<span class="sr"> (opens in a new tab)</span></a></p>'
        ) if hosted else "",
        home_links=(
            '<a href="/examples/">Worked cases</a>'
            '<a href="/about/">About Little Rounds</a>'
        ) if hosted else "",
        icon=asset_uri("mark.svg", "image/svg+xml"),
        fireworks=(SOURCE / "assets" / "round-fireworks.svg").read_text(encoding="utf-8"),
        fonts=fonts, styles=styles,
        catalog=json_bytes(catalog).decode("utf-8"),
        engine=(SOURCE / "engine.js").read_text(encoding="utf-8"),
        study="\n".join((SOURCE / file).read_text(encoding="utf-8") for file in ("study.js", "study-view.js")),
        app=(SOURCE / "app.js").read_text(encoding="utf-8"),
    )
    return page.encode("utf-8"), assets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if the published file differs from the sources")
    parser.add_argument("--output", type=Path, default=OUTPUT, help="write to this file (default: repository index.html)")
    parser.add_argument("--hosted", action="store_true", help="write shared fonts and standalone questions beside the HTML")
    args = parser.parse_args()
    page, assets = build(args.hosted)
    files = {args.output: page, **{args.output.parent / name: data for name, data in assets.items()}}
    if args.check:
        for path, data in files.items():
            if not path.is_file() or path.read_bytes() != data:
                parser.exit(1, f"{path} is out of date. Rebuild it without --check.\n")
        print("Published files match the sources.")
    else:
        for path, data in files.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)


if __name__ == "__main__":
    main()
