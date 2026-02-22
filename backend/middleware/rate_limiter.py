"""Redis-backed sliding-window rate limiter for FastAPI."""

import time
from typing import Callable, Optional

import redis.asyncio as aioredis
from fastapi import HTTPException, Request, status

from config import get_settings

settings = get_settings()

# ── Shared Redis connection pool ─────────────────────────────────────
_redis_pool: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    """Return (and lazily create) the shared async Redis client."""
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = aioredis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
        )
    return _redis_pool


async def close_redis() -> None:
    """Gracefully close the Redis connection pool."""
    global _redis_pool
    if _redis_pool is not None:
        await _redis_pool.close()
        _redis_pool = None


class RateLimiter:
    """Sliding-window rate limiter backed by Redis sorted sets.

    Usage as a FastAPI dependency::

        @router.get("/endpoint", dependencies=[Depends(rate_limit(10, 60))])
        async def my_endpoint(): ...
    """

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds

    async def __call__(self, request: Request) -> None:
        """Check the rate limit for the current request."""
        client_ip: str = request.client.host if request.client else "unknown"
        path: str = request.url.path
        key = f"rate_limit:{path}:{client_ip}"

        try:
            redis_client = await get_redis()
            now = time.time()
            window_start = now - self.window_seconds

            pipe = redis_client.pipeline()
            # Remove entries outside the current window
            pipe.zremrangebyscore(key, 0, window_start)
            # Count remaining entries
            pipe.zcard(key)
            # Add the current request
            pipe.zadd(key, {str(now): now})
            # Ensure the key expires eventually
            pipe.expire(key, self.window_seconds)
            results = await pipe.execute()

            request_count: int = results[1]

            if request_count >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Rate limit exceeded. Maximum {self.max_requests} requests "
                        f"per {self.window_seconds} seconds."
                    ),
                    headers={"Retry-After": str(self.window_seconds)},
                )
        except HTTPException:
            raise
        except Exception:
            # If Redis is unreachable we fail open so the API stays usable.
            pass


def rate_limit(
    max_requests: Optional[int] = None,
    window_seconds: Optional[int] = None,
) -> RateLimiter:
    """Factory that returns a configured *RateLimiter* dependency.

    Parameters default to the values defined in ``Settings``.
    """
    return RateLimiter(
        max_requests=max_requests or settings.RATE_LIMIT_DEFAULT_MAX,
        window_seconds=window_seconds or settings.RATE_LIMIT_DEFAULT_WINDOW,
    )
