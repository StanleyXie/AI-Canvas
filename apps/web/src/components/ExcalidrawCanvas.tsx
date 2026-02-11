'use client';

import { useEffect, useState, useRef } from 'react';
import { Excalidraw, restoreElements } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

interface ExcalidrawCanvasProps {
    snapshotUrl?: string;
    initialData?: any;
    onChange?: (elements: any[], appState: any) => void;
}

/**
 * Centers bound text elements within their containers.
 * Mirrors the textAlignment rule from @canvas/transformer.
 * See: packages/transformer/src/rules/text-alignment.ts
 */
function centerBoundText(elements: any[]): any[] {
    return elements.map((el) => {
        if (el.type !== 'text' || !el.containerId) return el;

        const container = elements.find((c: any) => c.id === el.containerId);
        if (!container || el.width == null || el.height == null) return el;

        return {
            ...el,
            x: container.x + (container.width - el.width) / 2,
            y: container.y + (container.height - el.height) / 2,
        };
    });
}

export default function ExcalidrawCanvas({ snapshotUrl, initialData, onChange }: ExcalidrawCanvasProps) {
    const [data, setData] = useState<any>(null);
    const [excalidrawAPI, setExcalidrawAPI] = useState<any>(null);
    const lastVersionRef = useRef(0);

    // Process initial data or fetch snapshot URL
    useEffect(() => {
        if (initialData) {
            const restoredElements = restoreElements(initialData.elements || [], null, {
                refreshDimensions: true,
                repairBindings: true,
            });

            const centeredElements = centerBoundText(restoredElements);

            const version = centeredElements.reduce(
                (acc: number, el: any) => acc + (el.version ?? 0), 0,
            );

            if (!data || data._version !== version) {
                setData({ ...initialData, elements: centeredElements, _version: version });
            }
            return;
        }

        if (!snapshotUrl) return;

        fetch(`${snapshotUrl}?t=${Date.now()}`)
            .then((res) => {
                if (!res.ok) throw new Error(`Failed to fetch: ${res.statusText}`);
                return res.json();
            })
            .then(setData)
            .catch((err) => console.error('Failed to load snapshot:', err));
    }, [snapshotUrl, initialData]);

    // Push data into Excalidraw when ready
    useEffect(() => {
        if (!excalidrawAPI || !data) return;

        excalidrawAPI.updateScene({
            elements: data.elements,
            appState: { ...data.appState, theme: 'light' },
        });

        // Second cycle ensures bound text positions are recalculated
        const timer = setTimeout(() => {
            excalidrawAPI?.updateScene({ elements: data.elements });
        }, 100);

        excalidrawAPI.scrollToContent(undefined, { fitView: true, padding: 50 });

        return () => clearTimeout(timer);
    }, [excalidrawAPI, data]);

    return (
        <div style={{ width: '100%', height: '100vh' }}>
            <Excalidraw
                excalidrawAPI={setExcalidrawAPI}
                initialData={{
                    elements: data?.elements ?? [],
                    appState: { ...data?.appState, theme: 'light' },
                    files: data?.files ?? {},
                }}
                onChange={(elements, appState) => {
                    if (elements.length === 0 || !onChange) return;

                    const currentVersion = elements.reduce((acc, el) => acc + el.version, 0);
                    if (currentVersion === lastVersionRef.current) return;

                    lastVersionRef.current = currentVersion;
                    onChange([...elements], appState);
                }}
            />
        </div>
    );
}
