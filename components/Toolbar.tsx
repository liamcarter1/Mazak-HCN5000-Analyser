
import React, { useState, useRef, useEffect } from 'react';
import { citizenTemplates } from '../constants';
import { AnalyticsIcon, FileIcon, FolderOpenIcon, LoadingIcon, SaveIcon, TemplateIcon, FormatIcon, AddTemplateIcon, CloudSaveIcon, InfoIcon, SearchIcon, MacroIcon } from './IconComponents';
import type { CustomTemplate } from '../types';
interface ToolbarProps {
    onAnalyze: () => void;
    onInsertTemplate: (template: string) => void;
    isLoading: boolean;
    isFormatting: boolean;
    onNewFile: () => void;
    onOpenFile: () => void;
    onSaveFile: (fileName: string) => void;
    onManualSave: () => void;
    onFormatCode: () => void;
    customTemplates: CustomTemplate[];
    onSaveTemplate: (name: string) => void;
    saveStatus: 'saved' | 'saving' | 'unsaved' | 'error';
    onFindReplace?: () => void;
    onToggleMacros?: () => void;
    theme: 'light' | 'dark';
}
export const Toolbar: React.FC<ToolbarProps> = ({
    onAnalyze,
    onInsertTemplate,
    isLoading,
    isFormatting,
    onNewFile,
    onOpenFile,
    onSaveFile,
    onManualSave,
    onFormatCode,
    customTemplates,
    onSaveTemplate,
    saveStatus,
    onFindReplace,
    onToggleMacros,
    theme
}) => {
    const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
    const [isSaveMenuOpen, setIsSaveMenuOpen] = useState(false);
    const [isSaveTemplateMenuOpen, setIsSaveTemplateMenuOpen] = useState(false);
    const [fileName, setFileName] = useState('program.nc');
    const [templateName, setTemplateName] = useState('');
    const saveMenuRef = useRef<HTMLDivElement>(null);
    const templateMenuRef = useRef<HTMLDivElement>(null);
    const saveTemplateMenuRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (templateMenuRef.current && !templateMenuRef.current.contains(event.target as Node)) {
                setIsTemplateMenuOpen(false);
            }
            if (saveMenuRef.current && !saveMenuRef.current.contains(event.target as Node)) {
                setIsSaveMenuOpen(false);
            }
            if (saveTemplateMenuRef.current && !saveTemplateMenuRef.current.contains(event.target as Node)) {
                setIsSaveTemplateMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);
    const handleTemplateSelect = (template: string) => {
        onInsertTemplate(template);
        setIsTemplateMenuOpen(false);
    };
    const handleConfirmSave = () => {
        if (fileName.trim()) {
            onSaveFile(fileName.trim());
            setIsSaveMenuOpen(false);
        }
    };
    const handleConfirmSaveTemplate = () => {
        if (templateName.trim()) {
            onSaveTemplate(templateName.trim());
            setIsSaveTemplateMenuOpen(false);
            setTemplateName('');
        }
    };
    const getSaveStatusDisplay = () => {
        switch (saveStatus) {
            case 'saving':
                return <span className="text-xs text-yellow-400 flex items-center"><LoadingIcon className="w-3 h-3 mr-1" /> Saving...</span>;
            case 'saved':
                return <span className="text-xs text-green-400 flex items-center"><CloudSaveIcon className="w-3 h-3 mr-1" /> Saved</span>;
            case 'error':
                return <span className="text-xs text-red-400 flex items-center"><InfoIcon className="w-3 h-3 mr-1" /> Save Error</span>;
            default:
                return null;
        }
    };
    const btnClass = "flex items-center justify-center px-3 py-2 bg-gray-700 text-white font-semibold rounded-md hover:bg-gray-600 transition-colors duration-200 shadow-sm border border-gray-600 whitespace-nowrap";
    return (
        <div className="bg-gray-800 p-2 flex items-center space-x-3 border-b border-gray-700 relative z-20">
            {/* 1. Save Workspace */}
            <div className="flex space-x-2 items-center shrink-0">
                <button
                    onClick={onManualSave}
                    className="flex items-center px-4 py-2 bg-green-700 text-white font-bold rounded-md hover:bg-green-600 transition-colors duration-200 border border-green-600 shadow-sm whitespace-nowrap"
                    title="Save Workspace (Snapshot)"
                >
                    <CloudSaveIcon className="w-5 h-5 mr-2" />
                    Save
                </button>
                <div className="w-24 flex justify-center">
                    {getSaveStatusDisplay()}
                </div>
            </div>
            <div className="h-8 w-px bg-gray-600 shrink-0"></div>
            {/* 2. File Operations */}
            <div className="flex space-x-2 shrink-0">
                <button onClick={onNewFile} className={btnClass} title="New File">
                    <FileIcon className="w-5 h-5 mr-2" />
                    New
                </button>
                <button onClick={onOpenFile} className={btnClass} title="Open File">
                    <FolderOpenIcon className="w-5 h-5 mr-2" />
                    Open
                </button>
                <div className="relative" ref={saveMenuRef}>
                    <button onClick={() => setIsSaveMenuOpen(!isSaveMenuOpen)} className={btnClass} title="Download .nc File">
                        <SaveIcon className="w-5 h-5 mr-2" />
                        Download
                    </button>
                    {isSaveMenuOpen && (
                        <div className="absolute top-full mt-2 left-0 w-64 bg-gray-700 border border-gray-600 rounded-md shadow-lg z-50 p-3">
                            <label htmlFor="filename-input" className="block text-sm font-medium text-gray-300 mb-1">Download as:</label>
                            <input
                                id="filename-input"
                                type="text"
                                value={fileName}
                                onChange={(e) => setFileName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmSave(); }}
                                className="w-full px-2 py-1.5 bg-gray-800 border border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                autoFocus
                            />
                            <button onClick={handleConfirmSave} className="mt-2 w-full flex items-center justify-center px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-700 transition-colors duration-200">
                                Download File
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <div className="h-8 w-px bg-gray-600 shrink-0"></div>
            {/* 3. Code Actions */}
            <div className="flex space-x-2 shrink-0">
                <button onClick={onFormatCode} disabled={isLoading || isFormatting} className={`${btnClass} disabled:bg-gray-600 disabled:cursor-not-allowed`} title="Format Code">
                    {isFormatting ? <LoadingIcon className="w-5 h-5 mr-2" /> : <FormatIcon className="w-5 h-5 mr-2" />}
                    Format
                </button>
                <button
                    onClick={onAnalyze}
                    disabled={isLoading || isFormatting}
                    className={`flex items-center justify-center px-4 py-2 text-white font-bold rounded-md shadow-sm border border-transparent disabled:cursor-not-allowed transition-colors duration-200 whitespace-nowrap ${isLoading ? 'bg-cyan-700 animate-pulse-bright' : 'bg-cyan-600 hover:bg-cyan-700'
                        }`}
                    title="Run Analysis"
                >
                    {isLoading ? (
                        <>
                            <LoadingIcon className="w-5 h-5 mr-2" />
                            Running...
                        </>
                    ) : (
                        <>
                            <AnalyticsIcon className="w-5 h-5 mr-2" />
                            Analyze
                        </>
                    )}
                </button>
            </div>
            <div className="h-8 w-px bg-gray-600 shrink-0"></div>
            {/* 4. Tools & Utilities */}
            <div className="flex space-x-2 shrink-0">
                {/* Find */}
                {onFindReplace && (
                    <button onClick={onFindReplace} className={btnClass} title="Find / Replace">
                        <SearchIcon className="w-5 h-5 mr-2" />
                        Find
                    </button>
                )}
                {/* Macros */}
                {onToggleMacros && (
                    <button onClick={onToggleMacros} className={btnClass} title="Manage Subprograms (M98/M99)">
                        <MacroIcon className="w-5 h-5 mr-2" />
                        Macros
                    </button>
                )}
                {/* Templates Dropdown */}
                <div className="relative" ref={templateMenuRef}>
                    <button onClick={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)} className={btnClass} title="Insert Template">
                        <TemplateIcon className="w-5 h-5 mr-2" />
                        Template
                    </button>
                    {isTemplateMenuOpen && (
                        <div className="absolute top-full left-0 mt-2 w-56 bg-gray-700 border border-gray-600 rounded-md shadow-lg z-50 py-1">
                            <div className="px-4 pt-2 pb-1 text-xs font-bold text-gray-400 uppercase">Built-in</div>
                            {Object.entries(citizenTemplates).map(([key, value]) => (
                                <button key={key} onClick={() => handleTemplateSelect(value)} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-cyan-600">
                                    {key.replace(/([A-Z])/g, ' $1').trim()}
                                </button>
                            ))}
                            {customTemplates.length > 0 && (
                                <>
                                    <div className="border-t border-gray-600 my-1"></div>
                                    <div className="px-4 pt-2 pb-1 text-xs font-bold text-gray-400 uppercase">Custom</div>
                                    {customTemplates.map((template, index) => (
                                        <button key={`custom-${index}`} onClick={() => handleTemplateSelect(template.code)} className="block w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-cyan-600">
                                            {template.name}
                                        </button>
                                    ))}
                                </>
                            )}
                        </div>
                    )}
                </div>
                {/* Save Template */}
                <div className="relative" ref={saveTemplateMenuRef}>
                    <button onClick={() => setIsSaveTemplateMenuOpen(!isSaveTemplateMenuOpen)} className={btnClass} title="Save Selection as Template">
                        <AddTemplateIcon className="w-5 h-5 mr-2" />
                        Selection
                    </button>
                    {isSaveTemplateMenuOpen && (
                        <div className="absolute top-full mt-2 right-0 w-64 bg-gray-700 border border-gray-600 rounded-md shadow-lg z-50 p-3">
                            <label htmlFor="templatename-input" className="block text-sm font-medium text-gray-300 mb-1">Template Name:</label>
                            <input
                                id="templatename-input"
                                type="text"
                                value={templateName}
                                onChange={(e) => setTemplateName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleConfirmSaveTemplate(); }}
                                className="w-full px-2 py-1.5 bg-gray-800 border border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                autoFocus
                                placeholder="e.g., My Facing Cycle"
                            />
                            <button onClick={handleConfirmSaveTemplate} className="mt-2 w-full flex items-center justify-center px-4 py-2 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-700 transition-colors duration-200">
                                Save Template
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};