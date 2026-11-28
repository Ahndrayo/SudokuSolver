# 08: Suggest verified fixes for Custom Puzzles

Type: implementation
Status: ready-for-agent
Blocked by: 05: Play a Custom Puzzle without saving

## What to build

An author can ask **Suggest a Fix** for clue changes when a Custom Puzzle has zero or multiple Solutions. The editor shows the verified outcome of each suggestion for the author to review and apply.

## Acceptance criteria

- [ ] For an unsolvable board, **Suggest a Fix** identifies conflicting Clues when it can and verifies proposed removals or corrections before offering them. Verify behavior on a duplicate conflict and a duplicate-free unsolvable board.
- [ ] For an ambiguous board, suggestions use differences between valid completions to propose one or more Clues. Each offered edit shows whether the resulting board has no, one, or multiple Solutions.
- [ ] An independent solution check of each offered edit agrees with its displayed Solution Status. When no verified edit is found, the editor reports that outcome.
- [ ] Requesting or dismissing a suggestion leaves Clues unchanged. The author chooses whether to apply it, and the editor checks the new board after applying it. Edits made during analysis invalidate suggestions for the old board.
