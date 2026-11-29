import pytest
from docplex.mp.model import Model

from generator import (
    SudokuUniquenessUnknownError,
    generate_easy_puzzle,
    generate_minimal_puzzle,
    generate_solution,
    has_unique_solution,
)
from validation import validate_grid


def _is_complete_solution(grid):
    return (
        not validate_grid(grid)
        and all(value != 0 for row in grid for value in row)
        and all(sorted(row) == list(range(1, 10)) for row in grid)
        and all(
            sorted(grid[row][column] for row in range(9)) == list(range(1, 10))
            for column in range(9)
        )
    )


def test_generate_solution_returns_a_complete_valid_grid():
    solution = generate_solution(seed=7)

    assert _is_complete_solution(solution)


def test_empty_grid_has_an_alternative_solution():
    assert not has_unique_solution([[0] * 9 for _ in range(9)])


def test_empty_grid_cannot_be_certified_when_cplex_times_out():
    with pytest.raises(SudokuUniquenessUnknownError, match=r"(?i)uniqueness is unknown.*time limit"):
        has_unique_solution([[0] * 9 for _ in range(9)], deterministic_time_limit=0)


def test_easy_generation_can_retain_a_board_after_a_cplex_timeout(monkeypatch):
    certification_ticks = 1000
    solve = Model.solve
    forced_timeout = False

    def solve_with_one_timeout(model, **kwargs):
        nonlocal forced_timeout
        if model.parameters.dettimelimit.get() == certification_ticks and not forced_timeout:
            model.parameters.dettimelimit = 0
            forced_timeout = True
        return solve(model, **kwargs)

    monkeypatch.setattr(Model, "solve", solve_with_one_timeout)
    generated = generate_easy_puzzle(seed=4, certification_ticks=certification_ticks)

    assert forced_timeout
    assert generated is not None
    assert 31 <= generated.clue_count <= 32
    assert has_unique_solution(generated.grid, generated.solution)


def test_generated_puzzle_is_unique_and_minimal():
    generated = generate_minimal_puzzle(seed=7)

    assert 0 < generated.clue_count < 81
    assert has_unique_solution(generated.grid, generated.solution)

    for row in range(9):
        for column in range(9):
            if not generated.grid[row][column]:
                continue

            candidate = [list(candidate_row) for candidate_row in generated.grid]
            candidate[row][column] = 0
            assert not has_unique_solution(candidate, generated.solution)
