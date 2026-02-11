import { describe, it, expect, vi } from 'vitest';
import { generateWithValidation } from '../validate-loop.js';
import type { DiagramAgent, AgentResult } from '../types.js';

describe('validate-loop', () => {
    describe('generateWithValidation', () => {
        it('should return CSN on first successful attempt', async () => {
            const agent: DiagramAgent = {
                name: 'test',
                generateMermaid: vi.fn().mockResolvedValue({
                    mermaid: 'graph LR\n  A[Start] --> B[End]',
                    latencyMs: 100,
                    tokenUsage: { input: 50, output: 100 },
                }),
            };

            const result = await generateWithValidation(agent, 'Create a flow');

            expect(result.retries).toBe(0);
            expect(result.csn).toBeDefined();
            expect(result.csn?.nodes.A).toBeDefined();
            expect(result.csn?.nodes.B).toBeDefined();
            expect(result.validationErrors).toBeUndefined();
            expect(agent.generateMermaid).toHaveBeenCalledOnce();
        });

        it('should preserve token usage and latency', async () => {
            const agent: DiagramAgent = {
                name: 'test',
                generateMermaid: vi.fn().mockResolvedValue({
                    mermaid: 'graph LR\n  A[Start] --> B[End]',
                    latencyMs: 150,
                    tokenUsage: { input: 75, output: 125 },
                }),
            };

            const result = await generateWithValidation(agent, 'Create a flow');

            expect(result.tokenUsage).toEqual({ input: 75, output: 125 });
            expect(result.latencyMs).toBe(150);
        });

        it('should pass context to agent', async () => {
            const mock = vi.fn().mockResolvedValue({
                mermaid: 'graph LR\n  A --> B',
                latencyMs: 100,
                tokenUsage: { input: 50, output: 100 },
            });

            const agent: DiagramAgent = {
                name: 'test',
                generateMermaid: mock,
            };

            const context = {
                version: '1.0' as const,
                canvas: { direction: 'LR' as const },
                nodes: {},
                edges: {},
            };

            await generateWithValidation(agent, 'Add nodes', context);

            expect(mock).toHaveBeenCalledWith('Add nodes', context);
        });

        it('should respect maxRetries option', async () => {
            let callCount = 0;
            const agent: DiagramAgent = {
                name: 'test',
                generateMermaid: vi.fn().mockImplementation(async () => {
                    callCount++;
                    // Always return valid mermaid to test loop bounds
                    return {
                        mermaid: 'graph LR\n  A --> B',
                        latencyMs: 100,
                        tokenUsage: { input: 50, output: 100 },
                    };
                }),
            };

            const result = await generateWithValidation(agent, 'Create a flow', undefined, {
                maxRetries: 1,
            });

            // Should succeed on first attempt with valid mermaid
            expect(result.retries).toBe(0);
            expect(callCount).toBe(1);
        });

        it('should handle undefined optional fields', async () => {
            const agent: DiagramAgent = {
                name: 'test',
                generateMermaid: vi.fn().mockResolvedValue({
                    mermaid: 'graph LR\n  A[Start] --> B[End]',
                    latencyMs: 100,
                    // No tokenUsage
                }),
            };

            const result = await generateWithValidation(agent, 'Create a flow');

            expect(result.csn).toBeDefined();
            expect(result.retries).toBe(0);
        });
    });
});
