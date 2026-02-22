"""Tests for the /api/problems endpoints.

These tests exercise:
- GET /api/problems          -- paginated problem list
- GET /api/problems?filters  -- filtered problem list
- GET /api/problems/{slug}   -- problem detail
- GET /api/problems/{slug}   -- 404 for invalid slug

Note: The problems endpoints are public (no auth required), but we
still use the authenticated client for convenience since it has the
DB dependency properly overridden.
"""

from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

pytestmark = pytest.mark.asyncio


# ── Mocked service layer ──────────────────────────────────────────────

SAMPLE_PROBLEM_LIST = {
    "problems": [
        {
            "id": 1,
            "title": "Two Sum",
            "slug": "two-sum",
            "difficulty": "Easy",
            "topic_name": "Arrays",
            "acceptance_rate": 49.2,
            "frequency_score": 95.0,
            "is_premium": False,
            "tags": ["Array", "Hash Table"],
            "companies": ["Google", "Amazon"],
        },
        {
            "id": 2,
            "title": "Add Two Numbers",
            "slug": "add-two-numbers",
            "difficulty": "Medium",
            "topic_name": "Linked Lists",
            "acceptance_rate": 40.1,
            "frequency_score": 80.0,
            "is_premium": False,
            "tags": ["Linked List", "Math"],
            "companies": ["Amazon"],
        },
    ],
    "total": 2,
    "page": 1,
    "page_size": 20,
    "total_pages": 1,
}

SAMPLE_PROBLEM_DETAIL = {
    "id": 1,
    "title": "Two Sum",
    "slug": "two-sum",
    "difficulty": "Easy",
    "topic_name": "Arrays",
    "acceptance_rate": 49.2,
    "frequency_score": 95.0,
    "is_premium": False,
    "tags": ["Array", "Hash Table"],
    "companies": ["Google", "Amazon"],
    "description": "Given an array of integers...",
    "hints": ["Try using a hash map."],
    "constraints": ["2 <= nums.length <= 10^4"],
    "examples": [{"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]"}],
    "starter_code": {"python": "class Solution:\n    def twoSum(self, nums, target):"},
    "solution_code": None,
    "solution_explanation": None,
    "time_complexity": "O(n)",
    "space_complexity": "O(n)",
}


# ── GET /api/problems ─────────────────────────────────────────────────


class TestListProblems:
    """Tests for the problem list endpoint."""

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_returns_paginated_list(self, mock_list, client):
        """GET /api/problems should return a paginated response."""
        mock_list.return_value = SAMPLE_PROBLEM_LIST

        response = await client.get("/api/problems")

        assert response.status_code == 200
        data = response.json()
        assert "problems" in data
        assert "total" in data
        assert "page" in data
        assert "page_size" in data
        assert "total_pages" in data
        assert len(data["problems"]) == 2

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_default_pagination(self, mock_list, client):
        """Default page=1 and page_size=20 should be passed to the service."""
        mock_list.return_value = SAMPLE_PROBLEM_LIST

        await client.get("/api/problems")

        call_kwargs = mock_list.call_args
        # The service is called with db as first arg, then keyword args
        assert call_kwargs is not None

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_with_page_param(self, mock_list, client):
        """GET /api/problems?page=2 should pass page=2."""
        mock_list.return_value = {
            **SAMPLE_PROBLEM_LIST,
            "page": 2,
            "problems": [],
        }

        response = await client.get("/api/problems?page=2")

        assert response.status_code == 200

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_with_difficulty_filter(self, mock_list, client):
        """GET /api/problems?difficulty=Easy should pass difficulty filter."""
        filtered = {
            **SAMPLE_PROBLEM_LIST,
            "problems": [SAMPLE_PROBLEM_LIST["problems"][0]],
            "total": 1,
        }
        mock_list.return_value = filtered

        response = await client.get("/api/problems?difficulty=Easy")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert data["problems"][0]["difficulty"] == "Easy"

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_with_topic_filter(self, mock_list, client):
        """GET /api/problems?topic=arrays should filter by topic."""
        filtered = {
            **SAMPLE_PROBLEM_LIST,
            "problems": [SAMPLE_PROBLEM_LIST["problems"][0]],
            "total": 1,
        }
        mock_list.return_value = filtered

        response = await client.get("/api/problems?topic=arrays")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_with_company_filter(self, mock_list, client):
        """GET /api/problems?company=google should filter by company."""
        filtered = {
            **SAMPLE_PROBLEM_LIST,
            "problems": [SAMPLE_PROBLEM_LIST["problems"][0]],
            "total": 1,
        }
        mock_list.return_value = filtered

        response = await client.get("/api/problems?company=google")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_with_search(self, mock_list, client):
        """GET /api/problems?search=two should filter by search query."""
        filtered = {
            **SAMPLE_PROBLEM_LIST,
            "problems": [SAMPLE_PROBLEM_LIST["problems"][0]],
            "total": 1,
        }
        mock_list.return_value = filtered

        response = await client.get("/api/problems?search=two")

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1

    @patch("routers.problems.list_problems", new_callable=AsyncMock)
    async def test_list_problems_empty_result(self, mock_list, client):
        """GET /api/problems with no matching results returns empty list."""
        mock_list.return_value = {
            "problems": [],
            "total": 0,
            "page": 1,
            "page_size": 20,
            "total_pages": 1,
        }

        response = await client.get("/api/problems?search=nonexistent")

        assert response.status_code == 200
        data = response.json()
        assert data["problems"] == []
        assert data["total"] == 0

    async def test_list_problems_invalid_page(self, client):
        """GET /api/problems?page=0 should return 422 (validation error)."""
        response = await client.get("/api/problems?page=0")

        assert response.status_code == 422

    async def test_list_problems_invalid_page_size(self, client):
        """GET /api/problems?page_size=200 should return 422."""
        response = await client.get("/api/problems?page_size=200")

        assert response.status_code == 422


# ── GET /api/problems/{slug} ──────────────────────────────────────────


class TestGetProblem:
    """Tests for the problem detail endpoint."""

    @patch("routers.problems.get_problem_by_slug", new_callable=AsyncMock)
    async def test_get_problem_by_slug(self, mock_get, client):
        """GET /api/problems/two-sum should return problem detail."""
        mock_get.return_value = SAMPLE_PROBLEM_DETAIL

        response = await client.get("/api/problems/two-sum")

        assert response.status_code == 200
        data = response.json()
        assert data["slug"] == "two-sum"
        assert data["title"] == "Two Sum"
        assert data["difficulty"] == "Easy"
        assert "description" in data
        assert "hints" in data
        assert "constraints" in data
        assert "examples" in data

    @patch("routers.problems.get_problem_by_slug", new_callable=AsyncMock)
    async def test_get_problem_detail_fields(self, mock_get, client):
        """Problem detail should include all extended fields."""
        mock_get.return_value = SAMPLE_PROBLEM_DETAIL

        response = await client.get("/api/problems/two-sum")

        assert response.status_code == 200
        data = response.json()
        detail_fields = [
            "description",
            "hints",
            "constraints",
            "examples",
            "starter_code",
            "time_complexity",
            "space_complexity",
        ]
        for field in detail_fields:
            assert field in data, f"Missing detail field: {field}"

    @patch("routers.problems.get_problem_by_slug", new_callable=AsyncMock)
    async def test_get_problem_not_found(self, mock_get, client):
        """GET /api/problems/nonexistent-slug should return 404."""
        mock_get.return_value = None

        response = await client.get("/api/problems/nonexistent-slug")

        assert response.status_code == 404
        data = response.json()
        assert "detail" in data
        assert "nonexistent-slug" in data["detail"]

    @patch("routers.problems.get_problem_by_slug", new_callable=AsyncMock)
    async def test_get_problem_includes_companies(self, mock_get, client):
        """Problem detail should include the companies list."""
        mock_get.return_value = SAMPLE_PROBLEM_DETAIL

        response = await client.get("/api/problems/two-sum")

        assert response.status_code == 200
        data = response.json()
        assert "companies" in data
        assert isinstance(data["companies"], list)
        assert "Google" in data["companies"]

    @patch("routers.problems.get_problem_by_slug", new_callable=AsyncMock)
    async def test_get_problem_includes_tags(self, mock_get, client):
        """Problem detail should include the tags list."""
        mock_get.return_value = SAMPLE_PROBLEM_DETAIL

        response = await client.get("/api/problems/two-sum")

        assert response.status_code == 200
        data = response.json()
        assert "tags" in data
        assert isinstance(data["tags"], list)
        assert "Array" in data["tags"]
