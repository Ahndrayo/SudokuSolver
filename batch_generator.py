"""Generate and certify calibrated Easy and Medium Sudoku puzzle batches."""

from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

from generator import generate_solution, has_unique_solution
from rater import rate_puzzle

CLUE_RANGES: dict[str, tuple[int, int]] = {
    "Easy": (36, 45),
    "Medium": (28, 35),
    "Hard": (22, 27),
    "Expert": (17, 24),
}


def _count_solutions_up_to_two(grid: list[list[int]]) -> int:
    """Fast MRV backtracking counter that stops as soon as 2 solutions are found."""
    board = [row[:] for row in grid]
    row_used = [0] * 9
    col_used = [0] * 9
    box_used = [0] * 9
    empty: list[tuple[int, int]] = []

    for r in range(9):
        for c in range(9):
            v = board[r][c]
            if v:
                bit = 1 << v
                row_used[r] |= bit
                col_used[c] |= bit
                box_used[(r // 3) * 3 + (c // 3)] |= bit
            else:
                empty.append((r, c))

    count = 0

    def backtrack(idx_list: list[tuple[int, int]]) -> None:
        nonlocal count
        if count >= 2:
            return
        if not idx_list:
            count += 1
            return

        best_i = -1
        best_mask = 0
        best_len = 10
        for i, (r, c) in enumerate(idx_list):
            b = (r // 3) * 3 + (c // 3)
            used = row_used[r] | col_used[c] | box_used[b]
            avail = (~used) & 0x3FE
            n = avail.bit_count()
            if n == 0:
                return
            if n < best_len:
                best_len = n
                best_mask = avail
                best_i = i
                if n == 1:
                    break

        r, c = idx_list[best_i]
        b = (r // 3) * 3 + (c // 3)
        remaining = idx_list[:best_i] + idx_list[best_i + 1 :]
        mask = best_mask
        while mask and count < 2:
            lsb = mask & -mask
            mask ^= lsb
            row_used[r] |= lsb
            col_used[c] |= lsb
            box_used[b] |= lsb
            backtrack(remaining)
            row_used[r] ^= lsb
            col_used[c] ^= lsb
            box_used[b] ^= lsb

    backtrack(empty)
    return count


def _grid_to_strings(grid: list[list[int]]) -> list[str]:
    return ["".join(str(v) for v in row) for row in grid]


def generate_batch(
    target_difficulty: str,
    count: int = 5,
    seed: int = 0,
    max_attempts_per_puzzle: int = 200,
) -> list[dict[str, Any]]:
    """Generate ``count`` certified puzzles for ``target_difficulty``."""
    if target_difficulty not in CLUE_RANGES:
        raise ValueError(f"Unsupported target difficulty: {target_difficulty!r}")

    low_clues, high_clues = CLUE_RANGES[target_difficulty]
    rng = random.Random(seed)
    batch: list[dict[str, Any]] = []
    attempt = 0

    while len(batch) < count:
        if attempt >= count * max_attempts_per_puzzle:
            raise RuntimeError(
                f"Could only generate {len(batch)}/{count} {target_difficulty} puzzles."
            )
        attempt += 1
        solution = generate_solution(seed + attempt)
        clue_grid = [row[:] for row in solution]
        positions = [(r, c) for r in range(9) for c in range(9)]
        rng.shuffle(positions)
        target_clues = rng.randint(low_clues, high_clues)
        clue_count = 81
        last_acceptable: tuple[list[list[int]], int] | None = None

        for r, c in positions:
            if clue_count <= target_clues:
                break
            saved = clue_grid[r][c]
            clue_grid[r][c] = 0
            if _count_solutions_up_to_two(clue_grid) != 1:
                clue_grid[r][c] = saved
                continue
            if target_difficulty in ("Hard", "Expert") and clue_count - 1 <= high_clues:
                rating = rate_puzzle(clue_grid)
                if rating == target_difficulty:
                    clue_count -= 1
                    last_acceptable = ([row[:] for row in clue_grid], clue_count)
                elif last_acceptable is not None and rating is None:
                    clue_grid[r][c] = saved
                else:
                    clue_count -= 1
            else:
                clue_count -= 1

        if target_difficulty in ("Hard", "Expert") and last_acceptable is not None and rate_puzzle(clue_grid) != target_difficulty:
            clue_grid, clue_count = last_acceptable

        if not (low_clues <= clue_count <= high_clues):
            continue
        if rate_puzzle(clue_grid) != target_difficulty:
            continue
        if not has_unique_solution(clue_grid, solution):
            continue

        puzzle_id = f"{target_difficulty.lower()}-{len(batch) + 1:03d}"
        batch.append(
            {
                "id": puzzle_id,
                "difficulty": target_difficulty,
                "clues": _grid_to_strings(clue_grid),
                "solution": _grid_to_strings(solution),
            }
        )

    return batch


def write_batch(
    target_difficulty: str,
    output_path: Path,
    count: int = 5,
    seed: int = 0,
) -> list[dict[str, Any]]:
    """Generate a certified batch and write it as formatted JSON."""
    batch = generate_batch(target_difficulty, count=count, seed=seed)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(batch, indent=2) + "\n", encoding="utf-8")
    return batch


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Generate a certified Sudoku batch.")
    parser.add_argument("--difficulty", choices=sorted(CLUE_RANGES), default="Medium")
    parser.add_argument("--count", type=int, default=5)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("frontend/src/puzzles/medium.json"),
    )
    args = parser.parse_args()
    write_batch(args.difficulty, args.output, count=args.count, seed=args.seed)
