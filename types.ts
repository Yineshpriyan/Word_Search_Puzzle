
export interface FoundWord {
  word: string;
  start: [number, number];
  end: [number, number];
}

export type DisplayWord = {
  word: string;
  start: [number, number] | null;
  end: [number, number] | null;
}

export type Grid = string[][];

export interface PuzzleSolution {
  grid: Grid;
  foundWords: FoundWord[];
}
