# 10: Generate and play Hard puzzles

Type: implementation
Status: ready-for-agent
Blocked by: 09: Generate and play Medium puzzles

## What to build

A visitor can choose **Hard** and play from a verified Hard batch. The rater adds naked and hidden triples and X-Wing to the Medium techniques.

## Acceptance criteria

- [ ] The generation entry point accepts Hard as its Target Difficulty and uses a Clue Count Range calibrated for Hard. The resulting batch loads from **Hard** on the home page.
- [ ] Known fixtures exercise both kinds of triples and X-Wing. A puzzle in the Hard batch solves completely without guessing and neither lower tier can finish it.
- [ ] When a removal would move an acceptable Hard board outside its tier, the generator restores the Clue and tries other removals before falling back to the last acceptable board.
- [ ] Hard batch puzzles have stable IDs, computed Solutions, certified uniqueness, and clue counts in range.
