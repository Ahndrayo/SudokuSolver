import json
from pathlib import Path
import subprocess
import sys

from generator import has_unique_solution
from difficulty import solve_with_singles
from validation import validate_grid


ROOT = Path(__file__).resolve().parents[1]


def _request_easy_batch(output, *, count=2, certification_ticks=None):
    command = [
        sys.executable, "-m", "generate_batch", "--difficulty", "Easy",
        "--count", str(count), "--seed", "7", "--output", str(output),
    ]
    if certification_ticks is not None:
        command.extend(["--certification-ticks", str(certification_ticks)])
    return subprocess.run(
        command,
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=60,
    )


def test_requested_easy_batch_contains_distinct_certified_puzzles(tmp_path):
    output = tmp_path / "easy.json"
    result = _request_easy_batch(output)

    assert result.returncode == 0, result.stderr
    batch = json.loads(output.read_text(encoding="utf-8"))
    assert len(batch) == len({puzzle["id"] for puzzle in batch}) == 2
    for puzzle in batch:
        assert puzzle["difficulty"] == "Easy"
        clues = [list(map(int, row)) for row in puzzle["clues"]]
        solution = [list(map(int, row)) for row in puzzle["solution"]]
        assert 30 <= sum(bool(clue) for row in clues for clue in row) <= 32
        assert all(all(row) for row in solution) and not validate_grid(solution)
        assert solve_with_singles(clues) == solution
        assert has_unique_solution(clues, solution)

    result = _request_easy_batch(output, count=1)
    assert result.returncode == 0, result.stderr
    assert json.loads(output.read_text(encoding="utf-8")) == batch[:1]


def test_unknown_uniqueness_does_not_replace_a_batch(tmp_path):
    output = tmp_path / "easy.json"
    previous_batch = (ROOT / "frontend/public/puzzles/easy.json").read_bytes()
    output.write_bytes(previous_batch)

    result = _request_easy_batch(output, count=1, certification_ticks=0)

    assert result.returncode != 0
    assert "uniqueness is unknown" in result.stderr
    assert output.read_bytes() == previous_batch
