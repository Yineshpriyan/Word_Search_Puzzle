import React, { useMemo } from 'react';
import { Grid, FoundWord } from '../types';

interface PuzzleGridProps {
  grid: Grid;
  foundWords: FoundWord[];
}

// A vibrant color palette for word outlines
const PALETTE = ['#FBBF24', '#60A5FA', '#34D399', '#F87171', '#A78BFA', '#F472B6'];

const PuzzleGrid: React.FC<PuzzleGridProps> = ({ grid, foundWords }) => {
  const cellStyles = useMemo(() => {
    const styles = new Map<string, React.CSSProperties>();
    if (!foundWords) return styles;

    const cellToWordIndices = new Map<string, number[]>();

    // Map each cell to the words that pass through it
    foundWords.forEach(({ start, end }, wordIndex) => {
      const [r1, c1] = start;
      const [r2, c2] = end;
      const dr = Math.sign(r2 - r1);
      const dc = Math.sign(c2 - c1);
      let r = r1;
      let c = c1;
      while (true) {
        const key = `${r},${c}`;
        if (!cellToWordIndices.has(key)) {
          cellToWordIndices.set(key, []);
        }
        cellToWordIndices.get(key)!.push(wordIndex);

        if (r === r2 && c === c2) break;
        r += dr;
        c += dc;
      }
    });

    // Generate CSS styles for each cell based on the words it contains
    for (const [key, indices] of cellToWordIndices.entries()) {
      // Create concentric rings for intersecting words using stacked box-shadows
      const shadows = indices
        .map(
          (wordIndex, stackIndex) =>
            `0 0 0 ${2 * (stackIndex + 1) + 1}px ${
              PALETTE[wordIndex % PALETTE.length]
            } inset`
        )
        .join(', ');

      styles.set(key, { boxShadow: shadows, borderRadius: '0.375rem' });
    }

    return styles;
  }, [foundWords]);

  if (!grid || grid.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 p-4 sm:p-6 rounded-xl shadow-lg mt-8 overflow-x-auto">
      <h2 className="text-2xl font-bold text-teal-300 mb-4 text-center">Puzzle Grid</h2>
      <table className="table-fixed border-collapse w-full">
        <thead>
          <tr>
            <th className="p-2 w-10 sm:w-12 text-center font-mono text-xs text-gray-400"></th>
            {grid[0].map((_, colIndex) => (
              <th key={colIndex} className="p-1 sm:p-2 w-10 sm:w-12 text-center font-mono text-xs sm:text-sm text-gray-400">
                {colIndex}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, rowIndex) => (
            <tr key={rowIndex}>
              <th className="p-1 sm:p-2 w-10 sm:w-12 text-center font-mono text-xs sm:text-sm text-gray-400">{rowIndex}</th>
              {row.map((char, colIndex) => {
                const style = cellStyles.get(`${rowIndex},${colIndex}`) || {};
                return (
                  <td
                    key={colIndex}
                    style={style}
                    className="p-1 sm:p-2 w-10 h-10 sm:w-12 sm:h-12 border border-gray-700 text-center font-mono text-lg sm:text-xl font-bold text-gray-300 transition-all duration-300"
                  >
                    {char}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PuzzleGrid;
