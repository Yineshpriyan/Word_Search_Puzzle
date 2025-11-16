import React, { useState, useCallback, useEffect } from 'react';
import { PuzzleSolution, DisplayWord, Grid, FoundWord } from './types';
import { extractGridFromImage } from './services/geminiService';
import PuzzleGrid from './components/PuzzleGrid';
import FoundWordsTable from './components/FoundWordsTable';
import ApiKeyModal from './components/ApiKeyModal';
import { UploadIcon, LoadingSpinner, WandIcon, KeyIcon } from './components/icons';

const findWordsInGrid = (grid: Grid, wordsToFind: string[]): FoundWord[] => {
    if (!grid || grid.length === 0 || !grid[0] || grid[0].length === 0) return [];
    
    const found: FoundWord[] = [];
    const R = grid.length;
    const C = grid[0].length;

    // 8 directions (N, NE, E, SE, S, SW, W, NW)
    const directions = [
        { r: -1, c: 0 }, { r: -1, c: 1 }, { r: 0, c: 1 }, { r: 1, c: 1 },
        { r: 1, c: 0 }, { r: 1, c: -1 }, { r: 0, c: -1 }, { r: -1, c: -1 }
    ];

    const uniqueWords = Array.from(new Set(wordsToFind.map(w => w.trim()).filter(Boolean)));

    for (const originalWord of uniqueWords) {
        const word = originalWord.toLowerCase();
        let wordFound = false;

        for (let r = 0; r < R; r++) {
            for (let c = 0; c < C; c++) {
                if (grid[r][c].toLowerCase() === word[0]) {
                    for (const dir of directions) {
                        const endR = r + (word.length - 1) * dir.r;
                        const endC = c + (word.length - 1) * dir.c;

                        if (endR >= 0 && endR < R && endC >= 0 && endC < C) {
                            let match = true;
                            for (let i = 1; i < word.length; i++) {
                                const currentR = r + i * dir.r;
                                const currentC = c + i * dir.c;
                                if (grid[currentR][currentC].toLowerCase() !== word[i]) {
                                    match = false;
                                    break;
                                }
                            }
                            if (match) {
                                found.push({ word: originalWord, start: [r, c], end: [endR, endC] });
                                wordFound = true;
                                break;
                            }
                        }
                    }
                }
                if (wordFound) break;
            }
            if (wordFound) break;
        }
    }
    return found;
};

const API_KEY_STORAGE_KEY = 'gemini-word-solver-api-key';

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [words, setWords] = useState<string>('');
  const [solution, setSolution] = useState<PuzzleSolution | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [displayWords, setDisplayWords] = useState<DisplayWord[]>([]);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setIsModalOpen(true);
    }
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setSolution(null);
      setError(null);
      setInfoMessage(null);
      setDisplayWords([]);
    }
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem(API_KEY_STORAGE_KEY, key);
    setIsModalOpen(false);
    setError(null); // Clear any "missing key" errors
  };

  const handleSubmit = useCallback(async () => {
    if (!apiKey) {
      setError('Please set your Google Gemini API Key before solving.');
      setIsModalOpen(true);
      return;
    }
    if (!imageFile || !words.trim()) {
      setError('Please provide both a puzzle image and a list of words.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);
    setSolution(null);
    setDisplayWords([]);

    try {
      const grid = await extractGridFromImage(imageFile, apiKey);
      const allInputWords = words.trim().split(/[,\n]+/).map(w => w.trim()).filter(Boolean);
      const foundWordsList = findWordsInGrid(grid, allInputWords);

      setSolution({ grid, foundWords: foundWordsList });

      const foundWordsMap = new Map(foundWordsList.map(fw => [fw.word.toLowerCase(), fw]));

      const wordsForTable: DisplayWord[] = allInputWords.map(inputWord => {
        const foundData = foundWordsMap.get(inputWord.toLowerCase());
        if (foundData) {
            return {
                word: foundData.word,
                start: foundData.start,
                end: foundData.end,
            };
        }
        return {
            word: inputWord,
            start: null,
            end: null,
        };
      });
      setDisplayWords(wordsForTable);

      if (grid && grid.length > 0 && foundWordsList.length === 0) {
        setInfoMessage("The grid was parsed, but no words from your list were found. Check for spelling errors or try a clearer image.");
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes('API key not valid') || err.message.includes('API key is invalid') || err.message.includes('400'))) {
          setError('Your API Key seems to be invalid. Please check it and try again.');
          setApiKey(null);
          localStorage.removeItem(API_KEY_STORAGE_KEY);
          setIsModalOpen(true);
      } else {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, words, apiKey]);

  return (
    <>
      <ApiKeyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveApiKey}
        currentApiKey={apiKey}
      />
      <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-8">
        <div className="w-full max-w-4xl mx-auto">
          <header className="text-center mb-8 relative">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-blue-500">
              WOrd Puzzle SOlver
            </h1>
            <p className="mt-2 text-gray-400">Upload a puzzle image, list the words, and let AI do the rest.</p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="absolute top-0 right-0 p-2 text-gray-400 hover:text-teal-300 transition-colors"
              aria-label="Set API Key"
            >
              <KeyIcon />
            </button>
          </header>

          <main className="bg-gray-800/50 backdrop-blur-sm p-6 sm:p-8 rounded-2xl shadow-2xl border border-gray-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Image Input */}
              <div className="flex flex-col items-center justify-center bg-gray-900/50 p-6 rounded-lg border-2 border-dashed border-gray-600 hover:border-teal-400 transition-colors">
                <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Puzzle preview" className="max-h-48 rounded-md mb-4 object-contain" />
                  ) : (
                    <>
                      <UploadIcon />
                      <span className="mt-2 text-sm text-gray-400">Select puzzle image</span>
                    </>
                  )}
                </label>
                <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                {imageFile && <span className="text-xs text-gray-500 mt-2 truncate max-w-full">{imageFile.name}</span>}
              </div>

              {/* Words Input */}
              <div className="flex flex-col">
                <label htmlFor="words-input" className="mb-2 font-semibold text-gray-300">Words to Find</label>
                <textarea
                  id="words-input"
                  value={words}
                  onChange={(e) => setWords(e.target.value)}
                  placeholder="Enter words, separated by commas or new lines..."
                  rows={6}
                  className="w-full bg-gray-900/70 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all text-gray-200 placeholder-gray-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                onClick={handleSubmit}
                disabled={isLoading || !imageFile || !words.trim()}
                className="flex items-center justify-center w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-bold rounded-lg shadow-lg hover:shadow-xl hover:scale-105 transform transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
              >
                {isLoading ? <><LoadingSpinner /> Processing...</> : <><WandIcon /> Solve Puzzle</>}
              </button>
            </div>

          </main>
          
          {infoMessage && (
            <div className="mt-8 bg-blue-900/50 border border-blue-700 text-blue-300 px-4 py-3 rounded-lg text-center">
                {infoMessage}
            </div>
          )}

          {error && (
              <div className="mt-8 bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center">
                  <strong>Error:</strong> {error}
              </div>
          )}
          
          {solution && (
            <div className="mt-8">
              <FoundWordsTable words={displayWords} />
              <PuzzleGrid grid={solution.grid} foundWords={solution.foundWords} />
            </div>
          )}

        </div>
        <footer className="text-center mt-12 text-gray-500 text-sm">
              <p>Powered by Google Gemini. Designed by a World-Class Senior Frontend Engineer.</p>
          </footer>
      </div>
    </>
  );
};

export default App;
