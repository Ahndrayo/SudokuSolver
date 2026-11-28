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
  const [entries, setEntries] = useState(() => clues.map(() => 0));
  const [selected, setSelected] = useState(firstEmptyCell);
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const cellButtons = useRef<(HTMLButtonElement | null)[]>([]);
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
    if (finished || clues[selected] || entries[selected] === digit) return;
    setEntries((current) => current.map((entry, index) => index === selected ? digit : entry));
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
                const label = clue ? 'clue' : revealed ? 'solution digit' : 'entry';
                const contents = value ? `${label} ${value}` : 'empty';
                const result = !finished && checked ? results[index] : undefined;

                return (
                  <div className="square" role="gridcell" aria-selected={index === selected} aria-readonly={finished || Boolean(clue)} key={column}>
                    <button
                      className={clue ? 'clue' : 'entry'}
                      type="button"
                      tabIndex={index === selected ? 0 : -1}
                      data-check={result}
                      ref={(button) => { cellButtons.current[index] = button; }}
                      aria-label={`Row ${rowIndex + 1}, column ${column + 1}, ${contents}${result ? `, ${result}` : ''}`}
                      onClick={() => setSelected(index)}
                      onFocus={() => setSelected(index)}
                    >
                      {value || ''}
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
          <div className="game-actions">
            <button type="button" disabled={finished} onClick={() => enterDigit(0)}>Erase</button>
            <button className="check-button" type="button" disabled={finished} onClick={() => setChecked(true)}>Check Answer</button>
            <button className="reveal-button" type="button" disabled={finished} onClick={() => setRevealed(true)}>Reveal</button>
          </div>
          <p className="feedback" role="status">{feedback}</p>
        </section>
      </div>
    </main>
  );
}
