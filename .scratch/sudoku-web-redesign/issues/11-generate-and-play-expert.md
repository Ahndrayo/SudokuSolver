# 11: Generate and play Expert puzzles

Type: implementation
Status: ready-for-agent
Blocked by: 10: Generate and play Hard puzzles

## What to build

A visitor can choose **Expert** and play from a verified Expert batch. The rater adds Swordfish, XY-Wing, and a defined set of chain techniques chosen during calibration.

## Acceptance criteria

- [ ] The generation entry point accepts Expert as its Target Difficulty and uses a Clue Count Range calibrated for Expert. The resulting batch loads from **Expert** on the home page.
- [ ] Reference puzzles exercise Swordfish, XY-Wing, and the selected named chain techniques. Each accepted Expert board has a complete solve path using named deductions and all lower tiers stall.
- [ ] A puzzle the supported techniques cannot finish is excluded. Published Expert records include stable IDs and computed Solutions and have certified uniqueness and clue counts in range.
- [ ] Record the number of verified Expert puzzles produced for a measured time budget and the number of exhausted attempts on the intended GitHub Actions runner class.
