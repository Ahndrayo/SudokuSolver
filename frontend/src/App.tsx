import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import easyPuzzles from './puzzles/easy.json';

const [easyPuzzle] = easyPuzzles;
const clueRows = easyPuzzle.clues.map((row) => Array.from(row, Number));
const clues = clueRows.flat();
const solution = easyPuzzle.solution.flatMap((row) => Array.from(row, Number));
const size = clueRows.length;
const digits = Array.from({ length: size }, (_, index) => index + 1);
const firstEmptyCell = clues.indexOf(0);
const blankCount = clues.filter((clue) => clue === 0).length;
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

export function App() {
  const [playing, setPlaying] = useState(false);

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <span className="wordmark"><span className="brand-mark" aria-hidden="true" />Sudoku</span>
          {playing && (
            <button className="home-link" type="button" onClick={() => setPlaying(false)}>
              <span aria-hidden="true">←</span> Home
            </button>
          )}
        </div>
      </header>

      {playing ? <Game /> : (
        <main className="home">
          <div>
            <h1>Choose a difficulty</h1>
            <p className="intro">Fill every row, column, and box with the digits 1–9.</p>
            <button className="difficulty-card" type="button" onClick={() => setPlaying(true)}>
              Easy <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="preview" aria-hidden="true">
            {clueRows.map((row, rowIndex) => (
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

function Game() {
  const [boardState, setBoardState] = useState<BoardState>(() => ({
    entries: clues.map(() => 0), marks: clues.map(() => []),
  }));
  const [past, setPast] = useState<BoardState[]>([]);
  const [future, setFuture] = useState<BoardState[]>([]);
  const [selected, setSelected] = useState(firstEmptyCell);
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [pencilMode, setPencilMode] = useState(false);
  const cellButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const { entries, marks } = boardState;
  const currentValues = clues.map((clue, index) => clue || entries[index]);
  const displayedValues = revealed ? solution : currentValues;
  const results = entries.map((entry, index) => entry ? (entry === solution[index] ? 'correct' : 'incorrect') : undefined);
  const correct = results.filter((result) => result === 'correct').length;
  const incorrect = results.filter((result) => result === 'incorrect').length;
  const solved = correct === blankCount;
  const finished = revealed || solved;
  const checkMessage = `${correct} correct, ${incorrect} incorrect, ${blankCount - correct - incorrect} empty.`;
  const feedback = revealed ? 'Solution revealed.' : solved ? 'Puzzle solved.' : checked ? checkMessage : '';

  useEffect(() => {
    cellButtons.current[firstEmptyCell]?.focus({ preventScroll: true });
  }, []);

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
      <h1>{easyPuzzle.difficulty} Sudoku</h1>
      <div className="game-layout" onKeyDown={handleGameKey}>
        <div className="board" role="grid" aria-label="Sudoku board">
          {clueRows.map((row, rowIndex) => (
            <div className="board-row" role="row" key={rowIndex}>
              {row.map((clue, column) => {
                const index = rowIndex * size + column;
                const entry = entries[index];
                const value = clue || (revealed ? solution[index] : entry);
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
            <button className="check-button" type="button" disabled={finished} onClick={() => setChecked(true)}>Check Answer</button>
            <button className="reveal-button" type="button" disabled={finished} onClick={() => setRevealed(true)}>Reveal</button>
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
