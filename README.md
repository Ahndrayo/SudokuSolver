# Sudoku Solver

This project contains a browser Sudoku app, the original notebook experiment,
and a reusable DOcplex MILP solver.

## Project plan

- [Product requirements (PRD)](.scratch/sudoku-web-redesign/spec.md) covers the public Sudoku app redesign.
- [Ticket index](.scratch/sudoku-web-redesign/map.md#implementation-tickets) lists the implementation tickets and their dependencies.

## Play Easy in the browser

From the project directory, use Node.js 22.12 or later and run:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite and choose **Easy**. Select a cell and use
the keypad or keys 1–9. The arrow keys move between cells. Use **Erase**,
Backspace, or Delete to clear an entry. Each Easy puzzle comes from a verified
batch and includes its Solution, so checking and revealing run in the browser.

To run the browser tests from `frontend`:

```powershell
npx.cmd playwright install chromium
npm.cmd test
```

The browser tests build the static app before opening it.

## Generate an Easy batch

With DOcplex and CPLEX available in the project's Python environment, run this
from the repository root:

```powershell
.\.venv\Scripts\python.exe -m generate_batch --difficulty Easy --count 3 --seed 7 --output frontend/public/puzzles/easy.json
```

The initial Easy range is 30–32 Clues, based on the two Easy reference puzzles.
Every board must have a complete solve path using naked and hidden singles, and
CPLEX must prove there is exactly one Solution. The ID comes from the Clues, so
the same board keeps its ID across batches. Omit `--seed` for a fresh batch.
With the dev server running, reload the browser to load the new batch.

## Run the Streamlit app

From the project directory, activate the existing virtual environment and run:

```powershell
.\.venv\Scripts\Activate.ps1
python -m streamlit run app.py
```

The app starts with a catalogue puzzle whose clues are immutable. Enter answers
in the blue cells, then use `Check Answer`. Correct, incorrect, and blank cells
are highlighted without replacing the player’s entries. The grid also supports
Backspace for clearing and arrow keys for moving between cells.

Use the difficulty selector to choose Easy, Medium, Hard, Expert, or Generated puzzles.
Each puzzle has a stable ID, a name, and a difficulty tag. `New Puzzle` cycles
through the catalogue entries for the selected difficulty.

`Generate Puzzle` creates a new minimal uniquely solvable puzzle for the current
session. It is not automatically added to `puzzles.json`.

Use the `Custom Puzzle` mode to enter your own clues, then click `Create Puzzle`
to validate and lock them before playing. Invalid clues remain on the grid and
are highlighted for correction.

## Generate a minimal puzzle

The backend generator can create a randomized complete solution, remove clues
while preserving uniqueness, and return a minimal uniquely solvable puzzle:

```python
from generator import generate_minimal_puzzle

generated = generate_minimal_puzzle(seed=7)
print(generated.grid)
print(generated.clue_count)
```

The minimal generator checks whether each Clue is needed for uniqueness. The
Difficulty Rating depends on the human techniques that solve the puzzle.

While playing, blank cells expose dynamic candidate pencil marks. Candidates
that conflict with an existing value in the same row, column, or box are
disabled and removed from saved notes. The board also shows how many copies of
each digit remain to be placed. Use `Pencil Mode` to switch between permanent
answers and temporary working notes; cells remain empty until a digit is entered
with Pencil Mode off. Invalid pencil attempts identify the conflicting row,
column, or box and briefly highlight the cells involved.

## Run the tests

```powershell
python -m pytest -q
```

The additional frontend and test dependencies are listed in
`requirements-web.txt`. The existing `requirements.txt` is retained as-is.

