"""Build the standalone GitHub Pages game from the editable files in dist."""

import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "dist"


def data_uri(filename, mime):
    data = base64.b64encode((SOURCE / filename).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


def build():
    html = (SOURCE / "index.html").read_text(encoding="utf-8")
    icon = data_uri("mark.svg", "image/svg+xml")
    html = html.replace('"mark.svg"', f'"{icon}"')
    styles = (SOURCE / "styles.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="styles.css">', f"<style>\n{styles}\n</style>")

    script_tag = re.compile(r'^  <script src="([^"]+)" defer></script>\n', re.MULTILINE)
    image = data_uri("play-forms.webp", "image/webp")
    scripts = []
    for name in script_tag.findall(html):
        code = (SOURCE / name).read_text(encoding="utf-8")
        code = code.replace('src="play-forms.webp"', f'src="{image}"')
        scripts.append(f"<script>\n{code}\n</script>")

    html = script_tag.sub("", html)
    html = html.replace("</body>", "\n".join([*scripts, "</body>"]))
    (ROOT / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build()
