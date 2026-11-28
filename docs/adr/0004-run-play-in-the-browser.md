# Run play in the browser

Use a standalone React and TypeScript frontend for gameplay, with the browser owning board state and saved progress. Analyse custom boards in a web worker so solution checks and repair suggestions can run while the interface remains responsive. Keep Python and CPLEX in the scheduled puzzle generation job, which can operate independently of visitors' games.

Serve the frontend and verified JSON batches on GitHub Pages. Use GitHub Actions to run generation and publish the files, so play can continue from the latest verified deployment between scheduled runs.
