# 09: Generate and play Medium puzzles

Type: implementation
Status: ready-for-agent
Blocked by: 02: Generate and certify an Easy batch

## What to build

A visitor can choose **Medium** and play from a verified Medium batch. The rater extends the Easy techniques with pointing, claiming, and naked and hidden pairs.

## Acceptance criteria

- [ ] The generation entry point accepts Medium as its Target Difficulty and uses a Clue Count Range calibrated for Medium. The resulting batch loads from **Medium** on the home page.
- [ ] A puzzle qualifies for Medium when it solves completely with supported Medium techniques and the Easy techniques alone cannot finish it. A known fixture with an Easy solve path rates Easy even when harder deductions are available.
- [ ] Known fixtures exercise pointing, claiming, and both kinds of pairs. A puzzle that neither supported tier can finish is ineligible for both batches.
- [ ] Medium batch puzzles have stable IDs, computed Solutions, certified uniqueness, and clue counts in range. Check and reveal use their published Solutions.
