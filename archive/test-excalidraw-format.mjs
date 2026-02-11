
import { csnToExcalidraw } from '../packages/transformer/src/index.js';

const testDoc = {
    version: '1.0',
    canvas: { direction: 'LR' },
    nodes: {
        'A': { label: 'A', shape: 'rectangle', pos: [100, 100], size: [120, 80], semantic: { color: 'blue' } }
    },
    edges: {}
};

const result = csnToExcalidraw(testDoc);
console.log('\n=== Full Output ===');
console.log(JSON.stringify(result, null, 2));

console.log('\n=== Text Elements Only ===');
const textElements = result.elements.filter(el => el.type === 'text');
textElements.forEach(el => {
    console.log(JSON.stringify(el, null, 2));
});
