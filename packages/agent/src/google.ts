import { GoogleGenerativeAI } from '@google/generative-ai';
import type { CSNDocument } from '@canvas/csn';
import type { DiagramAgent, AgentConfig, AgentResult } from './types.js';
import { SYSTEM_PROMPT, buildUserPrompt, extractMermaidCode } from './prompts.js';

/**
 * Google agent for diagram generation using Gemini API
 */
export class GoogleAgent implements DiagramAgent {
    readonly name = 'google';
    private client: GoogleGenerativeAI;
    private model: string;
    private maxTokens: number;
    private temperature: number;

    constructor(config: AgentConfig) {
        this.client = new GoogleGenerativeAI(config.apiKey);
        // Default to updated Gemini 2.0 Flash model if not specified
        this.model = config.model ?? 'gemini-2.0-flash';
        this.maxTokens = config.maxTokens ?? 8192;
        this.temperature = config.temperature ?? 0.7;
    }

    async generateMermaid(prompt: string, context?: CSNDocument): Promise<AgentResult> {
        const startTime = Date.now();
        const userPrompt = buildUserPrompt(prompt, context);

        const model = this.client.getGenerativeModel({
            model: this.model,
            generationConfig: {
                maxOutputTokens: this.maxTokens,
                temperature: this.temperature,
            },
            systemInstruction: SYSTEM_PROMPT
        });

        const result = await model.generateContent(userPrompt);
        const response = result.response;
        const latencyMs = Date.now() - startTime;

        const text = response.text();
        const mermaid = extractMermaidCode(text);

        return {
            mermaid,
            tokenUsage: {
                input: response.usageMetadata?.promptTokenCount ?? 0,
                output: response.usageMetadata?.candidatesTokenCount ?? 0,
            },
            latencyMs,
        };
    }
}
