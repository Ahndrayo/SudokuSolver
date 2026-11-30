import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { analyzeBoard, suggestFixes, type SolutionStatus, type VerifiedFixSuggestion } from './solver';
import type { SolverWorkerResponse } from './customSolver.worker';

const SIZE = 9;
const DIGITS = Array.from({ length: SIZE }, (_, index) => index + 1);
const ARROW_DIRECTIONS = new Map([
  ['ArrowUp', [-1, 0]],
  ['ArrowDown', [1, 0]],
  ['ArrowLeft', [0, -1]],
  ['ArrowRight', [0, 1]],
]);

function isSameRowOrColumn(first: number, second: number) {
  return Math.floor(first / SIZE) === Math.floor(second / SIZE)
    || first % SIZE === second % SIZE;
}

function isInSameBox(first: number, second: number) {
  return Math.floor(Math.floor(first / SIZE) / 3) === Math.floor(Math.floor(second / SIZE) / 3)
    && Math.floor((first % SIZE) / 3) === Math.floor((second % SIZE) / 3);
}

function hasConflict(index: number, value: number, values: number[]) {
  return value > 0 && values.some((other, otherIndex) => otherIndex !== index
    && other === value && (isSameRowOrColumn(index, otherIndex) || isInSameBox(index, otherIndex)));
}

const STATUS_LABELS: Record<SolutionStatus, string> = {
  none: 'No solution',
  one: 'One solution',
  multiple: 'Multiple solutions',
};

export function CustomEditor({
  onPlay,
  onSave,
}: {
  onPlay: (clues: number[], solution: number[]) => void;
  onSave: (clues: number[], solution: number[]) => void;
}) {
  const [clues, setClues] = useState<number[]>(() => Array(SIZE * SIZE).fill(0));
  const [selected, setSelected] = useState(0);
  const [status, setStatus] = useState<SolutionStatus>('multiple');
  const [checking, setChecking] = useState(false);
  const [suggestions, setSuggestions] = useState<VerifiedFixSuggestion[] | null>(null);
  const cellButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const workerRef = useRef<Worker | null>(null);
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    const worker = new Worker(new URL('./customSolver.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<SolverWorkerResponse>) => {
      const { requestId, status: nextStatus } = event.data;
      if (requestId !== latestRequestIdRef.current) return;
      setStatus(nextStatus);
      setChecking(false);
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    setSuggestions(null);
    const requestId = ++latestRequestIdRef.current;
    setChecking(true);
    const timer = window.setTimeout(() => {
      if (workerRef.current) {
        workerRef.current.postMessage({ requestId, clues });
      } else {
        const result = analyzeBoard(clues);
        if (requestId === latestRequestIdRef.current) {
          setStatus(result.status);
          setChecking(false);
        }
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [clues]);

  function setCellValue(digit: number) {
    setClues((prev) => {
      if (prev[selected] === digit) return prev;
      const next = [...prev];
      next[selected] = digit;
      return next;
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key >= '1' && event.key <= '9') {
      event.preventDefault();
      setCellValue(Number(event.key));
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
      event.preventDefault();
      setCellValue(0);
      return;
    }
    const delta = ARROW_DIRECTIONS.get(event.key);
    if (!delta) return;
    event.preventDefault();
    const row = Math.floor(selected / SIZE) + delta[0];
    const col = (selected % SIZE) + delta[1];
    if (row >= 0 && row < SIZE && col >= 0 && col < SIZE) {
      const nextIndex = row * SIZE + col;
      setSelected(nextIndex);
      cellButtons.current[nextIndex]?.focus({ preventScroll: true });
    }
  }

  function handlePlayWithoutSaving() {
    const result = analyzeBoard(clues);
    if (result.status === 'none' || !result.solution) {
      setStatus('none');
      setChecking(false);
      return;
    }
    onPlay(clues, result.solution);
  }

  function handleSavePuzzle() {
    const result = analyzeBoard(clues);
    setStatus(result.status);
    setChecking(false);
    if (result.status !== 'one' || !result.solution) {
      return;
    }
    onSave(clues, result.solution);
  }

  function handleSuggestFix() {
    if (status === 'one') return;
    setSuggestions(suggestFixes(clues));
  }

  function handleApplySuggestion(suggestion: VerifiedFixSuggestion) {
    setClues((prev) => {
      const next = [...prev];
      for (const edit of suggestion.edits) {
        next[edit.index] = edit.to;
      }
      return next;
    });
    setSuggestions(null);
  }

  return (
    <main className="game custom-editor">
      <div className="game-header">
        <div>
          <h1 className="game-title">Custom Puzzle</h1>
          <p className="intro">Enter clues to check solvability and play.</p>
        </div>
        <div className="solution-status" role="status" aria-live="polite">
          <span className="status-label">Solution Status: </span>
          <strong>{checking ? 'Checking...' : STATUS_LABELS[status]}</strong>
        </div>
      </div>

      <div className="board-wrap">
        <div className="board" role="grid" aria-label="Custom Sudoku board">
          {Array.from({ length: SIZE }, (_, rowIndex) => (
            <div className="board-row" role="row" key={rowIndex}>
              {Array.from({ length: SIZE }, (_, colIndex) => {
                const index = rowIndex * SIZE + colIndex;
                const value = clues[index];
                const conflict = hasConflict(index, value, clues);
                const isSelected = index === selected;
                const classNames = ['cell'];
                if (value > 0) classNames.push('clue');
                if (isSelected) classNames.push('selected');
                if (conflict) classNames.push('conflict');

                return (
                  <button
                    key={colIndex}
                    ref={(el) => { cellButtons.current[index] = el; }}
                    type="button"
                    role="gridcell"
                    aria-label={`Row ${rowIndex + 1} Column ${colIndex + 1}`}
                    aria-selected={isSelected}
                    data-conflict={conflict ? 'true' : undefined}
                    className={classNames.join(' ')}
                    onClick={() => setSelected(index)}
                    onKeyDown={handleKeyDown}
                  >
                    {value || ''}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="controls-panel">
          <div className="keypad" role="group" aria-label="Digit keypad">
            {DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                className="keypad-button"
                onClick={() => setCellValue(digit)}
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              className="keypad-button erase-button"
              onClick={() => setCellValue(0)}
            >
              Erase
            </button>
          </div>

          <div className="action-row">
            <button
              type="button"
              className="difficulty-card"
              onClick={handleSavePuzzle}
            >
              Save Puzzle
            </button>
            <button
              type="button"
              className="difficulty-card"
              onClick={handlePlayWithoutSaving}
            >
              Play Without Saving
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={handleSuggestFix}
              disabled={checking || status === 'one'}
            >
              Suggest a Fix
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setClues(Array(SIZE * SIZE).fill(0))}
            >
              Clear Board
            </button>
          </div>

          {suggestions !== null && (
            <section className="fix-suggestions" aria-label="Fix suggestions">
              {suggestions.length === 0 ? (
                <p>No verified fix found.</p>
              ) : (
                <ul className="fix-suggestions-list">
                  {suggestions.map((suggestion, idx) => (
                    <li key={idx} className="fix-suggestion-item">
                      <span>{suggestion.description}</span>
                      <span className="fix-suggestion-status">
                        {STATUS_LABELS[suggestion.resultingStatus]}
                      </span>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => handleApplySuggestion(suggestion)}
                      >
                        Apply
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                className="secondary-button"
                onClick={() => setSuggestions(null)}
              >
                Dismiss
              </button>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
