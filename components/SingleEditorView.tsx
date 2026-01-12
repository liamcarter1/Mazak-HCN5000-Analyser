import React, { useRef, useImperativeHandle, forwardRef, useEffect } from 'react';
import Editor, { useMonaco } from '@monaco-editor/react';
import type { ValidationError, CNCEditorRef } from '../types';
import { citizenCncLanguageId, registerCitizenCncLanguage } from '../services/syntaxHighlighter';
import { registerCitizenCncCompletionProvider } from '../services/completionProvider';
import { updateEditorMarkers } from '../services/validationService';
import { LoadingIcon } from './IconComponents';

interface SingleEditorViewProps {
  code: string;
  onCodeChange: (code: string) => void;
  title: string;
  validationErrors: ValidationError[];
  onFocus: () => void;
  onEditorDidMount: (editor: any) => void;
  onScroll?: () => void;
  theme: 'light' | 'dark';
}

export const SingleEditorView = forwardRef<CNCEditorRef, SingleEditorViewProps>(({ code, onCodeChange, title, validationErrors, onFocus, onEditorDidMount, onScroll, theme = 'dark' }, ref) => {
  const monaco = useMonaco();
  const editorRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    insertText: (text: string) => {
      const editor = editorRef.current;
      if (!editor) return;
      const selection = editor.getSelection();
      if (!selection) return;
      const op = { range: selection, text, forceMoveMarkers: true };
      editor.executeEdits('inserter', [op]);
      editor.focus();
    },
    getSelectedText: (): string => {
      const editor = editorRef.current;
      if (!editor) return '';
      const selection = editor.getSelection();
      return selection ? editor.getModel()?.getValueInRange(selection) || '' : '';
    },
    triggerFind: () => {
      const editor = editorRef.current;
      if (editor) {
        editor.trigger('source', 'actions.find', null);
        editor.focus();
      }
    }
  }));

  useEffect(() => {
    if (monaco && editorRef.current) {
      updateEditorMarkers(monaco, editorRef.current, validationErrors);
    }
  }, [validationErrors, monaco]);
  
  // IMPORTANT: Re-attach scroll listener when onScroll changes to avoid stale closures
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && onScroll) {
        const disposable = editor.onDidScrollChange(onScroll);
        return () => {
            disposable.dispose();
        };
    }
  }, [onScroll]);

  // Ensure theme updates dynamically if prop changes after mount (e.g. toggle switch)
  useEffect(() => {
      if (monaco) {
          const targetTheme = theme === 'dark' ? 'citizen-dark' : 'citizen-light';
          monaco.editor.setTheme(targetTheme);
      }
  }, [monaco, theme]);

  // CRITICAL FIX: Register language and theme BEFORE mount to prevent flash of default white theme
  const handleEditorWillMount = (monacoInstance: any) => {
      registerCitizenCncLanguage(monacoInstance);
      registerCitizenCncCompletionProvider(monacoInstance);
      
      // Force apply the correct theme immediately before rendering
      const targetTheme = theme === 'dark' ? 'citizen-dark' : 'citizen-light';
      monacoInstance.editor.setTheme(targetTheme);
  };

  const handleEditorMount = (editor: any) => {
    editorRef.current = editor;
    editor.onDidFocusEditorWidget(onFocus);
    if (onEditorDidMount) {
      onEditorDidMount(editor);
    }
  };
  
  // Determine colors based on theme for the container header/borders
  const isDark = theme !== 'light';
  
  const containerBg = isDark ? 'bg-gray-800' : 'bg-white';
  const headerBg = isDark ? 'bg-gray-700/50' : 'bg-gray-100';
  const borderColor = isDark ? 'border-gray-700' : 'border-gray-200';
  const titleColor = isDark ? 'text-white' : 'text-gray-800';

  return (
    <div className={`flex flex-col h-full ${containerBg} rounded-lg shadow-inner border ${borderColor} overflow-hidden flex-1`}>
      <div className={`${headerBg} px-3 py-1.5 border-b ${borderColor}`}>
        <h3 className={`text-md font-semibold ${titleColor}`}>{title}</h3>
      </div>
      <div className="flex-grow relative">
        <Editor
          height="100%"
          language={citizenCncLanguageId}
          theme={isDark ? 'citizen-dark' : 'citizen-light'}
          value={code}
          onChange={(value) => onCodeChange(value || '')}
          beforeMount={handleEditorWillMount} 
          onMount={handleEditorMount}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'Menlo, Monaco, "Courier New", monospace',
            scrollBeyondLastLine: false,
            wordWrap: 'off', 
            automaticLayout: true,
            glyphMargin: false,
            folding: false,
            lineNumbers: 'on',
            lineDecorationsWidth: 8,
            lineNumbersMinChars: 3,
            renderLineHighlight: 'gutter',
            scrollbar: {
                vertical: 'auto',
                horizontal: 'auto'
            },
            'semanticHighlighting.enabled': true,
             quickSuggestions: {
              other: true,
              comments: true,
              strings: true
            },
          }}
          loading={<LoadingIcon className="w-10 h-10 text-cyan-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />}
        />
      </div>
    </div>
  );
});