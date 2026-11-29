"""Human-technique solving for the Easy Difficulty Rating."""

from __future__ import annotations

from collections.abc import Sequence

from candidates import BOX_SIZE, GRID_SIZE, candidate_sets
from validation import validate_grid


POSITIONS = range(GRID_SIZE)
ROWS = tuple(tuple((row, column) for column in POSITIONS) for row in POSITIONS)
COLUMNS = tuple(tuple((row, column) for row in POSITIONS) for column in POSITIONS)
BOXES = tuple(
    tuple(
        (row, column)
        for row in range(top, top + BOX_SIZE)
        for column in range(left, left + BOX_SIZE)
    )
    for top in range(0, GRID_SIZE, BOX_SIZE)
    for left in range(0, GRID_SIZE, BOX_SIZE)
)
UNITS = ROWS + COLUMNS + BOXES


def solve_with_singles(grid: Sequence[Sequence[int]]) -> list[list[int]] | None:
    """Return a complete Solution using naked and hidden singles, or ``None``."""
    if validate_grid(grid):
        return None
    board = [list(row) for row in grid]
    while not all(all(row) for row in board):
        candidates = candidate_sets(board)
        placement = _find_single(candidates)
        if placement is None:
            return None
        row, column, digit = placement
        board[row][column] = digit
    return board


def _find_single(
    candidates: tuple[tuple[frozenset[int], ...], ...],
) -> tuple[int, int, int] | None:
    for row, candidate_row in enumerate(candidates):
        for column, digits in enumerate(candidate_row):
            if len(digits) == 1:
                return row, column, next(iter(digits))

    for unit in UNITS:
        locations: dict[int, list[tuple[int, int]]] = {}
        for row, column in unit:
            for digit in sorted(candidates[row][column]):
                locations.setdefault(digit, []).append((row, column))
        for digit, cells in locations.items():
            if len(cells) == 1:
                row, column = cells[0]
                return row, column, digit
    return None
