# @canvas/agent

AI agent adapters for diagram generation with automatic validation and retry.

## Features

- 🤖 **Pluggable agents**: Claude, OpenAI, and Google Gemini adapters
- 🔄 **Validation loop**: Automatic retry with error feedback
- 📝 **Context-aware**: Support for iterative diagram refinement
- 📊 **Token tracking**: Monitor API usage and latency
- ✅ **Type-safe**: Full TypeScript support

## Installation

```bash
pnpm add @canvas/agent @canvas/csn @canvas/transformer
```

## Quick Start

```typescript
import { ClaudeAgent, generateWithValidation } from '@canvas/agent';

// Initialize agent
const agent = new ClaudeAgent({ 
  apiKey: process.env.ANTHROPIC_API_KEY!
});

// Generate diagram
const result = await generateWithValidation(
  agent,
  'Create a user authentication flow with login, validation, and dashboard'
);

if (result.csn) {
  console.log('Generated diagram with', Object.keys(result.csn.nodes).length, 'nodes');
  console.log('Retries:', result.retries);
  console.log('Tokens:', result.tokenUsage);
}
```

## API

### Agents

**`ClaudeAgent`**
```typescript
const agent = new ClaudeAgent({
  apiKey: string,
  model?: string,        // Default: 'claude-3-5-sonnet-20241022'
  maxTokens?: number,    // Default: 4096
  temperature?: number,  // Default: 0.7
});
```

**`OpenAIAgent`**
```typescript
const agent = new OpenAIAgent({
  apiKey: string,
  model?: string,        // Default: 'gpt-4o'
  maxTokens?: number,    // Default: 4096
  temperature?: number,  // Default: 0.7
});
```

### Validation Loop

**`generateWithValidation()`**
```typescript
const result = await generateWithValidation(
  agent: DiagramAgent,
  prompt: string,
  context?: CSNDocument,     // Optional existing diagram
  options?: {
    maxRetries?: number,     // Default: 3
    throwOnFailure?: boolean // Default: false
  }
): Promise<ValidationLoopResult>
```

**Returns:**
```typescript
{
  mermaid: string,
  csn?: CSNDocument,
  retries: number,
  validationErrors?: string[],
  tokenUsage?: { input: number, output: number },
  latencyMs: number
}
```

## Examples

### Basic Generation

```typescript
import { ClaudeAgent, generateWithValidation } from '@canvas/agent';

const agent = new ClaudeAgent({ apiKey: process.env.ANTHROPIC_API_KEY! });

const result = await generateWithValidation(
  agent,
  'Create a REST API flow with GET, POST, PUT, DELETE endpoints'
);

console.log(result.mermaid);
// graph LR
//   Client[Client] --> GET[GET /api/items]
//   Client --> POST[POST /api/items]
//   ...
```

### Iterative Refinement

```typescript
// Generate initial diagram
const result1 = await generateWithValidation(
  agent,
  'Create a simple login flow'
);

// Refine with context
const result2 = await generateWithValidation(
  agent,
  'Add OAuth login option',
  result1.csn  // Pass previous diagram as context
);
```

### Full Pipeline: Mermaid → CSN → Excalidraw

```typescript
import { ClaudeAgent, generateWithValidation } from '@canvas/agent';
import { csnToExcalidraw } from '@canvas/transformer';
import { writeFileSync } from 'fs';

const agent = new ClaudeAgent({ apiKey: process.env.ANTHROPIC_API_KEY! });

const result = await generateWithValidation(
  agent,
  'Create a payment processing flow'
);

// Convert to Excalidraw
const excalidraw = csnToExcalidraw(result.csn!);
writeFileSync('diagram.json', JSON.stringify(excalidraw, null, 2));

console.log(`Generated diagram with ${result.retries} retries`);
console.log(`Tokens: ${result.tokenUsage?.input} in, ${result.tokenUsage?.output} out`);
```

### Custom Configuration

```typescript
const agent = new OpenAIAgent({
  apiKey: process.env.OPENAI_API_KEY!,
  model: 'gpt-4-turbo',
  temperature: 0.3,  // More deterministic
  maxTokens: 2048,
});

const result = await generateWithValidation(agent, prompt, undefined, {
  maxRetries: 5,        // More retries
  throwOnFailure: true, // Throw error instead of returning errors
});
```

## Demo

Run the interactive demo:

```bash
# Set API key
export ANTHROPIC_API_KEY=sk-...
# or
export OPENAI_API_KEY=sk-...
# or
export GOOGLE_API_KEY=AIza...

# Run demo
npx tsx demo.ts
```

This will generate 3 example diagrams:
1. Authentication flow
2. Updated auth flow with "Forgot Password"
3. Microservices architecture

Output files:
- `demo-auth-flow.json` - Excalidraw format
- `demo-auth-flow-updated.json` - Excalidraw format  
- `demo-architecture.json` - Excalidraw format

## How It Works

1. **Prompt Engineering**: System prompt guides the LLM to generate valid Mermaid syntax
2. **Generation**: Agent calls Claude/OpenAI API with user prompt (+ optional context)
3. **Parsing**: Extract Mermaid code from response, parse to CSN
4. **Validation**: Check CSN schema and semantic rules (e.g., no dangling edges)
5. **Retry**: If validation fails, provide error feedback and retry (up to maxRetries)
6. **Success**: Return validated CSN document ready for transformation

## Testing

```bash
pnpm test
```

13 tests covering:
- Prompt building (with/without context)
- Code extraction (markdown, plain text)
- Validation loop (success, retries, errors)
- Token usage tracking
- Context passing

## License

MIT
