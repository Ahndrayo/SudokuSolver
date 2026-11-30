"""Tests for batch_refresh.py (validation, safe promotion, and metrics)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from batch_generator import generate_batch
from batch_refresh import refresh_and_promote, validate_batch


@pytest.fixture(scope="module")
def valid_easy_batch() -> list[dict]:
    return generate_batch("Easy", count=2, seed=101)


def test_validate_batch_accepts_valid_easy_batch(valid_easy_batch: list[dict]) -> None:
    result = validate_batch(valid_easy_batch, expected_difficulty="Easy", min_count=2)
    assert result.is_valid is True
    assert result.errors == []
    assert result.verified_count == 2


def test_validate_batch_rejects_duplicate_ids(valid_easy_batch: list[dict]) -> None:
    bad = [dict(valid_easy_batch[0]), dict(valid_easy_batch[1])]
    bad[1]["id"] = bad[0]["id"]

    result = validate_batch(bad, expected_difficulty="Easy", min_count=2)
    assert result.is_valid is False
    assert any("Duplicate" in err or "id" in err.lower() for err in result.errors)


def test_validate_batch_rejects_wrong_tier(valid_easy_batch: list[dict]) -> None:
    bad = [dict(valid_easy_batch[0])]
    bad[0]["difficulty"] = "Medium"

    result = validate_batch(bad, expected_difficulty="Easy", min_count=1)
    assert result.is_valid is False
    assert any("difficulty" in err.lower() for err in result.errors)


def test_validate_batch_rejects_corrupted_solution(valid_easy_batch: list[dict]) -> None:
    bad = [dict(valid_easy_batch[0])]
    sol = list(bad[0]["solution"])
    # Swap two digits in row 0 to break Sudoku validity
    row0 = list(sol[0])
    row0[0], row0[1] = row0[1], row0[0]
    sol[0] = "".join(row0)
    bad[0]["solution"] = sol

    result = validate_batch(bad, expected_difficulty="Easy", min_count=1)
    assert result.is_valid is False
    assert result.errors


def test_refresh_and_promote_preserves_last_verified_batch_on_failure(
    tmp_path: Path, valid_easy_batch: list[dict], monkeypatch: pytest.MonkeyPatch
) -> None:
    target = tmp_path / "easy.json"
    original_content = json.dumps(valid_easy_batch, indent=2) + "\n"
    target.write_text(original_content, encoding="utf-8")

    def boom(*args, **kwargs):
        raise RuntimeError("simulated generation failure")

    monkeypatch.setattr("batch_refresh.generate_batch", boom)

    report = refresh_and_promote(
        difficulty="Easy",
        target_path=target,
        count=2,
        seed=999,
    )
    assert report.promoted is False
    assert report.verified_yield == 0
    assert report.elapsed_seconds >= 0.0
    assert "simulated generation failure" in (report.error or "")
    # Last verified batch must remain untouched
    assert target.read_text(encoding="utf-8") == original_content


def test_refresh_and_promote_writes_and_promotes_valid_batch(tmp_path: Path) -> None:
    target = tmp_path / "easy.json"
    report = refresh_and_promote(
        difficulty="Easy",
        target_path=target,
        count=2,
        seed=202,
    )
    assert report.promoted is True
    assert report.verified_yield == 2
    assert report.elapsed_seconds > 0.0
    assert report.error is None
    assert target.exists()
    loaded = json.loads(target.read_text(encoding="utf-8"))
    assert len(loaded) == 2
    assert [p["id"] for p in loaded] == ["easy-001", "easy-002"]
