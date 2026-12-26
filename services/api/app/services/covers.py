"""Book cover storage and ISBN lookup.

Covers are stored on local disk under ``<media_dir>/covers`` and served back
same-origin through ``/api/v1/covers/<name>`` so the frontend can sample cover
colours on a canvas without tainting it.

No image re-encoding happens here (Pillow is intentionally not a dependency);
uploaded and fetched bytes are validated by magic number and size-capped.
"""

from __future__ import annotations

import re
import uuid
from html import unescape
from pathlib import Path
from urllib.parse import urlparse, urlunparse

import httpx

from app.core.config import get_settings

MAX_COVER_BYTES = 6 * 1024 * 1024
COVERS_SUBDIR = "covers"
COVER_NAME_RE = re.compile(r"^[0-9a-f]{32}\.(jpg|png|gif|webp)$")

# China-reachable cover sources. Both need a browser UA; Douban's image CDN
# additionally rejects requests without a book.douban.com Referer.
_BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)
_FETCH_TIMEOUT = httpx.Timeout(8.0)
_DOUBAN_IMAGE_HOSTS = ("doubanio.com",)
_DANGDANG_IMAGE_HOSTS = ("ddimg.cn",)

_EXT_BY_MAGIC: list[tuple[bytes, str]] = [
    (b"\xff\xd8\xff", "jpg"),
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"GIF87a", "gif"),
    (b"GIF89a", "gif"),
]


class CoverError(Exception):
    """Raised when a cover cannot be accepted or fetched."""


def covers_dir() -> Path:
    directory = Path(get_settings().media_dir) / COVERS_SUBDIR
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def _detect_ext(data: bytes) -> str | None:
    if len(data) < 12:
        return None
    for magic, ext in _EXT_BY_MAGIC:
        if data.startswith(magic):
            return ext
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def public_url(name: str) -> str:
    return f"/api/v1/covers/{name}"


def store_cover_bytes(data: bytes) -> str:
    """Persist validated image bytes and return the same-origin URL."""
    if not data:
        raise CoverError("empty image")
    if len(data) > MAX_COVER_BYTES:
        raise CoverError("image is larger than 6MB")
    ext = _detect_ext(data)
    if ext is None:
        raise CoverError("unsupported image format")

    name = f"{uuid.uuid4().hex}.{ext}"
    (covers_dir() / name).write_bytes(data)
    return public_url(name)


def cover_path(name: str) -> Path | None:
    """Resolve a stored cover filename to a path, rejecting traversal."""
    if not COVER_NAME_RE.match(name):
        return None
    path = covers_dir() / name
    return path if path.is_file() else None


def _host_allowed(url: str, suffixes: tuple[str, ...]) -> bool:
    host = urlparse(url).hostname or ""
    return any(host == s or host.endswith("." + s) for s in suffixes)


def _download_image(
    client: httpx.Client, url: str, *, hosts: tuple[str, ...], referer: str | None
) -> bytes | None:
    """GET an image from an allow-listed host, applying UA/Referer and a size cap."""
    if not url.startswith(("http://", "https://")):
        url = "https://" + url.lstrip("/")
    if not _host_allowed(url, hosts):
        return None
    headers = {"User-Agent": _BROWSER_UA}
    if referer:
        headers["Referer"] = referer
    try:
        response = client.get(url, headers=headers)
    except httpx.HTTPError:
        return None
    if response.status_code != 200:
        return None
    data = response.content
    if not data or len(data) > MAX_COVER_BYTES:
        return None
    return data


def _douban_host_variants(url: str) -> list[str]:
    """Some Douban image shards (notably img9) answer with a bot-challenge HTML
    page; the same image path is usually served as JPEG by img1/img2/img3."""
    parsed = urlparse(url)
    host = parsed.hostname or ""
    if not host.endswith(".doubanio.com"):
        return [url]
    labeled = host.split(".")
    variants: list[str] = []
    if len(labeled) >= 3 and labeled[0].startswith("img"):
        for alt in ("img1", "img2", "img3"):
            alt_host = ".".join([alt, *labeled[1:]])
            if alt_host != host and alt_host not in variants:
                variants.append(alt_host)
    variants.append(host)
    port = f":{parsed.port}" if parsed.port else ""
    return [urlunparse(parsed._replace(netloc=v + port)) for v in variants]


def _download_douban_image(client: httpx.Client, url: str) -> bytes | None:
    for variant in _douban_host_variants(url):
        data = _download_image(
            client,
            variant,
            hosts=_DOUBAN_IMAGE_HOSTS,
            referer="https://book.douban.com/",
        )
        if data and _detect_ext(data) is not None:
            return data
    return None


def _douban_cover(isbn: str) -> bytes | None:
    """Douban: resolve the ISBN to a subject page, read og:image, download it."""
    with httpx.Client(timeout=_FETCH_TIMEOUT, follow_redirects=True) as client:
        page = client.get(
            f"https://book.douban.com/isbn/{isbn}/",
            headers={"User-Agent": _BROWSER_UA},
        )
        if page.status_code != 200:
            return None
        match = re.search(
            r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', page.text
        ) or re.search(
            r'<meta[^>]+content="([^"]+)"[^>]+property="og:image"', page.text
        )
        if not match:
            return None
        return _download_douban_image(client, match.group(1))


def _dangdang_search(key: str) -> bytes | None:
    """Dangdang search: take the first product cover image from the results."""
    with httpx.Client(timeout=_FETCH_TIMEOUT, follow_redirects=True) as client:
        page = client.get(
            "https://search.dangdang.com/",
            params={"key": key},
            headers={"User-Agent": _BROWSER_UA},
        )
        if page.status_code != 200:
            return None
        match = re.search(
            r"//(img[\w.]*\.ddimg\.cn/[^\"'\s>]*?/\d+-1_[a-z]_\d+\.jpg)", page.text
        )
        if not match:
            return None
        return _download_image(
            client,
            match.group(1),
            hosts=_DANGDANG_IMAGE_HOSTS,
            referer="https://search.dangdang.com/",
        )


def _dangdang_cover(isbn: str) -> bytes | None:
    """Dangdang search by ISBN."""
    return _dangdang_search(isbn)


def _douban_suggest(query: str) -> list[dict]:
    """Douban suggest API; returns candidate items (title/url/author_name/pic)."""
    if not query:
        return []
    with httpx.Client(timeout=_FETCH_TIMEOUT, follow_redirects=True) as client:
        try:
            response = client.get(
                "https://book.douban.com/j/subject_suggest",
                params={"q": query},
                headers={
                    "User-Agent": _BROWSER_UA,
                    "Referer": "https://book.douban.com/",
                },
            )
        except httpx.HTTPError:
            return []
        if response.status_code != 200:
            return []
        try:
            items = response.json()
        except ValueError:
            return []
        if not isinstance(items, list):
            return []
        return [item for item in items if isinstance(item, dict)]


def _title_matches(candidate: str, wanted: str) -> bool:
    a = re.sub(r"\s+", "", candidate or "").lower()
    b = re.sub(r"\s+", "", wanted or "").lower()
    return bool(a and b and (b in a or a in b))


def _douban_pic_variants(url: str) -> list[str]:
    """Prefer the large Douban thumbnail when the suggest API returns a small one."""
    upgraded = url.replace("/view/subject/s/", "/view/subject/l/")
    return [upgraded, url] if upgraded != url else [url]


def _douban_search_cover(title: str, author: str) -> bytes | None:
    """Douban suggest API: resolve a title (+author) to the first cover image.

    The suggest endpoint often returns no hits when the query combines title
    and author (e.g. "活着 余华"), so try the title alone first and only add
    the author as a fallback query.
    """
    title_clean = (title or "").strip()
    author_clean = (author or "").strip()
    queries: list[str] = []
    for candidate in (title_clean, f"{title_clean} {author_clean}".strip()):
        if candidate and candidate not in queries:
            queries.append(candidate)
    if not queries:
        return None
    with httpx.Client(timeout=_FETCH_TIMEOUT, follow_redirects=True) as client:
        for query in queries:
            items = _douban_suggest(query)
            if not items:
                continue
            preferred = [
                item
                for item in items
                if _title_matches(str(item.get("title") or ""), title_clean)
            ]
            ordered = preferred + [item for item in items if item not in preferred]
            for item in ordered:
                url = item.get("pic")
                if not isinstance(url, str) or not url:
                    continue
                for candidate_url in _douban_pic_variants(url):
                    data = _download_douban_image(client, candidate_url)
                    if data and _detect_ext(data) is not None:
                        return data
    return None


_META_STOP_LABELS = (
    "译者|出版社|出版年|出版时间|ISBN|页数|装帧|定价|副标题|原作名|丛书|统一书号|出品方"
)


def _douban_subject_details(subject_url: str) -> tuple[str | None, str | None]:
    """Read author and a short synopsis from a Douban subject page."""
    if not subject_url.startswith("https://book.douban.com/subject/"):
        return None, None
    with httpx.Client(timeout=_FETCH_TIMEOUT, follow_redirects=True) as client:
        try:
            page = client.get(subject_url, headers={"User-Agent": _BROWSER_UA})
        except httpx.HTTPError:
            return None, None
    if page.status_code != 200:
        return None, None
    html = page.text

    author = None
    info = re.search(r'id="info"[^>]*>(.*?)</div>', html, re.S)
    if info:
        text = unescape(re.sub(r"<[^>]+>", " ", info.group(1)))
        text = re.sub(r"\s+", " ", text)
        match = re.search(
            rf"作者\s*[:：]\s*(.+?)(?=\s+(?:{_META_STOP_LABELS})\s*[:：]|$)", text
        )
        if match:
            author = match.group(1).strip() or None

    description = None
    match = re.search(r'<meta\s+property="og:description"\s+content="([^"]*)"', html)
    if match:
        description = re.sub(r"\s+", " ", unescape(match.group(1))).strip() or None
    if description and len(description) > 500:
        description = description[:500].rstrip() + "…"
    return author, description


def lookup_book_metadata(title: str) -> dict | None:
    """Best-effort author/description lookup by title (Douban search + subject page)."""
    query = (title or "").strip()
    if not query:
        return None
    for item in _douban_suggest(query)[:3]:
        author = (item.get("author_name") or "").strip() or None
        found_author, description = _douban_subject_details(item.get("url") or "")
        author = author or found_author
        if author or description:
            return {"author": author, "description": description}
    return None


def _dangdang_title_cover(title: str, author: str) -> bytes | None:
    """Dangdang search by title, then title (+author), as a fallback."""
    title_clean = (title or "").strip()
    author_clean = (author or "").strip()
    for query in (title_clean, f"{title_clean} {author_clean}".strip()):
        if not query:
            continue
        data = _dangdang_search(query)
        if data and _detect_ext(data) is not None:
            return data
    return None


def fetch_cover_for_isbn(raw_isbn: str) -> str | None:
    """Look up a cover by ISBN and store it; return URL or None if not found.

    Sources are China-reachable: Douban first, Dangdang as fallback.
    """
    isbn = re.sub(r"[\s\-]", "", raw_isbn or "")
    if not isbn or not (isbn.isdigit() or re.match(r"^\d{9}[\dXx]$", isbn)):
        raise CoverError("isbn looks invalid")

    for provider in (_douban_cover, _dangdang_cover):
        try:
            data = provider(isbn)
        except httpx.HTTPError:
            continue
        if data and _detect_ext(data) is not None:
            return store_cover_bytes(data)
    return None


def resolve_cover(
    *,
    isbn: str | None = None,
    title: str | None = None,
    author: str | None = None,
) -> str | None:
    """Resolve a cover with priority: ISBN -> title search -> None.

    Returns the stored same-origin URL, or None when nothing is found (the
    caller falls back to a generated virtual cover). Invalid ISBNs are treated
    as a miss so the title path can still run.
    """
    isbn_clean = re.sub(r"[\s\-]", "", isbn or "")
    if isbn_clean:
        try:
            url = fetch_cover_for_isbn(isbn_clean)
        except CoverError:
            url = None
        if url:
            return url

    title_clean = (title or "").strip()
    if title_clean:
        author_clean = (author or "").strip()
        for provider in (_douban_search_cover, _dangdang_title_cover):
            try:
                data = provider(title_clean, author_clean)
            except httpx.HTTPError:
                continue
            if data and _detect_ext(data) is not None:
                return store_cover_bytes(data)
    return None
