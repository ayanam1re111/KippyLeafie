from fastapi import HTTPException, status


def like_pattern(value: str) -> str:
    """Escape SQL LIKE wildcards so user text is matched literally."""
    escaped = value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def reject_null_fields(changes: dict, fields: set[str]) -> None:
    bad = sorted(field for field in fields if field in changes and changes[field] is None)
    if bad:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "code": "INVALID_FIELD",
                "message": f"Field cannot be null: {', '.join(bad)}",
            },
        )
