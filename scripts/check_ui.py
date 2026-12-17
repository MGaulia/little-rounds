"""Build the Pages artifact and run the project's Impeccable detector on it."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
import sys
from threading import Thread


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
LAUNCHER = ROOT / ".agents/skills/impeccable/scripts" / (
    "impeccable.cmd" if os.name == "nt" else "impeccable"
)
ROUTES = ("home", "daily", "practice", "questions", "sources", "sessions", "bookmarks", "review", "archive")
GUIDES = ("how-to-play", "about")


def detect(*targets):
    subprocess.run(
        [str(LAUNCHER), "detect", *targets],
        cwd=ROOT,
        env={**os.environ, "IMPECCABLE_NO_TELEMETRY": "1"},
        check=True,
    )


def main():
    subprocess.run(
        [sys.executable, "scripts/build.py", "--hosted", "--output", "dist/index.html"],
        cwd=ROOT, check=True,
    )
    detect("dist/index.html", *(f"dist/{guide}/index.html" for guide in GUIDES))

    handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            origin = f"http://127.0.0.1:{server.server_port}"
            urls = [f"{origin}/#{route}" for route in ROUTES]
            urls.extend(f"{origin}/{guide}/" for guide in GUIDES)
            for viewport in ("390x844", "1440x900"):
                print(f"Impeccable at {viewport}: {', '.join(ROUTES + GUIDES)}", flush=True)
                detect("--viewport", viewport, *urls)
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
