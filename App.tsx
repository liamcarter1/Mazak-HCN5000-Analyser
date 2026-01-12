
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { CNCEditor } from './components/CNCEditor';  
import { ModelUploadPanel } from './components/ModelUploadPanel'; 
import type { ModelAnalysisResult, ModelAnalysisPreferences } from './types'; 
import { analyze3DModel } from './services/geminiService'; 
import { AnalysisPanel } from './components/AnalysisPanel';
import { ToolpathVisualizer } from './components/ToolpathVisualizer';
import { AssistantPanel } from './components/AssistantPanel';
import { Toolbar } from './components/Toolbar';
import { GeneratorPanel } from './components/GeneratorPanel';
import { KnowledgeBasePanel } from './components/KnowledgeBasePanel';
import { BlueprintPanel } from './components/BlueprintPanel';
import { SimulationPanel } from './components/SimulationPanel';
import { SubprogramManager } from './components/SubprogramManager';
import type { AnalysisResult, ChatMessage, CNCEditorRef, GeneratedCode, CustomTemplate, KnowledgeBaseFile, BlueprintAnalysisResult, PersistedState, Subprogram } from './types';
import { analyzeCncCode, sendChatMessage, generateCncCode, formatCncCode } from './services/geminiService';
import { processFiles } from './services/fileProcessor';
import { citizenTemplates } from './constants';
import { AnalyticsIcon, ChatBubbleIcon, CodeIcon, ErrorIcon, InfoIcon, KnowledgeIcon, LoadingIcon, SparklesIcon, WarningIcon, BlueprintIcon, CubeIcon } from './components/IconComponents';
import { saveStateToDB, loadStateFromDB } from './services/persistence';

interface Notification {
  message: string;
  type: 'success' | 'error' | 'info';
}

const defaultPersistedState: PersistedState = {
  editorState: {
    code: citizenTemplates.sampleProgram,
    fileName: 'sample_program.nc',
  },
  customTemplates: [],
  subprograms: [],
  knowledgeBaseFiles: [],
  blueprintData: null,
  theme: 'dark',
};

const AnalysisProgress: React.FC = () => {
    const [elapsed, setElapsed] = useState(0);
    
    useEffect(() => {
        const start = Date.now();
        const timer = setInterval(() => setElapsed((Date.now() - start) / 1000), 100);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="flex items-center justify-center h-full flex-col animate-fade-in">
              <LoadingIcon className="w-16 h-16 text-cyan-400" />
              <p className="mt-4 text-lg font-semibold text-white">Analyzing M32 Program...</p>
              
              <div className="mt-6 flex flex-col items-center">
                <div className="text-4xl font-mono font-bold text-cyan-400 tabular-nums">
                    {elapsed.toFixed(1)}s
                </div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mt-2">Processing Time</p>
              </div>
              
              <div className="mt-6 w-64 h-1 bg-gray-700 rounded-full overflow-hidden">
                 <div className="h-full bg-cyan-500/50 w-full origin-left animate-pulse"></div>
              </div>

              <p className="text-sm text-gray-400 mt-4 max-w-xs text-center opacity-80">
                Performing kinematic emulation and collision checks...
              </p>
        </div>
    );
};

const App: React.FC = () => {
  // Initialize with explicit 'dark' theme to prevent flash of light mode
  const [persistedState, setPersistedState] = useState<PersistedState>({
      ...defaultPersistedState,
      theme: 'dark'
  });
  
  const [isRestoring, setIsRestoring] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
  const [isEditorMaximized, setIsEditorMaximized] = useState(false);
  
  const persistedStateRef = useRef(persistedState); 
  const isMountedRef = useRef(false);
  const hasLoaded = useRef(false);
  const isDirtyRef = useRef(false);

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFormatting, setIsFormatting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'visualization' | 'simulation' | 'analysis' | 'assistant' | 'generator' | 'knowledge' | 'blueprint' | 'model'>('analysis');
  const [modelAnalysisResult, setModelAnalysisResult] = useState<ModelAnalysisResult | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [generatedCode, setGeneratedCode] = useState<GeneratedCode | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatorError, setGeneratorError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState<boolean>(false);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [isSubprogramManagerOpen, setIsSubprogramManagerOpen] = useState(false);
  
  

  const editorRef = useRef<CNCEditorRef>(null);

  useEffect(() => {
    isMountedRef.current = true;
    
    const restoreState = async () => {
        try {
            const loadedState = await loadStateFromDB();
            if (loadedState) {
                // FORCE DARK MODE: We spread loadedState but then explicitly overwrite theme.
                setPersistedState({
                    ...defaultPersistedState,
                    ...loadedState,
                    editorState: { ...defaultPersistedState.editorState, ...(loadedState.editorState || {}) },
                    subprograms: loadedState.subprograms || [], 
                    theme: 'dark' 
                });
                console.log("Workspace restored. Enforcing Dark Mode.");
            } else {
                console.log("No saved workspace found. Using default.");
                setNotification({ message: 'Loaded default workspace.', type: 'info' });
            }
        } catch (e) {
            console.error("Failed to restore workspace:", e);
            setNotification({ message: 'Failed to restore previous workspace.', type: 'error' });
        } finally {
            setIsRestoring(false);
            hasLoaded.current = true; 
        }
    };

    restoreState();

    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);
  
  useEffect(() => {
    persistedStateRef.current = persistedState;
  }, [persistedState]);

  useEffect(() => {
    if (!isMountedRef.current || isRestoring || !hasLoaded.current) {
        return;
    }
    if (!isDirtyRef.current) {
        return;
    }
    setSaveStatus('saving');
    const timeoutId = setTimeout(async () => {
        try {
            await saveStateToDB(persistedState, false);
            if (isMountedRef.current) setSaveStatus('saved');
        } catch (error) {
            console.error("Auto-save failed:", error);
            if (isMountedRef.current) setSaveStatus('error');
        }
    }, 1000);
    return () => clearTimeout(timeoutId);
  }, [persistedState, isRestoring]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        if (saveStatus === 'saving' || saveStatus === 'unsaved' || isDirtyRef.current) {
            e.preventDefault();
            e.returnValue = '';
        }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);
  
  const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};
  const handleManualSave = useCallback(async () => {
      setSaveStatus('saving');
      try {
          await saveStateToDB(persistedState, true); 
          setSaveStatus('saved');
          setNotification({ message: 'Workspace Saved Successfully', type: 'success' });
          isDirtyRef.current = false; 
      } catch (error) {
          console.error("Manual save failed:", error);
          setSaveStatus('error');
          const msg = error instanceof Error ? error.message : 'Unknown error';
          setNotification({ message: `Failed to save: ${msg}`, type: 'error' });
      }
  }, [persistedState]);

  const handleAnalyze = useCallback(async (codeToAnalyze: string) => {
    if (!codeToAnalyze.trim().replace(/\$[123]/g, '')) {
        setError("Cannot analyze an empty program.");
        setAnalysisResult(null);
        return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const result = await analyzeCncCode(codeToAnalyze);
      setAnalysisResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const triggerAnalysis = useCallback(() => {
    handleAnalyze(persistedState.editorState.code);
  }, [persistedState.editorState.code, handleAnalyze]);

  const handleInsertTemplate = useCallback((template: string) => {
    isDirtyRef.current = true;
    editorRef.current?.insertText(template);
  }, []);
  
  const handleCodeChange = useCallback((newCode: string) => {
    isDirtyRef.current = true;
    setPersistedState(prev => ({ 
      ...prev,
      editorState: { ...prev.editorState, code: newCode }
    }));
  }, []);

  const handleApplySuggestion = useCallback((originalCode: string, suggestedCode: string) => {
    isDirtyRef.current = true;
    const newFullCode = persistedState.editorState.code.replace(originalCode, () => suggestedCode);
    setPersistedState(prev => ({
      ...prev,
      editorState: { ...prev.editorState, code: newFullCode }
    }));
    setTimeout(() => handleAnalyze(newFullCode), 100);
  }, [persistedState.editorState.code, handleAnalyze]);

  const handleSendChatMessage = useCallback(async (message: string) => {
    const userMessage: ChatMessage = { role: 'user', content: message };
    setChatHistory(prev => [...prev, userMessage]);
    setIsChatLoading(true);
    const knowledgeContext = persistedState.knowledgeBaseFiles.map(f => `### From File: ${f.name}\n\n${f.content}`).join('\n\n---\n\n');
    try {
      const responseContent = await sendChatMessage(message, persistedState.editorState.code, knowledgeContext);
      const modelMessage: ChatMessage = { role: 'model', content: responseContent };
      setChatHistory(prev => [...prev, modelMessage]);
    } catch (err) {
        const errorMessage: ChatMessage = { role: 'model', content: `Sorry, I encountered an error. ${err instanceof Error ? err.message : 'Unknown error'}` };
        setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  }, [persistedState.editorState.code, persistedState.knowledgeBaseFiles]);

  const resetState = useCallback(() => {
    setAnalysisResult(null);
    setError(null);
    setChatHistory([]);
    setGeneratedCode(null);
    setGeneratorError(null);
    setActiveTab('visualization');
  }, []);

  const handleNewFile = useCallback(() => {
    isDirtyRef.current = true;
    setPersistedState(prev => ({
      ...prev,
      editorState: { code: '', fileName: 'Untitled.nc' },
      blueprintData: null 
    }));
    resetState();
  }, [resetState]);

  const handleOpenFile = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.nc,.txt,.gcode,.prg';
    input.onchange = (event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          isDirtyRef.current = true;
          setPersistedState(prev => ({
            ...prev,
            editorState: { code: content, fileName: file.name },
            blueprintData: null 
          }));
          resetState();
        };
        reader.readAsText(file);
      }
    };
    input.click();
  }, [resetState]);

  const handleSaveFile = useCallback((fileName: string) => {
    if (!fileName) return; 
    const blob = new Blob([persistedState.editorState.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    let finalFileName = fileName;
    if (!/\.(nc|txt|gcode|prg)$/i.test(fileName)) {
      finalFileName = `${fileName}.nc`;
    } 
    a.download = finalFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    isDirtyRef.current = true;
    setPersistedState(prev => ({
      ...prev,
      editorState: { ...prev.editorState, fileName: finalFileName }
    }));
  }, [persistedState.editorState.code]);

  const handleGenerateCode = useCallback(async (prompt: string) => {
    setIsGenerating(true);
    setGeneratorError(null);
    setGeneratedCode(null);
    const knowledgeContext = persistedState.knowledgeBaseFiles.map(f => `### From File: ${f.name}\n\n${f.content}`).join('\n\n---\n\n');
    try {
        const result = await generateCncCode(prompt, persistedState.editorState.code, knowledgeContext);
        setGeneratedCode(result);
    } catch (err) {
        setGeneratorError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsGenerating(false);
    }
  }, [persistedState.editorState.code, persistedState.knowledgeBaseFiles]);

  const handleInsertGeneratedCode = useCallback((codeToInsert: string) => {
      isDirtyRef.current = true;
      editorRef.current?.insertText(codeToInsert);
  }, []);

  const handleReplaceGeneratedCode = useCallback((codeToInsert: string) => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
        ...prev,
        editorState: { ...prev.editorState, code: codeToInsert }
      }));
      resetState();
  }, [resetState]);
  
  const handleFormatCode = useCallback(async () => {
    if (!persistedState.editorState.code.trim()) {
        setError("Cannot format an empty program.");
        return;
    }
    setIsFormatting(true);
    setError(null);
    try {
        const formatted = await formatCncCode(persistedState.editorState.code);
        isDirtyRef.current = true;
        setPersistedState(prev => ({
          ...prev,
          editorState: { ...prev.editorState, code: formatted }
        }));
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown formatting error occurred.');
        console.error(err);
    } finally {
        setIsFormatting(false);
    }
  }, [persistedState.editorState.code]);

  const handleSaveAsTemplate = useCallback((name: string) => {
    const selectedCode = editorRef.current?.getSelectedText();
    if (!selectedCode || !selectedCode.trim()) {
        setError("Please select some code in the editor to save as a template.");
        setTimeout(() => setError(null), 3000);
        return;
    }
    isDirtyRef.current = true;
    const newTemplate: CustomTemplate = { name, code: selectedCode };
    setPersistedState(prev => ({
      ...prev,
      customTemplates: [...prev.customTemplates, newTemplate]
    }));
  }, []);

  const handleFileUpload = useCallback(async (files: FileList) => {
    setIsProcessingFiles(true);
    setError(null);
    try {
        const newFiles = await processFiles(files);
        let filesAddedCount = 0;
        isDirtyRef.current = true;
        setPersistedState(prev => {
            const currentFiles = prev.knowledgeBaseFiles;
            const updatedFiles = [...currentFiles];
            newFiles.forEach(newFile => {
                if (!updatedFiles.some(existingFile => existingFile.name === newFile.name)) {
                    updatedFiles.push(newFile);
                    filesAddedCount++;
                }
            });
            if (filesAddedCount > 0) {
                setNotification({ message: `${filesAddedCount} file(s) processed and added to knowledge base.`, type: 'success' });
            } else if (newFiles.length > 0) {
                 setNotification({ message: 'Selected files are already in the knowledge base.', type: 'success' });
            }
            return { ...prev, knowledgeBaseFiles: updatedFiles };
        });
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to process one or more files.";
        setError(errorMessage);
        setNotification({ message: errorMessage, type: 'error' });
        console.error(err);
    } finally {
        setIsProcessingFiles(false);
    }
  }, []);

  const handleDeleteKnowledgeFile = useCallback((fileName: string) => {
    isDirtyRef.current = true;
    setPersistedState(prev => ({
      ...prev,
      knowledgeBaseFiles: prev.knowledgeBaseFiles.filter(f => f.name !== fileName)
    }));
  }, []);

  const handleClearKnowledgeBase = useCallback((() => {
    isDirtyRef.current = true;
    setPersistedState(prev => ({ ...prev, knowledgeBaseFiles: [] }));
  }), []);
  
  const handleBlueprintUpdate = useCallback((data: BlueprintAnalysisResult) => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
          ...prev,
          blueprintData: data
      }));
  }, []);

  const handleBlueprintCodeApply = useCallback((code: string) => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
          ...prev,
          editorState: { ...prev.editorState, code: code }
      }));
      setAnalysisResult(null);
      setGeneratedCode(null);
      setNotification({ message: 'Blueprint code transferred to editor.', type: 'success' });
  }, []);

  const handleModelAnalysis = async (file: File, preferences: ModelAnalysisPreferences) => {
  setIsLoading(true);
  try {
    let result;
    if (preferences.mode === 'cloud-ai') {
      const base64 = await fileToBase64(file);
      const fileType = file.name.split('.').pop() || 'step';
      result = await analyze3DModel(base64, fileType, file.name, preferences);
    } else {
      result = await analyze3DModel(file, '', file.name, preferences);
    }
    setModelAnalysisResult(result);
    setActiveTab('model');
  } catch (error) {
    console.error('Model analysis failed:', error);
    alert('Failed to analyze 3D model. Please try again.');
  } finally {
    setIsLoading(false);
  }
};
  
  const handleSaveSubprogram = useCallback((sub: Subprogram) => {
      isDirtyRef.current = true;
      setPersistedState(prev => {
          const existingIdx = prev.subprograms.findIndex(s => s.id === sub.id);
          const newSubs = [...prev.subprograms];
          if (existingIdx >= 0) {
              newSubs[existingIdx] = sub;
          } else {
              newSubs.push(sub);
          }
          return { ...prev, subprograms: newSubs };
      });
  }, []);

  const handleDeleteSubprogram = useCallback((id: string) => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
          ...prev,
          subprograms: prev.subprograms.filter(s => s.id !== id)
      }));
  }, []);

  const handleInsertSubprogramCall = useCallback((progNum: string) => {
      isDirtyRef.current = true;
      editorRef.current?.insertText(`M98 P${progNum}`);
      setIsSubprogramManagerOpen(false);
  }, []);

  const handleInsertSubprogramDefinition = useCallback((codeBlock: string) => {
      isDirtyRef.current = true;
      editorRef.current?.insertText(codeBlock);
      setIsSubprogramManagerOpen(false);
  }, []);

  const toggleTheme = useCallback(() => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
          ...prev,
          theme: prev.theme === 'light' ? 'dark' : 'light'
      }));
  }, []);

  
  
  const getSeverityIcon = (severity: 'error' | 'warning' | 'info') => {
    switch (severity) {
      case 'error': return <ErrorIcon className="w-5 h-5 text-red-500" />;
      case 'warning': return <WarningIcon className="w-5 h-5 text-yellow-500" />;
      case 'info': return <InfoIcon className="w-5 h-5 text-blue-400" />;
      default: return null;
    }
  };

  if (isRestoring) {
      return (
        <div className="flex flex-col h-screen bg-gray-900 text-gray-200 font-sans items-center justify-center">
             <LoadingIcon className="w-16 h-16 text-cyan-400 mb-4" />
             <h2 className="text-xl font-semibold text-white">Restoring Workspace...</h2>
             <p className="text-sm text-gray-400 mt-2">Loading your program and knowledge base from the database.</p>
        </div>
      );
  }
  
  
  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-200 font-sans">
      <header className="bg-gray-800 border-b border-gray-700 p-3 relative flex items-center justify-between shadow-md h-16">
        <div className="flex items-center space-x-3">
          <CodeIcon className="w-8 h-8 text-cyan-400" />
          <h1 className="text-lg md:text-xl font-bold text-white">Mazak HCN5000 FMS Program Analyzer</h1>
        </div>
        <div className="w-8"></div> 
      </header>
      
      <Toolbar 
        onAnalyze={triggerAnalysis} 
        onInsertTemplate={handleInsertTemplate} 
        isLoading={isLoading} 
        isFormatting={isFormatting}
        onNewFile={handleNewFile}
        onOpenFile={handleOpenFile}
        onSaveFile={handleSaveFile}
        onManualSave={handleManualSave}
        onFormatCode={handleFormatCode}
        customTemplates={persistedState.customTemplates}
        onSaveTemplate={handleSaveAsTemplate}
        saveStatus={saveStatus}
        onFindReplace={() => editorRef.current?.triggerFind()}
        onToggleMacros={() => setIsSubprogramManagerOpen(true)}
    	theme={persistedState.theme}
      />
      
      <SubprogramManager
          isOpen={isSubprogramManagerOpen}
          onClose={() => setIsSubprogramManagerOpen(false)}
          subprograms={persistedState.subprograms}
          onSaveSubprogram={handleSaveSubprogram}
          onDeleteSubprogram={handleDeleteSubprogram}
          onInsertCall={handleInsertSubprogramCall}
          onInsertDefinition={handleInsertSubprogramDefinition}
      />

      
      <main className="flex-grow flex flex-col md:flex-row p-4 gap-4 overflow-hidden">
        <div className={`flex flex-col min-h-0 transition-all duration-300 ${isEditorMaximized ? 'w-full' : 'w-full md:w-1/2'}`}>
          <CNCEditor 
            ref={editorRef}
            code={persistedState.editorState.code} 
            setCode={handleCodeChange}
            validationErrors={analysisResult?.validationErrors || []}
            fileName={persistedState.editorState.fileName}
            theme={persistedState.theme}
            onToggleTheme={toggleTheme}
            isMaximized={isEditorMaximized}
            onToggleMaximize={() => setIsEditorMaximized(!isEditorMaximized)}
          />
        </div>
        
        <div className={`flex-col bg-gray-800 rounded-lg shadow-lg border border-gray-700 overflow-hidden min-h-0 transition-all duration-300 ${isEditorMaximized ? 'hidden' : 'w-full md:w-1/2 flex'}`}>
          {isLoading && !analysisResult ? (
            <AnalysisProgress />
          ) : error ? (
            <div className="flex items-center justify-center h-full text-red-400 flex-col p-4">
               <ErrorIcon className="w-12 h-12 mb-4" />
              <p className="font-semibold">Operation Failed</p>
              <p className="text-center text-sm mt-2">{error}</p>
            </div>
          ) : (
            <>
              <div className="flex border-b border-gray-700 flex-wrap">
                 {/* Tabs Buttons ... */}
                 <button 
                  onClick={() => setActiveTab('visualization')}
                  disabled={!analysisResult}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 disabled:text-gray-500 disabled:cursor-not-allowed min-w-[80px] ${activeTab === 'visualization' ? 'bg-gray-700 text-cyan-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  Toolpath
                </button>
                <button 
                  onClick={() => setActiveTab('simulation')}
                  disabled={!analysisResult}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 disabled:text-gray-500 disabled:cursor-not-allowed min-w-[80px] ${activeTab === 'simulation' ? 'bg-gray-700 text-cyan-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  <div className="flex items-center justify-center">
                    <CubeIcon className="w-4 h-4 mr-2" />
                    3D Sim
                  </div>
                </button>
                <button 
                  onClick={() => setActiveTab('analysis')}
                  disabled={!analysisResult}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 disabled:text-gray-500 disabled:cursor-not-allowed min-w-[80px] ${activeTab === 'analysis' ? 'bg-gray-700 text-cyan-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  Analysis {isLoading && <span className="text-xs">(Updating...)</span>}
                </button>
                 <button 
                  onClick={() => setActiveTab('assistant')}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 min-w-[80px] ${activeTab === 'assistant' ? 'bg-gray-700 text-cyan-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  <div className="flex items-center justify-center">
                    <ChatBubbleIcon className="w-4 h-4 mr-2" />
                    Assistant
                  </div>
                </button>
                <button 
                  onClick={() => setActiveTab('generator')}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 min-w-[80px] ${activeTab === 'generator' ? 'bg-gray-700 text-purple-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  <div className="flex items-center justify-center">
                    <SparklesIcon className="w-4 h-4 mr-2" />
                    Generator
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('knowledge')}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 min-w-[80px] ${activeTab === 'knowledge' ? 'bg-gray-700 text-green-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  <div className="flex items-center justify-center">
                    <KnowledgeIcon className="w-4 h-4 mr-2" />
                    Knowledge
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('blueprint')}
                  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 min-w-[80px] ${activeTab === 'blueprint' ? 'bg-gray-700 text-blue-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
                >
                  <div className="flex items-center justify-center">
                    <BlueprintIcon className="w-4 h-4 mr-2" />
                    Blueprint
                  </div>
                </button>
                  <button
  onClick={() => setActiveTab('model')}
  className={`flex-1 p-3 text-sm font-medium transition-colors duration-200 min-w-[80px] ${activeTab === 'model' ? 'bg-gray-700 text-orange-400' : 'bg-gray-800 hover:bg-gray-700/50'}`}
>
  <div className="flex items-center justify-center">
    <CubeIcon className="w-4 h-4 mr-2" />
    3D Model
  </div>
</button>
              </div>
              <div className="flex-grow overflow-y-auto">
                {activeTab === 'visualization' && (
    analysisResult ? (
        <div className="flex items-center justify-center h-full flex-col text-gray-500 p-4">
            <AnalyticsIcon className="w-16 h-16 mb-4" />
            <h2 className="text-xl font-semibold">3D Visualization Coming Soon</h2>
            <p className="mt-2 text-center">Mazak 5-axis toolpath visualization is under development.</p>
        </div>
    ) :
                    <div className="flex items-center justify-center h-full flex-col text-gray-500 p-4">
                        <AnalyticsIcon className="w-16 h-16 mb-4" />
                        <h2 className="text-xl font-semibold">Run Analysis First</h2>
                        <p className="mt-2 text-center">Analyze a program to view its toolpath.</p>
                    </div>
                )}
                 {activeTab === 'simulation' && (
    analysisResult ? (
        <div className="flex items-center justify-center h-full flex-col text-gray-500 p-4">
            <CubeIcon className="w-16 h-16 mb-4" />
            <h2 className="text-xl font-semibold">3D Simulation Coming Soon</h2>
            <p className="mt-2 text-center">Mazak HCN5000 simulation is under development.</p>
        </div>
    ) :
                    <div className="flex items-center justify-center h-full flex-col text-gray-500 p-4">
                        <CubeIcon className="w-16 h-16 mb-4" />
                        <h2 className="text-xl font-semibold">Run Analysis First</h2>
                        <p className="mt-2 text-center">Analyze a program to view the 3D simulation.</p>
                    </div>
                )}
                {activeTab === 'analysis' && (
                    analysisResult ? <AnalysisPanel result={analysisResult} onApplySuggestion={handleApplySuggestion} fullCode={persistedState.editorState.code} /> :
                    <div className="flex items-center justify-center h-full flex-col text-gray-500 p-4">
                        <AnalyticsIcon className="w-16 h-16 mb-4" />
                        <h2 className="text-xl font-semibold">Run Analysis First</h2>
                        <p className="mt-2 text-center">Analyze a program to view its results.</p>
                    </div>
                )}
                {activeTab === 'assistant' && <AssistantPanel history={chatHistory} isLoading={isChatLoading} onSendMessage={handleSendChatMessage} knowledgeFileCount={persistedState.knowledgeBaseFiles.length} />}
                {activeTab === 'generator' && (
                    <GeneratorPanel
                        isLoading={isGenerating}
                        generatedCode={generatedCode}
                        error={generatorError}
                        onGenerate={handleGenerateCode}
                        onInsert={handleInsertGeneratedCode}
                        onReplace={handleReplaceGeneratedCode}
                        knowledgeFileCount={persistedState.knowledgeBaseFiles.length}
                    />
                )}
                {activeTab === 'knowledge' && (
                    <KnowledgeBasePanel
                        files={persistedState.knowledgeBaseFiles}
                        onFileUpload={handleFileUpload}
                        onDeleteFile={handleDeleteKnowledgeFile}
                        onClearAll={handleClearKnowledgeBase}
                        isProcessing={isProcessingFiles}
                    />
                )}
                {activeTab === 'blueprint' && (
                    <BlueprintPanel 
                        onApplyCode={handleBlueprintCodeApply}
                        initialData={persistedState.blueprintData}
                        onDataUpdate={handleBlueprintUpdate}
                    />
                )}

		{activeTab === 'model' && (
  <ModelUploadPanel
    onAnalyze={handleModelAnalysis}
    result={modelAnalysisResult}
    isLoading={isLoading}
    onInsertToEditor={(code) => {
      isDirtyRef.current = true;
      setPersistedState(prev => ({
        ...prev,
        editorState: { ...prev.editorState, code }
      }));
      setActiveTab('editor');
    }}
  />
)}
              </div>
            </>
          )}
        </div>
      </main>
      
      {analysisResult && (
        <footer className="bg-gray-800 border-t border-gray-700 px-4 py-2 text-sm flex items-center justify-between">
            <div className="flex items-center space-x-2">
            {analysisResult.collisionWarnings?.length > 0 ? (
                <>
                <ErrorIcon className="w-5 h-5 text-red-500" />
                <span className="font-bold text-red-400">Potential Collision Detected!</span>
                </>
            ) : (
                <>
                {getSeverityIcon(analysisResult.validationErrors.length > 0 ? 'error' : 'info')}
                <span>{analysisResult.isValid ? 'Program is valid' : `Found ${analysisResult.validationErrors.length} issues`}</span>
                </>
            )}
            </div>
            <div className="text-gray-400">
                Cycle Time: <span className="font-semibold text-white">{analysisResult.cycleTimeSeconds.toFixed(2)}s</span>
            </div>
        </footer>
      )}

      {notification && (
        <div className={`fixed top-5 right-5 z-50 p-4 rounded-lg shadow-lg animate-fade-in flex items-center
          ${notification.type === 'success' ? 'bg-green-600' : notification.type === 'error' ? 'bg-red-700' : 'bg-gray-700'} text-white`}>
            {notification.type === 'success' ? <InfoIcon className="w-6 h-6 mr-3" /> : <InfoIcon className="w-6 h-6 mr-3" />}
          <span className="font-medium">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="ml-4 -mr-1 p-1 hover:bg-white/20 rounded-full leading-none">&times;</button>
        </div>
      )}
    </div>
  );
};

export default App;
