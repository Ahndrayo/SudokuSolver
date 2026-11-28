# Public Sudoku app redesign

Status: ready-for-agent

## Problem Statement

Players need a Sudoku game they can open from a public link and use comfortably on phones and desktops. The current Streamlit app runs locally, and its Pencil Mode can erase working notes when a player tries a digit elsewhere. Its hand-maintained catalogue has two puzzles per named difficulty. The generator produces minimal puzzles without a requested human difficulty, so choosing a difficulty still draws from that small catalogue.

Players entering their own Clues also need to know whether their board admits a Solution. The current app picks one completion for a solvable Custom Puzzle and checks against it, which can mark a different valid completion wrong.

## Solution

Ship a public web game with a difficulty selection home page and one resumable Game in Progress per browser. Players can choose Easy, Medium, Hard, or Expert and immediately play a puzzle drawn from a refreshed Puzzle Pool. Provide touch and keyboard play, reliable Pencil Marks, undo and redo, a timer, and answer feedback.

Keep binary integer optimisation central to generation. Generate for a Target Difficulty, certify uniqueness with CPLEX, and publish batches only after the human-technique rater and Clue Count Range agree with the target. Reuse the computed Solutions for immediate checking in the browser.

Provide a separate Custom Puzzle editor that reports Solution Status while the player edits. Players can play any solvable board, save a uniquely solvable board for replay, and ask for verified suggestions when their Clues yield zero or multiple Solutions.

## User Stories

1. As a visitor, I want to open Sudoku from a public link, so that I can play without installing software or creating an account.
2. As a first-time player, I want the home page to show Easy, Medium, Hard, and Expert, so that I can choose a challenge before a board opens.
3. As a player choosing a difficulty, I want a puzzle from that tier to open immediately, so that I can start playing while generation runs on its own schedule.
4. As a frequent player, I want the app to prefer puzzles I have never opened in that browser, so that I find fresh puzzles even when I abandon some before finishing.
5. As a player who has opened every available puzzle in a tier, I want the least recently opened puzzle to be offered, so that I can keep playing that tier.
6. As a player who pauses mid-game, I want a **Resume Game** button on the home page, so that I can return to my board quickly.
7. As a returning player, I want my Clues, Player Entries, Pencil Marks, and timer restored in the same browser, so that I can pick up where I stopped even after the Puzzle Pool refreshes.
8. As a player with progress, I want the app to confirm before another game replaces it, so that I can keep playing the current puzzle if I change my mind.
9. As a phone player, I want a touch keypad and selectable cells, so that I can enter digits comfortably on a small screen.
10. As a desktop player, I want keyboard navigation and input, so that I can play efficiently with a physical keyboard.
11. As a player, I want Clues to stay fixed, so that I can edit my own digits without changing the puzzle.
12. As a player, I want to erase a Player Entry, so that I can reconsider a placement.
13. As a player, I want to toggle small digits using **Pencil Mode**, so that I can record possibilities without committing a Player Entry.
14. As a player experimenting with a placement, I want my manual Pencil Marks in other cells to persist even when the placement creates a conflict, so that temporary choices leave my notes intact.
15. As a player, I want a full-size Player Entry to hide the Pencil Marks in its cell and erasing the entry to restore them, so that I can revisit my earlier reasoning.
16. As a player, I want undo and redo for Player Entries and Pencil Marks, so that I can recover from accidental or exploratory edits.
17. As a player, I want the selected row and column highlighted, so that I can scan the board for related digits.
18. As a player, I want visible conflict feedback, so that I can spot conflicting digits while keeping control of my notes and entries.
19. As a player, I want remaining digit counts, so that I can see which digits still need placing.
20. As a player, I want a timer that resumes with my game, so that I can track time across visits.
21. As a player of a generated puzzle, I want **Check Answer** to identify correct and incorrect Player Entries while leaving them in place, so that I can correct my own work.
22. As a player who wants the answer, I want **Reveal** to show the Solution, so that I can see a completed grid.
23. As a Custom Puzzle author, I want a dedicated editor for Clues, so that I can enter my own board while the home page stays focused on standard play.
24. As a Custom Puzzle author, I want duplicate Clues highlighted as I type, so that I can spot conflicts quickly.
25. As a Custom Puzzle author, I want to see **No solution**, **One solution**, or **Multiple solutions** for my current Clues, so that I can decide how to proceed even when there are no visible duplicates.
26. As a Custom Puzzle author, I want the editor to stay responsive while checking Solution Status and updating it after I edit, so that I can enter Clues at my own pace.
27. As a Custom Puzzle author, I want **Play Without Saving** to start a game from any solvable grid, so that I can experiment with a board that has multiple Solutions.
28. As a player of a Custom Puzzle with multiple Solutions, I want any valid completed grid to win, so that my Solution is accepted even if the app found another one first.
29. As a player of a partially completed Custom Puzzle with multiple Solutions, I want **Check Answer** to tell me whether my Player Entries still allow a valid completion, so that I can judge my progress without being graded against an arbitrary Solution.
30. As a player revealing a Custom Puzzle, I want **Reveal** to keep my entries when they allow a valid completion, so that I can see how my work fits into a Solution.
31. As a player with Custom Puzzle entries that have no valid completion, I want to confirm before **Reveal** replaces those entries, so that I can keep my work and try again.
32. As a Custom Puzzle author, I want **Save Puzzle** to check the exact grid I submit, so that **My Puzzles** contains only uniquely solvable boards.
33. As a Custom Puzzle author, I want a rejected save to keep my Clues editable and explain their Solution Status, so that I can fix the board without re-entering it.
34. As a returning player, I want to reopen a Saved Custom Puzzle from **My Puzzles** in the same browser, so that I can play it again.
35. As a Custom Puzzle author with an unsolvable board, I want **Suggest a Fix** to identify conflicting Clues and offer verified edits when it finds them, so that I know which parts of the grid to revisit.
36. As a Custom Puzzle author with an ambiguous board, I want **Suggest a Fix** to propose Clues and report the resulting Solution Status, so that I can work toward a board I can save.
37. As a Custom Puzzle author, I want to review suggestions before they affect the grid, so that I decide which Clues to change.
38. As a player choosing a challenge, I want the Difficulty Rating to reflect the techniques that solve the puzzle, so that the tiers have a consistent meaning.
39. As an Expert player, I want a complete solve path using named human techniques, so that I can finish the puzzle through deduction.
40. As a player, I want generated puzzles to contain a suitable number of Clues for their tier, so that an Easy puzzle still gives me a board worth solving.
41. As a player of a generated puzzle, I want exactly one Solution, so that the app can reliably check each Player Entry.
42. As the puzzle maintainer, I want generation to start with a Target Difficulty and Clue Count Range, so that each run can replenish the tier it is intended to serve.
43. As the puzzle maintainer, I want the generator to try a different removal when one would take an acceptable puzzle outside its tier, so that it can preserve the target while exploring useful clue removals.
44. As the puzzle maintainer, I want CPLEX to prove that an alternative Solution is impossible before publication, so that a timeout cannot certify an ambiguous board as unique.
45. As the puzzle maintainer, I want generated batches to contain stable puzzle IDs and computed Solutions, so that the app can remember opened puzzles and check entries directly.
46. As the app maintainer, I want validated batches published on a schedule, so that players get fresh puzzles without hand-editing a catalogue or running the optimiser during a game.
47. As the app maintainer, I want the last verified batches to remain playable when a refresh fails, so that a generation issue does not interrupt play.
48. As the app maintainer, I want to measure how many verified puzzles each tier produces on the scheduled runner, so that I can set sustainable batch sizes and a refresh cadence.

## Implementation Decisions

- Use a standalone React and TypeScript frontend. The browser owns gameplay state, the opened-puzzle history, and **My Puzzles**. A browser worker handles Custom Puzzle solution checks and repair analysis.
- Use the home page as the normal entry point, with the four difficulty choices, **Resume Game** when a Game in Progress exists, and a separate **Custom Puzzle** option. Maintain one Game in Progress in each browser. Confirm replacement when it has progress and retain the current game if the replacement cannot start.
- Store the active puzzle data with Player Entries, Pencil Marks, and the timer so that resuming works after batch refreshes. Record the stable ID of each generated puzzle when it opens. Within the selected tier, prefer an unseen ID and otherwise use the least recently opened puzzle.
- Keep Clues, Player Entries, and Pencil Marks distinct in play state. A Player Entry masks only the Pencil Marks in its cell. Erasing the entry restores their visibility. Conflict feedback leaves manual notes intact. Undo and redo restore edits to Player Entries and Pencil Marks.
- Generated puzzles carry their computed Solution in the public batch. **Check Answer** and **Reveal** use that Solution during play without a solver call. A check can report incorrect, correct, or blank cells without changing their contents.
- Update Custom Puzzle Solution Status after edits settle and use only results for the latest Clues. Highlight duplicate Clues immediately. Both **Play Without Saving** and **Save Puzzle** validate the grid as it stands when clicked. The first requires at least one Solution and creates a resumable game. The second requires exactly one Solution and adds a replayable Saved Custom Puzzle to **My Puzzles**.
- A complete Custom Puzzle wins when it obeys the Sudoku rules and preserves its Clues. On an ambiguous board, **Check Answer** tests whether current Player Entries admit a completion. **Reveal** uses a completion compatible with those entries when possible and requests confirmation before replacing incompatible entries.
- Offer **Suggest a Fix** on demand. For an unsolvable grid, identify conflicting Clues and test proposed removals or corrections. For an ambiguous grid, use differences between valid completions to propose one or more Clues. Report the verified Solution Status of the proposed grid and leave the edits for the player to apply.
- Build on the existing Python and CPLEX solver. Choose the Target Difficulty and its Clue Count Range before searching. Start from a valid complete grid and consider clue removals that preserve uniqueness. If a removal would move an acceptable board out of its tier, restore the Clue and consider another removal. Retain the last acceptable board as a fallback.
- Certify uniqueness by excluding the known Solution and requiring CPLEX to prove the alternative model infeasible. A second Solution establishes ambiguity. A timeout or otherwise inconclusive result leaves uniqueness unknown and cannot qualify a board for publication.
- Assign the Difficulty Rating as the lowest tier whose supported techniques solve the board completely without guessing. Each tier includes the techniques of the earlier tiers. A generated puzzle is eligible for the Puzzle Pool when the rating matches its Target Difficulty, its clue count is within the calibrated range for that tier, and its Solution is certified unique.

  | Tier | Techniques introduced |
  | --- | --- |
  | Easy | Naked and hidden singles |
  | Medium | Pointing, claiming, and naked and hidden pairs |
  | Hard | Naked and hidden triples, and X-Wing |
  | Expert | Swordfish, XY-Wing, and selected chains |

- Seed and replenish verified JSON batches by difficulty. Each puzzle includes a stable ID, Clues, Difficulty Rating, and computed Solution. Retain IDs across refreshes for the same puzzle and reject duplicate puzzle records. Publish verified batches and keep the most recent good publication available if generation fails.
- Serve the frontend and puzzle batches through GitHub Pages. Run the Python generator and rater with CPLEX in GitHub Actions and publish the resulting Pages artifact. Use sample puzzles to calibrate Clue Count Ranges and measure throughput on the scheduled runner before setting batch sizes and the refresh cadence.

## Testing Decisions

- Verify behavior through the browser UI and the generation and publication entry point. Assert what a player sees or what the workflow publishes. Use repeatable puzzle fixtures where expected behavior needs to be known in advance.
- At the browser seam, cover anonymous entry from the deployed URL, all four difficulty choices, touch and keyboard input, fixed Clues, erase, highlighting, conflict feedback, digit counts, elapsed time, and Check Answer and Reveal on a generated puzzle.
- At the same seam, cover the board state and browser persistence through player actions. Verify note preservation during conflicts, hiding and restoration of Pencil Marks, undo and redo, one-game replacement confirmation, resume after a reload and pool refresh, unseen selection, and the least-recently-opened fallback.
- Exercise the Custom Puzzle editor and browser worker through the UI. Use duplicate Clues, a duplicate-free insoluble board, a unique board, and a board with multiple Solutions. Verify that only the latest edits affect displayed Solution Status, that Save Puzzle rejects zero and multiple Solutions, and that a saved unique board is available for replay.
- In Custom Puzzle play, verify **Play Without Saving** starts solvable boards, an alternative valid completion wins, a partial check reports completion feasibility, and **Reveal** preserves compatible Player Entries. Verify both outcomes of the confirmation before replacing incompatible entries. Independently validate the Solution Status of grids produced by offered fixes and verify the player controls application.
- At the generation and publication seam, check complete and valid Solutions, stable distinct IDs, target matching, Clue Count Ranges, certified uniqueness, and reproducible ratings for known fixtures. Include a board with a lower-tier solve path even though harder deductions are available, and a board the supported techniques cannot finish. Only verified boards matching the requested tier should reach its batch.
- Exercise an inconclusive CPLEX run on an ambiguous board and verify it yields unknown uniqueness and is ineligible for publication. Exercise a failed refresh and confirm the public app can still load the previous verified batches. Run a scheduled-runner smoke check across all four tiers and measure Expert yield during calibration.
- Follow the existing solver and generator tests for checking Sudoku rules, preservation of Clues, and distinguishing an alternative Solution from a unique one. Follow the catalogue tests for stable IDs and tier grouping, and the candidate tests for remaining digit counts and conflict examples. The existing minimality assertion applies to the legacy minimal generator. The new generator is judged by its Target Difficulty contract.

## Out of Scope

- Native mobile apps, accounts, cross-device syncing, and shared player histories.
- Puzzle generation triggered by selecting a difficulty during normal play.
- Mandatory clue minimality for difficulty-targeted puzzles and ratings that require guessing.
- Competitive answer secrecy, rankings, and online sharing of Saved Custom Puzzles.

## Further Notes

- A local smoke check reproduced the current uniqueness bug. With an empty grid and a forced CPLEX timeout, the generator reported the grid as unique while CPLEX reported an unknown result. Keep this case in release verification.
- Enable GitHub Pages in the public repository and verify the deployed game and puzzle batch URLs from a signed-out browser before calling the app public.
- The exact Clue Count Ranges, the initial advanced chain coverage, batch sizes, and refresh cadence are calibration decisions to validate on reference puzzles and the scheduled runner.

Architecture decisions are recorded in [ADR 0001](../../docs/adr/0001-generate-for-a-target-difficulty.md), [ADR 0002](../../docs/adr/0002-publish-generated-puzzle-batches.md), [ADR 0003](../../docs/adr/0003-require-a-unique-solution-for-custom-saves.md), and [ADR 0004](../../docs/adr/0004-run-play-in-the-browser.md).
