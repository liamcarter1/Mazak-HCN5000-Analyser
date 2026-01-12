import React, { useState, useRef } from 'react';
import { UploadIcon, CubeIcon, WarningIcon, InfoIcon } from './IconComponents';
import { MATERIALS, getMaterialList, type ModelAnalysisPreferences, type ModelAnalysisResult } from '../types';
interface ModelUploadPanelProps {
    onAnalyze: (file: File, preferences: ModelAnalysisPreferences) => Promise<void>;
    result: ModelAnalysisResult | null;
    isLoading: boolean;
    onInsertToEditor: (code: string) => void;
}
export const ModelUploadPanel: React.FC<ModelUploadPanelProps> = ({
    onAnalyze,
    result,
    isLoading,
    onInsertToEditor
}) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [mode, setMode] = useState<'cloud-ai' | 'local-private'>('local-private');
    const [material, setMaterial] = useState('Mild Steel');
    const [priority, setPriority] = useState<'speed' | 'finish' | 'balanced'>('balanced');
    const [outputFormat, setOutputFormat] = useState<'mazatrol' | 'gcode'>('gcode');
    const [showModeDialog, setShowModeDialog] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };
    const handleFileSelect = (file: File) => {
        const validExtensions = ['.step', '.stp', '.stl', '.iges', '.igs'];
        const fileExt = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
        if (!validExtensions.includes(fileExt)) {
            alert('Please upload a STEP (.step, .stp), STL (.stl), or IGES (.iges, .igs) file');
            return;
        }
        if (file.size > 50 * 1024 * 1024) {
            alert('File size must be less than 50MB');
            return;
        }
        setSelectedFile(file);
    };
    const handleGenerate = () => {
        if (!selectedFile) return;
        setShowModeDialog(true);
    };
    const handleModeConfirm = async (selectedMode: 'cloud-ai' | 'local-private') => {
        setMode(selectedMode);
        setShowModeDialog(false);
        if (!selectedFile) return;
        const preferences: ModelAnalysisPreferences = {
            mode: selectedMode,
            outputFormat,
            material,
            priority
        };
        await onAnalyze(selectedFile, preferences);
    };
    return (
        <div className="flex flex-col h-full bg-gray-900 p-6 overflow-auto">
            <h2 className="text-2xl font-bold text-white mb-6">3D Model to G-code</h2>
            {/* Upload Zone */}
            <div
                className={`border-2 border-dashed rounded-lg p-8 mb-6 transition-colors ${dragActive ? 'border-cyan-500 bg-cyan-900/20' : 'border-gray-600 bg-gray-800'
                    }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <div className="flex flex-col items-center justify-center text-center">
                    <CubeIcon className="w-16 h-16 text-gray-400 mb-4" />
                    <p className="text-gray-300 mb-2">
                        {selectedFile ? selectedFile.name : 'Drag & drop 3D model here'}
                    </p>
                    <p className="text-sm text-gray-500 mb-4">
                        Supports STEP, STL, IGES (max 50MB)
                    </p>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-cyan-600 text-white rounded hover:bg-cyan-700"
                    >
                        <UploadIcon className="w-5 h-5 inline mr-2" />
                        Browse Files
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".step,.stp,.stl,.iges,.igs"
                        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                        className="hidden"
                    />
                </div>
            </div>
            {/* Configuration */}
            {selectedFile && !result && (
                <div className="bg-gray-800 rounded-lg p-6 mb-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Configuration</h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Material</label>
                            <select
                                value={material}
                                onChange={(e) => setMaterial(e.target.value)}
                                className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white"
                            >
                                {getMaterialList().map(mat => (
                                    <option key={mat} value={mat}>{mat}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Priority</label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value as any)}
                                className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white"
                            >
                                <option value="speed">Speed (Roughing)</option>
                                <option value="balanced">Balanced</option>
                                <option value="finish">Finish Quality</option>
                            </select>
                        </div>
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-400 mb-2">Output Format</label>
                        <div className="flex gap-4">
                            <label className="flex items-center">
                                <input
                                    type="radio"
                                    value="gcode"
                                    checked={outputFormat === 'gcode'}
                                    onChange={(e) => setOutputFormat(e.target.value as any)}
                                    className="mr-2"
                                />
                                <span className="text-white">G-code</span>
                            </label>
                            <label className="flex items-center">
                                <input
                                    type="radio"
                                    value="mazatrol"
                                    checked={outputFormat === 'mazatrol'}
                                    onChange={(e) => setOutputFormat(e.target.value as any)}
                                    className="mr-2"
                                />
                                <span className="text-white">Mazatrol</span>
                            </label>
                        </div>
                    </div>
                    <button
                        onClick={handleGenerate}
                        disabled={isLoading}
                        className="w-full px-6 py-3 bg-green-600 text-white font-bold rounded hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
                    >
                        {isLoading ? 'Analyzing...' : 'Generate Program'}
                    </button>
                </div>
            )}
            {/* Mode Selection Dialog */}
            {showModeDialog && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                    <div className="bg-gray-800 rounded-lg p-6 max-w-2xl border border-gray-600">
                        <h3 className="text-xl font-bold text-white mb-4">Choose Analysis Mode</h3>
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            {/* Cloud AI Option */}
                            <button
                                onClick={() => handleModeConfirm('cloud-ai')}
                                className="p-6 border-2 border-cyan-600 rounded-lg hover:bg-cyan-900/20 text-left"
                            >
                                <div className="flex items-start mb-2">
                                    <WarningIcon className="w-6 h-6 text-yellow-500 mr-2 flex-shrink-0" />
                                    <h4 className="text-lg font-semibold text-white">Cloud AI</h4>
                                </div>
                                <p className="text-sm text-gray-300 mb-3">
                                    Best results using Google Gemini AI
                                </p>
                                <ul className="text-xs text-gray-400 space-y-1 mb-3">
                                    <li>✓ Most accurate feature detection</li>
                                    <li>✓ Optimized toolpaths</li>
                                    <li>✓ Intelligent strategy</li>
                                </ul>
                                <p className="text-xs text-yellow-400 flex items-start">
                                    <WarningIcon className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
                                    Model uploaded to Google servers
                                </p>
                            </button>
                            {/* Local Private Option */}
                            <button
                                onClick={() => handleModeConfirm('local-private')}
                                className="p-6 border-2 border-green-600 rounded-lg hover:bg-green-900/20 text-left"
                            >
                                <div className="flex items-start mb-2">
                                    <InfoIcon className="w-6 h-6 text-green-500 mr-2 flex-shrink-0" />
                                    <h4 className="text-lg font-semibold text-white">Local Private</h4>
                                </div>
                                <p className="text-sm text-gray-300 mb-3">
                                    100% private, no data uploaded
                                </p>
                                <ul className="text-xs text-gray-400 space-y-1 mb-3">
                                    <li>✓ Complete privacy</li>
                                    <li>✓ Rule-based CAM logic</li>
                                    <li>✓ Good for simple parts</li>
                                </ul>
                                <p className="text-xs text-green-400 flex items-start">
                                    <InfoIcon className="w-4 h-4 mr-1 flex-shrink-0 mt-0.5" />
                                    All processing on your machine
                                </p>
                            </button>
                        </div>
                        <button
                            onClick={() => setShowModeDialog(false)}
                            className="w-full px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
            {/* Results */}
            {result && (
                <div className="bg-gray-800 rounded-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-white">Analysis Results</h3>
                        <span className={`text-xs px-2 py-1 rounded ${result.analysisMode === 'cloud-ai' ? 'bg-cyan-900 text-cyan-300' : 'bg-green-900 text-green-300'
                            }`}>
                            {result.analysisMode === 'cloud-ai' ? 'Cloud AI' : 'Local Private'}
                        </span>
                    </div>
                    <div className="space-y-4 mb-6">
                        <div>
                            <h4 className="text-sm font-medium text-gray-400 mb-2">Features Detected</h4>
                            <ul className="text-sm text-gray-300 space-y-1">
                                {result.features.map((f, i) => (
                                    <li key={i}>• {f}</li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-sm font-medium text-gray-400 mb-2">Machining Strategy</h4>
                            <ol className="text-sm text-gray-300 space-y-1">
                                {result.strategy.map((s, i) => (
                                    <li key={i}>{i + 1}. {s}</li>
                                ))}
                            </ol>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <h4 className="text-sm font-medium text-gray-400">Estimated Time</h4>
                                <p className="text-lg text-white">{result.estimatedTime} min</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-gray-400">Tools Required</h4>
                                <p className="text-sm text-gray-300">{result.toolsRequired.length} tools</p>
                            </div>
                        </div>
                        {result.warnings.length > 0 && (
                            <div className="bg-yellow-900/20 border border-yellow-600 rounded p-3">
                                <h4 className="text-sm font-medium text-yellow-400 mb-2">Warnings</h4>
                                <ul className="text-xs text-yellow-300 space-y-1">
                                    {result.warnings.map((w, i) => (
                                        <li key={i}>⚠ {w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                    <button
                        onClick={() => onInsertToEditor(result.program)}
                        className="w-full px-6 py-3 bg-cyan-600 text-white font-bold rounded hover:bg-cyan-700"
                    >
                        Insert Program to Editor
                    </button>
                </div>
            )}
        </div>
    );
};