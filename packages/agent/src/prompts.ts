import type { CSNDocument } from '@canvas/csn';
import { csnToMermaid } from '@canvas/transformer';

/**
 * System prompt for Mermaid diagram generation
 */
export const SYSTEM_PROMPT = `You are an expert at creating clear, well-structured diagrams using Mermaid syntax.

When generating diagrams, follow these guidelines:

1. **Graph Direction**: Use appropriate direction for the content:
   - \`graph LR\` for left-to-right flows (processes, timelines)
   - \`graph TB\` for top-to-bottom flows (hierarchies, architectures)

2. **Node Shapes**: Choose shapes that convey meaning:
   - \`[Rectangle]\` for standard nodes, processes, components
   - \`(Rounded)\` for start/end points, user interactions
   - \`{Diamond}\` for decisions, conditional logic
   - \`[/Parallelogram/]\` for input/output operations
   - \`((Circle))\` for events, states

3. **Edge Styles**: Use appropriate arrow styles:
   - \`-->\` for standard directed flow
   - \`---\` for undirected relationships
   - \`-.->\` for optional or weak dependencies
   - \`==>\` for emphasized or primary paths

4. **Labels**: Add descriptive labels to edges when the relationship needs clarification:
   - \`A -->|uses| B\`
   - \`C ---|inherits| D\`

5. **Colors** (optional): Use \`style\` directives for semantic meaning:
   - \`style A fill:#d4f1f9\` for system components
   - \`style B fill:#ffe6cc\` for external services
   - \`style C fill:#fff4cc\` for data stores

6. **Clarity**: Prefer simplicity over complexity. Break large diagrams into logical groups.

Output ONLY the Mermaid code block in your response. Do not include explanations before or after the code.`;

/**
 * Build user prompt for diagram generation
 * @param userPrompt - Natural language description from user
 * @param context - Optional existing diagram to build upon
 * @returns Formatted user prompt
 */
export function buildUserPrompt(userPrompt: string, context?: CSNDocument): string {
    if (!context) {
        return `Generate a Mermaid diagram for the following:\n\n${userPrompt}`;
    }

    const existingMermaid = csnToMermaid(context);
    return `Here is the current diagram:

\`\`\`mermaid
${existingMermaid}
\`\`\`

Modify or extend this diagram based on the following request:

${userPrompt}

Output the complete updated Mermaid diagram.`;
}

/**
 * Extract Mermaid code from model response
 * Handles responses with or without markdown code fences
 * @param response - Raw model output
 * @returns Extracted Mermaid code
 */
export function extractMermaidCode(response: string): string {
    // Try to extract from code block first
    const codeBlockMatch = response.match(/```(?:mermaid)?\s*\n([\s\S]*?)\n```/);
    if (codeBlockMatch) {
        return codeBlockMatch[1].trim();
    }

    // Fallback: trim and return as-is if it looks like Mermaid
    const trimmed = response.trim();
    if (trimmed.startsWith('graph ') || trimmed.startsWith('flowchart ')) {
        return trimmed;
    }

    // Last resort: return the whole response
    return trimmed;
}
