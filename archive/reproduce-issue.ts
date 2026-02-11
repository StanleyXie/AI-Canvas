
import { mermaidToCSN, csnToExcalidraw } from './packages/transformer/src/index';

async function test() {
    const mermaid = `
graph TD
    A[User] --> B[Login]
    B --> C{Success?}
    C -- Yes --> D[Dashboard]
    C -- No --> E[Error]
    `;

    console.log('--- Mermaid ---');
    console.log(mermaid);

    const csn = await mermaidToCSN(mermaid);
    console.log('\n--- CSN ---');
    console.log(JSON.stringify(csn, null, 2));

    const excalidraw = csnToExcalidraw(csn);
    console.log('\n--- Excalidraw ---');
    // Check stroke colors of elements
    excalidraw.elements.forEach(el => {
        console.log(`${el.type} (${(el as any).text || el.id}): strokeColor=${el.strokeColor}, x=${el.x}, y=${el.y}`);
    });
}

test().catch(console.error);
