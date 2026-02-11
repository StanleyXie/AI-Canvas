'use client';

import dynamic from 'next/dynamic';

const ExcalidrawCanvas = dynamic(() => import('../../components/ExcalidrawCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-screen bg-slate-900 text-white">
      <p className="text-xl font-medium">Initializing Excalidraw...</p>
    </div>
  ),
});

export default function TestPage() {
  return (
    <main className="w-full h-screen overflow-hidden">
      <ExcalidrawCanvas snapshotUrl="/diagram-test.json" />

      {/* Floating UI overlay */}
      <div className="fixed top-4 left-4 z-[1000] pointer-events-none">
        <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 p-4 rounded-xl shadow-2xl pointer-events-auto">
          <h1 className="text-white font-bold text-lg leading-tight">Test: Excalidraw Renderer</h1>
          <p className="text-slate-400 text-sm mt-1">GROUPED_ARCHITECTURE fixture</p>
        </div>
      </div>

      <div className="fixed bottom-4 right-4 z-[1000] pointer-events-none">
        <div className="bg-green-600 border border-green-500 text-white px-4 py-2 rounded-full shadow-lg font-medium text-sm pointer-events-auto">
          GROUPED_ARCHITECTURE fixture
        </div>
      </div>
    </main>
  );
}
