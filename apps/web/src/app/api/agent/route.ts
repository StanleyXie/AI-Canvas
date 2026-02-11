import { NextRequest, NextResponse } from 'next/server';
import {
    ClaudeAgent,
    OpenAIAgent,
    GoogleAgent,
    generateWithValidation,
    type DiagramAgent,
} from '@canvas/agent';

const AGENT_CONFIG: Record<string, {
    envKey: string;
    create: (apiKey: string) => DiagramAgent;
}> = {
    google: { envKey: 'GOOGLE_API_KEY', create: (k) => new GoogleAgent({ apiKey: k }) },
    openai: { envKey: 'OPENAI_API_KEY', create: (k) => new OpenAIAgent({ apiKey: k }) },
    claude: { envKey: 'ANTHROPIC_API_KEY', create: (k) => new ClaudeAgent({ apiKey: k }) },
};

function resolveAgent(requestedName?: string): DiagramAgent | null {
    // Try requested agent first, then fall back to first available
    const names = requestedName
        ? [requestedName]
        : Object.keys(AGENT_CONFIG);

    for (const name of names) {
        const config = AGENT_CONFIG[name];
        if (!config) continue;

        const apiKey = process.env[config.envKey];
        if (apiKey) return config.create(apiKey);
    }

    return null;
}

export async function POST(req: NextRequest) {
    try {
        const { prompt, context, agentName } = await req.json();

        if (!prompt) {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
        }

        const agent = resolveAgent(agentName);
        if (!agent) {
            const key = agentName ? AGENT_CONFIG[agentName]?.envKey : undefined;
            const message = key ? `${key} not configured` : 'No agent API keys configured';
            return NextResponse.json({ error: message }, { status: 500 });
        }

        const result = await generateWithValidation(agent, prompt, context);

        if (!result.csn) {
            return NextResponse.json(
                { error: 'Failed to generate valid diagram', details: result.validationErrors },
                { status: 422 },
            );
        }

        return NextResponse.json(result);
    } catch (error) {
        console.error('Agent API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
