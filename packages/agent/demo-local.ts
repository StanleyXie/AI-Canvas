/**
 * Demo with Local Anthropic Proxy
 * 
 * Uses local proxy at http://127.0.0.1:8045
 */

import { ClaudeAgent, generateWithValidation } from './src/index.js';
import { csnToExcalidraw } from '@canvas/transformer';
import { writeFileSync } from 'fs';

async function main() {
    console.log('🎨 Canvas Agent Demo (Local Proxy)\n');

    // Use local Anthropic proxy
    const agent = new ClaudeAgent({
        apiKey: 'sk-b1325295d78a4415a1dcdc7d329aa059',
        baseUrl: 'http://127.0.0.1:8045',
        model: 'claude-sonnet-4-5-thinking',
        temperature: 0.7,
    });

    console.log(`Using: ${agent.name} via local proxy\n`);

    // Example 1: Simple diagram generation
    console.log('📝 Example 1: Authentication Flow');
    console.log('─'.repeat(60));

    const prompt1 = `Create a user authentication flow diagram showing:
  - User login with email/password
  - Validation step
  - Success leads to dashboard
  - Failure leads back to login with error message`;

    const result1 = await generateWithValidation(agent, prompt1, undefined, {
        maxRetries: 3,
    });

    console.log('✅ Generated diagram');
    console.log(`   Retries: ${result1.retries}`);
    console.log(`   Tokens: ${result1.tokenUsage?.input} in, ${result1.tokenUsage?.output} out`);
    console.log(`   Latency: ${result1.latencyMs}ms`);
    console.log(`   Nodes: ${Object.keys(result1.csn!.nodes).length}`);
    console.log(`   Edges: ${Object.keys(result1.csn!.edges).length}`);

    console.log('\n🔍 Generated Mermaid:');
    console.log('─'.repeat(60));
    console.log(result1.mermaid);
    console.log('─'.repeat(60));

    // Convert to Excalidraw
    const excalidraw1 = csnToExcalidraw(result1.csn!);
    writeFileSync('demo-auth-flow.json', JSON.stringify(excalidraw1, null, 2));
    console.log('\n💾 Saved Excalidraw diagram to: demo-auth-flow.json');

    // Example 2: Iterative refinement
    console.log('\n\n📝 Example 2: Add Forgot Password Flow');
    console.log('─'.repeat(60));

    const prompt2 = 'Add a "Forgot Password" flow that branches from the login page';

    const result2 = await generateWithValidation(agent, prompt2, result1.csn, {
        maxRetries: 3,
    });

    console.log('✅ Updated diagram (with context)');
    console.log(`   Retries: ${result2.retries}`);
    console.log(`   Tokens: ${result2.tokenUsage?.input} in, ${result2.tokenUsage?.output} out`);
    console.log(`   Latency: ${result2.latencyMs}ms`);
    console.log(`   Nodes: ${Object.keys(result2.csn!.nodes).length}`);
    console.log(`   Edges: ${Object.keys(result2.csn!.edges).length}`);

    console.log('\n🔍 Updated Mermaid:');
    console.log('─'.repeat(60));
    console.log(result2.mermaid);
    console.log('─'.repeat(60));

    const excalidraw2 = csnToExcalidraw(result2.csn!);
    writeFileSync('demo-auth-flow-updated.json', JSON.stringify(excalidraw2, null, 2));
    console.log('\n💾 Saved updated diagram to: demo-auth-flow-updated.json');

    // Summary
    console.log('\n\n📊 Demo Summary');
    console.log('─'.repeat(60));
    console.log(`Total diagrams generated: 2`);
    console.log(`Total tokens used: ${(result1.tokenUsage?.input || 0) +
        (result2.tokenUsage?.input || 0)
        } in, ${(result1.tokenUsage?.output || 0) +
        (result2.tokenUsage?.output || 0)
        } out`);
    console.log(`Total latency: ${result1.latencyMs + result2.latencyMs}ms`);
    console.log(`Total retries: ${result1.retries + result2.retries}`);

    console.log('\n✨ Demo complete! Open the JSON files in Excalidraw to view.\n');
}

main().catch(console.error);
