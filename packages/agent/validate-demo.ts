
import { generateWithValidation } from './src/index.js';
import type { DiagramAgent, AgentResult } from './src/types.js';
import { csnToExcalidraw } from '@canvas/transformer';

/**
 * Validation Demo
 * 
 * Demonstrates how to interact with the Agent API using a Mock Agent.
 * This validates the orchestration logic without needing an API key.
 */

// 1. Define a Mock Agent that simulates an LLM
const mockAgent: DiagramAgent = {
    name: 'mock-agent',
    async generateMermaid(prompt: string, context?: any): Promise<AgentResult> {
        console.log(`\n[MockAgent] Received prompt: "${prompt.substring(0, 50)}..."`);
        if (context) {
            console.log(`[MockAgent] Received context with ${Object.keys(context.nodes).length} nodes`);
        }

        // Simulate network latency
        await new Promise(resolve => setTimeout(resolve, 500));

        // Return a valid Mermaid diagram (Simulating the LLM response)
        const mermaid = `graph LR
    A[Start] --> B{IsValid?}
    B -->|Yes| C[Process]
    B -->|No| D[Error]
    C --> E[End]
    D --> A`;

        return {
            mermaid,
            latencyMs: 500,
            tokenUsage: { input: 100, output: 50 }
        };
    }
};

async function runValidation() {
    console.log('🚀 Starting Validation Demo with Mock Agent...');
    console.log('-------------------------------------------');

    // 2. Call the validation loop
    // This function:
    // - Calls the agent
    // - Parses Mermaid to CSN
    // - Validates the CSN structure
    // - Retries if needed (not needed here as our mock is perfect)
    const result = await generateWithValidation(mockAgent, "Create a process flow");

    // 3. Check results
    if (result.csn) {
        console.log('\n✅ Validation Loop Successful!');
        console.log(`   Retries: ${result.retries}`);
        console.log(`   Parsed Nodes: ${Object.keys(result.csn.nodes).join(', ')}`);

        // 4. Verify downstream transformation (CSN -> Excalidraw)
        const excalidraw = csnToExcalidraw(result.csn);
        console.log(`   Converted to Excalidraw: ${excalidraw.elements.length} elements generated`);

        console.log('\nGenerated Mermaid:');
        console.log(result.mermaid);
    } else {
        console.error('❌ Validation Failed:', result.validationErrors);
    }
}

runValidation().catch(console.error);
