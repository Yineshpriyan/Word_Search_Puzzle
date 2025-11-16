
import React from 'react';
import { DisplayWord } from '../types';

interface FoundWordsTableProps {
  words: DisplayWord[];
}

const FoundWordsTable: React.FC<FoundWordsTableProps> = ({ words }) => {
  if (!words || words.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 p-4 sm:p-6 rounded-xl shadow-lg mt-8">
      <h2 className="text-2xl font-bold text-teal-300 mb-4 text-center">Found Words</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-700 text-gray-300 uppercase text-sm">
            <tr>
              <th className="py-3 px-4 rounded-l-lg">Word</th>
              <th className="py-3 px-4 text-center">Start (row, col)</th>
              <th className="py-3 px-4 text-center rounded-r-lg">End (row, col)</th>
            </tr>
          </thead>
          <tbody>
            {words.map((wordData, index) => (
              <tr key={index} className="border-b border-gray-700 hover:bg-gray-700/50">
                <td className={`py-3 px-4 font-semibold ${wordData.start ? 'text-teal-400' : 'text-gray-500 italic'}`}>{wordData.word}</td>
                <td className="py-3 px-4 text-center font-mono">
                  {wordData.start ? `[${wordData.start.join(', ')}]` : <span className="text-red-400">Not Found</span>}
                </td>
                <td className="py-3 px-4 text-center font-mono">
                  {wordData.end ? `[${wordData.end.join(', ')}]` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FoundWordsTable;
