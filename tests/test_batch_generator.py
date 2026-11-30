"""Tests for calibrated Easy/Medium batch generation."""

from __future__ import annotations

import pytest

from batch_generator import CLUE_RANGES, generate_batch
from generator import has_unique_solution
from rater import rate_puzzle


def _to_grid(rows: list[str]) -> list[list[int]]:
    return [[int(ch) for ch in row] for row in rows]


def test_invalid_difficulty_raises():
    with pytest.raises(ValueError, match="Unsupported target difficulty"):
        generate_batch("Impossible", count=1)


def test_generate_medium_batch_produces_certified_puzzles():
    batch = generate_batch("Medium", count=2, seed=100)
    assert len(batch) == 2

    low, high = CLUE_RANGES["Medium"]
    seen_ids: set[str] = set()
    for entry in batch:
        assert entry["id"].startswith("medium-")
        assert entry["id"] not in seen_ids
        seen_ids.add(entry["id"])
        assert entry["difficulty"] == "Medium"

        clues = _to_grid(entry["clues"])
        solution = _to_grid(entry["solution"])
        clue_count = sum(v != 0 for row in clues for v in row)
        assert low <= clue_count <= high
        assert rate_puzzle(clues) == "Medium"
        assert has_unique_solution(clues, solution)


def test_generate_batch_expert():
    batch = generate_batch("Expert", count=2, seed=42)
    assert len(batch) == 2
    low, high = CLUE_RANGES["Expert"]
    seen_ids: set[str] = set()
    for entry in batch:
        assert entry["id"].startswith("expert-")
        assert entry["id"] not in seen_ids
        seen_ids.add(entry["id"])
        assert entry["difficulty"] == "Expert"

        clues = _to_grid(entry["clues"])
        solution = _to_grid(entry["solution"])
        clue_count = sum(v != 0 for row in clues for v in row)
        assert low <= clue_count <= high
        assert rate_puzzle(clues) == "Expert"
        assert has_unique_solution(clues, solution)


def test_generate_hard_batch_produces_certified_puzzles():
    batch = generate_batch("Hard", count=1, seed=42)
    assert len(batch) == 1

    low, high = CLUE_RANGES["Hard"]
    entry = batch[0]
    assert entry["id"] == "hard-001"
    assert entry["difficulty"] == "Hard"

    clues = _to_grid(entry["clues"])
    solution = _to_grid(entry["solution"])
    clue_count = sum(v != 0 for row in clues for v in row)
    assert low <= clue_count <= high
    assert rate_puzzle(clues) == "Hard"
    assert has_unique_solution(clues, solution)
