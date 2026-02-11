import Anthropic from '@anthropic-ai/sdk';
import type { CSNDocument } from '@canvas/csn';
import type { DiagramAgent, AgentConfig, AgentResult } from './types.js';
import { SYSTEM_PROMPT, buildUserPrompt, extractMermaidCode } from './prompts.js';

/**
 * Claude agent for diagram generation using Anthropic API
 */
export class ClaudeAgent implements DiagramAgent {
    readonly name = 'claude';
    private client: Anthropic;
    private model: string;
    private maxTokens: number;
    private temperature: number;

    constructor(config: AgentConfig) {
        this.client = new Anthropic({
            apiKey: config.apiKey,
            baseURL: config.baseUrl,
        });
        this.model = config.model ?? 'claude-3-5-sonnet-20241022';
        this.maxTokens = config.maxTokens ?? 4096;
        this.temperature = config.temperature ?? 0.7;
    }

    async generateMermaid(prompt: string, context?: CSNDocument): Promise<AgentResult> {
        const startTime = Date.now();
        const userPrompt = buildUserPrompt(prompt, context);

        const response = await this.client.messages.create({
            model: this.model,
            max_tokens: this.maxTokens,
            temperature: this.temperature,
            system: SYSTEM_PROMPT,
            messages: [
                {
                    role: 'user',
                    content: userPrompt,
                },
            ],
        });

        const latencyMs = Date.now() - startTime;

        // Extract text content
        const textContent = response.content.find((block) => block.type === 'text');
        if (!textContent || textContent.type !== 'text') {
            throw new Error('No text content in Claude response');
        }

        const mermaid = extractMermaidCode(textContent.text);

        return {
            mermaid,
            tokenUsage: {
                input: response.usage.input_tokens,
                output: response.usage.output_tokens,
            },
            latencyMs,
        };
    }
}
