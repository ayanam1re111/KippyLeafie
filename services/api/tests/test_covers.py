from app.services import covers

JPEG = b"\xff\xd8\xff" + b"0" * 20


def test_douban_host_variants_switches_away_from_challenged_shard():
    variants = covers._douban_host_variants(
        "https://img9.doubanio.com/view/subject/s/public/s29477615.jpg"
    )
    assert variants[0] == "https://img1.doubanio.com/view/subject/s/public/s29477615.jpg"
    assert "https://img9.doubanio.com/view/subject/s/public/s29477615.jpg" in variants
    assert covers._douban_host_variants("https://example.com/x.jpg") == [
        "https://example.com/x.jpg"
    ]


def test_douban_search_cover_queries_title_before_title_and_author(monkeypatch):
    queries = []

    def fake_suggest(query):
        queries.append(query)
        if query == "活着 余华":
            return []
        return [
            {
                "title": "活着",
                "pic": "https://img9.doubanio.com/view/subject/s/public/s1.jpg",
            }
        ]

    downloaded = []

    def fake_download(client, url):
        downloaded.append(url)
        return JPEG

    monkeypatch.setattr(covers, "_douban_suggest", fake_suggest)
    monkeypatch.setattr(covers, "_download_douban_image", fake_download)

    assert covers._douban_search_cover("活着", "余华") == JPEG
    assert queries[0] == "活着"
    assert downloaded == [
        "https://img9.doubanio.com/view/subject/l/public/s1.jpg"
    ]


def test_douban_search_cover_falls_back_to_title_and_author_query(monkeypatch):
    queries = []

    def fake_suggest(query):
        queries.append(query)
        if query == "孤立标题":
            return []
        return [
            {
                "title": "孤立标题",
                "pic": "https://img1.doubanio.com/view/subject/s/public/s1.jpg",
            }
        ]

    monkeypatch.setattr(covers, "_douban_suggest", fake_suggest)
    monkeypatch.setattr(
        covers, "_download_douban_image", lambda client, url: JPEG
    )

    assert covers._douban_search_cover("孤立标题", "某作者") == JPEG
    assert queries[:2] == ["孤立标题", "孤立标题 某作者"]


def test_resolve_cover_falls_back_to_title_when_isbn_misses(monkeypatch):
    monkeypatch.setattr(covers, "fetch_cover_for_isbn", lambda isbn: None)
    seen = []

    def fake_douban(title, author):
        seen.append((title, author))
        return JPEG

    monkeypatch.setattr(covers, "_douban_search_cover", fake_douban)
    monkeypatch.setattr(
        covers, "store_cover_bytes", lambda data: "/api/v1/covers/fake.jpg"
    )

    url = covers.resolve_cover(isbn="9787506365437", title="活着", author="余华")

    assert url == "/api/v1/covers/fake.jpg"
    assert seen == [("活着", "余华")]
