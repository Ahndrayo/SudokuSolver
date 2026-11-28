# 04: Resume games and avoid repeats

Type: implementation
Status: ready-for-agent
Blocked by: 03: Keep Pencil Marks and board edits reliable

## What to build

A player can return to one Game in Progress in the same browser. When opening a generated puzzle, the app uses that browser's history to choose from the current Puzzle Pool for the selected difficulty.

## Acceptance criteria

- [ ] The home page shows **Resume Game** when a Game in Progress exists. After a reload and Puzzle Pool refresh, resuming restores the same puzzle snapshot, Clues, Player Entries, Pencil Marks, and elapsed time, even if the puzzle is absent from the refreshed batch.
- [ ] Elapsed play time advances during play and continues from the saved value on resume.
- [ ] Starting a different game asks for confirmation when the current game has progress. Cancelling or failing to load a replacement keeps the original game resumable. A successful replacement becomes the sole Game in Progress.
- [ ] An opened puzzle's stable ID is recorded by difficulty even if the player leaves it unfinished. Selection prefers an unseen puzzle and falls back to the least recently opened available puzzle once all available IDs have been seen.
- [ ] After a batch refresh, a retained ID still counts as seen and a new ID is eligible for unseen selection.
