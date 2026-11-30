"""Tests for the Sudoku difficulty rater (Easy and Medium techniques)."""

from __future__ import annotations

import pytest

from rater import (
    apply_claiming,
    apply_hidden_pairs,
    apply_hidden_triples,
    apply_naked_pairs,
    apply_naked_triples,
    apply_pointing,
    apply_x_wing,
    apply_swordfish,
    apply_xy_wing,
    apply_simple_coloring,
    apply_xy_chain,
    solve_with_expert,
    rate_puzzle,
    solve_with_hard,
)


def parse_grid(rows: list[str]) -> list[list[int]]:
    return [[int(ch) for ch in row] for row in rows]


EASY_FIXTURE = parse_grid(
    [
        "530070000",
        "600195000",
        "098000060",
        "800060003",
        "400803001",
        "700020006",
        "060000280",
        "000419005",
        "000080079",
    ]
)

# A classic Medium puzzle requiring pointing / claiming / pairs beyond singles.
MEDIUM_FIXTURE = parse_grid(
    [
        "000260701",
        "680070090",
        "190004500",
        "820100040",
        "004602900",
        "050003028",
        "009300074",
        "040050036",
        "703018000",
    ]
)

# Empty grid: neither Easy nor Medium can finish it.
UNSOLVABLE_BY_TIER_FIXTURE = [[0] * 9 for _ in range(9)]


def test_easy_fixture_rates_easy():
    assert rate_puzzle(EASY_FIXTURE) == "Easy"


def test_ineligible_puzzle_returns_none():
    assert rate_puzzle(UNSOLVABLE_BY_TIER_FIXTURE) is None


def test_pointing_eliminates_candidates_in_row():
    # Box 0 (rows 0-2, cols 0-2): digit 1 only appears in row 0 (cols 0, 1).
    # Therefore 1 can be eliminated from row 0 outside box 0 (e.g. (0, 3)).
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {2, 3, 4}
    candidates[(0, 0)] = {1, 2}
    candidates[(0, 1)] = {1, 3}
    candidates[(0, 3)] = {1, 2, 4}

    changed = apply_pointing(candidates)
    assert changed is True
    assert 1 not in candidates[(0, 3)]
    assert 1 in candidates[(0, 0)]
    assert 1 in candidates[(0, 1)]


def test_claiming_eliminates_candidates_in_box():
    # Row 0: digit 5 only appears in box 0 (cols 0, 2).
    # Therefore 5 can be eliminated from the rest of box 0 (e.g. (1, 1)).
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {2, 3, 4}
    candidates[(0, 0)] = {2, 5}
    candidates[(0, 2)] = {3, 5}
    candidates[(1, 1)] = {2, 4, 5}

    changed = apply_claiming(candidates)
    assert changed is True
    assert 5 not in candidates[(1, 1)]
    assert 5 in candidates[(0, 0)]
    assert 5 in candidates[(0, 2)]


def test_naked_pairs_eliminates_from_unit():
    # Row 0: (0, 0) and (0, 1) both have {4, 7}.
    # (0, 2) has {4, 7, 9} -> 4 and 7 must be eliminated, leaving {9}.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {1, 2, 3}
    candidates[(0, 0)] = {4, 7}
    candidates[(0, 1)] = {4, 7}
    candidates[(0, 2)] = {4, 7, 9}

    changed = apply_naked_pairs(candidates)
    assert changed is True
    assert candidates[(0, 2)] == {9}
    assert candidates[(0, 0)] == {4, 7}
    assert candidates[(0, 1)] == {4, 7}


def test_hidden_pairs_eliminates_other_candidates_from_pair_cells():
    # Row 0: digits 8 and 9 only appear in (0, 0) and (0, 1).
    # (0, 0) has {1, 2, 8, 9} and (0, 1) has {3, 8, 9} -> both become {8, 9}.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {1, 2, 3, 4, 5, 6, 7}
    candidates[(0, 0)] = {1, 2, 8, 9}
    candidates[(0, 1)] = {3, 8, 9}

    changed = apply_hidden_pairs(candidates)
    assert changed is True
    assert candidates[(0, 0)] == {8, 9}
    assert candidates[(0, 1)] == {8, 9}


def test_naked_triples_eliminates_from_unit():
    # Row 0: (0, 0)={1, 2}, (0, 1)={2, 3}, (0, 2)={1, 3} form a naked triple {1, 2, 3}.
    # (0, 3)={1, 2, 4, 5} -> 1 and 2 must be eliminated, leaving {4, 5}.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {6, 7, 8}
    candidates[(0, 0)] = {1, 2}
    candidates[(0, 1)] = {2, 3}
    candidates[(0, 2)] = {1, 3}
    candidates[(0, 3)] = {1, 2, 4, 5}

    changed = apply_naked_triples(candidates)
    assert changed is True
    assert candidates[(0, 3)] == {4, 5}
    assert candidates[(0, 0)] == {1, 2}
    assert candidates[(0, 1)] == {2, 3}
    assert candidates[(0, 2)] == {1, 3}


def test_hidden_triples_eliminates_other_candidates_from_triple_cells():
    # Row 0: digits 7, 8, 9 only appear in (0, 0), (0, 1), (0, 2).
    # Other candidates in those three cells must be eliminated.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {1, 2, 3, 4, 5, 6}
    candidates[(0, 0)] = {1, 7, 8}
    candidates[(0, 1)] = {2, 8, 9}
    candidates[(0, 2)] = {3, 7, 9}

    changed = apply_hidden_triples(candidates)
    assert changed is True
    assert candidates[(0, 0)] == {7, 8}
    assert candidates[(0, 1)] == {8, 9}
    assert candidates[(0, 2)] == {7, 9}


def test_x_wing_eliminates_candidates_in_columns():
    # Digit 5 in rows 0 and 3 only appears in columns 1 and 4.
    # Therefore 5 can be eliminated from all other rows in columns 1 and 4.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {1, 2, 3}
    candidates[(0, 1)] = {1, 5}
    candidates[(0, 4)] = {2, 5}
    candidates[(3, 1)] = {3, 5}
    candidates[(3, 4)] = {1, 5}
    candidates[(5, 1)] = {2, 5}
    candidates[(7, 4)] = {3, 5}

    changed = apply_x_wing(candidates)
    assert changed is True
    assert 5 not in candidates[(5, 1)]
    assert 5 not in candidates[(7, 4)]
    assert 5 in candidates[(0, 1)]
    assert 5 in candidates[(3, 4)]


def test_x_wing_eliminates_candidates_in_rows():
    # Digit 6 in cols 2 and 7 only appears in rows 1 and 6.
    # Therefore 6 can be eliminated from all other cols in rows 1 and 6.
    candidates: dict[tuple[int, int], set[int]] = {}
    for r in range(9):
        for c in range(9):
            candidates[(r, c)] = {1, 2, 3}
    candidates[(1, 2)] = {1, 6}
    candidates[(6, 2)] = {2, 6}
    candidates[(1, 7)] = {3, 6}
    candidates[(6, 7)] = {1, 6}
    candidates[(1, 5)] = {2, 6}
    candidates[(6, 0)] = {3, 6}

    changed = apply_x_wing(candidates)
    assert changed is True
    assert 6 not in candidates[(1, 5)]
    assert 6 not in candidates[(6, 0)]
    assert 6 in candidates[(1, 2)]
    assert 6 in candidates[(6, 7)]


def test_swordfish_eliminates_candidates_in_columns():
    # Digit 4 in rows 0, 3, 6 only appears in columns 1, 4, 7.
    candidates: dict[tuple[int, int], set[int]] = {
        (r, c): {1, 2, 3} for r in range(9) for c in range(9)
    }
    for r, cols in [(0, (1, 4)), (3, (4, 7)), (6, (1, 7))]:
        for c in cols:
            candidates[(r, c)] = {1, 4}
    candidates[(2, 1)] = {2, 4}
    candidates[(5, 4)] = {3, 4}
    candidates[(8, 7)] = {1, 4}

    changed = apply_swordfish(candidates)
    assert changed is True
    assert 4 not in candidates[(2, 1)]
    assert 4 not in candidates[(5, 4)]
    assert 4 not in candidates[(8, 7)]
    assert 4 in candidates[(0, 1)]


def test_xy_wing_eliminates_shared_wing_candidate():
    # Pivot (0, 0)={1, 2}; wing1 (0, 5)={1, 3}; wing2 (4, 0)={2, 3}.
    # Target (4, 5) sees both wings and has 3 -> 3 is eliminated.
    candidates: dict[tuple[int, int], set[int]] = {
        (r, c): {4, 5, 6} for r in range(9) for c in range(9)
    }
    candidates[(0, 0)] = {1, 2}
    candidates[(0, 5)] = {1, 3}
    candidates[(4, 0)] = {2, 3}
    candidates[(4, 5)] = {3, 4}

    changed = apply_xy_wing(candidates)
    assert changed is True
    assert 3 not in candidates[(4, 5)]
    assert 3 in candidates[(0, 5)]
    assert 3 in candidates[(4, 0)]


def test_simple_coloring_eliminates_cell_seeing_both_colors():
    # Conjugate chain for digit 7:
    # (0, 0) [color 0] --row0-- (0, 4) [color 1] --col4-- (5, 4) [color 0]
    # Uncolored cell (5, 0) sees (0, 0) [color 0] and (5, 4) [color 0]? Wait:
    # (0, 4) is color 1, (5, 0) does not see (0, 4). Let's make (5, 0) see (0, 0) [color 0]
    # and (5, 4) [color 0] -> no, need one color 0 and one color 1!
    # So (0, 0) [0] --row0-- (0, 4) [1]; (0, 4) [1] --col4-- (5, 4) [0]; (5, 4) [0] --row5-- (5, 1) [1]
    # Wait: (0, 1) sees (0, 0) [0] and (5, 1) [1], wait (0, 1) is in row 0 so row 0 wouldn't be conjugate!
    # Instead: (0, 0) [0] --col0-- (5, 0) [1] --row5-- (5, 4) [0]
    # Then (0, 4) sees (0, 0) [0] and (5, 4) [0] -> same color.
    # Let's add (5, 4) [0] --col4-- (2, 4) [1]. Now (0, 4) is in col 4, so col 4 wouldn't be conjugate.
    # Use box! (0, 0) [0] --row0-- (0, 4) [1] --box1-- (1, 5) [0].
    # Cell (1, 0) sees (0, 0) [0] (same col) and (1, 5) [0]? No, need opposite colors:
    # (0, 0) [0] --col0-- (3, 0) [1] --box3-- (4, 1) [0] --row4-- (4, 5) [1].
    # Cell (0, 5) sees (0, 0) [0] (row 0) and (4, 5) [1] (col 5), and is in neither conjugate unit!
    candidates: dict[tuple[int, int], set[int]] = {
        (r, c): {1, 2, 3} for r in range(9) for c in range(9)
    }
    candidates[(0, 0)] = {1, 7}
    candidates[(3, 0)] = {1, 7}
    candidates[(4, 1)] = {1, 7}
    candidates[(4, 5)] = {1, 7}
    candidates[(0, 5)] = {2, 7}

    changed = apply_simple_coloring(candidates)
    assert changed is True
    assert 7 not in candidates[(0, 5)]


def test_xy_chain_eliminates_target_digit():
    # Chain for target 9:
    # (0, 0)={9, 1} --row0-- (0, 3)={1, 2} --col3-- (4, 3)={2, 3} --row4-- (4, 7)={3, 9}
    # Cell (0, 7) sees (0, 0) and (4, 7), so 9 is eliminated from (0, 7).
    candidates: dict[tuple[int, int], set[int]] = {
        (r, c): {4, 5, 6} for r in range(9) for c in range(9)
    }
    candidates[(0, 0)] = {9, 1}
    candidates[(0, 3)] = {1, 2}
    candidates[(4, 3)] = {2, 3}
    candidates[(4, 7)] = {3, 9}
    candidates[(0, 7)] = {9, 4}

    changed = apply_xy_chain(candidates)
    assert changed is True
    assert 9 not in candidates[(0, 7)]
