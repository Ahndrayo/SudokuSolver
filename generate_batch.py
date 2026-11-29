"""Generate a verified batch of Easy puzzles for the browser."""

from __future__ import annotations

import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import random
from tempfile import NamedTemporaryFile
from typing import TypedDict

from generator import GeneratedPuzzle, Grid, generate_easy_puzzle
from solver import SudokuSolveError


class PuzzleRecord(TypedDict):
    id: str
    difficulty: str
    clues: list[str]
    solution: list[str]


def _rows(grid: Grid) -> list[str]:
    return ["".join(map(str, row)) for row in grid]


def _record(puzzle: GeneratedPuzzle) -> PuzzleRecord:
    clues = _rows(puzzle.grid)
    fingerprint = sha256("".join(clues).encode("ascii")).hexdigest()
    return {
        "id": f"sudoku-{fingerprint}",
        "difficulty": "Easy",
        "clues": clues,
        "solution": _rows(puzzle.solution),
    }


def _generate_batch(
    count: int, seed: int | None, certification_ticks: float | None
) -> list[PuzzleRecord]:
    rng = random.Random(seed)
    records: dict[str, PuzzleRecord] = {}
    for _ in range(count * 4):
        puzzle = generate_easy_puzzle(
            rng.getrandbits(63), certification_ticks=certification_ticks
        )
        if puzzle is None:
            continue
        record = _record(puzzle)
        records.setdefault(record["id"], record)
        if len(records) == count:
            return list(records.values())
    raise SudokuSolveError(f"Generated only {len(records)} of {count} distinct Easy puzzles.")


def _write_batch(output: Path, records: list[PuzzleRecord]) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = NamedTemporaryFile(mode="w", encoding="utf-8", dir=output.parent, delete=False)
    staged = Path(temporary.name)
    try:
        with temporary:
            json.dump(records, temporary, indent=2)
            temporary.write("\n")
        staged.replace(output)
    finally:
        staged.unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--difficulty", choices=("Easy",), required=True)
    parser.add_argument("--count", type=int, default=3, help="number of distinct puzzles")
    parser.add_argument("--seed", type=int, help="repeatable batch seed")
    parser.add_argument("--output", type=Path, required=True, help="destination JSON file")
    parser.add_argument("--certification-ticks", type=float, help="CPLEX budget per uniqueness proof")
    options = parser.parse_args()
    if options.count < 1:
        parser.error("--count must be positive")
    ticks = options.certification_ticks
    if ticks is not None and (not math.isfinite(ticks) or ticks < 0):
        parser.error("--certification-ticks must be finite and nonnegative")

    try:
        puzzles = _generate_batch(options.count, options.seed, ticks)
        _write_batch(options.output, puzzles)
    except (SudokuSolveError, OSError) as error:
        parser.exit(1, f"{parser.prog}: {error}\n")
    print(f"Wrote {len(puzzles)} verified {options.difficulty} puzzles to {options.output}.")


if __name__ == "__main__":
    main()
