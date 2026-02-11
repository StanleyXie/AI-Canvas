import OpenAI from 'openai';
import type { CSNDocument } from '@canvas/csn';
import type { DiagramAgent, AgentConfig, AgentResult } from './types.js';
import { SYSTEM_PROMPT, buildUserPrompt, extractMermaidCode } from './prompts.js';

/**
 * OpenAI agent for diagram generation using OpenAI API
 */
export class OpenAIAgent implements DiagramAgent {
    readonly name = 'openai';
    private client: OpenAI;
    private model: string;
    private maxTokens: number;
    private temperature: number;

    constructor(config: AgentConfig) {
        this.client = new OpenAI({
            apiKey: config.apiKey,
        });
        this.model = config.model ?? 'gpt-4o';
        this.maxTokens = config.maxTokens ?? 4096;
        this.temperature = config.temperature ?? 0.7;
    }

    async generateMermaid(prompt: string, context?: CSNDocument): Promise<AgentResult> {
        const startTime = Date.now();
        const userPrompt = buildUserPrompt(prompt, context);

        const response = await this.client.chat.completions.create({
            model: this.model,
            max_tokens: this.maxTokens,
            temperature: this.temperature,
            messages: [
                {
                    role: 'system',
                    content: SYSTEM_PROMPT,
                },
                {
                    role: 'user',
                    content: userPrompt,
                },
            ],
        });

        const latencyMs = Date.now() - startTime;

        const content = response.choices[0]?.message?.content;
        if (!content) {
            throw new Error('No content in OpenAI response');
        }

        const mermaid = extractMermaidCode(content);

        return {
            mermaid,
            tokenUsage: {
                input: response.usage?.prompt_tokens ?? 0,
                output: response.usage?.completion_tokens ?? 0,
            },
            latencyMs,
        };
    }
}
