# 07: Save unique Custom Puzzles for replay

Type: implementation
Status: ready-for-agent
Blocked by: 05: Play a Custom Puzzle without saving

## What to build

An author explicitly saves a uniquely solvable Custom Puzzle and can find and replay it in **My Puzzles** in the same browser.

## Acceptance criteria

- [ ] **Save Puzzle** validates the exact Clues submitted, including when a previous Solution Status check is pending.
- [ ] A board with exactly one Solution is saved and appears in **My Puzzles**.
- [ ] Boards with zero or multiple Solutions are rejected with the relevant Solution Status. The author's Clues stay editable and the rejected board does not appear in **My Puzzles**.
- [ ] After a reload, the player can open the saved board from **My Puzzles** and start a fresh playthrough with the original Clues.
- [ ] **Play Without Saving** leaves **My Puzzles** unchanged.
