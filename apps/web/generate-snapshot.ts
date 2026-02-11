#!/usr/bin/env tsx
/**
 * Generate test snapshots using the csnToExcalidraw transformer
 */

import { writeFileSync } from 'fs';
import { join } from 'path';
import { csnToExcalidraw } from '@canvas/transformer';
import { GROUPED_ARCHITECTURE, SIMPLE_3_NODE } from '@canvas/csn';

// Generate diagram.json (main page) from SIMPLE_3_NODE
const simpleSnapshot = csnToExcalidraw(SIMPLE_3_NODE);
const simplePath = join(process.cwd(), 'public', 'diagram.json');
writeFileSync(simplePath, JSON.stringify(simpleSnapshot, null, 2));

console.log(`Generated snapshot: ${simplePath}`);
console.log(`  - Total elements: ${simpleSnapshot.elements.length}`);

// Generate diagram-test.json (test page) from GROUPED_ARCHITECTURE
const groupedSnapshot = csnToExcalidraw(GROUPED_ARCHITECTURE);
const groupedPath = join(process.cwd(), 'public', 'diagram-test.json');
writeFileSync(groupedPath, JSON.stringify(groupedSnapshot, null, 2));

console.log(`\nGenerated snapshot: ${groupedPath}`);
console.log(`Statistics:`);
console.log(`  - Total elements: ${groupedSnapshot.elements.length}`);

// Analyze the grouped snapshot
const shapes = groupedSnapshot.elements.filter((e) => ['rectangle', 'diamond', 'ellipse'].includes(e.type));
const arrows = groupedSnapshot.elements.filter((e) => e.type === 'arrow');
const texts = groupedSnapshot.elements.filter((e) => e.type === 'text');

console.log(`  - Shape elements: ${shapes.length}`);
console.log(`  - Arrow elements: ${arrows.length}`);
console.log(`  - Text elements: ${texts.length}`);

console.log(`\nView main page at: http://localhost:3000/`);
console.log(`View test page at: http://localhost:3000/test`);
