import { mermaidToCSN, csnToExcalidraw } from "./packages/transformer/src/index.js";
import * as fs from "node:fs";

const architectureMermaid = `
graph TD
    Human[Human User] -->|Commands| Web[Next.js App]
    Web -->|MCP/WS| Core[Canvas Core]
    Core -->|Events| Bus[Event Bus]

    subgraph Packages
        CSN[@canvas/csn]
        Trans[@canvas/transformer]
        Agent[@canvas/agent]
    end

    Bus -->|Subscribe| Agent
    Agent -->|Mermaid| Trans
    Trans -->|CSN| Core
    Core -->|Snapshots| CADS[CADS History]
`;

async function main() {
    console.log("--- 1. Generating CSN from Mermaid ---");
    const csn = mermaidToCSN(architectureMermaid);
    fs.writeFileSync("architecture.csn.json", JSON.stringify(csn, null, 2));
    console.log("Architecture CSN saved to architecture.csn.json");

    console.log("\n--- 2. Generating Excalidraw snapshot from CSN ---");
    const excalidraw = csnToExcalidraw(csn);
    fs.writeFileSync("architecture.excalidraw.json", JSON.stringify(excalidraw, null, 2));
    console.log("Excalidraw snapshot saved to architecture.excalidraw.json");

    console.log("\n--- Summary ---");
    console.log(`Nodes: ${Object.keys(csn.nodes).length}`);
    console.log(`Edges: ${Object.keys(csn.edges).length}`);
    console.log(`Groups: ${Object.keys(csn.groups || {}).length}`);
}

main().catch(console.error);
