# 04 - LLM Streaming

## Objective

Learn how to implement real-time LLM response streaming using
TypeScript, native Fetch API, Async Generators, Callbacks and
AbortController.

This chapter also covers performance measurement and reusable
streaming service development.

## Technology Stack

- Node.js
- TypeScript
- Ollama
- Qwen3 8B
- Native Fetch API
- Web Streams API
- AbortController
- Async Generators

## Folder Structure

```text
src/
├── common/
│   ├── llm.service.ts
│   └── stream.service.ts
│
└── 04-streaming/
    ├── 01-basic-streaming.ts
    ├── 02-callback-streaming.ts
    ├── 03-generator-basics.ts
    ├── 03-async-generator.ts
    ├── 04-cancel-stream.ts
    ├── 05-ttft.ts
    ├── 06-stream-service.ts
    └── README.md
```

## Architecture

```mermaid
flowchart TD
    A[User Prompt] --> B[Streaming Service]
    B --> C[Ollama REST API]
    C --> D[Qwen3 8B]
    D --> E[NDJSON Stream]
    E --> F[Stream Reader]
    F --> G[Text Decoder]
    G --> H[JSON Parser]
    H --> I[Async Generator]
    I --> J[Live Text Output]
    I --> K[Performance Metrics]
```

## Prerequisites

```bash
pnpm install
ollama pull qwen3:8b
```

## Environment Variables

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

## Run Experiments

Run the following commands from the repository root.

| Command | Description |
|---------|-------------|
| `pnpm stream` | Basic streaming |
| `pnpm stream-callback` | Callback-based streaming |
| `pnpm stream-generator` | Async generator streaming |
| `pnpm stream-cancel` | Streaming cancellation |
| `pnpm stream-ttft` | Performance measurement |
| `pnpm stream-service` | Reusable streaming service |

---

## 1. Basic Streaming

Streaming allows applications to display generated text
incrementally while the model continues generating its response.

### Non-Streaming

```typescript
{
  stream: false
}
```

The application receives a complete JSON response.

### Streaming

```typescript
{
  stream: true
}
```

The application receives incremental NDJSON records.

### Example NDJSON Response

```json
{"response":"Hello","done":false}
{"response":" World","done":false}
{"response":"!","done":false}
{"response":"","done":true}
```

### Core Concepts

| API | Purpose |
|-----|---------|
| getReader() | Read incoming stream data |
| reader.read() | Receive the next data chunk |
| TextDecoder | Convert binary data into text |
| buffer | Preserve incomplete JSON records |
| JSON.parse() | Convert JSON text into objects |
| process.stdout.write() | Display incremental text |
| reader.cancel() | Cancel stream consumption |
| reader.releaseLock() | Release the reader lock |

A network chunk may contain multiple JSON records or only
part of a single record. Buffering is required for reliable parsing.

---

## 2. Callback Streaming

Callbacks allow the application to define how incoming
text and completion events should be handled.

```typescript
await streamAI(
  prompt,
  (chunk) => {
    process.stdout.write(chunk);
  },
  (reason) => {
    console.log(reason);
  }
);
```

### Custom Callbacks

| Callback | Responsibility |
|----------|----------------|
| onChunk | Handle incoming text |
| onComplete | Handle generation completion |

### Benefits

- Separation of concerns
- Reusable streaming logic
- Flexible UI integration
- Incremental response processing

---

## 3. Async Generators

An async generator produces multiple asynchronous values
over time using the yield keyword.

### Basic Example

```typescript
async function* generateWords() {
  yield "Hello";
  yield "AI";
  yield "Engineering";
}

for await (const word of generateWords()) {
  console.log(word);
}
```

### Streaming Example

```typescript
for await (const chunk of streamAI(prompt)) {
  process.stdout.write(chunk);
}
```

### Important Keywords

| Keyword | Purpose |
|---------|---------|
| async function* | Declare an async generator |
| yield | Produce a value and pause execution |
| next() | Resume generator execution |
| for await...of | Consume asynchronous values |
| return | Complete generator execution |

### Callback vs Async Generator

| Feature | Callback | Async Generator |
|---------|----------|-----------------|
| Consumption | Push-based | Pull-based |
| Multiple values | Yes | Yes |
| Early loop exit | Custom handling | Break |
| Async processing | Explicit coordination | Naturally supported |
| Consumer control | Depends on implementation | High |

Pausing a generator does not necessarily pause server-side
model inference.

---

## 4. Streaming Cancellation

AbortController allows an application to cancel an ongoing
HTTP request and response stream.

### Implementation

```typescript
const controller = new AbortController();

const response = await fetch(url, {
  signal: controller.signal,
});
```

Cancel the request:

```typescript
controller.abort();
```

Check cancellation status:

```typescript
controller.signal.aborted
```

### Cancellation Flow

```mermaid
flowchart TD
    A[Create AbortController] --> B[Attach Signal to Fetch]
    B --> C[Start Streaming]
    C --> D[Display Response]
    D --> E{User Presses Enter}
    E -->|No| D
    E -->|Yes| F[Controller Abort]
    F --> G[Handle Cancellation]
    G --> H[Release Resources]
```

### Terminal Input Handling

```typescript
import { createInterface } from "node:readline";

const rl = createInterface({
  input: process.stdin,
  terminal: false,
});

rl.once("line", () => {
  controller.abort();
});
```

### Windows Git Bash Troubleshooting

If Enter key detection does not work with the standard
pnpm command, execute the script using winpty.

```bash
winpty node.exe --import tsx src/04-streaming/04-cancel-stream.ts
```

This command resolved the terminal input issue encountered
during local development.

---

## 5. Time to First Token (TTFT)

TTFT measures the time between initiating a request and
receiving the first generated token.

This implementation uses the first visible text chunk as
a client-side approximation.

### Implementation

```typescript
const startTime = performance.now();

let firstTokenTime: number | undefined;

for await (const chunk of streamAI(prompt)) {
  firstTokenTime ??= performance.now();

  process.stdout.write(chunk);
}

const endTime = performance.now();
```

### Performance Metrics

| Metric | Calculation |
|--------|-------------|
| TTFT | First text time - Start time |
| Total latency | End time - Start time |
| Streaming duration | End time - First text time |
| Tokens per second | Generated tokens / Generation seconds |

### Experimental Results

Actual observations using Qwen3 8B locally.

| Metric | First Run | Second Run |
|--------|-----------|------------|
| TTFT | 3979.69 ms | 220.74 ms |
| Total Time | 28.07 sec | 22.89 sec |
| Streaming Time | 24.09 sec | 22.67 sec |
| Text Chunks | 194 | 194 |
| Characters | 793 | 778 |
| Words | 141 | 139 |

The second request delivered its first visible text
approximately 18 times faster.

Possible contributing factors include model loading,
runtime initialization and prompt caching.

### Cold Start

A request that requires additional initialization,
such as loading a model into memory.

### Warm Start

A request that benefits from an already initialized
runtime or loaded model.

---

## 6. Reusable Streaming Service

A common streaming service was designed to support
future AI applications.

### Service Location

```text
src/common/stream.service.ts
```

### Features

- Async generator support
- Dynamic prompts
- System prompts
- Configurable model parameters
- Streaming cancellation
- Error handling
- Resource cleanup
- TTFT measurement
- Token usage metrics
- Model loading metrics

### Usage

```typescript
import { streamAI } from "../common/stream.service.js";

const stream = streamAI({
  prompt: "Explain REST APIs.",
  system: "You are a senior software engineer.",
  temperature: 0.3,
  maxTokens: 300,
  seed: 42,
});

for await (const event of stream) {
  if (event.type === "chunk") {
    process.stdout.write(event.text);
  }

  if (event.type === "complete") {
    console.table(event);
  }
}
```

### Supported Parameters

| Parameter | Purpose |
|-----------|---------|
| prompt | User instruction |
| system | Assistant behaviour |
| temperature | Sampling randomness |
| maxTokens | Maximum output tokens |
| topK | Candidate token limit |
| topP | Cumulative probability threshold |
| seed | Reproducibility |
| repeatPenalty | Repetition control |
| numCtx | Context window capacity |
| stop | Stop sequences |
| signal | Request cancellation |

### Streaming Events

The reusable service uses a TypeScript discriminated union.

| Event | Purpose |
|-------|---------|
| chunk | Incremental generated text |
| complete | Final performance metrics |

### Performance Metrics

- Finish reason
- Time to first token
- Total request time
- Model loading time
- Input tokens
- Output tokens
- Tokens per second

---

## Streaming vs Non-Streaming

| Feature | Streaming | Non-Streaming |
|---------|-----------|---------------|
| Response delivery | Incremental | Complete |
| Response format | NDJSON | JSON |
| Perceived latency | Lower | Higher for long responses |
| Implementation | More complex | Simpler |
| Live user feedback | Yes | No |
| Best suited for | Chat applications | Short structured responses |

---

## JavaScript and TypeScript Concepts Covered

- Async/Await
- Fetch API
- ReadableStream
- TextDecoder
- Callbacks
- Async Generators
- Yield
- Async Iteration
- AbortController
- AbortSignal
- Event Listeners
- Performance API
- TypeScript Interfaces
- Discriminated Unions
- Error Handling
- Resource Cleanup
- Nullish Coalescing Assignment

---

## Interview Questions and Answers

### 1. What is LLM streaming?

LLM streaming delivers generated text incrementally
as the model produces its response.

### 2. Does streaming increase model generation speed?

Streaming primarily improves perceived latency by displaying
partial results before generation completes.

### 3. What is NDJSON?

Newline Delimited JSON is a format where each line
contains a separate JSON value.

### 4. Why is buffering required?

Network chunks may contain incomplete JSON records.
Buffering preserves partial records until they can be parsed.

### 5. What is an async generator?

An async generator is a function that produces multiple
asynchronous values using yield.

### 6. What is the difference between yield and return?

Yield produces a value and pauses generator execution.
Return completes execution.

### 7. What is AbortController?

A JavaScript API used to signal cancellation to supported
asynchronous operations, including fetch requests.

### 8. What is TTFT?

Time to First Token measures how long it takes to receive
the first generated token after initiating a request.

### 9. Are chunks and tokens the same?

No. Network chunks, streamed text fragments and model
tokens can have different boundaries.

### 10. What is the difference between break and abort?

Break exits a loop and may trigger iterator cleanup.
AbortController can actively interrupt an ongoing request.

### 11. Why use discriminated unions?

They allow TypeScript to distinguish between different
event structures using a shared literal property.

### 12. Why is resource cleanup important?

Cleanup releases stream readers, event listeners and
other resources after completion, cancellation or errors.

---

## Real-World Applications

- AI chatbots
- AI coding assistants
- Real-time document summarization
- Interactive AI tutors
- RAG-based applications
- Live AI agent updates

## Key Takeaways

- Streaming improves perceived responsiveness.
- Callbacks decouple generation and response handling.
- Async generators simplify incremental data consumption.
- AbortController enables request cancellation.
- TTFT is an important user experience metric.
- Reusable services reduce duplicated implementation.
- Token counts and chunk counts are different.