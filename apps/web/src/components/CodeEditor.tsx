'use client';

import { useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import type { editor } from 'monaco-editor';

interface CodeEditorProps {
    value: string;
    language: 'json';
    readOnly?: boolean;
    onChange?: (value: string | undefined) => void;
    onValidate?: (markers: editor.IMarker[]) => void;
}

export default function CodeEditor({
    value,
    language,
    readOnly = true,
    onChange,
    onValidate,
}: CodeEditorProps) {
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const [errorCount, setErrorCount] = useState(0);

    function handleMount(ed: editor.IStandaloneCodeEditor): void {
        editorRef.current = ed;
    }

    function handleValidation(markers: editor.IMarker[]): void {
        setErrorCount(markers.length);
        onValidate?.(markers);
    }

    function formatDocument(): void {
        editorRef.current?.getAction('editor.action.formatDocument')?.run();
    }

    return (
        <div className="relative h-full flex flex-col">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700">
                <div className="flex items-center gap-2">
                    {errorCount > 0 ? (
                        <div className="flex items-center gap-2 text-red-400 text-xs">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                            <span>{errorCount} error{errorCount > 1 ? 's' : ''}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-green-400 text-xs">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span>Valid JSON</span>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={formatDocument}
                        className="px-3 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-white rounded transition-colors"
                        title="Format Document (Shift+Alt+F)"
                    >
                        Format
                    </button>
                    {!readOnly && <span className="text-xs text-slate-400">Editable</span>}
                </div>
            </div>

            {/* Editor */}
            <div className="flex-1">
                <Editor
                    height="100%"
                    language={language}
                    value={value}
                    onChange={onChange}
                    onMount={handleMount}
                    onValidate={handleValidation}
                    theme="vs-dark"
                    options={{
                        readOnly,
                        minimap: { enabled: false },
                        fontSize: 12,
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        automaticLayout: true,
                        formatOnPaste: true,
                        formatOnType: true,
                        tabSize: 2,
                        folding: true,
                        showFoldingControls: 'always',
                        bracketPairColorization: { enabled: true },
                        guides: { bracketPairs: true, indentation: true },
                        suggest: { showWords: !readOnly },
                        quickSuggestions: !readOnly,
                        hover: { enabled: true },
                        contextmenu: true,
                        scrollbar: {
                            useShadows: false,
                            verticalScrollbarSize: 10,
                            horizontalScrollbarSize: 10,
                        },
                    }}
                />
            </div>
        </div>
    );
}
