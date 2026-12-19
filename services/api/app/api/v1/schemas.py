import re
import uuid
from datetime import date as date_type
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

BookStatus = Literal["want_to_read", "reading", "finished"]
FragmentKind = Literal["highlight", "note", "reflection", "thought"]


class RegisterRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=8, max_length=128)
    display_name: str | None = Field(default=None, max_length=80)


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str | None
    phone: str | None
    display_name: str | None
    locale: str
    theme: dict | None = None
    created_at: datetime


class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    author: str | None = Field(default=None, max_length=300)
    cover_url: str | None = None
    isbn: str | None = Field(default=None, max_length=32)
    publisher: str | None = Field(default=None, max_length=200)
    description: str | None = None
    language: str | None = Field(default=None, max_length=16)
    total_pages: int | None = Field(default=None, ge=1, le=100000)
    status: BookStatus = "want_to_read"
    source: str = Field(default="manual", max_length=24)


class BookLookupRequest(BaseModel):
    title: str = Field(min_length=1, max_length=256)


class BookLookupResponse(BaseModel):
    author: str | None = None
    description: str | None = None


class BookUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=500)
    author: str | None = Field(default=None, max_length=300)
    cover_url: str | None = None
    isbn: str | None = Field(default=None, max_length=32)
    publisher: str | None = Field(default=None, max_length=200)
    description: str | None = None
    language: str | None = Field(default=None, max_length=16)
    total_pages: int | None = Field(default=None, ge=1, le=100000)
    status: BookStatus | None = None
    source: str | None = Field(default=None, max_length=24)


class BookResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    author: str | None
    cover_url: str | None
    isbn: str | None
    publisher: str | None
    description: str | None
    language: str | None
    total_pages: int | None
    status: str
    started_at: datetime | None
    finished_at: datetime | None
    source: str
    external_id: str | None
    created_at: datetime
    updated_at: datetime


class BookListResponse(BaseModel):
    items: list[BookResponse]
    total: int
    page: int
    page_size: int


class FragmentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    kind: str
    title: str | None
    excerpt_text: str | None
    content_text: str | None
    page: int | None
    created_at: datetime


class BookArchiveStats(BaseModel):
    fragment_count: int
    reading_log_count: int
    connection_count: int


class BookArchiveResponse(BaseModel):
    book: BookResponse
    fragments: list[FragmentSummary]
    stats: BookArchiveStats


class FragmentCreate(BaseModel):
    kind: FragmentKind
    title: str | None = Field(default=None, max_length=300)
    excerpt_text: str | None = None
    content_text: str | None = None
    book_id: uuid.UUID | None = None
    page: int | None = Field(default=None, ge=1)
    chapter: str | None = Field(default=None, max_length=200)
    tags: list[str] = Field(default_factory=list, max_length=20)
    mood: str | None = Field(default=None, max_length=40)
    source_type: str = Field(default="manual", max_length=24)
    include_in_ai: bool = True


class FragmentUpdate(BaseModel):
    kind: FragmentKind | None = None
    title: str | None = Field(default=None, max_length=300)
    excerpt_text: str | None = None
    content_text: str | None = None
    book_id: uuid.UUID | None = None
    page: int | None = Field(default=None, ge=1)
    chapter: str | None = Field(default=None, max_length=200)
    tags: list[str] | None = Field(default=None, max_length=20)
    mood: str | None = Field(default=None, max_length=40)
    is_pinned: bool | None = None
    include_in_ai: bool | None = None


class FragmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    kind: str
    title: str | None
    excerpt_text: str | None
    content_text: str | None
    book_id: uuid.UUID | None
    page: int | None
    chapter: str | None
    tags: list[str]
    mood: str | None
    source_type: str
    external_id: str | None
    include_in_ai: bool
    is_pinned: bool
    snoozed_until: datetime | None
    last_surfaced_at: datetime | None
    created_at: datetime
    updated_at: datetime


class FragmentListResponse(BaseModel):
    items: list[FragmentResponse]
    total: int
    page: int
    page_size: int


class PinRequest(BaseModel):
    pinned: bool = True


class SnoozeRequest(BaseModel):
    days: int = Field(default=30, ge=1, le=365)


class HomeBatchResponse(BaseModel):
    id: uuid.UUID
    batch_no: int
    fragment_ids: list[str]
    fragments: list[FragmentResponse]
    created_at: datetime


class ConnectionCreate(BaseModel):
    from_fragment_id: uuid.UUID
    to_fragment_id: uuid.UUID
    relation_type: str = Field(default="related", max_length=40)
    explanation: str | None = None
    origin: Literal["manual", "ai"] = "manual"
    status: Literal["suggested", "confirmed"] = "confirmed"


class ConnectionUpdate(BaseModel):
    status: Literal["confirmed", "dismissed"] | None = None
    explanation: str | None = None


class ConnectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    from_fragment_id: uuid.UUID
    to_fragment_id: uuid.UUID
    relation_type: str
    explanation: str | None
    origin: str
    status: str
    created_at: datetime


class FragmentConnectionResponse(ConnectionResponse):
    other_fragment: FragmentResponse


class DeckResponse(BaseModel):
    scope: str
    sort: str
    focus_fragment_id: uuid.UUID | None
    fragments: list[FragmentResponse]
    connections: list[ConnectionResponse]


class SearchFragmentHit(FragmentResponse):
    book_title: str | None = None


class SearchResponse(BaseModel):
    query: str
    books: list[BookResponse]
    fragments: list[SearchFragmentHit]


class ReadingLogCreate(BaseModel):
    date: date_type | None = None
    progress_page: int | None = Field(default=None, ge=0)
    progress_percent: float | None = Field(default=None, ge=0, le=100)
    duration_minutes: int | None = Field(default=None, ge=0, le=100000)
    note: str | None = None


class ReadingLogUpdate(BaseModel):
    date: date_type | None = None
    progress_page: int | None = Field(default=None, ge=0)
    progress_percent: float | None = Field(default=None, ge=0, le=100)
    duration_minutes: int | None = Field(default=None, ge=0, le=100000)
    note: str | None = None


class ReadingLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    book_id: uuid.UUID | None
    date: date_type
    progress_page: int | None
    progress_percent: float | None
    duration_minutes: int | None
    note: str | None
    created_at: datetime


class ReportTimelinePoint(BaseModel):
    label: str
    fragments: int
    books_finished: int


class ReportTagCount(BaseModel):
    tag: str
    count: int


class ReportMetrics(BaseModel):
    books_added: int
    books_finished: int
    reading_log_count: int
    reading_minutes: int | None
    fragment_count: int
    fragments_by_kind: dict[str, int]
    tag_distribution: list[ReportTagCount]
    timeline: list[ReportTimelinePoint]


class ReportSourceRef(BaseModel):
    fragment_id: uuid.UUID | None = None
    book_id: uuid.UUID | None = None
    label: str


class ReportInsight(BaseModel):
    text: str
    sources: list[ReportSourceRef]


class ReportSnapshotInfo(BaseModel):
    id: uuid.UUID
    version: int
    generated_at: datetime


class ReportResponse(BaseModel):
    period_type: str
    period_key: str
    metrics: ReportMetrics
    insights: list[ReportInsight]
    ai_available: bool
    snapshot: ReportSnapshotInfo | None = None


class ConversationCreate(BaseModel):
    title: str | None = Field(default=None, max_length=300)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    role: str
    content: str
    citations: list[dict] | None
    tool_summary: dict | None
    status: str
    created_at: datetime


class ConversationResponse(BaseModel):
    id: uuid.UUID
    title: str | None
    created_at: datetime
    last_activity_at: datetime


class ConversationDetailResponse(ConversationResponse):
    messages: list[MessageResponse]


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=8000)


class ThemeSettings(BaseModel):
    preset: str = Field(default="margin", max_length=40)
    colors: list[str] = Field(min_length=4, max_length=4)

    @field_validator("colors")
    @classmethod
    def _check_hex_colors(cls, value: list[str]) -> list[str]:
        for color in value:
            if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
                raise ValueError("colors must be #RRGGBB hex strings")
        return [color.lower() for color in value]


class ProfileUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=80)
    locale: Literal["en", "zh-CN"] | None = None
    theme: ThemeSettings | None = None


class CoverFromUrlRequest(BaseModel):
    data_url: str = Field(min_length=16, max_length=9_000_000)


class CoverFetchRequest(BaseModel):
    isbn: str | None = Field(default=None, max_length=32)
    title: str | None = Field(default=None, max_length=256)
    author: str | None = Field(default=None, max_length=256)


class CoverResponse(BaseModel):
    url: str
