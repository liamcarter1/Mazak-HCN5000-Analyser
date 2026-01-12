
import React, { useState } from 'react';
import type { GeneratedCode } from '../types';
import { SparklesIcon, LoadingIcon, KnowledgeIcon } from './IconComponents';

interface GeneratorPanelProps {
  isLoading: boolean;
  generatedCode: GeneratedCode | null;
  error: string | null;
  onGenerate: (prompt: string) => void;
  onInsert: (code: string) => void;
  onReplace: (code: string) => void;
  knowledgeFileCount: number;
}

const examplePrompts = [
    "Turn OD from 0.75\" to 0.7\" for 1.2\" length",
    "Drill a 0.25\" diameter hole, 0.5\" deep",
    "Cut a M10x1.5 thread",
    "Part off the piece at Z -2.0",
];

export const GeneratorPanel: React.FC<GeneratorPanelProps> = ({
  isLoading,
  generatedCode,
  error,
  onGenerate,
  onInsert,
  onReplace,
  knowledgeFileCount,
}) => {
  const [prompt, setPrompt] = useState('');

  const handleGenerate = () => {
    if (prompt.trim()) {
      onGenerate(prompt.trim());
    }
  };

  return (
    <div className="p-4 space-y-4 text-gray-300 h-full flex flex-col">
      <div className="flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-2 flex items-center">
          <SparklesIcon className="w-6 h-6 mr-2 text-purple-400" />
          AI Code Generator
        </h3>
        <p className="text-sm text-gray-400 mb-2">
          Describe a machining operation in plain English, and the AI will generate the G-code for you.
        </p>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., 'Face a 1 inch bar and turn the OD to 0.9 inches for a length of 1.5 inches'"
          className="w-full h-24 p-2 bg-gray-700/50 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-shadow disabled:opacity-50"
          disabled={isLoading}
        />
         {knowledgeFileCount > 0 && (
            <div className="flex items-center text-xs text-green-300 mt-2">
                <KnowledgeIcon className="w-4 h-4 mr-2" />
                <span>Using <span className="font-bold">{knowledgeFileCount}</span> file(s) from your knowledge base for context.</span>
            </div>
        )}
        <div className="mt-2 text-xs text-gray-400">
          <div className="flex flex-wrap gap-2 mt-1">
            {examplePrompts.map((p) => (
              <button
                key={p}
                onClick={() => setPrompt(p)}
                disabled={isLoading}
                className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded-md text-gray-300 text-xs transition-colors disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="mt-4 w-full flex items-center justify-center px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-200"
        >
          {isLoading ? (
            <>
              <LoadingIcon className="w-5 h-5 mr-2" />
              Generating...
            </>
          ) : (
            <>
              <SparklesIcon className="w-5 h-5 mr-2" />
              Generate Code
            </>
          )}
        </button>
      </div>

      <div className="flex-grow overflow-y-auto pr-2">
        {error && (
            <div className="mt-4 p-3 bg-red-500/10 border-l-4 border-red-500 text-red-300 rounded-r-md animate-fade-in">
                <p className="font-semibold">Generation Failed</p>
                <p className="text-sm mt-1">{error}</p>
            </div>
        )}

        {generatedCode && !isLoading && (
          <div className="mt-4 space-y-4 animate-fade-in">
            <div>
              <h4 className="text-md font-semibold text-white mb-1">Explanation</h4>
              <p className="text-sm bg-gray-700/50 p-3 rounded-md">{generatedCode.explanation}</p>
            </div>
            <div>
              <h4 className="text-md font-semibold text-white mb-1">Generated Code</h4>
              <pre className="bg-gray-900/50 p-3 rounded-md text-sm font-mono text-cyan-300/90 whitespace-pre-wrap overflow-x-auto">
                <code>{generatedCode.gcode}</code>
              </pre>
            </div>
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => onInsert(generatedCode.gcode)}
                className="px-4 py-2 bg-gray-600 text-white text-sm font-semibold rounded-md hover:bg-gray-500 transition-colors"
              >
                Insert at Cursor
              </button>
              <button
                onClick={() => onReplace(generatedCode.gcode)}
                className="px-4 py-2 bg-cyan-600 text-white text-sm font-semibold rounded-md hover:bg-cyan-700 transition-colors"
              >
                Replace All & Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
