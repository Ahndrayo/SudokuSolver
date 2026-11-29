# Sudoku web redesign decision map

## First round

| Question | Decision | Follow-up |
| --- | --- | --- |
| Q1 | Launch a public web app for phones and desktops. Anyone can play without an account. | Q8, hosting and frontend architecture |
| Q2 | Standard play is the primary flow. Keep Custom Puzzle as a separate entry point. | Q8 and Q9 |
| Q3 | Manual pencil mark behavior is open. | Clarify with an example in round 2, then decide undo and erase behavior. |
| Q4 | Rate difficulty by human solving techniques. See [ADR 0001](../../docs/adr/0001-generate-for-a-target-difficulty.md). | Q10, then define and calibrate the techniques. |
| Q5 | Serving previously generated puzzles for the requested difficulty is acceptable. | Decide how to store and refresh the pool in round 2. |
| Q6 | The required role of binary integer optimisation is open. | Clarify its generation, verification, and play responsibilities in round 2. |
| Q7 | Require a unique solution and retain clues when further removal would miss the target difficulty. See [ADR 0001](../../docs/adr/0001-generate-for-a-target-difficulty.md). | Decide how to set clue-count ranges in round 2. |

## Second round

| Question | Decision | Follow-up |
| --- | --- | --- |
| Q3 | Preserve manual marks when a digit is entered in another cell. | Q11 |
| Q5 | Publish scheduled batches as reusable static JSON by difficulty. See [ADR 0002](../../docs/adr/0002-publish-generated-puzzle-batches.md). | Clarify how repeat avoidance works. Set batch size and refresh cadence after measuring generation throughput. |
| Q6 | The role of the optimiser and how the app reuses a known solution are open. | Confirm the boundary after clarifying existing behavior. |
| Q7 | Calibrate a clue-count range per difficulty. Try other removals when one would take an acceptable puzzle outside its tier. | See [ADR 0001](../../docs/adr/0001-generate-for-a-target-difficulty.md). |
| Q8 | Give first-time visitors a home page with difficulty choices. Restore unfinished play in the same browser. | Decide how returning players resume. |
| Q9 | The user values playing custom puzzles with multiple solutions and seeing when the clues are unsolvable. | Decide how to check and complete those puzzles. |
| Q10 | Launch with Easy, Medium, Hard, and Expert. | Q12 |

## Third round

| Question | Decision | Follow-up |
| --- | --- | --- |
| Q5 | Remember opened puzzle IDs per difficulty in the browser. Prefer unseen puzzles and fall back to the least recently opened puzzle when the tier has been exhausted. | Size the history and pool with their refresh policy. |
| Q6 | Verify generated puzzles with the optimiser and publish the computed solutions for direct play-time checks. See [ADR 0002](../../docs/adr/0002-publish-generated-puzzle-batches.md). | Q15 |
| Q8 | Keep the home page as the entry point and show Resume Game when the browser has an unfinished game. | Q14 |
| Q9 | Allow play with any solvable custom board and periodically report its solution status during setup. The Save Puzzle button checks the current grid and rejects zero or multiple solutions. See [ADR 0003](../../docs/adr/0003-require-a-unique-solution-for-custom-saves.md). | Q13, Q15, and Q17 |
| Q11 | Hide marks under a full-size entry and restore them when erasing that entry. Include undo and redo for board edits. | Check the scope of the launch board controls. |
| Q12 | Require all four tiers to be solvable without guessing using supported human techniques. | Q16 |

## Fourth round

| Question | Decision | Follow-up |
| --- | --- | --- |
| Q13 | Save unique custom puzzles to the local My Puzzles list and offer verified edits through Suggest a Fix. | Explain how someone starts a game from a solvable custom grid without saving it to the list. |
| Q14 | Keep one resumable game and confirm before replacing one with progress. | Define launch board controls in Q18. |
| Q15 | Use a standalone React and TypeScript frontend, a browser worker for custom analysis, and a scheduled Python and CPLEX job. See [ADR 0004](../../docs/adr/0004-run-play-in-the-browser.md). | Q19 |
| Q16 | Start with singles for Easy, locked candidates and pairs for Medium, triples and X-Wing for Hard, and Swordfish, XY-Wing, and selected chains for Expert. Each tier includes the earlier techniques. | Calibrate with sample puzzles and settle how to assign the rating in Q20. |
| Q17 | Reveal a valid completion compatible with the current entries when possible. Ask before replacing entries when they have no valid completion. | Include ambiguous boards in gameplay acceptance checks. |

## Fifth round

| Question | Decision | Follow-up |
| --- | --- | --- |
| Q13 | Use Play Without Saving to start a resumable game from any solvable custom grid. | Captured in [ADR 0003](../../docs/adr/0003-require-a-unique-solution-for-custom-saves.md). |
| Q18 | Ship touch and keyboard controls, erase, Pencil Mode, undo and redo, row and column highlights, conflict feedback, remaining digit counts, a timer, Check Answer, and Reveal. | Captured in the [release spec](spec.md). |
| Q19 | Use GitHub Pages for the public frontend and GitHub Actions for generation and publication. | Captured in the [architecture decision](../../docs/adr/0004-run-play-in-the-browser.md). |
| Q20 | Assign the lowest technique tier that can solve the whole puzzle. Calibrate clue-count ranges separately. | Captured in [ADR 0001](../../docs/adr/0001-generate-for-a-target-difficulty.md). Benchmark and calibrate during implementation. |

## Implementation tickets

| Ticket | Blocked by |
| --- | --- |
| [01: Play Easy in the new browser app](issues/01-play-easy-in-browser.md) ([resolved](issues/01-play-easy-in-browser.md#answer)) | None |
| [02: Generate and certify an Easy batch](issues/02-generate-and-certify-easy.md) | [01](issues/01-play-easy-in-browser.md) |
| [03: Keep Pencil Marks and board edits reliable](issues/03-pencil-marks-and-board-edits.md) ([resolved](issues/03-pencil-marks-and-board-edits.md#answer)) | [01](issues/01-play-easy-in-browser.md) |
| [04: Resume games and avoid repeats](issues/04-resume-games-and-avoid-repeats.md) | [03](issues/03-pencil-marks-and-board-edits.md) |
| [05: Play a Custom Puzzle without saving](issues/05-play-custom-without-saving.md) | [01](issues/01-play-easy-in-browser.md) |
| [06: Check and reveal Custom Puzzles with multiple solutions](issues/06-check-and-reveal-ambiguous-custom-puzzles.md) | [05](issues/05-play-custom-without-saving.md) |
| [07: Save unique Custom Puzzles for replay](issues/07-save-unique-custom-puzzles.md) | [05](issues/05-play-custom-without-saving.md) |
| [08: Suggest verified fixes for Custom Puzzles](issues/08-suggest-verified-custom-puzzle-fixes.md) | [05](issues/05-play-custom-without-saving.md) |
| [09: Generate and play Medium puzzles](issues/09-generate-and-play-medium.md) | [02](issues/02-generate-and-certify-easy.md) |
| [10: Generate and play Hard puzzles](issues/10-generate-and-play-hard.md) | [09](issues/09-generate-and-play-medium.md) |
| [11: Generate and play Expert puzzles](issues/11-generate-and-play-expert.md) | [10](issues/10-generate-and-play-hard.md) |
| [12: Refresh verified batches safely on a schedule](issues/12-refresh-verified-batches-safely.md) | [02](issues/02-generate-and-certify-easy.md) |
| [13: Launch the full game on GitHub Pages](issues/13-launch-on-github-pages.md) | [04](issues/04-resume-games-and-avoid-repeats.md), [06](issues/06-check-and-reveal-ambiguous-custom-puzzles.md), [07](issues/07-save-unique-custom-puzzles.md), [08](issues/08-suggest-verified-custom-puzzle-fixes.md), [11](issues/11-generate-and-play-expert.md), [12](issues/12-refresh-verified-batches-safely.md) |
