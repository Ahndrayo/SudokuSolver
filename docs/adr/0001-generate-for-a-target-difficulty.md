# Generate for a target difficulty

The existing generator removes clues until it reaches a minimal puzzle, leaving the resulting difficulty undetermined. Generate against a target difficulty and accept a puzzle when it has exactly one solution, its human-technique rating matches the target, and its clue count falls in the range calibrated for that tier. When a removal would push an otherwise acceptable puzzle outside the tier, restore the clue and explore other removals before settling on the last acceptable board.

A published puzzle in any tier, including Expert, must have a complete solve path using the supported human techniques. Assign the lowest tier whose techniques solve the board completely. A puzzle the rater cannot finish is ineligible for publication.
