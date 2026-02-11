import type { CSNDocument } from '@canvas/csn';
import { validateCSN } from '@canvas/csn';
import { mermaidToCSN, layoutCSN } from '@canvas/transformer';
import type { DiagramAgent, ValidationLoopResult } from './types.js';

export interface ValidateLoopOptions {
    /** Maximum number of retry attempts (default: 3) */
    maxRetries?: number;
    /** Whether to throw on validation failure after all retries (default: false) */
    throwOnFailure?: boolean;
}

/**
 * Generate→Validate→Retry loop for diagram generation
 * 
 * Attempts to generate a valid Mermaid diagram that:
 * 1. Parses successfully to CSN
 * 2. Passes CSN validation (schema + semantic rules)
 * 
 * If validation fails, retries with error feedback up to maxRetries times.
 * 
 * @param agent - Diagram generation agent
 * @param prompt - User's diagram description
 * @param context - Optional existing diagram for context
 * @param options - Retry and error handling options
 * @returns Validation result with parsed CSN if successful
 */
export async function generateWithValidation(
    agent: DiagramAgent,
    prompt: string,
    context?: CSNDocument,
    options: ValidateLoopOptions = {}
): Promise<ValidationLoopResult> {
    const { maxRetries = 3, throwOnFailure = false } = options;

    let retryCount = 0;
    let lastErrors: string[] = [];
    let lastResult: Omit<ValidationLoopResult, 'retries'> | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        // Generate Mermaid
        const agentResult = await agent.generateMermaid(
            retryCount === 0 ? prompt : buildRetryPrompt(prompt, lastErrors),
            context
        );

        // Try to parse to CSN
        let csn: CSNDocument;
        try {
            csn = await mermaidToCSN(agentResult.mermaid);
            // Apply L2 spatial layout (ELK) before validation/return
            // This ensures nodes have meaningful positions instead of defaults
            csn = await layoutCSN(csn);
        } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : String(parseError);
            lastErrors = [`Mermaid parse error: ${errorMsg}`];
            lastResult = {
                ...agentResult,
                validationErrors: lastErrors,
            };
            retryCount++;
            continue;
        }

        // Validate CSN
        const validation = validateCSN(csn);
        if (!validation.valid) {
            lastErrors = validation.errors.map(
                (err) => `${err.path}: ${err.message}`
            );
            lastResult = {
                ...agentResult,
                csn,
                validationErrors: lastErrors,
            };
            retryCount++;
            continue;
        }

        // Success!
        return {
            ...agentResult,
            csn,
            retries: retryCount,
        };
    }

    // All retries exhausted
    if (throwOnFailure) {
        throw new Error(
            `Failed to generate valid diagram after ${maxRetries} retries. Last errors:\n${lastErrors.join('\n')}`
        );
    }

    return {
        ...lastResult!,
        retries: retryCount,
    };
}

/**
 * Build retry prompt with validation error feedback
 */
function buildRetryPrompt(originalPrompt: string, errors: string[]): string {
    return `${originalPrompt}

IMPORTANT: The previous attempt had validation errors. Please fix these issues:
${errors.map((e, i) => `${i + 1}. ${e}`).join('\n')}

Generate a corrected Mermaid diagram.`;
}
