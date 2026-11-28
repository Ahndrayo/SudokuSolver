# 03: Keep Pencil Marks and board edits reliable

Type: implementation
Status: ready-for-agent
Blocked by: 01: Play Easy in the new browser app

## What to build

A player can use **Pencil Mode** on the play board, explore placements, and reverse edits without losing manual notes. The board highlights the selection and conflicts and shows how many of each digit remain.

## Acceptance criteria

- [ ] With **Pencil Mode** enabled, selecting the same digit twice toggles its small mark in the selected editable cell. With the mode off, the digit becomes a full-size Player Entry.
- [ ] Placing a digit preserves manual Pencil Marks in other cells, including when the placement conflicts with a Clue or Player Entry.
- [ ] A full-size Player Entry hides the Pencil Marks in its cell. Erasing the entry restores the marks.
- [ ] Undo and redo restore the visible and hidden state of Player Entries and Pencil Marks through a sequence of marking, placing, and erasing.
- [ ] The selected row and column are highlighted. Conflict feedback and remaining digit counts update as placements change.
