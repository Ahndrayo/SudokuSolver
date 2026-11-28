# 01: Play Easy in the new browser app

Type: implementation
Status: resolved
Blocked by: None (can start immediately)

## What to build

A visitor opens the standalone React and TypeScript app, chooses **Easy** from the home page, and plays a puzzle from a verified starter batch. Puzzles load with their computed Solution so the browser can check and reveal answers during play.

## Acceptance criteria

- [x] A fresh visit lands on the home page. Choosing **Easy** immediately opens a puzzle from the starter batch without triggering generation.
- [x] A player can select cells, enter digits, and erase Player Entries using touch controls on a phone or the keyboard on a desktop. Clues stay fixed.
- [x] On a partially filled grid, **Check Answer** distinguishes correct and incorrect Player Entries and leaves all entries and blanks in place.
- [x] **Reveal** displays the complete Solution. Both actions use the batch's computed Solution without contacting a solver.
- [x] Verify the full home-to-game flow with a starter puzzle whose Solution and uniqueness have been checked.

## Answer

Implemented in `31b86c8` (`feat: add Easy Sudoku browser play`). The production build, six Playwright tests, and 12 Python tests passed. Browser verification included an emulated phone viewport and offline **Check Answer** and **Reveal**. CPLEX proved that the starter puzzle has no alternative Solution.
