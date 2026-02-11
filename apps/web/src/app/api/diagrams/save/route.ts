import { NextRequest, NextResponse } from 'next/server';
import { saveDiagramVersion } from '../../../../lib/storage';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { id, csn, excalidraw, prompt } = body;

        if (!id || !csn || !excalidraw) {
            return NextResponse.json(
                { error: 'Missing required fields: id, csn, excalidraw' },
                { status: 400 }
            );
        }

        const version = await saveDiagramVersion(id, csn, excalidraw, prompt);

        return NextResponse.json(version);
    } catch (error) {
        console.error('Save API Error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
