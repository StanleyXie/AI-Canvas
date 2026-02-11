import { describe, it, expect } from 'vitest';
import { SYSTEM_PROMPT, buildUserPrompt, extractMermaidCode } from '../prompts.js';
import { createDocument, createNode, createEdge } from '@canvas/csn';

describe('prompts', () => {
    describe('SYSTEM_PROMPT', () => {
        it('should contain Mermaid generation guidelines', () => {
            expect(SYSTEM_PROMPT).toContain('Mermaid');
            expect(SYSTEM_PROMPT).toContain('graph');
            expect(SYSTEM_PROMPT).toContain('Node Shapes');
            expect(SYSTEM_PROMPT).toContain('Edge Styles');
        });
    });

    describe('buildUserPrompt', () => {
        it('should build simple prompt without context', () => {
            const prompt = buildUserPrompt('Create a login flow');
            expect(prompt).toContain('Generate a Mermaid diagram');
            expect(prompt).toContain('Create a login flow');
            expect(prompt).not.toContain('current diagram');
        });

        it('should build prompt with context', () => {
            const context = createDocument({
                nodes: {
                    A: createNode({ label: 'Start' }),
                    B: createNode({ label: 'End' }),
                },
                edges: {
                    e1: createEdge('A', 'B'),
                },
            });

            const prompt = buildUserPrompt('Add a decision node', context);
            expect(prompt).toContain('current diagram');
            expect(prompt).toContain('graph LR');
            expect(prompt).toContain('Start');
            expect(prompt).toContain('Add a decision node');
        });
    });

    describe('extractMermaidCode', () => {
        it('should extract code from markdown code block', () => {
            const response = '```mermaid\ngraph LR\n  A --> B\n```';
            const code = extractMermaidCode(response);
            expect(code).toBe('graph LR\n  A --> B');
        });

        it('should extract code from generic code block', () => {
            const response = '```\ngraph TB\n  Start --> End\n```';
            const code = extractMermaidCode(response);
            expect(code).toBe('graph TB\n  Start --> End');
        });

        it('should handle response without code block', () => {
            const response = 'graph LR\n  A --> B';
            const code = extractMermaidCode(response);
            expect(code).toBe('graph LR\n  A --> B');
        });

        it('should handle response with surrounding text', () => {
            const response = `Here is your diagram:

\`\`\`mermaid
graph LR
  A --> B
\`\`\`

This represents a simple flow.`;
            const code = extractMermaidCode(response);
            expect(code).toBe('graph LR\n  A --> B');
        });

        it('should trim whitespace', () => {
            const response = '  \n  graph LR\n    A --> B  \n  ';
            const code = extractMermaidCode(response);
            expect(code).toBe('graph LR\n    A --> B');
        });
    });
});
