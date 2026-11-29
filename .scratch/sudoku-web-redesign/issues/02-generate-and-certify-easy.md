# 02: Generate and certify an Easy batch

Type: implementation
Status: resolved
Blocked by: 01: Play Easy in the new browser app

## What to build

A maintainer can request an **Easy** batch and load it in the browser app. Generation starts from a valid complete grid and uses the Target Difficulty and an initially calibrated Easy Clue Count Range to guide clue removal.

## Acceptance criteria

- [x] Each accepted board lies within the calibrated Easy Clue Count Range and can be solved completely with naked and hidden singles without guessing.
- [x] Starting from an acceptable board, the generator restores a Clue when its removal would move the puzzle out of Easy and tries other removals. It can retain the last acceptable board when further attempts fail.
- [x] CPLEX checks for an alternative Solution after excluding the known Solution. Proven infeasibility certifies uniqueness, a second Solution establishes ambiguity, and an inconclusive outcome leaves uniqueness unknown.
- [x] A regression check forces the known timeout case on the empty board and verifies that its unknown result cannot certify uniqueness or qualify for publication.
- [x] The generated Easy batch contains valid Clues and complete computed Solutions, the Easy rating, and distinct stable IDs. Re-emitting the same puzzle keeps its ID, duplicate records are rejected, and the browser can open and check a puzzle from the batch.

## Answer

The batch command generates Easy puzzles with 30–32 Clues, verifies complete solves using singles, and requires a CPLEX uniqueness proof. The two Easy reference puzzles established the initial range, and all 15 calibration seeds produced certified puzzles in that range. A denser candidate can be retained if further clue removal or certification fails.

The browser loads the static batch and checks against the selected puzzle’s computed Solution. The command reproduced the bundled three-puzzle batch and its stable IDs. Regression tests verified that a timeout on the empty board leaves uniqueness unknown and that a failed refresh preserves the existing JSON. All 18 Python tests and seven browser tests passed, along with TypeScript checking and the production build.
