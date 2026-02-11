import type { CSNDocument } from '@canvas/csn';

/**
 * Configuration for AI diagram agents
 */
export interface AgentConfig {
    /** API key for the provider */
    apiKey: string;
    /** Custom base URL for API endpoint (optional) */
    baseUrl?: string;
    /** Model identifier (e.g., "claude-3-5-sonnet-20241022", "gpt-4o") */
    model?: string;
    /** Maximum tokens for generation */
    maxTokens?: number;
    /** Temperature for sampling (0.0 - 1.0) */
    temperature?: number;
}

/**
 * Result from agent diagram generation
 */
export interface AgentResult {
    /** Generated Mermaid diagram code */
    mermaid: string;
    /** Agent's reasoning or explanation (if provided) */
    reasoning?: string;
    /** Token usage statistics */
    tokenUsage?: {
        input: number;
        output: number;
    };
    /** Generation latency in milliseconds */
    latencyMs: number;
}

/**
 * Validation result from generate-validate-retry loop
 */
export interface ValidationLoopResult extends AgentResult {
    /** Number of retry attempts made */
    retries: number;
    /** Validation errors encountered (if any) */
    validationErrors?: string[];
    /** Successfully parsed CSN document */
    csn?: CSNDocument;
}

/**
 * Common interface for diagram generation agents
 */
export interface DiagramAgent {
    /** Agent name/identifier */
    readonly name: string;

    /**
     * Generate a Mermaid diagram from a text prompt
     * @param prompt - Natural language description of the diagram
     * @param context - Optional existing CSN document for context
     * @returns Generated Mermaid code and metadata
     */
    generateMermaid(prompt: string, context?: CSNDocument): Promise<AgentResult>;
}
