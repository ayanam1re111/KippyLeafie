import base64
import binascii
import mimetypes

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse

from app.api.v1.deps import CurrentUser
from app.api.v1.schemas import (
    CoverFetchRequest,
    CoverFromUrlRequest,
    CoverResponse,
)
from app.services.covers import CoverError, cover_path, resolve_cover, store_cover_bytes

router = APIRouter(prefix="/covers", tags=["covers"])


@router.get("/{name}")
def serve_cover(name: str) -> FileResponse:
    path = cover_path(name)
    if path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "COVER_NOT_FOUND", "message": "Cover not found"},
        )
    media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return FileResponse(
        path,
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


def _decode_data_url(data_url: str) -> bytes:
    header, _, payload = data_url.partition(",")
    if not header.startswith("data:image/") or ";base64" not in header:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "INVALID_IMAGE_DATA", "message": "Expected a base64 image data URL"},
        )
    try:
        return base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "INVALID_IMAGE_DATA", "message": "Could not decode image data"},
        ) from exc


@router.post("/upload", response_model=CoverResponse)
def upload_cover(payload: CoverFromUrlRequest, user: CurrentUser) -> CoverResponse:
    data = _decode_data_url(payload.data_url)
    try:
        url = store_cover_bytes(data)
    except CoverError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "INVALID_IMAGE", "message": str(exc)},
        ) from exc
    return CoverResponse(url=url)


@router.post("/fetch", response_model=CoverResponse)
def fetch_cover(payload: CoverFetchRequest, user: CurrentUser) -> CoverResponse:
    has_isbn = bool(payload.isbn and payload.isbn.strip())
    has_title = bool(payload.title and payload.title.strip())
    if not has_isbn and not has_title:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={"code": "INVALID_QUERY", "message": "Provide an ISBN or a title"},
        )
    url = resolve_cover(isbn=payload.isbn, title=payload.title, author=payload.author)
    if url is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "COVER_NOT_FOUND", "message": "No cover found for this book"},
        )
    return CoverResponse(url=url)
