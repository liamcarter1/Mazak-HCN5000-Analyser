
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { BlueprintIcon, UploadIcon, LoadingIcon, SparklesIcon, CheckListIcon, CodeIcon } from './IconComponents';
import { analyzeBlueprint } from '../services/geminiService';
import type { BlueprintAnalysisResult } from '../types';

interface BlueprintPanelProps {
  onApplyCode: (code: string) => void;
  initialData: BlueprintAnalysisResult | null;
  onDataUpdate: (data: BlueprintAnalysisResult) => void;
}

// STRICT G-Code Formatter
const formatBlueprintCode = (code: string): string => {
    if (!code) return '';
    
    let formatted = code;

    // 1. Handle JSON escaped newlines first
    formatted = formatted.replace(/\\n/g, '\n');

    // 2. Ensure spaces between address and value (e.g. G1X1.0 -> G1 X1.0)
    // Look for letter followed by number, insert space if previous char was number/letter
    // Actually simpler: Standardize to "LetterNumber " format
    formatted = formatted.replace(/([A-Z])([0-9.-]+)/g, '$1$2 ');

    // 3. Aggressively force newlines for primary commands (G, M, T, !) if they are not at start of line
    // This handles "M3 S2000 G4 U1.0" -> "M3 S2000\nG4 U1.0"
    // We look for a G/M/T/! that is preceded by a space or value
    formatted = formatted.replace(/(\s)([GMT!][$#]?)/g, '\n$2');

    // 4. Isolate Section Markers ($1, $2, $3, $0, #0)
    // Ensure they have blank lines around them
    formatted = formatted.replace(/([$#][0-9])/g, '\n\n$1\n\n');
    
    // 5. Isolate Wait Codes (!1, !2, !1L100)
    // Ensure they are on their own lines. 
    // Regex matches '!' followed by digits or 'L' or '!' until a space or newline
    formatted = formatted.replace(/(![\d!L]+)/g, '\n$1\n');

    // 6. Clean up: Split into lines, trim each line, remove empty lines
    let lines = formatted.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
    
    // 7. Final pass: Ensure comments are on their own line or at end of line (AI often jams them)
    // e.g. "G0 X1(RAPID)" is okay, but "(COMMENT)G0" is bad.
    // For now, we leave comments attached to end of lines as is standard.
    
    return lines.join('\n');
};

export const BlueprintPanel: React.FC<BlueprintPanelProps> = ({ onApplyCode, initialData, onDataUpdate }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const analysis = initialData;

  // Memoize the formatted code so it doesn't jitter
  const formattedGCode = useMemo(() => {
      if (!analysis?.gcode) return '';
      return formatBlueprintCode(analysis.gcode);
  }, [analysis]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        // Strip the data url prefix
        const base64Content = base64Data.split(',')[1];
        const mimeType = file.type;

        try {
            const result = await analyzeBlueprint(base64Content, mimeType);
            const resultWithMeta: BlueprintAnalysisResult = {
                ...result,
                fileName: file.name
            };
            onDataUpdate(resultWithMeta);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to analyze blueprint.");
        } finally {
            setIsAnalyzing(false);
        }
      };
      reader.onerror = () => {
          setError("Failed to read file.");
          setIsAnalyzing(false);
      };
    } catch (err) {
      setError("An unexpected error occurred.");
      setIsAnalyzing(false);
    }
  };

  const handleApply = () => {
      if (formattedGCode) {
          onApplyCode(formattedGCode);
      }
  };

  return (
    <div className="p-4 space-y-6 text-gray-300 h-full flex flex-col">
      <div className="flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-2 flex items-center">
          <BlueprintIcon className="w-6 h-6 mr-2 text-blue-400" />
          Blueprint to Code Assistant
        </h3>
        <p className="text-sm text-gray-400 mb-4">
          Upload a PDF or Image of your part drawing. The AI will extract features, propose a strategy, and generate a draft M32 program.
          <br/>
          <span className="text-xs text-yellow-500/80 mt-1 inline-block">
             Note: AI analysis is an estimation. Always verify dimensions and tolerances.
          </span>
        </p>

        <div className="flex items-center space-x-3">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
            />
            <button
                onClick={handleUploadClick}
                disabled={isAnalyzing}
                className="flex-1 flex items-center justify-center px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-md transition-colors disabled:opacity-50"
            >
                <UploadIcon className="w-5 h-5 mr-2" />
                {file ? 'Change File' : 'Select Drawing'}
            </button>
            
            <button
                onClick={handleAnalyze}
                disabled={!file || isAnalyzing}
                className="flex-1 flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md transition-colors disabled:bg-gray-700 disabled:cursor-not-allowed"
            >
                {isAnalyzing ? (
                    <>
                        <LoadingIcon className="w-5 h-5 mr-2" />
                        Analyzing...
                    </>
                ) : (
                    <>
                        <SparklesIcon className="w-5 h-5 mr-2" />
                        Analyze & Generate
                    </>
                )}
            </button>
        </div>
        
        {(file || analysis?.fileName) && (
            <div className="mt-2 text-sm text-cyan-400 flex items-center">
                <span className="truncate font-mono bg-gray-800 px-2 py-1 rounded">
                    {file ? file.name : analysis?.fileName}
                </span>
            </div>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border-l-4 border-red-500 text-red-300 rounded-r-md">
            <p className="font-semibold">Analysis Failed</p>
            <p className="text-sm">{error}</p>
        </div>
      )}

      {analysis && (
        <div className="flex-grow overflow-y-auto space-y-6 animate-fade-in pr-2">
            
            {/* Extracted Features */}
            <div className="bg-gray-700/30 rounded-lg p-4 border border-gray-700">
                <h4 className="text-md font-semibold text-white mb-3 flex items-center">
                    <CheckListIcon className="w-5 h-5 mr-2 text-green-400" />
                    Detected Features
                </h4>
                <ul className="space-y-1">
                    {analysis.features.map((feat, i) => (
                        <li key={i} className="text-sm text-gray-300 flex items-start">
                            <span className="text-cyan-500 mr-2">•</span>
                            {feat}
                        </li>
                    ))}
                </ul>
            </div>

            {/* Strategy */}
            <div className="bg-gray-700/30 rounded-lg p-4 border border-gray-700">
                <h4 className="text-md font-semibold text-white mb-3 flex items-center">
                    <SparklesIcon className="w-5 h-5 mr-2 text-purple-400" />
                    Suggested Strategy
                </h4>
                <ol className="space-y-2">
                    {analysis.strategy.map((step, i) => (
                        <li key={i} className="text-sm text-gray-300 flex items-start">
                            <span className="font-mono text-xs bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded mr-2 mt-0.5">
                                {i + 1}
                            </span>
                            {step}
                        </li>
                    ))}
                </ol>
            </div>

            {/* Generated Code */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <h4 className="text-md font-semibold text-white flex items-center">
                        <CodeIcon className="w-5 h-5 mr-2 text-cyan-400" />
                        Draft Program
                    </h4>
                    <button
                        onClick={handleApply}
                        className="text-xs bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-1.5 rounded-md transition-colors font-semibold"
                    >
                        Send to Editor
                    </button>
                </div>
                <pre className="bg-gray-900/80 p-3 rounded-md text-xs font-mono text-cyan-300/90 whitespace-pre-wrap overflow-x-auto border border-gray-700">
                    <code>{formattedGCode}</code>
                </pre>
            </div>
        </div>
      )}
    </div>
  );
};
