import fs from 'fs';
import path from 'path';
import type { CSNDocument } from '@canvas/csn';

const STORAGE_ROOT = path.join(process.cwd(), 'data', 'diagrams');

export interface DiagramVersion {
    id: string;
    version: string;
    timestamp: number;
    prompt?: string;
    csn: CSNDocument;
    excalidraw: any;
}

function validatePathSegment(segment: string): void {
    if (!segment || typeof segment !== 'string') {
        throw new Error('Invalid path segment');
    }
    // Only allow alphanumeric, hyphens, and underscores. No ".." or "/".
    if (!/^[a-zA-Z0-9_-]+$/.test(segment)) {
        throw new Error(`Insecure path segment detected: ${segment}`);
    }
}

function ensureDirectory(dir: string): void {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function writeJson(filePath: string, data: unknown): void {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function readJson<T>(filePath: string): T {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

export function saveDiagramVersion(
    id: string,
    csn: CSNDocument,
    excalidraw: any,
    prompt?: string,
): DiagramVersion {
    validatePathSegment(id);
    const diagramDir = path.join(STORAGE_ROOT, id);
    ensureDirectory(diagramDir);

    const timestamp = Date.now();
    const version = new Date(timestamp).toISOString().replace(/[:.]/g, '-');

    const versionData: DiagramVersion = { id, version, timestamp, prompt, csn, excalidraw };

    writeJson(path.join(diagramDir, `${version}.json`), versionData);
    writeJson(path.join(diagramDir, 'latest.json'), versionData);

    return versionData;
}

export function listDiagramVersions(
    id: string,
): Omit<DiagramVersion, 'csn' | 'excalidraw'>[] {
    validatePathSegment(id);
    const diagramDir = path.join(STORAGE_ROOT, id);
    if (!fs.existsSync(diagramDir)) return [];

    return fs
        .readdirSync(diagramDir)
        .filter((f) => f.endsWith('.json') && f !== 'latest.json')
        .map((f) => {
            const { id, version, timestamp, prompt } = readJson<DiagramVersion>(
                path.join(diagramDir, f),
            );
            return { id, version, timestamp, prompt };
        })
        .sort((a, b) => b.timestamp - a.timestamp);
}

export function loadDiagramVersion(
    id: string,
    version = 'latest',
): DiagramVersion | null {
    validatePathSegment(id);
    if (version !== 'latest') {
        validatePathSegment(version);
    }
    const filePath = path.join(STORAGE_ROOT, id, `${version}.json`);
    if (!fs.existsSync(filePath)) return null;

    return readJson<DiagramVersion>(filePath);
}
