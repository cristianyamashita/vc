#!/usr/bin/env python3
"""Generate page/os/js/offline-manifest.js from files under page/."""

from __future__ import annotations

import hashlib
import json
import re
from html import unescape
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "page"
OUT = PAGE / "os" / "js" / "offline-manifest.js"

SKIP_DIRS = {"drafts", "__pycache__"}
SKIP_NAMES = {".ds_store", "license.txt", "thumbs.db"}
TEXT_SUFFIXES = {".html", ".js", ".css", ".webmanifest", ".json", ".svg"}
ATTR_RE = re.compile(
    r"""(?is)(?:src|href|poster|data-src|data-href)\s*=\s*["']([^"']+)["']"""
)
SRCSET_RE = re.compile(r"""(?is)srcset\s*=\s*["']([^"']+)["']""")
CSS_URL_RE = re.compile(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""")
IMPORT_RE = re.compile(r"""(?<![\w@])(?:import(?:\s*\(|\s+)|from\s+)['"]([^'"]+)['"]""")
CSS_IMPORT_RE = re.compile(r"""@import\s+['"]([^'"]+)['"]""")
ABS_RE = re.compile(r"""https?://[^\s"'<>)\\]+""")
GITHUB_PREFIXES = (
    "https://cristianyamashita.github.io/vc/page/",
    "http://cristianyamashita.github.io/vc/page/",
)
SKIP_HOSTS = {
    "github.com",
    "www.github.com",
    "w3.org",
    "www.w3.org",
    "developers.google.com",  # Documentation links, not runtime assets.
    "moveit.picknik.ai",
    "schema.org",
    "www.schema.org",
    "www.youtube.com",
    "youtube.com",
    "www.youtube-nocookie.com",
    "www.geospatial.jp",  # PLATEAU data credit.
    "www.openstreetmap.org",  # Attribution, not a runtime map service.
    "www.googletagmanager.com",
    "www.google.com",
    "www.google-analytics.com",
    "example.com",
    "fontawesome.com",
    "www.fontawesome.com",
    "duckduckgo.com",
    "icons.duckduckgo.com",
    "www.chessclub.com",
    "chessclub.com",
    "worldtimeapi.org",
    "api.open-meteo.com",
    "open-meteo.com",
    "cors-anywhere.herokuapp.com",
    "api.allorigins.win",
    "r.jina.ai",
}
BARE_HOST_OK = {"cdn.tailwindcss.com"}
CDN_FILE_RE = re.compile(
    r"\.(?:js|mjs|cjs|css|json|wasm|map|woff2?|ttf|otf|eot|png|jpe?g|gif|webp|svg|task|onnx|wasm)(?:$|\?)",
    re.I,
)


def posix(path: Path) -> str:
    return path.as_posix()


def skip_dir(path: Path) -> bool:
    return any(part in SKIP_DIRS for part in path.parts)


def clean_ref(raw: str) -> str:
    ref = unescape(raw).strip()
    ref = ref.split("\\")[0].strip()
    ref = ref.rstrip("\\.,);]")
    return unquote(ref)


def is_ignored_ref(ref: str) -> bool:
    if not ref:
        return True
    lower = ref.lower()
    return lower.startswith(
        ("#", "data:", "javascript:", "mailto:", "blob:", "about:", "chrome:", "file:")
    )


def local_from_abs(url: str) -> str | None:
    for prefix in GITHUB_PREFIXES:
        if url.startswith(prefix):
            rest = url[len(prefix) :].split("?")[0].split("#")[0]
            return rest or None
    return None


def host_of(url: str) -> str:
    try:
        return (urlparse(url).hostname or "").lower()
    except ValueError:
        return ""


def classify(rel: str) -> str:
    path = rel.replace("\\", "/").lstrip("./")
    lower = path.lower()
    if path.startswith(("http://", "https://")):
        return "cdn"
    # 3D models and the local MediaPipe runtime/models are big and optional,
    # so they belong in the "full" pack rather than in "core", which every
    # visitor who takes the collection offline downloads. So do long recordings.
    if lower.endswith((".onnx", ".glb", ".gltf", ".pack", ".ogg")) or path.startswith(
        ("models/", "assets/mediapipe/")
    ):
        return "models"
    if path.startswith("assets/images/wallpaper-thumbs/"):
        return "core"
    if path.startswith("assets/images/"):
        return "images"
    if lower.endswith(".html") and path not in {"os/index.html", "os/offline.html", "index.html"}:
        return "pages"
    return "core"


def is_cacheable_cdn(url: str) -> bool:
    if any(token in url for token in ("${", "{", "`", " ")):
        return False
    if not url.startswith("https://"):
        return False
    host = host_of(url)
    if not host or host in SKIP_HOSTS or host.endswith(".w3.org"):
        return False
    parsed = urlparse(url)
    path = parsed.path or ""
    if path in ("", "/") and host not in BARE_HOST_OK:
        return False
    if url.endswith(("=", "&", "?")):
        return False
    if path.endswith("/") and not CDN_FILE_RE.search(url):
        # Directory-style imports (ffmpeg/three examples) often 404 as GET.
        return False
    return True


def add_url(buckets: dict[str, set[str]], rel: str) -> None:
    if not rel:
        return
    if rel.startswith(("http://", "https://")):
        local = local_from_abs(rel)
        if local:
            add_url(buckets, local)
            return
        cleaned = rel.split("#")[0]
        if is_cacheable_cdn(cleaned):
            buckets["cdn"].add(cleaned)
        return
    path = rel.replace("\\", "/").lstrip("./").split("?")[0].split("#")[0]
    if not path or path.endswith("/"):
        return
    name = path.rsplit("/", 1)[-1].lower()
    if name in SKIP_NAMES or name.startswith("."):
        return
    buckets[classify(path)].add(path)


def resolve_ref(source: Path, raw: str) -> str | None:
    ref = clean_ref(raw)
    if is_ignored_ref(ref) or "${" in ref:
        return None
    if ref.startswith(("http://", "https://")):
        return ref.split("#")[0]
    rel_target = ref.split("?")[0].split("#")[0]
    if not rel_target:
        return None
    try:
        target = (source.parent / rel_target).resolve()
        rel = target.relative_to(PAGE.resolve())
    except (OSError, ValueError):
        return None
    return posix(rel)


def extract_from_text(source: Path, text: str, buckets: dict[str, set[str]]) -> None:
    found: list[str] = []
    found.extend(ATTR_RE.findall(text))
    for srcset in SRCSET_RE.findall(text):
        for part in srcset.split(","):
            token = part.strip().split()[0] if part.strip() else ""
            if token:
                found.append(token)
    found.extend(CSS_URL_RE.findall(text))
    found.extend(CSS_IMPORT_RE.findall(text))
    # Bare JS specifiers are resolved by import maps, never relative to the
    # importing file. Keep their real CDN URLs from ABS_RE / IMPORTMAP_CDN;
    # otherwise entries such as "robot-lab/three" become nonexistent assets.
    found.extend(
        ref for ref in IMPORT_RE.findall(text)
        if ref.startswith(("./", "../", "/", "https://", "http://"))
    )
    found.extend(ABS_RE.findall(text))
    for raw in found:
        resolved = resolve_ref(source, raw)
        if resolved:
            add_url(buckets, resolved)


# Modules an importmap resolves, which the scanner cannot see.
#
# The scanner collects absolute URLs out of the source text. A bare specifier
# like `three/addons/controls/OrbitControls.js` is not one: the browser turns
# it into a CDN URL at load time from the importmap, so nothing in any file
# spells the address out. Left to itself the offline package ships the three
# core module and none of the addons, and the app opens to a blank stage with
# an import error. Anything reached through an importmap prefix belongs here,
# including a module's own relative imports — GLTFLoader pulls in
# BufferGeometryUtils, and half a dependency graph is no better than none.
IMPORTMAP_CDN = (
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/loaders/GLTFLoader.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/exporters/GLTFExporter.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/utils/BufferGeometryUtils.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/renderers/CSS2DRenderer.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/controls/OrbitControls.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/controls/TransformControls.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/geometries/RoundedBoxGeometry.js",
    # Self-contained 3D collection pages: studio lighting and local model import.
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/environments/RoomEnvironment.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/loaders/DRACOLoader.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/libs/meshopt_decoder.module.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/libs/draco/draco_decoder.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/libs/draco/draco_wasm_wrapper.js",
    "https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/libs/draco/draco_decoder.wasm",
)


def seed_globs(buckets: dict[str, set[str]]) -> None:
    def add_file(path: Path) -> None:
        if not path.is_file() or skip_dir(path):
            return
        if path.name.lower() in SKIP_NAMES or path.name.startswith("."):
            return
        try:
            rel = posix(path.relative_to(PAGE))
        except ValueError:
            return
        add_url(buckets, rel)

    for pattern in (
        "os/**/*.js",
        # Robot capture starts its worker with new URL(..., import.meta.url).
        "utils/robot-lab/*.js",
        "os/**/*.css",
        "os/**/*.html",
        "assets/icons/**/*.*",
        "assets/fontawesome/**/*.*",
        "assets/images/**/*.*",
        # Planner presets are addressed through their runtime JSON manifest.
        "assets/environment-planner/**/*.json",
        # House Planner catalog and CC0 textures, fetched by id at runtime.
        "assets/house-planner/**/*.json",
        "assets/house-planner/textures/**/*.jpg",
        # Template thumbnails (scripts/build_house_thumbs.mjs), named by template id at runtime.
        "assets/house-planner/templates/*.png",
        "models/**/*.*",
        # MediaPipe constructs its runtime/model URLs dynamically.
        "assets/mediapipe/**/*",
        # Game sound effects are fetched by name at runtime, so nothing in the
        # source text points at them for the scanner to find.
        "game/**/audio/*.mp3",
        # The voices and songs of Hydratation City, for the "full" pack.
        "game/hydratation-city/audio/*.pack",
        "game/hydratation-city/audio/*.ogg",
        # Postcard pictures and thumbnails are selected by destination id.
        "game/postcards/art/*.webp",
        # Bay Flight selects aerial tiles by position at runtime.
        "game/bay-flight/data/*.webp",
        "game/bay-flight/data/*.bin",
        # Tokyo Stroll streams neighbourhood scripts by proximity. The HTTP
        # runtime uses WebP, not the separate file: texture bundles.
        "game/tokyo-stroll/*.js",
        "game/tokyo-stroll/assets/*.webp",
        # Same reason: a game that keeps its content as data builds these
        # paths from an index at runtime, so the scanner never sees them.
        "game/**/models/*.glb",
        "game/**/data/*.json",
        "game/**/data/**/*.json",
        "**/*.html",
    ):
        for path in PAGE.glob(pattern):
            add_file(path)

    for extra in (
        PAGE / "index.html",
        PAGE / "sw.js",
        PAGE / "manifest.webmanifest",
        PAGE / "os" / "offline.html",
        PAGE / "os" / "js" / "offline-manifest.js",
        PAGE / "os" / "js" / "offline.js",
        PAGE / "assets" / "timezones.json",
    ):
        add_file(extra)

    for url in IMPORTMAP_CDN:
        add_url(buckets, url)


def scan_text_files(buckets: dict[str, set[str]]) -> None:
    for path in PAGE.rglob("*"):
        if not path.is_file() or skip_dir(path):
            continue
        if path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        if path.resolve() == OUT.resolve():
            continue
        # Vendored binaries, runtime comments and provenance are seeded above;
        # their upstream URLs are attribution, not application dependencies.
        if path.relative_to(PAGE).as_posix().startswith("assets/mediapipe/"):
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        extract_from_text(path, text, buckets)


def sorted_list(values: set[str]) -> list[str]:
    return sorted(values, key=lambda item: item.lower())


def main() -> None:
    buckets = {
        "core": set(),
        "pages": set(),
        "cdn": set(),
        "images": set(),
        "models": set(),
    }
    seed_globs(buckets)
    scan_text_files(buckets)
    buckets["core"].discard("os/js/offline-manifest.js")
    buckets["core"].add("os/js/offline-manifest.js")
    buckets["core"].add("os/js/offline.js")
    buckets["core"].add("sw.js")
    buckets["core"].add("manifest.webmanifest")
    buckets["core"].add("os/offline.html")
    buckets["core"].add("os/index.html")
    buckets["core"].add("index.html")

    payload = {
        "core": sorted_list(buckets["core"]),
        "pages": sorted_list(buckets["pages"]),
        "cdn": sorted_list(buckets["cdn"]),
        "images": sorted_list(buckets["images"]),
        "models": sorted_list(buckets["models"]),
    }
    blob = json.dumps(payload, ensure_ascii=True, separators=(",", ":"))
    version = hashlib.sha256(blob.encode("utf-8")).hexdigest()[:12]
    payload["version"] = version
    OUT.parent.mkdir(parents=True, exist_ok=True)
    body = json.dumps(payload, ensure_ascii=True, indent=2)
    OUT.write_text(
        f"""/* Generated by scripts/build_offline_manifest.py — do not edit */
(function (root) {{
  root.OSOfflineManifest = {body};
}})(typeof self !== "undefined" ? self : window);
""",
        encoding="utf-8",
    )
    counts = {key: len(payload[key]) for key in ("core", "pages", "cdn", "images", "models")}
    print(
        f"Wrote {OUT} version {version} "
        f"(core={counts['core']} pages={counts['pages']} cdn={counts['cdn']} "
        f"images={counts['images']} models={counts['models']})"
    )


if __name__ == "__main__":
    main()
