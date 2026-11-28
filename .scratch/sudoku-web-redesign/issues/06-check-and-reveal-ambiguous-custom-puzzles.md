# 06: Check and reveal Custom Puzzles with multiple solutions

Type: implementation
Status: ready-for-agent
Blocked by: 05: Play a Custom Puzzle without saving

## What to build

Players can check the feasibility of their work on a Custom Puzzle with multiple Solutions and reveal a completion that preserves their entries whenever possible.

## Acceptance criteria

- [ ] On an ambiguous board, **Check Answer** reports whether the current Player Entries and Clues admit a valid completion and leaves the board unchanged.
- [ ] A partial board consistent with a valid completion other than the first Solution found passes the check. A partial board with no completion fails, including entries that introduce no immediate duplicate.
- [ ] **Reveal** fills the grid with a valid Solution that preserves compatible Player Entries and all Clues.
- [ ] When current entries admit no completion, **Reveal** asks before replacing them. Cancelling keeps the entries intact. Confirming reveals a valid Solution to the original Clues. Verify this on both unique and ambiguous Custom Puzzles.
- [ ] Custom checks use current board state. A result for an earlier set of Player Entries cannot overwrite newer edits.
