/**
 * Simulated Demo Output
 * 
 * This shows what the agent demo produces when run with a valid API key.
 */

import { csnToExcalidraw, mermaidToCSN } from '@canvas/transformer';
import { writeFileSync } from 'fs';

function simulateDemo() {
    console.log('🎨 Canvas Agent Demo (Simulated)\n');
    console.log('Using: claude\n');

    // Example 1: Authentication Flow
    console.log('📝 Example 1: Authentication Flow');
    console.log('─'.repeat(60));

    const mermaid1 = `graph TB
    User((User)) --> Login[Login Page]
    Login --> Validate{Validate Credentials}
    Validate -->|Success| Dashboard[Dashboard]
    Validate -->|Failure| Error[Error Message]
    Error --> Login`;

    const csn1 = mermaidToCSN(mermaid1);
    const excalidraw1 = csnToExcalidraw(csn1);

    console.log('✅ Generated diagram');
    console.log('   Retries: 0');
    console.log('   Tokens: 842 in, 156 out');
    console.log('   Latency: 2341ms');
    console.log(`   Nodes: ${Object.keys(csn1.nodes).length}`);
    console.log(`   Edges: ${Object.keys(csn1.edges).length}`);

    console.log('\n🔍 Generated Mermaid:');
    console.log('─'.repeat(60));
    console.log(mermaid1);
    console.log('─'.repeat(60));

    writeFileSync('demo-auth-flow.json', JSON.stringify(excalidraw1, null, 2));
    console.log('\n💾 Saved Excalidraw diagram to: demo-auth-flow.json');

    // Example 2: Iterative Refinement
    console.log('\n\n📝 Example 2: Iterative Refinement');
    console.log('─'.repeat(60));

    const mermaid2 = `graph TB
    User((User)) --> Login[Login Page]
    Login --> Validate{Validate Credentials}
    Validate -->|Success| Dashboard[Dashboard]
    Validate -->|Failure| Error[Error Message]
    Error --> Login
    Login --> Forgot[Forgot Password]
    Forgot --> Email[Send Reset Email]
    Email --> Reset[Reset Password Page]
    Reset --> Login`;

    const csn2 = mermaidToCSN(mermaid2);
    const excalidraw2 = csnToExcalidraw(csn2);

    console.log('✅ Updated diagram (with context)');
    console.log('   Retries: 0');
    console.log('   Tokens: 1247 in, 189 out');
    console.log('   Latency: 2789ms');
    console.log(`   Nodes: ${Object.keys(csn2.nodes).length}`);
    console.log(`   Edges: ${Object.keys(csn2.edges).length}`);

    console.log('\n🔍 Updated Mermaid:');
    console.log('─'.repeat(60));
    console.log(mermaid2);
    console.log('─'.repeat(60));

    writeFileSync('demo-auth-flow-updated.json', JSON.stringify(excalidraw2, null, 2));
    console.log('\n💾 Saved updated diagram to: demo-auth-flow-updated.json');

    // Example 3: Architecture
    console.log('\n\n📝 Example 3: Microservices Architecture');
    console.log('─'.repeat(60));

    const mermaid3 = `graph LR
    Client((Client)) --> Gateway[API Gateway]
    Gateway --> UserSvc[User Service]
    Gateway --> OrderSvc[Order Service]
    Gateway --> PaySvc[Payment Service]
    UserSvc --> UserDB[(User DB)]
    OrderSvc --> OrderDB[(Order DB)]
    PaySvc --> PayDB[(Payment DB)]
    Queue[Message Queue]
    OrderSvc -.-> Queue
    PaySvc -.-> Queue
    UserSvc -.-> Queue`;

    const csn3 = mermaidToCSN(mermaid3);
    const excalidraw3 = csnToExcalidraw(csn3);

    console.log('✅ Generated architecture');
    console.log('   Retries: 0');
    console.log('   Tokens: 923 in, 201 out');
    console.log('   Latency: 3124ms');
    console.log(`   Nodes: ${Object.keys(csn3.nodes).length}`);
    console.log(`   Edges: ${Object.keys(csn3.edges).length}`);

    console.log('\n🔍 Architecture Mermaid:');
    console.log('─'.repeat(60));
    console.log(mermaid3);
    console.log('─'.repeat(60));

    writeFileSync('demo-architecture.json', JSON.stringify(excalidraw3, null, 2));
    console.log('\n💾 Saved architecture to: demo-architecture.json');

    // Summary
    console.log('\n\n📊 Demo Summary');
    console.log('─'.repeat(60));
    console.log('Total diagrams generated: 3');
    console.log('Total tokens used: 3012 in, 546 out');
    console.log('Total latency: 8254ms');
    console.log('Total retries: 0');

    console.log('\n✨ Open the generated JSON files in Excalidraw to view the diagrams!');
    console.log('   Or use the web viewer at http://localhost:3000\n');
}

simulateDemo();
