"""Validate and safely promote refreshed Sudoku puzzle batches."""

from __future__ import annotations

import json
import os
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from batch_generator import CLUE_RANGES, generate_batch
from generator import has_unique_solution
from rater import rate_puzzle

_DIGITS_1_TO_9 = set(range(1, 10))


@dataclass
class BatchValidationResult:
    """Outcome of validating a puzzle batch before promotion."""

    is_valid: bool
    verified_count: int
    errors: list[str] = field(default_factory=list)


@dataclass
class RefreshReport:
    """Summary of a batch refresh and promotion attempt."""

    promoted: bool
    verified_yield: int
    elapsed_seconds: float
    target_path: str
    error: str | None = None


def _parse_grid(rows: Any, allow_zero: bool) -> list[list[int]] | None:
    if not isinstance(rows, list) or len(rows) != 9:
        return None
    grid: list[list[int]] = []
    for row in rows:
        if not isinstance(row, str) or len(row) != 9 or not row.isdigit():
            return None
        vals = [int(ch) for ch in row]
        if not allow_zero and 0 in vals:
            return None
        grid.append(vals)
    return grid


def _is_valid_solution(grid: list[list[int]]) -> bool:
    for r in range(9):
        if set(grid[r]) != _DIGITS_1_TO_9:
            return False
    for c in range(9):
        if {grid[r][c] for r in range(9)} != _DIGITS_1_TO_9:
            return False
    for br in range(0, 9, 3):
        for bc in range(0, 9, 3):
            box = {grid[br + dr][bc + dc] for dr in range(3) for dc in range(3)}
            if box != _DIGITS_1_TO_9:
                return False
    return True


def validate_batch(
    batch: list[dict[str, Any]],
    expected_difficulty: str = "Easy",
    min_count: int = 1,
) -> BatchValidationResult:
    """Validate eligibility, solutions, uniqueness, tier/clue counts, and IDs."""
    errors: list[str] = []
    if expected_difficulty not in CLUE_RANGES:
        return BatchValidationResult(False, 0, [f"Unsupported difficulty: {expected_difficulty!r}"])
    if not isinstance(batch, list) or len(batch) < min_count:
        return BatchValidationResult(
            False, 0, [f"Expected at least {min_count} puzzles, got {len(batch) if isinstance(batch, list) else type(batch).__name__}"]
        )

    low_clues, high_clues = CLUE_RANGES[expected_difficulty]
    id_pattern = re.compile(rf"^{re.escape(expected_difficulty.lower())}-\d{{3}}$")
    seen_ids: set[str] = set()
    verified_count = 0

    for idx, entry in enumerate(batch):
        if not isinstance(entry, dict):
            errors.append(f"Puzzle[{idx}] is not a dict")
            continue

        puzzle_id = entry.get("id")
        if not isinstance(puzzle_id, str) or not id_pattern.match(puzzle_id):
            errors.append(f"Puzzle[{idx}] has invalid stable id: {puzzle_id!r}")
        elif puzzle_id in seen_ids:
            errors.append(f"Duplicate puzzle id: {puzzle_id!r}")
        else:
            seen_ids.add(puzzle_id)

        if entry.get("difficulty") != expected_difficulty:
            errors.append(f"Puzzle {puzzle_id or idx} has wrong difficulty: {entry.get('difficulty')!r}")

        clue_grid = _parse_grid(entry.get("clues"), allow_zero=True)
        sol_grid = _parse_grid(entry.get("solution"), allow_zero=False)
        if clue_grid is None or sol_grid is None:
            errors.append(f"Puzzle {puzzle_id or idx} has malformed clues or solution")
            continue

        if not _is_valid_solution(sol_grid):
            errors.append(f"Puzzle {puzzle_id or idx} solution is not a valid Sudoku grid")
            continue

        clues_match = all(
            clue_grid[r][c] == 0 or clue_grid[r][c] == sol_grid[r][c]
            for r in range(9)
            for c in range(9)
        )
        if not clues_match:
            errors.append(f"Puzzle {puzzle_id or idx} clues conflict with solution")
            continue

        clue_count = sum(1 for r in range(9) for c in range(9) if clue_grid[r][c] != 0)
        if not (low_clues <= clue_count <= high_clues):
            errors.append(f"Puzzle {puzzle_id or idx} clue count {clue_count} outside [{low_clues}, {high_clues}]")
            continue

        if rate_puzzle(clue_grid) != expected_difficulty:
            errors.append(f"Puzzle {puzzle_id or idx} did not rate as {expected_difficulty}")
            continue

        if not has_unique_solution(clue_grid, sol_grid):
            errors.append(f"Puzzle {puzzle_id or idx} failed uniqueness certification")
            continue

        verified_count += 1

    return BatchValidationResult(is_valid=len(errors) == 0, verified_count=verified_count, errors=errors)


def refresh_and_promote(
    difficulty: str,
    target_path: Path,
    count: int = 5,
    seed: int = 42,
) -> RefreshReport:
    """Generate and validate a batch in staging, promoting only on full success."""
    start = time.monotonic()
    staging_path = target_path.with_suffix(target_path.suffix + ".staging")

    try:
        batch = generate_batch(difficulty, count=count, seed=seed)
        validation = validate_batch(batch, expected_difficulty=difficulty, min_count=count)
        if not validation.is_valid:
            return RefreshReport(
                promoted=False,
                verified_yield=0,
                elapsed_seconds=round(time.monotonic() - start, 3),
                target_path=str(target_path),
                error="; ".join(validation.errors),
            )

        target_path.parent.mkdir(parents=True, exist_ok=True)
        staging_path.write_text(json.dumps(batch, indent=2) + "\n", encoding="utf-8")
        os.replace(staging_path, target_path)

        return RefreshReport(
            promoted=True,
            verified_yield=validation.verified_count,
            elapsed_seconds=round(time.monotonic() - start, 3),
            target_path=str(target_path),
        )
    except Exception as exc:
        if staging_path.exists():
            staging_path.unlink(missing_ok=True)
        return RefreshReport(
            promoted=False,
            verified_yield=0,
            elapsed_seconds=round(time.monotonic() - start, 3),
            target_path=str(target_path),
            error=str(exc),
        )


if __name__ == "__main__":
    import argparse
    import sys

    parser = argparse.ArgumentParser(description="Refresh and safely promote a verified Sudoku batch.")
    parser.add_argument("--difficulty", choices=sorted(CLUE_RANGES), default="Easy")
    parser.add_argument("--count", type=int, default=5)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=Path, default=Path("frontend/src/puzzles/easy.json"))
    args = parser.parse_args()

    report = refresh_and_promote(
        difficulty=args.difficulty,
        target_path=args.output,
        count=args.count,
        seed=args.seed,
    )
    print(json.dumps(report.__dict__, indent=2))
    sys.exit(0 if report.promoted else 1)
