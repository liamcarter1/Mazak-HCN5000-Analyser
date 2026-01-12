
import React, { useImperativeHandle, forwardRef } from 'react';
import { SingleEditorView } from './SingleEditorView';
import type { ValidationError, CNCEditorRef } from '../types';
import { SunIcon, MoonIcon, MaximizeIcon, MinimizeIcon } from './IconComponents';
interface CNCEditorProps {
    code: string;
    setCode: (code: string) => void;
    validationErrors: ValidationError[];
    fileName: string;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    isMaximized: boolean;
    onToggleMaximize: () => void;
}
export const CNCEditor = forwardRef<CNCEditorRef, CNCEditorProps>(({
    code,
    setCode,
    validationErrors,
    fileName,
    theme,
    onToggleTheme,
    isMaximized,
    onToggleMaximize
}, ref) => {
    const editorRef = React.useRef<CNCEditorRef>(null);
    const [editorInstance, setEditorInstance] = React.useState<any | null>(null);
    const handleCodeChange = (newContent: string) => {
        const upperContent = newContent.toUpperCase();
        setCode(upperContent);
    };
    useImperativeHandle(ref, () => ({
        insertText: (text: string) => {
            editorRef.current?.insertText(text);
        },
        getSelectedText: (): string => {
            return editorRef.current?.getSelectedText() || '';
        },
        triggerFind: () => {
            if (editorInstance) {
                editorInstance.trigger('source', 'actions.find', null);
                editorInstance.focus();
            }
        }
    }));
    return (
        <div className="flex flex-col h-full bg-gray-900">
            <div className={`px-4 py-2 border-b flex items-center justify-between rounded-t-lg ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-300'}`}>
                <div className="flex items-center space-x-3">
                    <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>
                        G-Code Editor
                    </h2>
                    <div className="flex items-center space-x-1">
                        <button
                            onClick={onToggleTheme}
                            className="p-1.5 rounded-full hover:bg-gray-500/20 transition-colors duration-200"
                            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        >
                            {theme === 'dark' ? <SunIcon className="w-5 h-5 text-yellow-400" /> : <MoonIcon className="w-5 h-5 text-gray-500" />}
                        </button>
                        <button
                            onClick={onToggleMaximize}
                            className="p-1.5 rounded-full hover:bg-gray-500/20 transition-colors duration-200"
                            title={isMaximized ? "Minimize Editor" : "Maximize Editor"}
                        >
                            {isMaximized ? (
                                <MinimizeIcon className={`w-5 h-5 ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`} />
                            ) : (
                                <MaximizeIcon className={`w-5 h-5 ${theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600'}`} />
                            )}
                        </button>
                    </div>
                </div>
                {fileName && (
                    <span className={`text-sm px-3 py-1 rounded-full truncate max-w-[50%] ${theme === 'dark' ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'}`}>
                        {fileName}
                    </span>
                )}
            </div>
            <div className={`flex-grow p-2 min-h-0 ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
                <SingleEditorView
                    ref={editorRef}
                    code={code}
                    onCodeChange={handleCodeChange}
                    title="Mazak HCN5000 Program"
                    validationErrors={validationErrors}
                    onFocus={() => { }}
                    onEditorDidMount={(editor) => setEditorInstance(editor)}
                    onScroll={() => { }}
                    theme={theme}
                />
            </div>
        </div>
    );
});
