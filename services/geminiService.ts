import { GoogleGenAI, Type } from "@google/genai";
import { Grid } from '../types';

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

const gridExtractorPrompt = `
You are an expert OCR system for word search puzzles. Your task is to convert an image of a puzzle into a perfectly structured JSON grid. Follow these rules meticulously.

**Primary Directive:** Your goal is to identify the main, rectangular block of letters and ignore everything else.

**Execution Steps:**

1.  **Analyze the Image:** Scan the entire image to locate the dense, rectangular grid of characters that forms the puzzle.
2.  **Determine Grid Dimensions:** Before transcribing, determine the consistent width (number of columns) of the puzzle. For example, if most rows have 15 letters, the width is 15.
3.  **Enforce Strict Rectangular Structure:** This is the most important rule. **Every single row in your output JSON must have the exact same number of characters (the width you determined in step 2).**
4.  **Discard Outliers:** If you see any characters that are outside the main rectangular grid, or any characters that would make a row longer than the others, **you must ignore and discard them**. For example, if a puzzle grid is 15 letters wide, but one row has a stray 16th letter off to the side, you must transcribe only the first 15 letters and discard the stray one. Also ignore row/column numbers.
5.  **Generate Final JSON:** Transcribe the cleaned, perfectly rectangular grid into a JSON object. The final output must be ONLY the JSON, with no other text, comments, or markdown.

**Output Format:**
The response must be a single JSON object containing one key: "grid". The value is a 2D array of strings.

Example:
{
  "grid": [
    ["A", "B", "C"],
    ["D", "E", "F"],
    ["G", "H", "I"]
  ]
}
`;

export const extractGridFromImage = async (imageFile: File, apiKey: string): Promise<Grid> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please provide it to solve the puzzle.");
  }
  const ai = new GoogleGenAI({ apiKey });

  const imagePart = await fileToGenerativePart(imageFile);
  const textPart = { text: gridExtractorPrompt };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: { parts: [imagePart, textPart] },
    config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                grid: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    }
                }
            }
        }
    }
  });

  try {
    let jsonString = response.text.trim();
    const jsonMatch = jsonString.match(/```json\n([\s\S]*)\n```/);
    if (jsonMatch) {
      jsonString = jsonMatch[1];
    }
    
    const result = JSON.parse(jsonString);
    if (result && result.grid) {
      return result.grid as Grid;
    }
    throw new Error("The model did not return a valid grid structure.");
  } catch (e) {
    console.error("Failed to parse Gemini response for grid extraction:", e);
    console.error("Raw response:", response.text);
    throw new Error("The puzzle grid could not be read. The model may have returned an invalid format.");
  }
};
