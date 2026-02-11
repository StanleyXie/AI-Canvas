'use client';

import { useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { CSNDocument } from '@canvas/csn';
import { csnToExcalidraw, excalidrawToCSN } from '@canvas/transformer';
import ChatPanel from '../components/ChatPanel';
import DuoView from '../components/DuoView';

const ExcalidrawCanvas = dynamic(() => import('../components/ExcalidrawCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-screen bg-slate-900 text-white">
      <p className="text-xl font-medium">Initializing Excalidraw...</p>
    </div>
  ),
});

interface SaveStatus {
  message: string;
  type: 'success' | 'error';
}

export default function Home() {
  const [csn, setCsn] = useState<CSNDocument | undefined>();
  const [elements, setElements] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [diagramId, setDiagramId] = useState('default-diagram');
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);

  const excalidrawData = useMemo(
    () => (csn ? csnToExcalidraw(csn) : undefined),
    [csn],
  );

  function handleDiagramUpdate(newElements: any[], newCsn: CSNDocument): void {
    setCsn(newCsn);
    setElements(newElements);
  }

  const handleCanvasChange = useCallback((newElements: any[], appState: any) => {
    setElements(newElements);
    try {
      setCsn(excalidrawToCSN({
        type: "excalidraw",
        version: 2,
        source: "canvas-web",
        elements: newElements,
        appState: {
          viewBackgroundColor: appState?.viewBackgroundColor ?? "#ffffff",
          ...appState,
        },
        files: {},
      }));
    } catch (err) {
      console.error('[Page] Failed to sync CSN from manual edit:', err);
    }
  }, []);

  async function handleSave(): Promise<void> {
    if (!csn || elements.length === 0 || isSaving) return;

    setIsSaving(true);
    setSaveStatus(null);

    try {
      const response = await fetch('/api/diagrams/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: diagramId,
          csn,
          excalidraw: { elements },
          prompt: 'Manual Save',
        }),
      });

      if (!response.ok) throw new Error('Save failed');

      setSaveStatus({ message: 'Saved!', type: 'success' });
    } catch (err) {
      console.error('[Page] Save error:', err);
      setSaveStatus({ message: 'Failed to save', type: 'error' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }

  return (
    <main className="w-full h-screen overflow-hidden relative">
      <DuoView
        diagramSlot={
          <ExcalidrawCanvas
            initialData={excalidrawData}
            onChange={handleCanvasChange}
          />
        }
        csn={csn}
        excalidrawElements={elements}
      />

      <ChatPanel onDiagramUpdate={handleDiagramUpdate} currentContext={csn} />

      {/* Persistence UI */}
      <div className="fixed top-4 left-4 z-[1000] space-y-2 pointer-events-none">
        <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 p-4 rounded-xl shadow-2xl pointer-events-auto">
          <h1 className="text-white font-bold text-lg leading-tight">Human-AI Canvas</h1>
          <p className="text-slate-400 text-sm mt-1">Iterative Architecture Design</p>

          <div className="mt-4 space-y-2">
            <input
              type="text"
              value={diagramId}
              onChange={(e) => setDiagramId(e.target.value)}
              placeholder="Diagram name"
              className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded border border-slate-600 focus:outline-none focus:border-blue-500"
            />
            <div className="flex gap-2 items-center">
              <button
                onClick={handleSave}
                disabled={!csn || isSaving}
                className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-bold py-2 px-4 rounded transition-colors"
              >
                {isSaving ? 'Saving...' : 'Save Version'}
              </button>
              {saveStatus && (
                <div className={`text-xs font-medium ${saveStatus.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                  {saveStatus.message}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
