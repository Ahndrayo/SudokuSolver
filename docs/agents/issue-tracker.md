# Local Markdown issue tracker

- Save each feature spec at `.scratch/<feature-slug>/spec.md`.
- Save each ticket in its own file at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`. Start numbering at `01`.
- Record triage state in a `Status:` line near the top of the ticket. Use the values in `triage-labels.md`.
- Append discussion under `## Comments`.
- To publish a spec or ticket, create its file. To fetch one, read it by path or find it by number within its feature directory.

## Wayfinding

- Keep the decision map at `.scratch/<effort>/map.md` and its tickets in the matching `issues/` directory.
- Record each ticket's `Type:` and any blockers in a `Blocked by:` line. A ticket is unblocked when every listed blocker is resolved.
- Pick the first open, unblocked, unclaimed ticket in map order. Save `Status: claimed` before starting.
- Record the decision under `## Answer`, set `Status: resolved`, and link the answer from the map.
