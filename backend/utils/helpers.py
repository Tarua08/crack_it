"""General-purpose utility functions used across the CrackIt AI backend."""

from __future__ import annotations

import math
import re
import unicodedata
from datetime import datetime, timezone
from typing import Any, Dict, Sequence, TypeVar

T = TypeVar("T")


# ── Slugify ──────────────────────────────────────────────────────────

def slugify(value: str, max_length: int = 200) -> str:
    """Convert an arbitrary string into a URL-safe slug.

    Examples::

        >>> slugify("Two Sum")
        'two-sum'
        >>> slugify("  Hello, World! #42  ")
        'hello-world-42'
    """
    # Normalise Unicode characters to ASCII equivalents where possible
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    value = value.lower().strip()
    # Replace any non-alphanumeric character with a hyphen
    value = re.sub(r"[^a-z0-9]+", "-", value)
    # Collapse consecutive hyphens and strip leading/trailing hyphens
    value = re.sub(r"-{2,}", "-", value).strip("-")
    return value[:max_length]


# ── Pagination ───────────────────────────────────────────────────────

def paginate(
    items: Sequence[T],
    total: int,
    page: int,
    page_size: int,
) -> Dict[str, Any]:
    """Build a standardised pagination envelope.

    Returns a dict that can be spread directly into an API response::

        {
            "items": [...],
            "pagination": {
                "page": 1,
                "page_size": 20,
                "total_items": 150,
                "total_pages": 8,
                "has_next": True,
                "has_prev": False,
            }
        }
    """
    total_pages = max(1, math.ceil(total / page_size))
    return {
        "items": list(items),
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1,
        },
    }


def calc_offset(page: int, page_size: int) -> int:
    """Translate a 1-based page number into a SQL ``OFFSET`` value."""
    return (max(1, page) - 1) * page_size


# ── Timestamp helpers ────────────────────────────────────────────────

def utc_now() -> datetime:
    """Return the current UTC time as a timezone-aware ``datetime``."""
    return datetime.now(timezone.utc)


def to_iso(dt: datetime | None) -> str | None:
    """Convert a datetime to an ISO-8601 string, or return *None*."""
    if dt is None:
        return None
    return dt.isoformat()


def from_iso(value: str) -> datetime:
    """Parse an ISO-8601 string into a timezone-aware ``datetime``."""
    dt = datetime.fromisoformat(value)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt
