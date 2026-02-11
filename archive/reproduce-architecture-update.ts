
import { GoogleAgent, generateWithValidation } from './packages/agent/src/index.js';
import { readFileSync, writeFileSync } from 'fs';
import { csnToExcalidraw } from './packages/transformer/src/index.js'; // Use relative path
import type { CSNDocument } from './packages/csn/src/index.js'; // Use relative path

async function main() {
    // 1. Load the existing architecture diagram
    const csnPath = './architecture.csn.json';
    console.log(`📖 Loading existing diagram from ${csnPath}...`);
    const csnContent = readFileSync(csnPath, 'utf-8');
    const context: CSNDocument = JSON.parse(csnContent);

    // 2. Initialize Google Agent
    if (!process.env.GOOGLE_API_KEY) {
        throw new Error('Please set GOOGLE_API_KEY environment variable');
    }
    const agent = new GoogleAgent({
        apiKey: process.env.GOOGLE_API_KEY,
        temperature: 0.2 // Low temperature for consistent updates
    });

    // 3. Define the update prompt
    const prompt = "Add a 'Redis' cache node connected to the 'Core' node to cache frequently accessed data. Use a cylinder shape for Redis.";
    console.log(`\n🤖 Prompt: "${prompt}"`);

    // 4. Run the validation loop
    console.log('\n🚀 Starting generation...');
    const result = await generateWithValidation(agent, prompt, context);

    // 5. Output results
    if (result.csn) {
        console.log('\n✅ Success!');
        console.log(`   Tokens: ${result.tokenUsage?.input} in, ${result.tokenUsage?.output} out`);
        console.log(`   Latency: ${result.latencyMs}ms`);

        // Save to file for verification
        const excalidraw = csnToExcalidraw(result.csn);
        const outputPath = 'updated-architecture.json';
        writeFileSync(outputPath, JSON.stringify(excalidraw, null, 2));
        console.log(`\n💾 Saved updated diagram to: ${outputPath}`);
    } else {
        console.error('\n❌ Failed:', result.validationErrors);
    }
}

main().catch(console.error);
