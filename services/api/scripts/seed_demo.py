"""Seed a demo account with books, fragments, reading logs, connections, and one
MARGIN AI conversation so the site shows realistic content.

Idempotent: re-running deletes the demo user (cascade removes all children) and
recreates it.

Run from services/api:
    .venv/Scripts/python.exe scripts/seed_demo.py

Honours KIPPY_DATABASE_URL (env var overrides .env), so point it at the Docker
Postgres on localhost:
    KIPPY_DATABASE_URL=postgresql+psycopg://kippy:651324@localhost:5432/kippyleafie
"""

from __future__ import annotations

import sys
from datetime import UTC, date, datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db.models import (  # noqa: E402
    Book,
    Connection,
    Conversation,
    Fragment,
    Message,
    ReadingLog,
    User,
)
from app.db.session import SessionLocal  # noqa: E402

DEMO_EMAIL = "demo@margin.local"
DEMO_PASSWORD = "margin1234"
DEMO_DISPLAY_NAME = "林深"


def dt(year: int, month: int, day: int, hour: int = 9) -> datetime:
    return datetime(year, month, day, hour, tzinfo=UTC)


# Each book: key, title, author, language, total_pages, status, dates, description.
BOOKS: list[dict] = [
    {
        "key": "creative",
        "title": "创作的艺术",
        "author": "里克·鲁宾",
        "isbn": "9780593652886",
        "language": "zh",
        "total_pages": 432,
        "status": "finished",
        "created": dt(2026, 2, 3),
        "started": dt(2026, 2, 10),
        "finished": dt(2026, 3, 2),
        "publisher": "中信出版社",
        "description": (
            "一本关于创作实践的书，像一连串安静的邀请，而不是命令。"
            "\n\n"
            "鲁宾把注意力当作原材料：工作早在落笔之前就开始了，"
            "在你如何留意这个世界、并让它穿过你的时候。"
        ),
    },
    {
        "key": "nothing",
        "title": "如何无所事事",
        "author": "珍妮·奥德尔",
        "isbn": "9789860611656",
        "language": "zh",
        "total_pages": 256,
        "status": "finished",
        "created": dt(2026, 3, 18),
        "started": dt(2026, 3, 20),
        "finished": dt(2026, 4, 9),
        "publisher": "上海文艺出版社",
        "description": (
            "通过重新学会留意身边已经存在的东西，来抵抗注意力经济。"
            "\n\n"
            "奥德尔认为，拒绝「高效」本身就是一种政治行为，"
            "而语境是我们可以选择去重建的东西。"
        ),
    },
    {
        "key": "field_guide",
        "title": "迷路指南",
        "author": "丽贝卡·索尔尼特",
        "isbn": "9780143037247",
        "language": "zh",
        "total_pages": 224,
        "status": "reading",
        "created": dt(2026, 10, 28),
        "started": dt(2026, 11, 2),
        "publisher": "人民文学出版社",
        "description": (
            "关于漫游、未知，以及「距离的蓝」的随笔。"
            "\n\n"
            "索尔尼特把未知写成一个值得造访的地方，而不是一次没能抵达的失败。"
        ),
    },
    {
        "key": "noticing",
        "title": "观察的艺术",
        "author": "罗伯·沃克",
        "isbn": "9787559659675",
        "language": "zh",
        "total_pages": 256,
        "status": "finished",
        "created": dt(2026, 5, 4),
        "started": dt(2026, 5, 6),
        "finished": dt(2026, 6, 1),
        "publisher": "未读·文艺家",
        "description": (
            "在分心的世界里练习留意的 131 个小练习，从「画下你看到的」"
            "到「寻找无人注意之物」。"
        ),
    },
    {
        "key": "sourdough",
        "title": "酸面团",
        "author": "罗宾·斯隆",
        "language": "zh",
        "total_pages": 272,
        "status": "finished",
        "created": dt(2026, 1, 12),
        "started": dt(2026, 1, 14),
        "finished": dt(2026, 2, 2),
        "publisher": "读客文化",
        "description": (
            "一个软件工程师继承了一块奇怪的酵母，以及一个隐秘地下市场的小说。"
        ),
    },
    {
        "key": "piranesi",
        "title": "皮拉内西",
        "author": "苏珊娜·克拉克",
        "isbn": "9787572600883",
        "language": "zh",
        "total_pages": 272,
        "status": "finished",
        "created": dt(2026, 4, 22),
        "started": dt(2026, 4, 24),
        "finished": dt(2026, 5, 15),
        "publisher": "世纪文景",
        "description": (
            "一个人住在一座由厅堂与潮汐组成的无尽之屋里，"
            "仔细地记录着他所能看见的世界。"
        ),
    },
    {
        "key": "disquiet",
        "title": "惶然录",
        "author": "费尔南多·佩索阿",
        "isbn": "9787532172092",
        "language": "zh",
        "total_pages": 544,
        "status": "reading",
        "created": dt(2026, 9, 5),
        "started": dt(2026, 9, 9),
        "publisher": "上海译文出版社",
        "description": (
            "一位里斯本小职员从未真正活过的一生，由一箱笔记拼成的一部片段式自传。"
            "\n\n"
            "一部关于未完成念头的完美档案。"
        ),
    },
    {
        "key": "seeing",
        "title": "观看之道",
        "author": "约翰·伯格",
        "isbn": "9787222240810",
        "language": "zh",
        "total_pages": 176,
        "status": "finished",
        "created": dt(2026, 1, 28),
        "started": dt(2026, 1, 29),
        "finished": dt(2026, 2, 12),
        "publisher": "广西师范大学出版社",
        "description": (
            "七篇随笔，谈我们如何观看图像、复制技术，以及凝视背后的政治。"
        ),
    },
    {
        "key": "cities",
        "title": "看不见的城市",
        "author": "伊塔洛·卡尔维诺",
        "isbn": "9787544722278",
        "language": "zh",
        "total_pages": 200,
        "status": "reading",
        "created": dt(2026, 10, 10),
        "started": dt(2026, 10, 12),
        "publisher": "译林出版社",
        "description": (
            "马可·波罗向忽必烈讲述一座又一座城市，每一座都是记忆、欲望与语言的叠影。"
        ),
    },
    {
        "key": "ningen",
        "title": "人间失格",
        "author": "太宰治",
        "isbn": "9787546302393",
        "language": "zh",
        "total_pages": 192,
        "status": "finished",
        "created": dt(2026, 7, 2),
        "started": dt(2026, 7, 4),
        "finished": dt(2026, 7, 20),
        "publisher": "上海译文出版社",
        "description": "一个无法与自己和解的人的独白，写给所有在人群里感到疏离的人。",
    },
    {
        "key": "temps",
        "title": "追忆似水年华",
        "author": "马塞尔·普鲁斯特",
        "isbn": "9787544716239",
        "language": "zh",
        "total_pages": 2400,
        "status": "want_to_read",
        "created": dt(2026, 11, 20),
        "publisher": "译林出版社",
        "description": "关于时间、记忆与失去的长河，等待一个足够安静的季节再开始。",
    },
    {
        "key": "zen",
        "title": "禅与摩托车维修艺术",
        "author": "罗伯特·M·波西格",
        "isbn": "9787229040369",
        "language": "zh",
        "total_pages": 480,
        "status": "want_to_read",
        "created": dt(2026, 12, 1),
        "publisher": "重庆出版社",
        "description": "一场公路旅行，一次关于「良质」的哲学追问。",
    },
]


# Fragments: key, book key, kind, title, excerpt, content, page, chapter, tags, mood, created.
FRAGMENTS: list[dict] = [
    {
        "key": "f1",
        "book": "creative",
        "kind": "highlight",
        "title": "注意力即素材",
        "excerpt": (
            "以艺术家的方式生活，是一种存在于世界中的方式——"
            "一种感知的方式，一种保持注意的练习。"
        ),
        "page": 21,
        "chapter": "观念的源头",
        "tags": ["注意力", "创造力"],
        "mood": "curious",
        "created": dt(2026, 2, 14),
        "pinned": True,
    },
    {
        "key": "f2",
        "book": "creative",
        "kind": "reflection",
        "title": "注意到，本身就是工作",
        "content": (
            "如果说注意力是原材料，那我的档案就是一份「我允许什么进来」的记录。"
            "每一条片段，都是一次小小的决定：什么值得留下。"
        ),
        "page": 44,
        "tags": ["注意力", "档案"],
        "mood": "reflective",
        "created": dt(2026, 3, 2),
    },
    {
        "key": "f3",
        "book": "nothing",
        "kind": "highlight",
        "title": "质疑何为高效",
        "excerpt": (
            "我所说的无所事事，并不是让你休息过后精神焕发、更能去工作，"
            "而是去质疑我们当下所认为的‘高效’。"
        ),
        "page": 103,
        "chapter": "无法退隐",
        "tags": ["注意力", "政治"],
        "created": dt(2026, 3, 26),
    },
    {
        "key": "f4",
        "book": "nothing",
        "kind": "note",
        "title": "无所事事是一种维护",
        "content": (
            "奥德尔把休息重新定义为「对自我的保养」，而不是懒惰。"
            "这一句话，就是整本书的论点。"
        ),
        "page": 118,
        "tags": ["休息", "注意力"],
        "mood": "settled",
        "created": dt(2026, 4, 5),
    },
    {
        "key": "f5",
        "book": "nothing",
        "kind": "thought",
        "content": (
            "我有一个书架，也有一个信息流。一个是地方，一个是水流。我想要更多地方。"
        ),
        "tags": ["注意力", "互联网"],
        "mood": "restless",
        "created": dt(2026, 4, 9),
    },
    {
        "key": "f6",
        "book": "field_guide",
        "kind": "highlight",
        "title": "距离的蓝",
        "excerpt": "距离的颜色是蓝，而蓝由思念构成。",
        "page": 61,
        "chapter": "距离之蓝",
        "tags": ["距离", "思念"],
        "created": dt(2026, 11, 10),
    },
    {
        "key": "f7",
        "book": "field_guide",
        "kind": "reflection",
        "title": "故意迷路",
        "content": (
            "我用地图来避免迷路，可这篇文章说：某些迷路，"
            "恰恰是找到你原本不知道该找的东西的方式。"
        ),
        "page": 78,
        "tags": ["漫游", "注意力"],
        "mood": "open",
        "created": dt(2026, 11, 18),
    },
    {
        "key": "f8",
        "book": "field_guide",
        "kind": "thought",
        "content": "一个没有目的地、只有方向的周末。",
        "tags": ["漫游"],
        "mood": "hopeful",
        "created": dt(2026, 12, 3),
    },
    {
        "key": "f9",
        "book": "noticing",
        "kind": "highlight",
        "title": "看得更久一点",
        "excerpt": (
            "保持热切、保持连接、在日常中发现趣味、留意别人忽略的东西——"
            "这些都是重要的能力，也是可贵的目标。"
        ),
        "page": 12,
        "tags": ["注意力", "练习"],
        "created": dt(2026, 5, 10),
    },
    {
        "key": "f10",
        "book": "noticing",
        "kind": "note",
        "title": "练习 07：画出负空间",
        "content": (
            "试着只画物体周围的空间。它会强迫视线从主体转移到关系上。"
        ),
        "page": 88,
        "tags": ["练习", "素描"],
        "created": dt(2026, 5, 22),
    },
    {
        "key": "f11",
        "book": "sourdough",
        "kind": "highlight",
        "title": "活物需要喂养",
        "excerpt": "这份菌种——抱歉，是酵种——就是这样。它是活的。",
        "page": 34,
        "tags": ["手艺", "照料"],
        "created": dt(2026, 1, 20),
    },
    {
        "key": "f12",
        "book": "piranesi",
        "kind": "reflection",
        "title": "作为档案的房子",
        "content": (
            "皮拉内西无尽的厅堂，是一座有潮汐的记忆宫殿。"
            "他把自己所爱的编目；而编目，正是他守住自己的方式。"
        ),
        "page": 140,
        "tags": ["记忆", "档案", "注意力"],
        "mood": "wonder",
        "created": dt(2026, 5, 2),
        "pinned": True,
    },
    {
        "key": "f13",
        "book": "disquiet",
        "kind": "highlight",
        "title": "只做梦的一生",
        "excerpt": (
            "我这一生只做了一件事，就是做梦。仅此而已，这就是我生命的意义。"
            "我唯一真正关心的，是我的内心生活。"
        ),
        "page": 212,
        "tags": ["片段", "身份"],
        "created": dt(2026, 9, 20),
    },
    {
        "key": "f14",
        "book": "disquiet",
        "kind": "thought",
        "content": (
            "读佩索阿，像有人在把你未写完的笔记递还给你。"
            "档案不是「没能完成」的失败，它本身就是形式。"
        ),
        "tags": ["片段", "档案"],
        "mood": "melancholy",
        "created": dt(2026, 10, 4),
    },
    {
        "key": "f15",
        "book": "disquiet",
        "kind": "reflection",
        "title": "片段作为一种体裁",
        "content": (
            "有些书，拒绝以「句子」作为单位。"
            "片段对思考究竟如何到来这件事，是诚实的。"
        ),
        "tags": ["片段", "形式"],
        "created": dt(2026, 12, 2),
    },
    {
        "key": "f16",
        "book": "seeing",
        "kind": "highlight",
        "title": "复制改变图像",
        "excerpt": "一张图像的意义，会随着它旁边或紧随其后出现的东西而改变。",
        "page": 24,
        "chapter": "复制",
        "tags": ["图像", "媒介"],
        "created": dt(2026, 2, 5),
    },
    {
        "key": "f17",
        "book": "seeing",
        "kind": "note",
        "title": "凝视是被学会的",
        "content": (
            "伯格让「观看」感觉像一门有历史的技能，而不是中性的动作。"
            "这正好和《观察的艺术》对上。"
        ),
        "page": 47,
        "tags": ["图像", "注意力"],
        "created": dt(2026, 2, 10),
    },
    {
        "key": "f18",
        "book": "cities",
        "kind": "highlight",
        "title": "城市是记忆的叠影",
        "excerpt": "城市不会泄露自己的过去，只会把它像手纹一样藏起来。",
        "page": 18,
        "tags": ["记忆", "城市"],
        "mood": "wonder",
        "created": dt(2026, 10, 20),
    },
    {
        "key": "f19",
        "book": "cities",
        "kind": "reflection",
        "title": "叙述即建造",
        "content": "每一座被讲述的城市，都是讲述者心里的那一座。我们记录城市，其实是在记录自己。",
        "page": 56,
        "tags": ["记忆", "叙述"],
        "created": dt(2026, 11, 25),
    },
    {
        "key": "f20",
        "book": "ningen",
        "kind": "highlight",
        "title": "与人的隔阂",
        "excerpt": "我一边对世人感到恐惧，一边又无法对他们断念。",
        "page": 33,
        "tags": ["孤独", "身份"],
        "created": dt(2026, 7, 8),
    },
    {
        "key": "f21",
        "book": "ningen",
        "kind": "thought",
        "content": "读太宰治要留出余量，那些句子会在合上书之后继续渗出来。",
        "tags": ["孤独"],
        "mood": "heavy",
        "created": dt(2026, 7, 20),
    },
    {
        "key": "f22",
        "book": "nothing",
        "kind": "reflection",
        "title": "档案是一个地方",
        "content": (
            "这个应用里的书架，更像一个房间，而不是一条信息流："
            "东西可以被摆放、被重访，也可以被留着，日后再浮现。"
        ),
        "tags": ["档案", "注意力"],
        "mood": "reflective",
        "created": dt(2026, 12, 4),
        "pinned": True,
    },
]


# Reading logs: book key, date, progress_page, progress_percent, duration_minutes, note.
READING_LOGS: list[dict] = [
    {"book": "creative", "date": date(2026, 2, 10), "page": 60, "pct": 14, "minutes": 45},
    {"book": "creative", "date": date(2026, 2, 20), "page": 210, "pct": 49, "minutes": 60},
    {"book": "creative", "date": date(2026, 3, 2), "page": 432, "pct": 100, "minutes": 50},
    {"book": "nothing", "date": date(2026, 3, 20), "page": 40, "pct": 16, "minutes": 30},
    {"book": "nothing", "date": date(2026, 4, 9), "page": 256, "pct": 100, "minutes": 70},
    {"book": "piranesi", "date": date(2026, 4, 28), "page": 120, "pct": 44, "minutes": 55},
    {"book": "piranesi", "date": date(2026, 5, 15), "page": 272, "pct": 100, "minutes": 65},
    {"book": "field_guide", "date": date(2026, 11, 6), "page": 50, "pct": 22, "minutes": 40},
    {"book": "field_guide", "date": date(2026, 11, 20), "page": 120, "pct": 54, "minutes": 50},
    {"book": "field_guide", "date": date(2026, 12, 3), "page": 170, "pct": 76, "minutes": 45},
    {"book": "disquiet", "date": date(2026, 9, 15), "page": 90, "pct": 17, "minutes": 35},
    {"book": "disquiet", "date": date(2026, 10, 8), "page": 220, "pct": 40, "minutes": 40},
    {"book": "disquiet", "date": date(2026, 12, 2), "page": 300, "pct": 55, "minutes": 40},
    {"book": "cities", "date": date(2026, 10, 18), "page": 40, "pct": 20, "minutes": 25},
    {"book": "cities", "date": date(2026, 11, 28), "page": 96, "pct": 48, "minutes": 30},
    {"book": "ningen", "date": date(2026, 7, 10), "page": 80, "pct": 42, "minutes": 35},
    {"book": "ningen", "date": date(2026, 7, 20), "page": 192, "pct": 100, "minutes": 40},
]


# Connections: from fragment key, to fragment key, relation, explanation.
CONNECTIONS: list[dict] = [
    {
        "from": "f2",
        "to": "f22",
        "relation": "related",
        "explanation": "两者都把「注意力」当作档案真正的材料。",
    },
    {
        "from": "f12",
        "to": "f22",
        "relation": "related",
        "explanation": "作为档案的房子，和作为房间的书架，共享同一个关于记忆的意象。",
    },
    {
        "from": "f17",
        "to": "f9",
        "relation": "extends",
        "explanation": "伯格谈被学会的观看，沃克谈看得更久——说的是同一种技能。",
    },
    {
        "from": "f14",
        "to": "f15",
        "relation": "extends",
        "explanation": "从「感觉自己像未写完的笔记」，到接受片段本身即形式。",
    },
]


def main() -> None:
    session = SessionLocal()
    try:
        existing = session.scalar(select(User).where(User.email == DEMO_EMAIL))
        if existing is not None:
            session.delete(existing)
            session.commit()
            print(f"removed previous demo user {existing.id}")

        user = User(
            email=DEMO_EMAIL,
            password_hash=hash_password(DEMO_PASSWORD),
            display_name=DEMO_DISPLAY_NAME,
            locale="zh-CN",
        )
        session.add(user)
        session.flush()

        books: dict[str, Book] = {}
        for spec in BOOKS:
            book = Book(
                user_id=user.id,
                title=spec["title"],
                author=spec.get("author"),
                cover_url=None,  # 前端按书名/作者生成排版式虚拟封面
                isbn=spec.get("isbn"),
                publisher=spec.get("publisher"),
                description=spec.get("description"),
                language=spec.get("language"),
                total_pages=spec.get("total_pages"),
                status=spec["status"],
                started_at=spec.get("started"),
                finished_at=spec.get("finished"),
                source="manual",
                created_at=spec["created"],
                updated_at=spec["created"],
            )
            session.add(book)
            books[spec["key"]] = book
        session.flush()

        fragments: dict[str, Fragment] = {}
        for spec in FRAGMENTS:
            fragment = Fragment(
                user_id=user.id,
                book_id=books[spec["book"]].id,
                kind=spec["kind"],
                title=spec.get("title"),
                excerpt_text=spec.get("excerpt"),
                content_text=spec.get("content"),
                page=spec.get("page"),
                chapter=spec.get("chapter"),
                tags=spec.get("tags") or [],
                mood=spec.get("mood"),
                source_type="manual",
                include_in_ai=True,
                is_pinned=spec.get("pinned", False),
                created_at=spec["created"],
                updated_at=spec["created"],
            )
            session.add(fragment)
            fragments[spec["key"]] = fragment
        session.flush()

        for spec in READING_LOGS:
            session.add(
                ReadingLog(
                    user_id=user.id,
                    book_id=books[spec["book"]].id,
                    date=spec["date"],
                    progress_page=spec["page"],
                    progress_percent=float(spec["pct"]),
                    duration_minutes=spec["minutes"],
                    note=spec.get("note"),
                )
            )

        for spec in CONNECTIONS:
            session.add(
                Connection(
                    user_id=user.id,
                    from_fragment_id=fragments[spec["from"]].id,
                    to_fragment_id=fragments[spec["to"]].id,
                    relation_type=spec["relation"],
                    explanation=spec["explanation"],
                    origin="manual",
                    status="confirmed",
                )
            )

        # One MARGIN AI conversation with a realistic assistant reply + citations.
        cited = [fragments["f2"], fragments["f12"], fragments["f22"]]
        citations = [
            {
                "fragment_id": str(f.id),
                "book_id": str(f.book_id) if f.book_id else None,
                "book_title": next(
                    (b.title for b in books.values() if b.id == f.book_id), None
                ),
                "title": f.title,
                "snippet": (f.excerpt_text or f.content_text or f.title or "")[:180],
                "page": f.page,
                "chapter": f.chapter,
                "created_at": f.created_at.isoformat(),
            }
            for f in cited
        ]
        conversation = Conversation(
            user_id=user.id,
            title="为什么我的笔记总是回到「注意力」？",
            created_at=dt(2026, 12, 4),
            last_activity_at=dt(2026, 12, 4),
        )
        session.add(conversation)
        session.flush()
        session.add(
            Message(
                conversation_id=conversation.id,
                role="user",
                content="为什么我的笔记总是回到「注意力」？",
                created_at=dt(2026, 12, 4, 10),
            )
        )
        session.add(
            Message(
                conversation_id=conversation.id,
                role="assistant",
                content=(
                    "「注意力」是贯穿这份档案的一条线。在《创作的艺术》里你写下："
                    "注意力是原材料，每一条片段都是关于「什么值得留下」的决定 "
                    f"[fragment:{fragments['f2'].id}]。"
                    "而在《皮拉内西》中，那座无尽的房子读起来就像一座靠编目维持生命的"
                    f"记忆宫殿 [fragment:{fragments['f12'].id}]。"
                    "你最近的一条笔记，则把书架本身称作一个房间，而不是信息流 "
                    f"[fragment:{fragments['f22'].id}]。"
                ),
                citations=citations,
                tool_summary={"name": "search_archive", "count": len(cited)},
                status="complete",
                created_at=datetime(2026, 12, 4, 10, 1, tzinfo=UTC),
            )
        )

        session.commit()

        print("seeded demo account")
        print(f"  login:    {DEMO_EMAIL}")
        print(f"  password: {DEMO_PASSWORD}")
        print(f"  books:    {len(BOOKS)}")
        print(f"  fragments:{len(FRAGMENTS)}")
        print(f"  logs:     {len(READING_LOGS)}")
        print(f"  links:    {len(CONNECTIONS)}")
        print("  conversation: 1")
    finally:
        session.close()


if __name__ == "__main__":
    main()
