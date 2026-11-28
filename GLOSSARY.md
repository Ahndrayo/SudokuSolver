# Sudoku Solver

The project creates and solves 9×9 Sudoku puzzles and gives players a board for solving them.

## Language

**Clue**

A digit supplied by the puzzle. Its cell is fixed during play.

**Custom Puzzle**

A puzzle whose **Clues** are supplied by the player.

**Saved Custom Puzzle**

A **Custom Puzzle** with exactly one **Solution** that the player has saved to play again.

**Game in Progress**

An active game the player can resume with its current **Player Entries** and **Pencil Marks**.

**Solution Status**

Whether the current **Clues** admit zero, exactly one, or multiple **Solutions**.

**Player Entry**

A digit the player places in a cell that has no **Clue**.

**Candidate**

A digit that could occupy an empty cell under the current row, column, and box constraints.

**Pencil Mark**

A digit the player records in an empty cell as a possibility without making a **Player Entry**.

**Difficulty Rating**

The tier assigned to a puzzle according to the human solving techniques used to reach its **Solution**.

**Target Difficulty**

The **Difficulty Rating** requested for a new puzzle.

**Clue Count Range**

The acceptable number of **Clues** for a generated puzzle at a given **Target Difficulty**.

**Puzzle Pool**

The collection of generated, rated puzzles available for play by **Difficulty Rating**.

**Minimal Puzzle**

A puzzle with exactly one **Solution** that would have multiple solutions if any one **Clue** were removed.

**Solution**

A completed grid that matches all **Clues** and contains each digit from 1 to 9 exactly once in each row, column, and box.
