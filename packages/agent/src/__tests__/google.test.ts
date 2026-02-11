import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GoogleAgent } from '../google.js';

// Hoist mocks to top level variable for access in tests
const mocks = vi.hoisted(() => {
    return {
        generateContent: vi.fn(),
        getGenerativeModel: vi.fn(),
    };
});

vi.mock('@google/generative-ai', () => {
    // Define a real class for the mock to ensure 'new' works
    class GoogleGenerativeAI {
        constructor(apiKey: string) { }
        getGenerativeModel(args: any) {
            return mocks.getGenerativeModel(args);
        }
    }

    return {
        GoogleGenerativeAI: GoogleGenerativeAI,
    };
});

describe('GoogleAgent', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset default behaviors
        mocks.getGenerativeModel.mockReturnValue({
            generateContent: mocks.generateContent,
        });
    });

    it('should initialize with correct config', () => {
        const agent = new GoogleAgent({
            apiKey: 'test-key',
            model: 'gemini-pro',
            temperature: 0.5,
        });

        expect(agent.name).toBe('google');
    });

    it('should call Gemini API with correct parameters', async () => {
        const agent = new GoogleAgent({
            apiKey: 'test-key',
        });

        mocks.generateContent.mockResolvedValue({
            response: {
                text: () => 'graph LR\n  A --> B',
                usageMetadata: {
                    promptTokenCount: 10,
                    candidatesTokenCount: 20,
                },
            },
        });

        const result = await agent.generateMermaid('Create a diagram');

        // Check if getGenerativeModel was called with correct config
        expect(mocks.getGenerativeModel).toHaveBeenCalledWith({
            model: 'gemini-2.0-flash',
            generationConfig: {
                maxOutputTokens: 8192,
                temperature: 0.7,
            },
            systemInstruction: expect.any(String),
        });

        expect(mocks.generateContent).toHaveBeenCalledWith(
            expect.stringContaining('Create a diagram')
        );

        expect(result.mermaid).toBe('graph LR\n  A --> B');
        expect(result.tokenUsage).toEqual({ input: 10, output: 20 });
    });
});
