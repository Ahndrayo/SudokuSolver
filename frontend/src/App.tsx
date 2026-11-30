import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import easyPuzzles from './puzzles/easy.json';
import mediumPuzzles from './puzzles/medium.json';
import hardPuzzles from './puzzles/hard.json';
import expertPuzzles from './puzzles/expert.json';
import { CustomEditor } from './CustomEditor';
import type { SolverWorkerRequest, SolverWorkerResponse } from './customSolver.worker';
import { isValidCompletedBoard } from './solver';
import {
  formatElapsedTime,
  loadCustomPuzzles,
  loadGameInProgress,
  loadPuzzleHistory,
  recordOpenedPuzzle,
  saveCustomPuzzle,
  saveGameInProgress,
  savePuzzleHistory,
  selectPuzzleFromPool,
  type GameInProgress,
  type Puzzle,
} from './storage';

const [previewPuzzle] = easyPuzzles;
const previewClueRows = previewPuzzle.clues.map((row) => Array.from(row, Number));
const size = previewClueRows.length;
const digits = Array.from({ length: size }, (_, index) => index + 1);
const arrowDirections = new Map([
  ['ArrowUp', [-1, 0]],
  ['ArrowDown', [1, 0]],
  ['ArrowLeft', [0, -1]],
  ['ArrowRight', [0, 1]],
]);

type BoardState = { entries: number[]; marks: number[][] };

function isSameRowOrColumn(first: number, second: number) {
  return Math.floor(first / size) === Math.floor(second / size)
    || first % size === second % size;
}

function isInSameBox(first: number, second: number) {
  return Math.floor(Math.floor(first / size) / 3) === Math.floor(Math.floor(second / size) / 3)
    && Math.floor((first % size) / 3) === Math.floor((second % size) / 3);
}

function hasConflict(index: number, value: number, values: number[]) {
  return value > 0 && values.some((other, otherIndex) => otherIndex !== index
    && other === value && (isSameRowOrColumn(index, otherIndex) || isInSameBox(index, otherIndex)));
}

function hasGameProgress(game: GameInProgress | null): boolean {
  if (!game) return false;
  return game.elapsedSeconds > 0
    || game.entries.some((entry) => entry > 0)
    || game.marks.some((cellMarks) => cellMarks.length > 0);
}

export function App() {
  const [activeGame, setActiveGame] = useState<GameInProgress | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [savedGame, setSavedGame] = useState<GameInProgress | null>(() => loadGameInProgress());
  const [customPuzzles, setCustomPuzzles] = useState<Puzzle[]>(() => loadCustomPuzzles());
  const [pendingDifficulty, setPendingDifficulty] = useState<string | null>(null);

  function requestNewGame(difficulty: string) {
    if (hasGameProgress(savedGame)) {
      setPendingDifficulty(difficulty);
      return;
    }
    startNewGame(difficulty);
  }

  function startNewGame(difficulty: string) {
    setPendingDifficulty(null);
    const history = loadPuzzleHistory();
    const poolByDifficulty: Record<string, Puzzle[]> = {
      Easy: easyPuzzles as Puzzle[],
      Medium: mediumPuzzles as Puzzle[],
      Hard: hardPuzzles as Puzzle[],
      Expert: expertPuzzles as Puzzle[],
    };
    const pool = poolByDifficulty[difficulty] ?? (easyPuzzles as Puzzle[]);
    const puzzle = selectPuzzleFromPool(pool, difficulty, history);
    if (!puzzle) return;

    const nextHistory = recordOpenedPuzzle(difficulty, puzzle.id, history);
    savePuzzleHistory(nextHistory);

    const clues = puzzle.clues.flatMap((row) => Array.from(row, Number));
    const freshGame: GameInProgress = {
      puzzle,
      entries: clues.map(() => 0),
      marks: clues.map(() => []),
      elapsedSeconds: 0,
    };
    saveGameInProgress(freshGame);
    setSavedGame(freshGame);
    setActiveGame(freshGame);
  }

  function resumeSavedGame() {
    const latest = loadGameInProgress();
    if (!latest) return;
    setSavedGame(latest);
    setActiveGame(latest);
  }

  function startCustomGame(clues: number[], solution: number[]) {
    const toRows = (arr: number[]) =>
      Array.from({ length: size }, (_, r) => arr.slice(r * size, (r + 1) * size).join(''));
    const puzzle: Puzzle = {
      id: `custom-${Date.now()}`,
      difficulty: 'Custom',
      clues: toRows(clues),
      solution: toRows(solution),
    };
    const freshGame: GameInProgress = {
      puzzle,
      entries: clues.map(() => 0),
      marks: clues.map(() => []),
      elapsedSeconds: 0,
    };
    setCustomMode(false);
    setActiveGame(freshGame);
  }

  function saveCustomGame(clues: number[], solution: number[]) {
    const toRows = (arr: number[]) =>
      Array.from({ length: size }, (_, r) => arr.slice(r * size, (r + 1) * size).join(''));
    const puzzle: Puzzle = {
      id: `custom-${Date.now()}`,
      difficulty: 'Custom',
      clues: toRows(clues),
      solution: toRows(solution),
    };
    setCustomPuzzles(saveCustomPuzzle(puzzle));
    setCustomMode(false);
  }

  function startSavedCustomPuzzle(puzzle: Puzzle) {
    const clues = puzzle.clues.flatMap((row) => Array.from(row, Number));
    const freshGame: GameInProgress = {
      puzzle,
      entries: clues.map(() => 0),
      marks: clues.map(() => []),
      elapsedSeconds: 0,
    };
    setActiveGame(freshGame);
  }

  function goHome() {
    setSavedGame(loadGameInProgress());
    setActiveGame(null);
    setCustomMode(false);
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <span className="wordmark"><span className="brand-mark" aria-hidden="true" />Sudoku</span>
          {(activeGame || customMode) && (
            <button className="home-link" type="button" onClick={goHome}>
              <span aria-hidden="true">←</span> Home
            </button>
          )}
        </div>
      </header>

      {activeGame ? (
        <Game key={activeGame.puzzle.id + ':' + activeGame.elapsedSeconds} initialGame={activeGame} />
      ) : customMode ? (
        <CustomEditor onPlay={startCustomGame} onSave={saveCustomGame} />
      ) : (
        <main className="home">
          <div>
            <h1>Choose a difficulty</h1>
            <p className="intro">Fill every row, column, and box with the digits 1–9.</p>
            {savedGame && (
              <button className="difficulty-card" type="button" onClick={resumeSavedGame}>
                Resume Game <span aria-hidden="true">→</span>
              </button>
            )}
            <button className="difficulty-card" type="button" onClick={() => requestNewGame('Easy')}>
              Easy <span aria-hidden="true">→</span>
            </button>
            <button className="difficulty-card" type="button" onClick={() => requestNewGame('Medium')}>
              Medium <span aria-hidden="true">→</span>
            </button>
            <button className="difficulty-card" type="button" onClick={() => requestNewGame('Hard')}>
              Hard <span aria-hidden="true">→</span>
            </button>
            <button className="difficulty-card" type="button" onClick={() => requestNewGame('Expert')}>
              Expert <span aria-hidden="true">→</span>
            </button>
            <button className="difficulty-card" type="button" onClick={() => setCustomMode(true)}>
              Custom Puzzle <span aria-hidden="true">→</span>
            </button>
            {customPuzzles.length > 0 && (
              <section aria-label="My Puzzles">
                <h2>My Puzzles</h2>
                {customPuzzles.map((puzzle, index) => (
                  <button
                    key={puzzle.id}
                    className="difficulty-card"
                    type="button"
                    onClick={() => startSavedCustomPuzzle(puzzle)}
                  >
                    {`Custom Puzzle ${index + 1}`} <span aria-hidden="true">→</span>
                  </button>
                ))}
              </section>
            )}
          </div>
          {pendingDifficulty && (
            <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
              <div className="confirm-dialog">
                <h2 id="confirm-title">Replace game in progress?</h2>
                <p>Starting a new {pendingDifficulty} game will replace your current saved game.</p>
                <div className="confirm-actions">
                  <button type="button" onClick={() => setPendingDifficulty(null)}>Cancel</button>
                  <button type="button" onClick={() => startNewGame(pendingDifficulty)}>Start New Game</button>
                </div>
              </div>
            </div>
          )}
          <div className="preview" aria-hidden="true">
            {previewClueRows.map((row, rowIndex) => (
              <div className="board-row" key={rowIndex}>
                {row.map((clue, column) => (
                  <span className="square" key={column}>{clue || ''}</span>
                ))}
              </div>
            ))}
          </div>
        </main>
      )}
    </>
  );
}

function Game({ initialGame }: { initialGame: GameInProgress }) {
  const { puzzle } = initialGame;
  const clueRows = puzzle.clues.map((row) => Array.from(row, Number));
  const clues = clueRows.flat();
  const solution = puzzle.solution.flatMap((row) => Array.from(row, Number));
  const firstEmptyCell = clues.indexOf(0);
  const blankCount = clues.filter((clue) => clue === 0).length;

  const [boardState, setBoardState] = useState<BoardState>(() => ({
    entries: initialGame.entries,
    marks: initialGame.marks,
  }));
  const [elapsedSeconds, setElapsedSeconds] = useState(initialGame.elapsedSeconds);
  const [past, setPast] = useState<BoardState[]>([]);
  const [future, setFuture] = useState<BoardState[]>([]);
  const [selected, setSelected] = useState(firstEmptyCell);
  const [checked, setChecked] = useState(false);
  const [customCheckFeedback, setCustomCheckFeedback] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [revealedSolution, setRevealedSolution] = useState<number[] | null>(null);
  const [pencilMode, setPencilMode] = useState(false);
  const cellButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const solverWorkerRef = useRef<Worker | null>(null);
  const solverRequestIdRef = useRef(0);
  const pendingActionRef = useRef<'check' | 'reveal' | null>(null);
  const { entries, marks } = boardState;
  const activeSolution = revealedSolution ?? solution;
  const currentValues = clues.map((clue, index) => clue || entries[index]);
  const displayedValues = revealed ? activeSolution : currentValues;
  const results = entries.map((entry, index) => entry ? (entry === solution[index] ? 'correct' : 'incorrect') : undefined);
  const correct = results.filter((result) => result === 'correct').length;
  const incorrect = results.filter((result) => result === 'incorrect').length;
  const isCustom = puzzle.difficulty === 'Custom';
  const solved = isCustom
    ? isValidCompletedBoard(currentValues, clues)
    : correct === blankCount;
  const finished = revealed || solved;
  const checkMessage = `${correct} correct, ${incorrect} incorrect, ${blankCount - correct - incorrect} empty.`;
  const feedback = revealed ? 'Solution revealed.' : solved ? 'Puzzle solved.' : isCustom ? customCheckFeedback : checked ? checkMessage : '';

  useEffect(() => {
    cellButtons.current[firstEmptyCell]?.focus({ preventScroll: true });
  }, [firstEmptyCell]);

  useEffect(() => {
    if (!isCustom) return;
    const worker = new Worker(new URL('./customSolver.worker.ts', import.meta.url), { type: 'module' });
    solverWorkerRef.current = worker;
    worker.onmessage = (event: MessageEvent<SolverWorkerResponse>) => {
      const { requestId, status, solution: workerSolution } = event.data;
      if (requestId !== solverRequestIdRef.current) return;
      const action = pendingActionRef.current;
      pendingActionRef.current = null;
      if (action === 'reveal') {
        if (status !== 'none' && workerSolution) {
          setRevealedSolution(workerSolution);
          setRevealed(true);
        } else if (window.confirm('Your current entries cannot be completed. Replace them with a valid solution to the original clues?')) {
          setRevealedSolution(solution);
          setRevealed(true);
        }
        return;
      }
      if (status === 'none') {
        setCustomCheckFeedback('No valid completion from current entries.');
      } else {
        setCustomCheckFeedback('Valid so far — current entries admit a valid completion.');
      }
    };
    return () => {
      worker.terminate();
      solverWorkerRef.current = null;
    };
  }, [isCustom]);

  useEffect(() => {
    solverRequestIdRef.current += 1;
    pendingActionRef.current = null;
    setCustomCheckFeedback('');
  }, [boardState.entries]);

  useEffect(() => {
    saveGameInProgress({
      puzzle,
      entries: boardState.entries,
      marks: boardState.marks,
      elapsedSeconds,
    });
  }, [puzzle, boardState, elapsedSeconds]);

  useEffect(() => {
    if (finished) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finished]);

  function enterDigit(digit: number) {
    if (finished || clues[selected]) return;
    if (pencilMode && digit) {
      if (entries[selected]) return;
      const nextMarks = marks[selected].includes(digit)
        ? marks[selected].filter((mark) => mark !== digit)
        : [...marks[selected], digit].sort();
      saveBoard({ ...boardState, marks: marks.map((cell, index) => index === selected ? nextMarks : cell) });
      return;
    }
    if (entries[selected] === digit) return;
    saveBoard({ ...boardState, entries: entries.map((entry, index) => index === selected ? digit : entry) });
    setChecked(false);
  }

  function saveBoard(next: BoardState) {
    setPast((history) => [...history, boardState]);
    setFuture([]);
    setBoardState(next);
  }

  function undo() {
    const previous = past.at(-1);
    if (!previous) return;
    setFuture((history) => [boardState, ...history]);
    setBoardState(previous);
    setPast((history) => history.slice(0, -1));
    setChecked(false);
  }

  function redo() {
    const next = future[0];
    if (!next) return;
    setPast((history) => [...history, boardState]);
    setBoardState(next);
    setFuture((history) => history.slice(1));
    setChecked(false);
  }

  function handleGameKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const { key } = event;
    const direction = arrowDirections.get(key);
    if (direction) {
      event.preventDefault();
      const [rowOffset, columnOffset] = direction;
      const nextRow = Math.floor(selected / size) + rowOffset;
      const nextColumn = selected % size + columnOffset;
      if (nextRow >= 0 && nextRow < size && nextColumn >= 0 && nextColumn < size) {
        cellButtons.current[nextRow * size + nextColumn]?.focus();
      }
    } else if (/^[1-9]$/.test(key)) {
      event.preventDefault();
      enterDigit(Number(key));
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      enterDigit(0);
    }
  }

  return (
    <main className="game">
      <div className="game-header">
        <h1>{puzzle.difficulty} Sudoku</h1>
        <p className="timer" aria-label="Elapsed time">{formatElapsedTime(elapsedSeconds)}</p>
      </div>
      <div className="game-layout" onKeyDown={handleGameKey}>
        <div className="board" role="grid" aria-label="Sudoku board">
          {clueRows.map((row, rowIndex) => (
            <div className="board-row" role="row" key={rowIndex}>
              {row.map((clue, column) => {
                const index = rowIndex * size + column;
                const entry = entries[index];
                const value = clue || (revealed ? activeSolution[index] : entry);
                const cellMarks = marks[index];
                const label = clue ? `clue ${clue}` : revealed ? `solution digit ${value}` : entry ? `entry ${entry}` : cellMarks.length ? `pencil marks ${cellMarks.join(', ')}` : 'empty';
                const contents = label;
                const result = !finished && checked ? results[index] : undefined;
                const conflict = !revealed && hasConflict(index, value, displayedValues);
                const selectedValue = displayedValues[selected];
                const sameDigit = selected !== index && selectedValue === value && Boolean(value);

                return (
                  <div className={`square${isSameRowOrColumn(selected, index) ? ' related' : ''}${conflict ? ' conflict' : ''}${sameDigit ? ' same-digit' : ''}`} role="gridcell" aria-selected={index === selected} aria-readonly={finished || Boolean(clue)} key={column}>
                    <button
                      className={clue ? 'clue' : 'entry'}
                      type="button"
                      tabIndex={index === selected ? 0 : -1}
                      data-check={result}
                      aria-invalid={conflict || undefined}
                      ref={(button) => { cellButtons.current[index] = button; }}
                      aria-label={`Row ${rowIndex + 1}, column ${column + 1}, ${contents}${result ? `, ${result}` : ''}`}
                      onClick={() => setSelected(index)}
                      onFocus={() => setSelected(index)}
                    >
                      {value || ''}
                      {!value && !revealed && cellMarks.length > 0 && <span className="pencil-marks" aria-hidden="true">{cellMarks.join(' ')}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <section className="controls" aria-labelledby="controls-title">
          <h2 id="controls-title">{finished ? 'Game complete' : 'Place a digit'}</h2>
          {!finished && <p>Select a cell, then use the keypad or your keyboard.</p>}
          <div className="keypad" role="group" aria-label="Number keypad">
            {digits.map((digit) => (
              <button key={digit} type="button" disabled={finished} onClick={() => enterDigit(digit)}>{digit}</button>
            ))}
          </div>
          <div className="board-tools">
            <button type="button" aria-pressed={pencilMode} disabled={finished} onClick={() => setPencilMode((mode) => !mode)}>Pencil Mode</button>
            <button type="button" disabled={!past.length || finished} onClick={undo}>Undo</button>
            <button type="button" disabled={!future.length || finished} onClick={redo}>Redo</button>
          </div>
          <div className="game-actions">
            <button type="button" disabled={finished} onClick={() => enterDigit(0)}>Erase</button>
            <button
              className="check-button"
              type="button"
              disabled={finished}
              onClick={() => {
                if (!isCustom) {
                  setChecked(true);
                  return;
                }
                const requestId = ++solverRequestIdRef.current;
                pendingActionRef.current = 'check';
                const req: SolverWorkerRequest = { requestId, clues: currentValues };
                solverWorkerRef.current?.postMessage(req);
              }}
            >
              Check Answer
            </button>
            <button
              className="reveal-button"
              type="button"
              disabled={finished}
              onClick={() => {
                if (!isCustom) {
                  setRevealed(true);
                  return;
                }
                const requestId = ++solverRequestIdRef.current;
                pendingActionRef.current = 'reveal';
                const req: SolverWorkerRequest = { requestId, clues: currentValues };
                solverWorkerRef.current?.postMessage(req);
              }}
            >
              Reveal
            </button>
          </div>
          <div className="remaining-digits" aria-label="Remaining digit counts">
            {digits.map((digit) => {
              const remaining = Math.max(0, size - displayedValues.filter((value) => value === digit).length);
              return <span className={remaining === 0 ? 'complete' : ''} key={digit}><b>{digit}</b> <span>{remaining}</span></span>;
            })}
          </div>
          <p className="feedback" role="status">{feedback}</p>
        </section>
      </div>
    </main>
  );
}
