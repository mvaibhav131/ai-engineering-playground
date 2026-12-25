# 08 — Cloud LLM & OpenAI-Compatible APIs

This chapter explores how to integrate Large Language Models (LLMs)
using OpenAI-compatible APIs, manage token usage, estimate costs,
switch models, handle failures, and build provider-independent AI services.

All experiments in this chapter use a locally running Ollama server
through its native API and OpenAI-compatible endpoints.

## Learning Objectives

- Understand OpenAI-compatible APIs
- Integrate the OpenAI TypeScript SDK
- Handle streaming responses
- Maintain conversation history
- Generate structured JSON output
- Calculate token usage and estimated API costs
- Switch between different models
- Implement model fallback
- Build provider-independent AI services

## Prerequisites

- Node.js
- TypeScript
- pnpm
- Ollama
- Zod

## Installation

```bash
pnpm add openai ollama dotenv zod
```

Download the required models.

```bash
ollama pull qwen3:8b
ollama pull qwen3:0.6b
```

Verify installed models.

```bash
ollama list
```

## Environment Configuration

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

## 1. Understanding Cloud LLMs

Cloud LLMs are language models hosted on remote infrastructure
and accessed through APIs.

Applications send prompts or messages to an API and receive
AI-generated responses.

### Local vs Cloud LLM

| Feature | Local LLM | Cloud LLM |
|---|---|---|
| Hosting | Local machine | Remote infrastructure |
| Internet | Usually unnecessary after download | Required |
| API key | Usually unnecessary | Usually required |
| Cost | Hardware and electricity | Provider-dependent |
| Performance | Local hardware | Provider infrastructure |
| Model management | Developer | Provider |
| Data processing | Local | Remote provider |
| Scalability | Hardware-dependent | Provider-dependent |

Examples of cloud AI providers include OpenAI, Anthropic,
Google Gemini, and other hosted inference platforms.

## 2. OpenAI-Compatible API

An OpenAI-compatible API follows supported parts of the OpenAI
request and response format.

Ollama provides compatible endpoints, allowing developers to use
the OpenAI SDK with locally installed models.

### API Endpoints

| Operation | Ollama Native API | OpenAI-Compatible API |
|---|---|---|
| Text generation | `/api/generate` | `/v1/completions` |
| Chat | `/api/chat` | `/v1/chat/completions` |
| Embeddings | `/api/embed` | `/v1/embeddings` |
| List models | `/api/tags` | `/v1/models` |

Compatibility can vary across providers and models.

### Example Request

```typescript
const response = await fetch(
  "http://localhost:11434/v1/chat/completions",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "qwen3:8b",
      messages: [
        {
          role: "user",
          content: "Explain REST API.",
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
      reasoning_effort: "none",
      stream: false,
    }),
  }
);

const data = await response.json();

console.log(data.choices[0].message.content);
```

### Response Structure

```json
{
  "model": "qwen3:8b",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "A REST API allows applications to communicate."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 30,
    "completion_tokens": 50,
    "total_tokens": 80
  }
}
```

### Important Learning

Changing the API format does not automatically change the
underlying model or hosting environment.

The OpenAI-compatible endpoint used here still runs inference
through the local Ollama server.

## 3. OpenAI SDK

The OpenAI SDK simplifies API communication by handling HTTP
requests, response parsing, streaming, and common errors.

```typescript
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://localhost:11434/v1",
  apiKey: "ollama",
});

const response = await client.chat.completions.create({
  model: "qwen3:8b",
  messages: [
    {
      role: "user",
      content: "Explain dependency injection.",
    },
  ],
  reasoning_effort: "none",
  max_tokens: 200,
});

console.log(response.choices[0]?.message.content);
```

The placeholder API key satisfies the SDK configuration
requirement for this local Ollama setup.

## 4. Ollama SDK vs OpenAI SDK

| Feature | Ollama SDK | OpenAI SDK |
|---|---|---|
| Package | `ollama` | `openai` |
| Chat method | `ollama.chat()` | `client.chat.completions.create()` |
| Input | `messages` | `messages` |
| Output limit | `options.num_predict` | `max_tokens` in this setup |
| Temperature | `options.temperature` | `temperature` |
| Streaming | `stream: true` | `stream: true` |
| Response | `response.message.content` | `response.choices[0].message.content` |
| Streaming content | `chunk.message.content` | `chunk.choices[0].delta.content` |
| Input tokens | `prompt_eval_count` | `usage.prompt_tokens` |
| Output tokens | `eval_count` | `usage.completion_tokens` |
| Finish reason | `done_reason` | `finish_reason` |

## 5. Reasoning Models

Some models generate reasoning tokens before producing their
final answer.

If the output token budget is exhausted during reasoning,
the final response may be empty or incomplete.

### Observed Experiment

| Metric | Value |
|---|---:|
| Input tokens | 30 |
| Output tokens | 500 |
| Total tokens | 530 |
| Finish reason | length |
| Final content | Empty |

For the Qwen3 model and compatible API used in this experiment,
reasoning was disabled using the following parameter.

```typescript
reasoning_effort: "none"
```

The native Ollama equivalent used in earlier chapters was:

```typescript
think: false
```

Reasoning controls depend on the model and provider.

## 6. Streaming Responses

Streaming allows an application to display generated content
incrementally as it arrives.

```typescript
const stream = await client.chat.completions.create({
  model: "qwen3:8b",
  messages: [
    {
      role: "user",
      content: "Explain microservices.",
    },
  ],
  reasoning_effort: "none",
  stream: true,
});

let fullResponse = "";

for await (const chunk of stream) {
  const content = chunk.choices[0]?.delta.content ?? "";

  process.stdout.write(content);

  fullResponse += content;
}
```

### Benefits

- Faster perceived response time
- Improved chatbot experience
- Incremental response processing
- Support for generation cancellation
- Ability to measure Time to First Token (TTFT)

Streaming does not necessarily reduce total generation time.

## 7. Conversation History

Chat completion requests are generally stateless.

The application maintains conversation history and sends
relevant previous messages with the current request.

```typescript
const messages = [
  {
    role: "system",
    content: "You are a helpful assistant.",
  },
  {
    role: "user",
    content: "My name is Vaibhav.",
  },
  {
    role: "assistant",
    content: "Hello Vaibhav!",
  },
  {
    role: "user",
    content: "What is my name?",
  },
];
```

### Message Roles

| Role | Purpose |
|---|---|
| system | Defines assistant behavior |
| user | Represents user input |
| assistant | Represents previous AI responses |
| tool | Represents tool execution results |

Longer conversation history increases input token consumption.

Techniques from Chapter 05 can help manage this growth.

- Sliding window
- Conversation summarization
- Persistent memory
- Fact extraction

## 8. Structured Output

Structured output allows applications to receive predictable
JSON data that can be processed programmatically.

Zod can define the schema, infer TypeScript types, and validate
the generated response at runtime.

```typescript
import { z } from "zod";

const MeetingSchema = z.object({
  title: z.string(),
  date: z.string(),
  durationMinutes: z.number(),
  participants: z.array(z.string()),
  actionItems: z.array(
    z.object({
      task: z.string(),
      assignedTo: z.string(),
    })
  ),
});

type Meeting = z.infer<typeof MeetingSchema>;
```

### Response Format

```typescript
response_format: {
  type: "json_schema",
  json_schema: {
    name: "meeting",
    strict: true,
    schema: z.toJSONSchema(MeetingSchema, {
      target: "draft-7",
    }),
  },
}
```

### Runtime Validation

```typescript
const content = response.choices[0]?.message.content;

if (!content) {
  throw new Error("Empty response");
}

const meeting = MeetingSchema.parse(JSON.parse(content));
```

### Experiment Result

```json
{
  "title": "Sprint Planning meeting",
  "date": "2026-12-28",
  "time": "11:00 AM",
  "durationMinutes": 60,
  "participants": [
    "Vaibhav",
    "Amit",
    "Rahul",
    "Priya"
  ],
  "meetingType": "Online",
  "platform": "Microsoft Teams"
}
```

### Use Cases

- Meeting analysis
- Resume parsing
- Email classification
- Invoice extraction
- Support ticket analysis
- Automated backend workflows

Schema validation checks structure and configured constraints.
Factual accuracy requires additional verification.

## 9. Token Usage

LLM providers commonly measure consumption using tokens.

| Property | Description |
|---|---|
| prompt_tokens | Tokens consumed by the input |
| completion_tokens | Tokens generated by the model |
| total_tokens | Combined token count |

```typescript
const inputTokens = response.usage?.prompt_tokens ?? 0;

const outputTokens = response.usage?.completion_tokens ?? 0;

const totalTokens = response.usage?.total_tokens ?? 0;
```

Input tokens can include system instructions, conversation
history, user prompts, and other supplied context.

## 10. Token Cost Calculation

Cloud LLM providers often charge different rates for input
and output tokens.

### Example Pricing

The following rates are hypothetical and used for learning.

| Token Type | Price per 1M Tokens |
|---|---:|
| Input | $0.50 |
| Output | $2.00 |

Assumed exchange rate: $1 = ₹85.

### Formula

```typescript
const inputCost =
  (inputTokens / 1_000_000) * inputPrice;

const outputCost =
  (outputTokens / 1_000_000) * outputPrice;

const totalCostUSD = inputCost + outputCost;

const totalCostINR = totalCostUSD * 85;
```

### Actual Experiment Results

| Metric | Value |
|---|---:|
| Input tokens | 28 |
| Output tokens | 97 |
| Total tokens | 125 |
| Estimated input cost | $0.000014 |
| Estimated output cost | $0.000194 |
| Estimated total cost | $0.000208 |
| Estimated cost in INR | ₹0.01768 |

### Monthly Cost Estimation

Assuming 10 requests per user per day, 30 days per month,
and identical average token usage per request.

| Daily Users | Daily Requests | Monthly USD | Monthly INR |
|---:|---:|---:|---:|
| 100 | 1,000 | $6.24 | ₹530.40 |
| 1,000 | 10,000 | $62.40 | ₹5,304 |
| 10,000 | 100,000 | $624 | ₹53,040 |
| 100,000 | 1,000,000 | $6,240 | ₹530,400 |

These are simulated cloud costs. The local Ollama experiments
did not incur cloud API charges.

### Different AI Pricing Models

| AI Service | Common Billing Unit |
|---|---|
| Text generation | Per million tokens |
| Embeddings | Per million tokens |
| Text-to-speech | Per thousand or million characters |
| Speech-to-text | Per minute or second |
| Image generation | Per image or image tokens |
| Video generation | Per generated second or tokens |
| GPU infrastructure | Per second or hour |

Always verify the provider's pricing unit before calculating costs.

## 11. Model Switching

Model switching allows an application to dynamically select
different models without rewriting its core business logic.

```typescript
const models = ["qwen3:0.6b", "qwen3:8b"];

for (const model of models) {
  const response = await generateResponse(model);

  console.log(response);
}
```

### Experiment Results

Both models received the same prompt asking for an explanation
of dependency injection with a TypeScript example.

| Metric | Qwen3 0.6B | Qwen3 8B |
|---|---:|---:|
| Input tokens | 39 | 39 |
| Output tokens | 105 | 65 |
| Total tokens | 144 | 104 |
| Response time | 2.23 sec | 11.61 sec |
| Finish reason | stop | stop |
| Correct DI example | No | Yes |

### Observations

- The smaller model completed the request approximately 5.2x faster.
- The larger model provided a technically correct example.
- The larger model consumed fewer output tokens in this experiment.
- Faster responses do not guarantee better answers.
- Model selection should consider accuracy, latency, and cost.

These observations are based on a single local experiment.
Hardware, model loading, prompt complexity, and generation
settings can affect the results.

### Model Selection Strategy

| Task | Potential Model Choice |
|---|---|
| Simple greetings | Small model |
| Basic classification | Small model |
| Simple extraction | Small model |
| Complex coding | Larger model |
| Architectural analysis | Larger model |
| Complex reasoning | Larger or reasoning model |

Model suitability should be evaluated against representative tasks.

## 12. Model Fallback

Model fallback improves application availability by attempting
an alternative model when the primary model fails.

```typescript
const models = [
  "invalid-model:999b",
  "qwen3:8b",
  "qwen3:0.6b",
];

for (const model of models) {
  try {
    const result = await generateResponse(model);

    return result;
  } catch (error) {
    console.error("Model failed:", model);
  }
}

throw new Error("All models failed");
```

### Retry vs Fallback

| Retry | Fallback |
|---|---|
| Repeats the same operation | Attempts an alternative |
| Usually uses the same model | Can use another model |
| Useful for temporary failures | Useful for model unavailability |
| May use exponential backoff | May use priority-based selection |

### Common API Errors

| Error | Meaning | Possible Handling |
|---|---|---|
| 400 | Invalid request | Correct request parameters |
| 401 | Authentication failure | Check credentials |
| 403 | Permission denied | Check access permissions |
| 404 | Resource or model unavailable | Verify model or use fallback |
| 429 | Rate limit or quota issue | Check quota and retry policy |
| 500 | Internal server error | Limited retry or fallback |
| 503 | Service unavailable | Retry or fallback |
| Timeout | Request exceeded time limit | Review timeout and fallback |

The learning implementation attempts fallback for every error.
Production implementations should classify errors before retrying.

### Important Limitation

Both models in this experiment run on the same Ollama server.

If that server becomes unavailable, switching between models
on the same server cannot restore availability.

Independent infrastructure is required for service-level
redundancy.

## 13. Provider Abstraction

Provider abstraction creates a common interface for multiple
AI providers and SDKs.

It allows business logic to remain independent of provider-specific
request and response formats.

### Common Response Interface

```typescript
interface AIResponse {
  provider: string;
  model: string;
  content: string;
  inputTokens: number;
  outputTokens: number;
  duration: string;
}
```

### Common Provider Interface

```typescript
interface AIProvider {
  generate(prompt: string): Promise<AIResponse>;
}
```

### AI Service

```typescript
class AIService {
  constructor(private readonly provider: AIProvider) {}

  async generate(prompt: string): Promise<AIResponse> {
    return this.provider.generate(prompt);
  }
}
```

### Using the Ollama Provider

```typescript
const ai = new AIService(new OllamaProvider());

const result = await ai.generate("Explain Node.js.");

console.log(result.content);
```

### Switching to the OpenAI-Compatible Provider

```typescript
const ai = new AIService(new OpenAICompatibleProvider());

const result = await ai.generate("Explain Node.js.");

console.log(result.content);
```

Only the injected provider changes.

### Architecture

```mermaid
flowchart TD
    A[Application] --> B[AIService]
    B --> C[AIProvider Interface]
    C --> D[OllamaProvider]
    C --> E[OpenAICompatibleProvider]
    D --> F[Ollama Native API]
    E --> G[OpenAI-Compatible API]
    F --> H[Local Ollama Server]
    G --> H
```

### Software Engineering Concepts

| Concept | Implementation |
|---|---|
| Abstraction | Common AIProvider interface |
| Dependency Injection | Provider supplied through constructor |
| Polymorphism | Different implementations of generate |
| Strategy Pattern | Interchangeable provider implementations |
| Adapter Pattern | Normalizing provider-specific responses |
| Dependency Inversion | AIService depends on an interface |

### Benefits

- Reduced provider coupling
- Reusable business logic
- Easier unit testing
- Simplified provider switching
- Consistent response format
- Easier fallback implementation
- Extensible AI architecture

## 14. Model Switching vs Provider Switching vs Fallback

| Concept | Purpose |
|---|---|
| Model switching | Select a different model |
| Provider switching | Change the underlying provider or adapter |
| Retry | Repeat a failed request |
| Fallback | Use an alternative after failure |
| Model routing | Select a model based on task requirements |
| Load balancing | Distribute requests across available resources |

## 15. Production Best Practices

### Configuration

- Store API keys in environment variables.
- Keep `.env` files out of Git.
- Maintain a safe `.env.example` file.
- Configure models and endpoints externally.

### Reliability

- Configure request timeouts.
- Implement bounded retries.
- Use exponential backoff where appropriate.
- Implement fallback strategies.
- Validate empty and truncated responses.

### Cost Optimization

- Limit unnecessary output tokens.
- Avoid sending irrelevant conversation history.
- Use smaller models for suitable tasks.
- Track token consumption.
- Cache appropriate reusable responses.
- Monitor usage and spending.

### Observability

Track the following metrics for AI requests.

- Model name
- Provider name
- Input tokens
- Output tokens
- Total tokens
- Request duration
- Time to First Token (TTFT)
- Finish reason
- Estimated cost
- Retry count
- Fallback count
- Error rate

Avoid logging sensitive prompts, credentials, or personal data.

## 16. Commands

| Command | Purpose |
|---|---|
| `pnpm compatible-api` | OpenAI-compatible REST API |
| `pnpm openai-sdk` | OpenAI SDK integration |
| `pnpm openai-structured` | Structured output generation |
| `pnpm token-cost` | Token usage and cost estimation |
| `pnpm model-switching` | Compare multiple models |
| `pnpm model-fallback` | Handle model failures |
| `pnpm provider-abstraction` | Provider-independent AI service |
| `pnpm typecheck` | TypeScript validation |

Run `pnpm run` to view all configured scripts.

## 17. Interview Questions

### What is an OpenAI-compatible API?

An API that implements supported parts of the OpenAI API
contract, allowing compatible clients to communicate with
different inference providers.

### Can we use the OpenAI SDK without using OpenAI-hosted models?

Yes. The SDK can communicate with compatible servers by
configuring a different base URL.

### What is the difference between input and output tokens?

Input tokens represent the supplied context and instructions.
Output tokens represent generated content, which may include
reasoning tokens depending on the model.

### Why can an AI response be empty even after consuming tokens?

A reasoning model may exhaust its output budget before
generating the final answer. Other possible causes include
response filtering, tool calls, or provider-specific behavior.

### How can we reduce LLM API costs?

Optimize prompts, manage conversation history, limit output
tokens, use appropriate models, and cache suitable responses.

### What is model fallback?

A reliability mechanism that attempts an alternative model
when the primary model fails.

### What is provider abstraction?

A design approach that provides a common interface for
different AI providers and isolates provider-specific logic.

### How would you select an LLM for a production application?

Evaluate the following factors using representative workloads.

- Accuracy
- Latency
- Cost
- Context window
- Structured output support
- Tool calling support
- Reliability
- Privacy requirements

### Does a larger model always produce better results?

No. Performance depends on the task, training, architecture,
prompt, and inference configuration.

## 18. Chapter Summary

- [x] OpenAI-compatible REST API
- [x] OpenAI TypeScript SDK
- [x] Streaming responses
- [x] Conversation history
- [x] Structured output
- [x] Reasoning configuration
- [x] Token usage tracking
- [x] Cloud cost estimation
- [x] Model switching
- [x] Model fallback
- [x] Provider abstraction
- [x] Dependency injection
- [x] Provider-independent business logic

### Environment Note

This chapter demonstrates cloud-compatible integration patterns
using local inference.

Hosted cloud authentication, actual provider billing, remote
rate limits, and cross-provider failover have not been tested.

## References

- [OpenAI API Documentation](https://platform.openai.com/docs/)
- [OpenAI Node.js SDK](https://github.com/openai/openai-node)
- [Ollama Documentation](https://docs.ollama.com/)
- [Ollama OpenAI Compatibility](https://docs.ollama.com/openai)
- [Ollama JavaScript SDK](https://github.com/ollama/ollama-js)
- [Zod Documentation](https://zod.dev/)

---

## Next Chapter

**09 — Embeddings**

- Text representation
- Embedding models
- Vector dimensions
- Vector magnitude
- Dot product
- Cosine similarity
- Euclidean distance
- Vector normalization
- Batch embeddings
- Embedding model comparison
- Reusable embedding service