# Publish generated puzzle batches

Run generation and validation on a schedule and publish reusable JSON batches grouped by difficulty. Puzzles are shared across visitors, so selecting one requires only reading the latest published batch. This lets the public app serve puzzles immediately and refresh the pool on its own schedule.

Certify uniqueness with binary integer optimisation before publishing a puzzle. Exclude the known solution and require the solver to prove the resulting model infeasible. Treat a timeout or other inconclusive solver result as unknown. Include the computed solution alongside the clues so Check Answer and Reveal can use it directly during play.
