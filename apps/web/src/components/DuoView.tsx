'use client';

import { useState, useCallback, useEffect, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { CSNDocument } from '@canvas/csn';

const CodeEditor = dynamic(() => import('./CodeEditor'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center h-full text-slate-500">
            <p>Loading editor...</p>
        </div>
    ),
});

type TabId = 'csn' | 'excalidraw';

const TAB_LABELS: Record<TabId, string> = {
    csn: 'CSN (Semantic)',
    excalidraw: 'Excalidraw (Visual)',
};

const MIN_SPLIT = 30;
const MAX_SPLIT = 70;

interface DuoViewProps {
    diagramSlot: ReactNode;
    csn?: CSNDocument;
    excalidrawElements?: any[];
}

export default function DuoView({ diagramSlot, csn, excalidrawElements }: DuoViewProps) {
    const [splitPosition, setSplitPosition] = useState(60);
    const [isDragging, setIsDragging] = useState(false);
    const [activeTab, setActiveTab] = useState<TabId>('csn');

    const handleMouseMove = useCallback((e: MouseEvent) => {
        const pct = (e.clientX / window.innerWidth) * 100;
        setSplitPosition(Math.max(MIN_SPLIT, Math.min(MAX_SPLIT, pct)));
    }, []);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
    }, []);

    useEffect(() => {
        if (!isDragging) return;

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, handleMouseMove, handleMouseUp]);

    const codeContent = activeTab === 'csn'
        ? JSON.stringify(csn ?? {}, null, 2)
        : JSON.stringify(excalidrawElements ?? [], null, 2);

    const hasData = csn !== undefined || excalidrawElements !== undefined;

    return (
        <div className="flex w-full h-full">
            {/* Diagram Panel */}
            <div className="relative overflow-hidden" style={{ width: `${splitPosition}%` }}>
                {diagramSlot}
            </div>

            {/* Resizer */}
            <div
                className={`w-1 cursor-col-resize transition-colors ${isDragging ? 'bg-blue-500' : 'bg-slate-700 hover:bg-blue-500'
                    }`}
                onMouseDown={() => setIsDragging(true)}
            />

            {/* Code Panel */}
            <div className="relative bg-slate-900 flex flex-col" style={{ width: `${100 - splitPosition}%` }}>
                {/* Tab Bar */}
                <div className="flex border-b border-slate-700 bg-slate-800">
                    {(['csn', 'excalidraw'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab
                                ? 'bg-slate-900 text-white border-b-2 border-blue-500'
                                : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            {TAB_LABELS[tab]}
                        </button>
                    ))}
                </div>

                {/* Code Content */}
                <div className="flex-1 overflow-hidden">
                    {hasData ? (
                        <CodeEditor value={codeContent} language="json" readOnly />
                    ) : (
                        <div className="flex items-center justify-center h-full text-slate-500">
                            <p>No diagram data yet. Create a diagram to see the code.</p>
                        </div>
                    )}
                </div>

                {/* Stats Footer */}
                {csn && (
                    <div className="border-t border-slate-700 bg-slate-800 px-4 py-2 text-xs text-slate-400">
                        <div className="flex gap-4">
                            <span>Nodes: {Object.keys(csn.nodes || {}).length}</span>
                            <span>Edges: {Object.keys(csn.edges || {}).length}</span>
                            {csn.groups && <span>Groups: {Object.keys(csn.groups).length}</span>}
                            {excalidrawElements && <span>Elements: {excalidrawElements.length}</span>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
