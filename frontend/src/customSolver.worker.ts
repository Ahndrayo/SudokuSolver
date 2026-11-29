import { analyzeBoard, type BoardAnalysis } from './solver';

export type SolverWorkerRequest = {
  requestId: number;
  clues: number[];
};

export type SolverWorkerResponse = BoardAnalysis & {
  requestId: number;
};

self.onmessage = (event: MessageEvent<SolverWorkerRequest>) => {
  const { requestId, clues } = event.data;
  const result = analyzeBoard(clues);
  const response: SolverWorkerResponse = {
    requestId,
    ...result,
  };
  self.postMessage(response);
};
