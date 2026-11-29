"""Generate uniquely solvable Sudoku puzzles with DOcplex and CPLEX."""

from __future__ import annotations

import random
from collections.abc import Sequence
from dataclasses import dataclass

from difficulty import solve_with_singles
from solver import GRID_SIZE, VALUES, SudokuSolveError, _build_model, solve_sudoku
from validation import validate_grid


Grid = Sequence[Sequence[int]]
EASY_CLUE_COUNTS = range(30, 33)


class SudokuUniquenessUnknownError(SudokuSolveError):
    """Raised when CPLEX neither finds nor rules out an alternative Solution."""


@dataclass(frozen=True)
class GeneratedPuzzle:
    """A generated clue grid together with its known complete solution."""

    grid: tuple[tuple[int, ...], ...]
    solution: tuple[tuple[int, ...], ...]
    clue_count: int
    seed: int | None


def generate_solution(seed: int | None = None) -> list[list[int]]:
    """Generate a complete valid Sudoku grid using a random objective."""

    rng = random.Random(seed)
    model, x, p = _build_model()
    with model:
        model.minimize(
            model.sum(
                rng.randint(-1_000_000, 1_000_000) * p[row, column, value]
                for row in range(GRID_SIZE)
                for column in range(GRID_SIZE)
                for value in VALUES
            )
        )

        if model.solve(log_output=False) is None:
            raise SudokuSolveError("Could not generate a complete Sudoku solution.")

        return [
            [int(round(x[row, column].solution_value)) for column in range(GRID_SIZE)]
            for row in range(GRID_SIZE)
        ]


def find_alternative_solution(
    grid: Grid,
    known_solution: Grid | None = None,
    *,
    deterministic_time_limit: float | None = None,
) -> list[list[int]] | None:
    """Return a solution different from ``known_solution``, if one exists.

    The known solution must be a complete solution compatible with ``grid``.
    If it is omitted, one solution is found first and then excluded.
    Return ``None`` only when CPLEX proves no alternative exists. If the search
    ends inconclusively, raise ``SudokuUniquenessUnknownError``.
    """

    errors = validate_grid(grid)
    if errors:
        raise SudokuSolveError("Invalid puzzle:\n" + "\n".join(errors))

    if known_solution is None:
        known_solution = solve_sudoku(grid)

    solution_errors = validate_grid(known_solution)
    if solution_errors or any(
        known_solution[row][column] == 0
        for row in range(GRID_SIZE)
        for column in range(GRID_SIZE)
    ):
        raise SudokuSolveError("The known solution must be a complete valid grid.")

    for row in range(GRID_SIZE):
        for column in range(GRID_SIZE):
            clue = grid[row][column]
            if clue and clue != known_solution[row][column]:
                raise SudokuSolveError(
                    "The known solution is incompatible with the puzzle clues."
                )

    model, x, p = _build_model()
    with model:
        if deterministic_time_limit is not None:
            model.parameters.dettimelimit = deterministic_time_limit
        for row in range(GRID_SIZE):
            for column in range(GRID_SIZE):
                clue = grid[row][column]
                if clue:
                    model.add_constraint(x[row, column] == clue)

        model.add_constraint(
            model.sum(
                p[row, column, known_solution[row][column]]
                for row in range(GRID_SIZE)
                for column in range(GRID_SIZE)
            )
            <= GRID_SIZE * GRID_SIZE - 1
        )

        if model.solve(log_output=False) is None:
            details = model.solve_details
            if details.status_code == model.get_cplex().solution.status.MIP_infeasible:
                return None
            raise SudokuUniquenessUnknownError(f"Puzzle uniqueness is unknown: {details.status}.")

        return [
            [int(round(x[row, column].solution_value)) for column in range(GRID_SIZE)]
            for row in range(GRID_SIZE)
        ]


def has_unique_solution(
    grid: Grid,
    known_solution: Grid | None = None,
    *,
    deterministic_time_limit: float | None = None,
) -> bool:
    """Return whether a puzzle has exactly one solution, raising if inconclusive."""

    return find_alternative_solution(
        grid, known_solution, deterministic_time_limit=deterministic_time_limit
    ) is None


def _shuffled_positions(rng: random.Random) -> list[tuple[int, int]]:
    positions = [
        (row, column) for row in range(GRID_SIZE) for column in range(GRID_SIZE)
    ]
    rng.shuffle(positions)
    return positions


def generate_easy_puzzle(
    seed: int | None = None, *, certification_ticks: float | None = None
) -> GeneratedPuzzle | None:
    """Generate for Easy, keeping the sparsest candidate CPLEX can certify."""
    rng = random.Random(seed)
    goal = rng.choice(EASY_CLUE_COUNTS)

    solution = generate_solution(seed)
    known_solution = tuple(map(tuple, solution))
    clues = [row[:] for row in solution]
    clue_count = GRID_SIZE * GRID_SIZE
    candidates: list[GeneratedPuzzle] = []
    for row, column in _shuffled_positions(rng):
        clues[row][column] = 0
        # A complete singles solve is a sequence of forced placements.
        if solve_with_singles(clues) != solution:
            clues[row][column] = solution[row][column]
            continue
        clue_count -= 1
        if clue_count in EASY_CLUE_COUNTS:
            candidates.append(
                GeneratedPuzzle(
                    grid=tuple(map(tuple, clues)),
                    solution=known_solution,
                    clue_count=clue_count,
                    seed=seed,
                )
            )
        if clue_count == goal:
            break

    unknown = None
    for candidate in reversed(candidates):
        try:
            if has_unique_solution(
                candidate.grid, candidate.solution, deterministic_time_limit=certification_ticks,
            ):
                return candidate
        except SudokuUniquenessUnknownError as error:
            unknown = error
    if unknown is not None:
        raise unknown
    return None


def generate_minimal_puzzle(seed: int | None = None) -> GeneratedPuzzle:
    """Generate a uniquely solvable puzzle with no safely removable clues."""

    solution = generate_solution(seed)
    clue_grid = [row[:] for row in solution]

    for row, column in _shuffled_positions(random.Random(seed)):
        removed_clue = clue_grid[row][column]
        clue_grid[row][column] = 0

        if find_alternative_solution(clue_grid, solution) is not None:
            clue_grid[row][column] = removed_clue

    return GeneratedPuzzle(
        grid=tuple(tuple(row) for row in clue_grid),
        solution=tuple(tuple(row) for row in solution),
        clue_count=sum(value != 0 for row in clue_grid for value in row),
        seed=seed,
    )
