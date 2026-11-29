from candidates import candidate_sets
from difficulty import solve_with_singles
from puzzles import get_puzzle
from solver import solve_sudoku


def test_singles_solver_completes_a_board_that_starts_with_a_hidden_single():
    clues = get_puzzle("generated-005").grid
    assert all(len(candidates) != 1 for row in candidate_sets(clues) for candidates in row)
    assert solve_with_singles(clues) == solve_sudoku(clues)


def test_singles_solver_stalls_on_a_board_that_needs_stronger_techniques():
    clues = get_puzzle("hard-001").grid
    assert solve_with_singles(clues) is None
