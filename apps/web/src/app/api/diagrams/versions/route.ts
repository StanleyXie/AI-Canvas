import { NextRequest, NextResponse } from 'next/server';
import { listDiagramVersions } from '../../../../lib/storage';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json(
                { error: 'Missing required field: id' },
                { status: 400 }
            );
        }

        const versions = await listDiagramVersions(id);
        return NextResponse.json(versions);
    } catch (error) {
        console.error('Versions API Error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
