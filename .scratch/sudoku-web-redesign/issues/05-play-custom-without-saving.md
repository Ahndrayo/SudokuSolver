# 05: Play a Custom Puzzle without saving

Type: implementation
Status: ready-for-agent
Blocked by: 01: Play Easy in the new browser app

## What to build

A visitor can open the separate **Custom Puzzle** editor, enter Clues, and see the current Solution Status. **Play Without Saving** starts a game from any solvable board.

## Acceptance criteria

- [ ] A player reaches the dedicated Clue editor from the home page. Duplicate Clues are highlighted immediately.
- [ ] A browser worker checks the Clues after edits settle and the editor stays responsive. Rapid edits and out-of-order results leave only the newest board's Solution Status visible.
- [ ] Repeatable boards produce **No solution**, **One solution**, and **Multiple solutions**. Include an unsolvable board with no immediate duplicates.
- [ ] **Play Without Saving** validates the exact submitted Clues. It keeps an unsolvable board editable and starts an editable game with the submitted Clues fixed when at least one Solution exists.
- [ ] A completed Custom Puzzle wins when it obeys the Sudoku rules and preserves its Clues, including when the completion differs from the first Solution the worker found.
