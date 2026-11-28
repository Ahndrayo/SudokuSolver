# 13: Launch the full game on GitHub Pages

Type: implementation
Status: ready-for-agent
Blocked by: 04: Resume games and avoid repeats, 06: Check and reveal Custom Puzzles with multiple solutions, 07: Save unique Custom Puzzles for replay, 08: Suggest verified fixes for Custom Puzzles, 11: Generate and play Expert puzzles, 12: Refresh verified batches safely on a schedule

## What to build

Publish the full Sudoku app at a public GitHub Pages URL. Players can visit signed out, choose from all four difficulty levels, resume a game in the same browser, or use the Custom Puzzle editor and **My Puzzles**. Enabling Pages requires repository settings access.

## Acceptance criteria

- [ ] Run a smoke check for all four tiers on the scheduled runner. Use measured verified yields and runtime, including Expert, to set batch sizes and refresh cadence.
- [ ] Enable Pages and publish the frontend with verified Easy, Medium, Hard, and Expert batches. A signed-out phone and desktop browser can open the public URL and start puzzles from each difficulty.
- [ ] From the deployed URL, verify touch and keyboard play, Puzzle Pool downloads, resume after a reload, and replacement confirmation when starting another game with progress. A Custom Puzzle started with **Play Without Saving** can also be resumed.
- [ ] From the deployed app, verify Custom Puzzle status, save and replay, verified fix suggestions, and check and reveal behavior for an ambiguous board.
- [ ] Verify the public app continues serving the last verified batches after a simulated refresh failure.
