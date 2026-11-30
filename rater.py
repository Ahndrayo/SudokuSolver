"""Difficulty rater for Sudoku puzzles using human-style logical techniques."""

from __future__ import annotations

from collections.abc import Sequence
from itertools import combinations
from typing import Literal

Grid = Sequence[Sequence[int]]
CandidateMap = dict[tuple[int, int], set[int]]

_ALL_UNITS: tuple[tuple[tuple[int, int], ...], ...] = (
    tuple(tuple((r, c) for c in range(9)) for r in range(9))
    + tuple(tuple((r, c) for r in range(9)) for c in range(9))
    + tuple(
        tuple((br * 3 + dr, bc * 3 + dc) for dr in range(3) for dc in range(3))
        for br in range(3)
        for bc in range(3)
    )
)

_BOXES: tuple[tuple[tuple[int, int], ...], ...] = tuple(
    tuple((br * 3 + dr, bc * 3 + dc) for dr in range(3) for dc in range(3))
    for br in range(3)
    for bc in range(3)
)

_ROWS: tuple[tuple[tuple[int, int], ...], ...] = tuple(
    tuple((r, c) for c in range(9)) for r in range(9)
)

_COLS: tuple[tuple[tuple[int, int], ...], ...] = tuple(
    tuple((r, c) for r in range(9)) for c in range(9)
)


def _peers(row: int, col: int) -> set[tuple[int, int]]:
    peers: set[tuple[int, int]] = set()
    for i in range(9):
        if i != col:
            peers.add((row, i))
        if i != row:
            peers.add((i, col))
    br, bc = (row // 3) * 3, (col // 3) * 3
    for r in range(br, br + 3):
        for c in range(bc, bc + 3):
            if (r, c) != (row, col):
                peers.add((r, c))
    return peers


_PEERS: dict[tuple[int, int], set[tuple[int, int]]] = {
    (r, c): _peers(r, c) for r in range(9) for c in range(9)
}


def _init_state(grid: Grid) -> tuple[list[list[int]], CandidateMap] | None:
    board = [list(row) for row in grid]
    candidates: CandidateMap = {}
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                used = {board[pr][pc] for pr, pc in _PEERS[(r, c)] if board[pr][pc] != 0}
                opts = set(range(1, 10)) - used
                if not opts:
                    return None
                candidates[(r, c)] = opts
    return board, candidates


def _place(
    board: list[list[int]],
    candidates: CandidateMap,
    row: int,
    col: int,
    val: int,
) -> bool:
    board[row][col] = val
    candidates.pop((row, col), None)
    for peer in _PEERS[(row, col)]:
        if peer in candidates:
            candidates[peer].discard(val)
            if not candidates[peer]:
                return False
    return True


def _apply_naked_singles(board: list[list[int]], candidates: CandidateMap) -> bool:
    singles = [(cell, next(iter(opts))) for cell, opts in candidates.items() if len(opts) == 1]
    if not singles:
        return False
    for (r, c), val in singles:
        if (r, c) in candidates:
            if not _place(board, candidates, r, c, val):
                return False
    return True


def _apply_hidden_singles(board: list[list[int]], candidates: CandidateMap) -> bool:
    placements: list[tuple[int, int, int]] = []
    for unit in _ALL_UNITS:
        for digit in range(1, 10):
            cells = [cell for cell in unit if cell in candidates and digit in candidates[cell]]
            if len(cells) == 1:
                placements.append((cells[0][0], cells[0][1], digit))
    if not placements:
        return False
    placed_any = False
    for r, c, digit in placements:
        if (r, c) in candidates and digit in candidates[(r, c)]:
            if not _place(board, candidates, r, c, digit):
                return False
            placed_any = True
    return placed_any


def apply_pointing(candidates: CandidateMap) -> bool:
    """Eliminate candidates from a row or column when confined to one box-line."""
    changed = False
    for box in _BOXES:
        for digit in range(1, 10):
            cells = [cell for cell in box if cell in candidates and digit in candidates[cell]]
            if len(cells) < 2:
                continue
            rows = {r for r, _ in cells}
            if len(rows) == 1:
                row = next(iter(rows))
                box_set = set(box)
                for c in range(9):
                    target = (row, c)
                    if target not in box_set and target in candidates and digit in candidates[target]:
                        candidates[target].discard(digit)
                        changed = True
            cols = {c for _, c in cells}
            if len(cols) == 1:
                col = next(iter(cols))
                box_set = set(box)
                for r in range(9):
                    target = (r, col)
                    if target not in box_set and target in candidates and digit in candidates[target]:
                        candidates[target].discard(digit)
                        changed = True
    return changed


def apply_claiming(candidates: CandidateMap) -> bool:
    """Eliminate candidates from a box when a row or column confines them to that box."""
    changed = False
    for line in _ROWS + _COLS:
        line_set = set(line)
        for digit in range(1, 10):
            cells = [cell for cell in line if cell in candidates and digit in candidates[cell]]
            if len(cells) < 2:
                continue
            boxes = {(r // 3, c // 3) for r, c in cells}
            if len(boxes) == 1:
                br, bc = next(iter(boxes))
                for dr in range(3):
                    for dc in range(3):
                        target = (br * 3 + dr, bc * 3 + dc)
                        if (
                            target not in line_set
                            and target in candidates
                            and digit in candidates[target]
                        ):
                            candidates[target].discard(digit)
                            changed = True
    return changed


def apply_naked_pairs(candidates: CandidateMap) -> bool:
    """Eliminate candidates of a naked pair from all other cells in the same unit."""
    changed = False
    for unit in _ALL_UNITS:
        pair_cells = [cell for cell in unit if cell in candidates and len(candidates[cell]) == 2]
        for c1, c2 in combinations(pair_cells, 2):
            if candidates[c1] == candidates[c2]:
                pair_digits = candidates[c1]
                for other in unit:
                    if other != c1 and other != c2 and other in candidates:
                        before = len(candidates[other])
                        candidates[other] -= pair_digits
                        if len(candidates[other]) < before:
                            changed = True
    return changed


def apply_hidden_pairs(candidates: CandidateMap) -> bool:
    """Eliminate other candidates from two cells that exclusively hold two digits in a unit."""
    changed = False
    for unit in _ALL_UNITS:
        digit_cells: dict[int, list[tuple[int, int]]] = {}
        for digit in range(1, 10):
            cells = [cell for cell in unit if cell in candidates and digit in candidates[cell]]
            if len(cells) == 2:
                digit_cells[digit] = cells
        for d1, d2 in combinations(digit_cells.keys(), 2):
            if digit_cells[d1] == digit_cells[d2]:
                keep = {d1, d2}
                for cell in digit_cells[d1]:
                    if candidates[cell] - keep:
                        candidates[cell] &= keep
                        changed = True
    return changed


def apply_naked_triples(candidates: CandidateMap) -> bool:
    """Eliminate triple digits from other cells in a unit when three cells share at most three digits."""
    changed = False
    for unit in _ALL_UNITS:
        triple_candidates = [
            cell for cell in unit if cell in candidates and 2 <= len(candidates[cell]) <= 3
        ]
        for c1, c2, c3 in combinations(triple_candidates, 3):
            triple_digits = candidates[c1] | candidates[c2] | candidates[c3]
            if len(triple_digits) == 3:
                triple_cells = {c1, c2, c3}
                for other in unit:
                    if other not in triple_cells and other in candidates:
                        before = len(candidates[other])
                        candidates[other] -= triple_digits
                        if len(candidates[other]) < before:
                            changed = True
    return changed


def apply_hidden_triples(candidates: CandidateMap) -> bool:
    """Eliminate other candidates from three cells that exclusively hold three digits in a unit."""
    changed = False
    for unit in _ALL_UNITS:
        digit_cells: dict[int, list[tuple[int, int]]] = {}
        for digit in range(1, 10):
            cells = [cell for cell in unit if cell in candidates and digit in candidates[cell]]
            if 2 <= len(cells) <= 3:
                digit_cells[digit] = cells
        for d1, d2, d3 in combinations(digit_cells.keys(), 3):
            union_cells = set(digit_cells[d1]) | set(digit_cells[d2]) | set(digit_cells[d3])
            if len(union_cells) == 3:
                keep = {d1, d2, d3}
                for cell in union_cells:
                    if candidates[cell] - keep:
                        candidates[cell] &= keep
                        changed = True
    return changed


def apply_x_wing(candidates: CandidateMap) -> bool:
    """Eliminate candidates using row-based and column-based X-Wing patterns."""
    changed = False
    for digit in range(1, 10):
        # Row-based X-Wing: digit appears in exactly 2 columns in two different rows.
        row_pairs: dict[tuple[int, int], list[int]] = {}
        for r in range(9):
            cols = [c for c in range(9) if (r, c) in candidates and digit in candidates[(r, c)]]
            if len(cols) == 2:
                row_pairs.setdefault((cols[0], cols[1]), []).append(r)
        for (c1, c2), rows in row_pairs.items():
            if len(rows) == 2:
                r1, r2 = rows
                for r in range(9):
                    if r != r1 and r != r2:
                        for c in (c1, c2):
                            if (r, c) in candidates and digit in candidates[(r, c)]:
                                candidates[(r, c)].discard(digit)
                                changed = True

        # Column-based X-Wing: digit appears in exactly 2 rows in two different columns.
        col_pairs: dict[tuple[int, int], list[int]] = {}
        for c in range(9):
            rows = [r for r in range(9) if (r, c) in candidates and digit in candidates[(r, c)]]
            if len(rows) == 2:
                col_pairs.setdefault((rows[0], rows[1]), []).append(c)
        for (r1, r2), cols in col_pairs.items():
            if len(cols) == 2:
                c1, c2 = cols
                for c in range(9):
                    if c != c1 and c != c2:
                        for r in (r1, r2):
                            if (r, c) in candidates and digit in candidates[(r, c)]:
                                candidates[(r, c)].discard(digit)
                                changed = True
    return changed


def solve_with_easy(grid: Grid) -> bool:
    """Return True if the puzzle solves completely using only Naked and Hidden Singles."""
    state = _init_state(grid)
    if state is None:
        return False
    board, candidates = state
    while candidates:
        if _apply_naked_singles(board, candidates):
            continue
        if _apply_hidden_singles(board, candidates):
            continue
        return False
    return True


def solve_with_medium(grid: Grid) -> bool:
    """Return True if the puzzle solves completely using Easy + Medium techniques."""
    state = _init_state(grid)
    if state is None:
        return False
    board, candidates = state
    while candidates:
        if _apply_naked_singles(board, candidates):
            continue
        if _apply_hidden_singles(board, candidates):
            continue
        if apply_pointing(candidates):
            continue
        if apply_claiming(candidates):
            continue
        if apply_naked_pairs(candidates):
            continue
        if apply_hidden_pairs(candidates):
            continue
        return False
    return True


def solve_with_hard(grid: Grid) -> bool:
    """Return True if the puzzle solves completely using Easy + Medium + Hard techniques."""
    state = _init_state(grid)
    if state is None:
        return False
    board, candidates = state
    while candidates:
        if _apply_naked_singles(board, candidates):
            continue
        if _apply_hidden_singles(board, candidates):
            continue
        if apply_pointing(candidates):
            continue
        if apply_claiming(candidates):
            continue
        if apply_naked_pairs(candidates):
            continue
        if apply_hidden_pairs(candidates):
            continue
        if apply_naked_triples(candidates):
            continue
        if apply_hidden_triples(candidates):
            continue
        if apply_x_wing(candidates):
            continue
        return False
    return True


def rate_puzzle(grid: Grid) -> Literal["Easy", "Medium", "Hard"] | None:
    """Rate a puzzle as 'Easy', 'Medium', 'Hard', or None if none of the tiers can finish it."""
    if solve_with_easy(grid):
        return "Easy"
    if solve_with_medium(grid):
        return "Medium"
    if solve_with_hard(grid):
        return "Hard"
    return None
