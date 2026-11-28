# 12: Refresh verified batches safely on a schedule

Type: implementation
Status: ready-for-agent
Blocked by: 02: Generate and certify an Easy batch

## What to build

A maintainer can run the same GitHub Actions refresh workflow manually and on a schedule. The workflow generates and verifies an Easy batch and prepares a publishable frontend and Puzzle Pool. Players retain access to the last verified batch if a later run fails.

## Acceptance criteria

- [ ] Exercise an Actions run with Python and CPLEX on the intended runner. Its output contains a verified Easy batch and a static app that can open Easy from that batch.
- [ ] Before promotion, validate the batch for eligible puzzles, valid Solutions, certified uniqueness, correct tier and clue counts, and stable, distinct IDs. The resulting stable IDs remain usable for history across refreshes.
- [ ] Simulate a failed generation or validation run after a good run. Verify promotion is skipped and the app can still load and play the last verified Easy batch.
- [ ] Manual and scheduled triggers run the same validation and publication steps. Run results expose the elapsed time and verified yield needed to tune the release schedule.
