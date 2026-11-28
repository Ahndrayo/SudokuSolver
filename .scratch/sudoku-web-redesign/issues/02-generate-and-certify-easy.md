# 02: Generate and certify an Easy batch

Type: implementation
Status: ready-for-agent
Blocked by: 01: Play Easy in the new browser app

## What to build

A maintainer can request an **Easy** batch and load it in the browser app. Generation starts from a valid complete grid and uses the Target Difficulty and an initially calibrated Easy Clue Count Range to guide clue removal.

## Acceptance criteria

- [ ] Each accepted board lies within the calibrated Easy Clue Count Range and can be solved completely with naked and hidden singles without guessing.
- [ ] Starting from an acceptable board, the generator restores a Clue when its removal would move the puzzle out of Easy and tries other removals. It can retain the last acceptable board when further attempts fail.
- [ ] CPLEX checks for an alternative Solution after excluding the known Solution. Proven infeasibility certifies uniqueness, a second Solution establishes ambiguity, and an inconclusive outcome leaves uniqueness unknown.
- [ ] A regression check forces the known timeout case on the empty board and verifies that its unknown result cannot certify uniqueness or qualify for publication.
- [ ] The generated Easy batch contains valid Clues and complete computed Solutions, the Easy rating, and distinct stable IDs. Re-emitting the same puzzle keeps its ID, duplicate records are rejected, and the browser can open and check a puzzle from the batch.
