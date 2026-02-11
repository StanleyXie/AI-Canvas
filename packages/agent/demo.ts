/**
 * Agent Demo Script
 * 
 * Run with: tsx demo.ts
 * 
 * Set your API key:
 *   export ANTHROPIC_API_KEY=sk-...
 *   or
 *   export OPENAI_API_KEY=sk-...
 *   or
 *   export GOOGLE_API_KEY=AIza...
 */

import { ClaudeAgent, OpenAIAgent, GoogleAgent, generateWithValidation } from './src/index.js';
import { csnToExcalidraw } from '@canvas/transformer';
import { writeFileSync } from 'fs';

async function main() {
    console.log('🎨 Canvas Agent Demo\n');

    // Choose your agent
    const useOpenAI = process.env.OPENAI_API_KEY !== undefined;
    const useGoogle = process.env.GOOGLE_API_KEY !== undefined;

    let agent;
    if (useGoogle) {
        agent = new GoogleAgent({
            apiKey: process.env.GOOGLE_API_KEY!,
            temperature: 0.7,
        });
    } else if (useOpenAI) {
        agent = new OpenAIAgent({
            apiKey: process.env.OPENAI_API_KEY!,
            temperature: 0.7,
        });
    } else {
        agent = new ClaudeAgent({
            apiKey: process.env.ANTHROPIC_API_KEY!,
            temperature: 0.7,
        });
    }

    console.log(`Using: ${agent.name}\n`);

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

    // Example 2: Iterative refinement with context
    console.log('\n\n📝 Example 2: Iterative Refinement');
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

    // Example 3: Architecture diagram
    console.log('\n\n📝 Example 3: Microservices Architecture');
    console.log('─'.repeat(60));

    const prompt3 = `Create a microservices architecture diagram with:
  - API Gateway
  - User Service
  - Order Service
  - Payment Service
  - Database for each service
  - Message Queue connecting services`;

    const result3 = await generateWithValidation(agent, prompt3, undefined, {
        maxRetries: 3,
    });

    console.log('✅ Generated architecture');
    console.log(`   Retries: ${result3.retries}`);
    console.log(`   Tokens: ${result3.tokenUsage?.input} in, ${result3.tokenUsage?.output} out`);
    console.log(`   Latency: ${result3.latencyMs}ms`);
    console.log(`   Nodes: ${Object.keys(result3.csn!.nodes).length}`);
    console.log(`   Edges: ${Object.keys(result3.csn!.edges).length}`);

    console.log('\n🔍 Architecture Mermaid:');
    console.log('─'.repeat(60));
    console.log(result3.mermaid);
    console.log('─'.repeat(60));

    const excalidraw3 = csnToExcalidraw(result3.csn!);
    writeFileSync('demo-architecture.json', JSON.stringify(excalidraw3, null, 2));
    console.log('\n💾 Saved architecture to: demo-architecture.json');

    // Summary
    console.log('\n\n📊 Demo Summary');
    console.log('─'.repeat(60));
    console.log(`Total diagrams generated: 3`);
    console.log(`Total tokens used: ${(result1.tokenUsage?.input || 0) +
        (result2.tokenUsage?.input || 0) +
        (result3.tokenUsage?.input || 0)
        } in, ${(result1.tokenUsage?.output || 0) +
        (result2.tokenUsage?.output || 0) +
        (result3.tokenUsage?.output || 0)
        } out`);
    console.log(`Total latency: ${result1.latencyMs + result2.latencyMs + result3.latencyMs}ms`);
    console.log(`Total retries: ${result1.retries + result2.retries + result3.retries}`);

    console.log('\n✨ Open the generated JSON files in Excalidraw to view the diagrams!');
    console.log('   Or use the web viewer at http://localhost:3000\n');
}

main().catch(console.error);
