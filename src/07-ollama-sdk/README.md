# 07 - Ollama JavaScript SDK

## Overview

This chapter explores the official Ollama JavaScript SDK
for building local AI applications using TypeScript.

Previous chapters implemented LLM communication through
native REST APIs. This chapter introduces SDK-based
abstractions that simplify model interaction, streaming,
structured generation and embedding generation.

## Learning Objectives

- Integrate the Ollama JavaScript SDK
- Generate text using local language models
- Implement conversational AI
- Handle streaming responses
- Cancel active generations
- Generate structured output using Zod
- Manage installed and running models
- Generate vector embeddings
- Calculate cosine similarity
- Build a reusable AI service

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| TypeScript | Application development |
| Node.js | Runtime environment |
| Ollama SDK | Local AI model communication |
| Qwen3 8B | Text generation |
| All-MiniLM | Embedding generation |
| Zod | Schema validation |
| dotenv | Environment configuration |
| pnpm | Package management |

---

## Project Structure

```text
src/
├── common/
│   └── ollama.service.ts
│
└── 07-ollama-sdk/
    ├── 01-generate.ts
    ├── 02-chat.ts
    ├── 03-streaming.ts
    ├── 04-structured-output.ts
    ├── 05-model-management.ts
    ├── 06-embeddings-intro.ts
    ├── 06-cosine-similarity.ts
    ├── 07-sdk-service.ts
    └── README.md
```

## Prerequisites

Install dependencies.

```bash
pnpm install
```

Install the Ollama SDK if required.

```bash
pnpm add ollama
```

Download the required models.

```bash
ollama pull qwen3:8b

ollama pull all-minilm
```

Verify installed models.

```bash
ollama list
```

## Environment Configuration

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
OLLAMA_EMBEDDING_MODEL=all-minilm
```

---

## Running the Examples

| Command | Description |
|---------|-------------|
| `pnpm sdk-generate` | Text generation |
| `pnpm sdk-chat` | Multi-turn conversation |
| `pnpm sdk-stream` | Streaming responses |
| `pnpm sdk-stream:gitbash` | Windows Git Bash streaming |
| `pnpm sdk-structured` | Structured JSON generation |
| `pnpm sdk-models` | Model management |
| `pnpm sdk-embed` | Embedding generation |
| `pnpm sdk-similarity` | Cosine similarity |
| `pnpm sdk-service` | Reusable SDK service |

---

## SDK Architecture

```mermaid
flowchart TD
    A[TypeScript Application] --> B[Reusable AI Service]
    B --> C[Ollama JavaScript SDK]
    C --> D[HTTP REST API]
    D --> E[Ollama Server]
    E --> F[Qwen3 8B]
    E --> G[All MiniLM]
```

The SDK handles low-level API communication while
application-specific business logic remains under
developer control.

---

# 1. Text Generation

**File:** `01-generate.ts`

Generate text using a configurable Ollama client.

```typescript
import { Ollama } from "ollama";

const ollama = new Ollama({
  host: "http://localhost:11434",
});

const response = await ollama.generate({
  model: "qwen3:8b",
  prompt: "Explain REST APIs.",
  stream: false,
  think: false,
  options: {
    temperature: 0.3,
    num_predict: 200,
  },
});

console.log(response.response);
```

## Experimental Results

| Metric | Value |
|--------|-------|
| Model | qwen3:8b |
| Input Tokens | 36 |
| Output Tokens | 200 |
| Total Duration | 27.37 seconds |
| Model Load Time | 3659.39 ms |
| Finish Reason | length |

The generation stopped after reaching the configured
output token limit.

---

# 2. Chat API

**File:** `02-chat.ts`

The chat method accepts an array of messages containing
conversation roles and content.

```typescript
import { Ollama, type Message } from "ollama";

const messages: Message[] = [
  {
    role: "system",
    content: "You are a helpful assistant.",
  },
  {
    role: "user",
    content: "My name is Vaibhav.",
  },
];

const response = await ollama.chat({
  model: "qwen3:8b",
  messages,
  think: false,
});

messages.push(response.message);
```

## Key Features

- Built-in message types
- Multi-turn conversation support
- Structured message roles
- Automatic response parsing
- Configurable inference parameters

## Experimental Results

| Request | Input Tokens |
|---------|-------------:|
| 1 | 38 |
| 2 | 68 |
| 3 | 103 |
| 4 | 126 |

The chatbot successfully recalled the user's name
and learning objective from the supplied conversation history.

Conversation memory remains managed by the application.

---

# 3. Streaming and Cancellation

**File:** `03-streaming.ts`

Streaming allows the application to display generated
content incrementally.

```typescript
const response = await ollama.chat({
  model: "qwen3:8b",
  messages,
  stream: true,
  think: false,
});

for await (const chunk of response) {
  process.stdout.write(chunk.message.content);
}
```

## Cancellation

```typescript
ollama.abort();
```

The SDK supports cancellation of active streaming requests.

The abort method applies to active streams associated
with the client instance. Applications handling concurrent
requests should consider dedicated clients when independent
cancellation is required.

## Experimental Results

| Metric | Value |
|--------|-------|
| Cancellation | Successful |
| Characters Generated | 348 |
| TTFT | 502.02 ms |

---

# 4. Structured Output

**File:** `04-structured-output.ts`

The SDK supports schema-guided generation using
JSON Schema and Zod.

## Implementation

```typescript
const schema = z.object({
  title: z.string(),
  priority: z.enum([
    "Low",
    "Medium",
    "High",
    "Critical"
  ]),
  actionItems: z.array(z.string()),
}).strict();

const response = await ollama.chat({
  model: "qwen3:8b",
  messages,
  format: z.toJSONSchema(schema, {
    target: "draft-7",
  }),
  stream: false,
  think: false,
});

const result = schema.safeParse(
  JSON.parse(response.message.content)
);
```

## Use Case

AI-powered technical support ticket classification.

### Extracted Information

- Ticket title
- Category
- Priority
- Summary
- Affected services
- Action items
- Immediate attention requirement

### Experimental Results

| Property | Generated Value |
|----------|-----------------|
| Category | Support |
| Priority | High |
| Affected Services | Authentication Service, Redis |
| Action Items | 3 |
| Immediate Attention | true |

Structured generation controls the output format.
Application-level validation remains important for
business requirements and factual accuracy.

---

# 5. Model Management

**File:** `05-model-management.ts`

The SDK provides programmatic access to Ollama
model management operations.

## CLI vs SDK

| CLI Command | SDK Method |
|-------------|------------|
| `ollama list` | `ollama.list()` |
| `ollama show` | `ollama.show()` |
| `ollama ps` | `ollama.ps()` |
| `ollama pull` | `ollama.pull()` |
| `ollama rm` | `ollama.delete()` |

## Installed Models

```typescript
const models = await ollama.list();

console.table(models.models);
```

## Model Metadata

```typescript
const modelInfo = await ollama.show({
  model: "qwen3:8b",
});

console.log(modelInfo.details);
```

## Running Models

```typescript
const runningModels = await ollama.ps();
```

## Observed Model Configuration

| Property | Value |
|----------|-------|
| Model | Qwen3 8B |
| Parameter Count | 8,190,735,360 |
| Storage Size | 4.87 GiB |
| Model Format | GGUF |
| Quantization | Q4_K_M |
| Transformer Blocks | 36 |
| Attention Heads | 32 |
| Key-Value Heads | 8 |
| Context Length | 40,960 |
| Internal Embedding Length | 4,096 |
| Feed Forward Length | 12,288 |

These values describe the locally installed model.

The configured runtime context window may be smaller
than the model's listed context capacity.

## Important Concepts

### Parameters

Learned numerical values that determine model behaviour.

### Quantization

A technique that represents model weights using reduced
numerical precision to decrease storage and memory usage.

### GGUF

A file format used for distributing and running models
with compatible local inference engines.

### Installed vs Running Models

An installed model exists on disk.

A running model is currently loaded into memory
by the inference runtime.

---

# 6. Embeddings Introduction

**File:** `06-embeddings-intro.ts`

Embeddings are numerical representations of information
that can capture semantic relationships between inputs.

## Implementation

```typescript
const response = await ollama.embed({
  model: "all-minilm",
  input: [
    "I love programming",
    "I enjoy writing code",
    "I love eating pizza",
  ],
});
```

## Example Embedding

```typescript
[
  -0.03615611,
  -0.01283814,
  0.0030340524,
  -0.016782863,
  0.009472797,
  -0.065211274
]
```

The example shows a subset of the generated vector.

## Experimental Results

| Input | Dimensions |
|-------|-----------:|
| I love programming | 384 |
| I enjoy writing code | 384 |
| I love eating pizza | 384 |

Every input produced a fixed-length vector containing
384 numerical values.

## Embedding Model vs Generative Model

| Property | All-MiniLM | Qwen3 8B |
|----------|------------|----------|
| Parameter Size | 23M | 8.2B |
| Primary Purpose | Text embeddings | Text generation |
| Output | Numerical vectors | Generated text |
| SDK Method | embed | generate / chat |
| Primary Use Case | Semantic retrieval | Conversational AI |

---

# 7. Cosine Similarity

**File:** `06-cosine-similarity.ts`

Cosine similarity measures the directional similarity
between two vectors.

## Mathematical Formula

$$
\operatorname{cosine}(A,B)
=
\frac{A \cdot B}{\|A\|\|B\|}
$$

## Implementation

```typescript
function cosineSimilarity(
  vectorA: number[],
  vectorB: number[]
): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error("Vector dimensions must match");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    const a = vectorA[i]!;
    const b = vectorB[i]!;

    dotProduct += a * b;
    magnitudeA += a * a;
    magnitudeB += b * b;
  }

  const denominator =
    Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0) {
    throw new Error("Cannot compare zero vectors");
  }

  return dotProduct / denominator;
}
```

## Experimental Results

Reference sentence:

> I love programming

| Sentence | Dimensions | Similarity |
|----------|-----------:|-----------:|
| I love programming | 384 | 1.0000 |
| I enjoy writing code | 384 | 0.7146 |
| Software development is my passion | 384 | 0.6803 |
| I love eating pizza | 384 | 0.4422 |
| The weather is beautiful today | 384 | 0.0666 |

## Observations

- Identical text produced matching vectors in this experiment.
- Semantically related sentences received higher scores.
- Shared keywords alone did not determine the ranking.
- Unrelated content received a relatively low score.

Similarity scores are model-dependent and should not
be interpreted as calibrated probabilities.

## Semantic Retrieval Architecture

```mermaid
flowchart TD
    A[Documents] --> B[Embedding Model]
    B --> C[(Vector Storage)]
    D[User Query] --> E[Query Embedding]
    E --> F[Similarity Search]
    C --> F
    F --> G[Relevant Original Documents]
    G --> H[LLM]
    H --> I[Generated Answer]
```

## Important Learning

The original text and its embedding are typically
stored together or linked through a document identifier.

Similarity search identifies relevant vectors.

The application retrieves the associated original text
and supplies it to the language model.

---

# 8. Reusable Ollama SDK Service

**Files:**

- `src/common/ollama.service.ts`
- `src/07-ollama-sdk/07-sdk-service.ts`

A centralized SDK service provides a common application
interface for multiple AI capabilities.

## Available Methods

| Method | Responsibility |
|--------|----------------|
| ai.generate() | Text generation |
| ai.chat() | Conversational response |
| ai.stream() | Incremental generation |
| ai.structured() | Schema-guided generation |
| ai.embed() | Vector generation |
| ai.listModels() | Installed model discovery |
| ai.abort() | Active stream cancellation |

## Import

```typescript
import { ai } from "../common/ollama.service.js";
```

## Text Generation

```typescript
const answer = await ai.generate(
  "Explain REST APIs in simple words."
);
```

## Chat

```typescript
const response = await ai.chat([
  {
    role: "user",
    content: "What is TypeScript?",
  },
]);

console.log(response.content);
```

## Streaming

```typescript
for await (const chunk of ai.stream([
  {
    role: "user",
    content: "Explain microservices.",
  },
])) {
  process.stdout.write(chunk);
}
```

## Structured Output

```typescript
const developerSchema = z.object({
  name: z.string(),
  profession: z.string(),
  skills: z.array(z.string()),
}).strict();

const developer = await ai.structured(
  developerSchema,
  "Vaibhav is a software developer working with TypeScript."
);
```

## Embeddings

```typescript
const vectors = await ai.embed([
  "I love programming.",
  "I enjoy writing code.",
]);
```

## Model Management

```typescript
const models = await ai.listModels();
```

## Experimental Verification

| Functionality | Result |
|---------------|--------|
| Text Generation | Passed |
| Conversation Recall | Passed |
| Streaming | Passed |
| Structured Output | Passed |
| Schema Validation | Passed |
| Batch Embeddings | Passed |
| Model Listing | Passed |

## Software Engineering Principles

- Encapsulation
- Abstraction
- Separation of concerns
- Type-safe generics
- Shared service instance
- Centralized configuration
- Reusable model parameters
- Async iteration
- DRY principle

---

# Native REST API vs Ollama SDK

| Feature | Native REST API | Ollama SDK |
|---------|-----------------|------------|
| HTTP requests | Manual | SDK-managed |
| Request serialization | Manual | SDK-managed |
| Response parsing | Manual | SDK-managed |
| Streaming parser | Manual | Built-in |
| Binary decoding | Manual | Built-in |
| TypeScript definitions | Custom | Built-in |
| Model management | REST endpoints | SDK methods |
| Cancellation | AbortController | SDK abort method |
| Conversation memory | Application | Application |
| Business validation | Application | Application |
| Custom retry policies | Application | Application |

Understanding native API communication helps with debugging,
custom integrations and evaluating SDK behaviour.

---

# Troubleshooting

## Ollama Connection Error

Verify that the Ollama application is running.

```bash
ollama list
```

## Model Not Found

```bash
ollama pull qwen3:8b
```

## Embedding Model Not Found

```bash
ollama pull all-minilm
```

## Git Bash Interactive Input

Use winpty when interactive terminal input does not work.

```bash
winpty node.exe --import tsx src/07-ollama-sdk/03-streaming.ts
```

## Response Truncation

Review the `num_predict` setting and inspect
the generation finish reason.

## Embedding Dimension Mismatch

Generate query and document embeddings using the same
embedding model and compatible configuration.

---

# Production Considerations

- Externalize model configuration.
- Implement request timeouts.
- Add bounded retry policies for recoverable failures.
- Support independent cancellation for concurrent requests.
- Validate generated structured data.
- Monitor input and output token usage.
- Measure TTFT and end-to-end latency.
- Avoid unnecessary model loading and unloading.
- Protect sensitive application data.
- Handle model and embedding version changes.
- Evaluate semantic retrieval quality.
- Rebuild stored embeddings when changing embedding spaces.

The current reusable service is a learning implementation.
Additional reliability and observability features are
required for production deployment.

---

# Interview Questions and Answers

## 1. What is an AI SDK?

An AI SDK provides programming interfaces that simplify
communication with AI models and inference services.

## 2. What is Ollama?

Ollama is a platform for running and interacting with
language models locally or through supported services.

## 3. What is the difference between an SDK and a REST API?

A REST API exposes HTTP endpoints. An SDK provides
language-specific abstractions around API communication.

## 4. Does using an SDK improve model intelligence?

No. The SDK simplifies integration. Model capabilities
depend on the model and inference configuration.

## 5. What is the difference between generate and chat?

Generate accepts a prompt. Chat accepts structured
conversation messages with roles.

## 6. Does the SDK automatically manage conversation memory?

The application must maintain and supply the required
conversation history for the examples in this chapter.

## 7. How does SDK streaming work?

The SDK exposes an asynchronous iterator that provides
incremental response objects.

## 8. What is the purpose of ollama.abort()?

It cancels active streaming requests associated with
the client instance.

## 9. What is quantization?

Quantization reduces the numerical precision used to
represent model weights, generally reducing memory
and storage requirements.

## 10. What is an embedding?

An embedding is a learned numerical representation
of information in a vector space.

## 11. What is a vector?

A vector is an ordered collection of numerical values.

## 12. What is embedding dimensionality?

The number of numerical components in an embedding vector.

## 13. Why do different sentences produce vectors of equal length?

An embedding model maps supported inputs into a vector
space with a configured output dimension.

## 14. What is cosine similarity?

Cosine similarity measures the directional alignment
between two non-zero vectors.

## 15. What is semantic similarity?

Semantic similarity measures how closely related
the meanings of two inputs are.

## 16. Can embedding vectors be directly converted back
## into the exact original text?

Standard text embedding models do not provide a reliable
general-purpose inverse operation. Retrieval systems
retain the original content separately.

## 17. Why use a dedicated embedding model?

Dedicated embedding models are optimized for representations
useful in retrieval, similarity search and related tasks.

## 18. Can vectors from different embedding models be compared?

Only when their embedding spaces are compatible.
Matching dimensions alone do not establish compatibility.

## 19. How are embeddings used in RAG?

Document and query embeddings enable similarity search.
Relevant original content is retrieved and supplied
to the language model as context.

## 20. Why create a reusable SDK service?

It centralizes configuration, reduces duplicated code
and provides a consistent interface for AI capabilities.

---

# Key Takeaways

- SDKs simplify AI application development.
- Native REST API knowledge remains valuable.
- Conversation state requires application-level management.
- Streaming can be consumed using async iteration.
- Zod supports runtime validation and type inference.
- Model management can be performed programmatically.
- Embeddings represent text numerically.
- Cosine similarity enables semantic comparison.
- Embedding dimensions depend on model configuration.
- Reusable services improve maintainability.
- Embeddings and semantic search provide foundations
  for vector databases and RAG.

---

## Official References

- [Ollama JavaScript SDK](https://github.com/ollama/ollama-js)
- [Ollama Documentation](https://docs.ollama.com/)
- [Ollama Embeddings](https://docs.ollama.com/capabilities/embeddings)
- [Zod Documentation](https://zod.dev/)

---

## Next Chapter

[08 - Cloud LLM Integration](../08-cloud-llm/)

Explore cloud-based model providers, API authentication,
model configuration and provider-independent application
architecture.