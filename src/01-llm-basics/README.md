# 01 - LLM Basics

## Objective

Understand how to interact with a locally running Large Language
Model using TypeScript and REST APIs.

## Tech Stack

- Node.js
- TypeScript
- Ollama
- Qwen3 8B
- Native Fetch API
- dotenv

## Architecture

```mermaid
flowchart TD
    A[TypeScript Application] --> B[Fetch API]
    B --> C[Ollama REST Server]
    C --> D[Qwen3 8B]
    D --> E[Generated Response]
    E --> F[Performance Metrics]
```

## Prerequisites

Install Ollama and download the model.

```bash
ollama pull qwen3:8b
```

## Environment Variables

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

## Run

From the repository root:

```bash
pnpm install
pnpm llm
```

## API Endpoint

POST /api/generate

## Request Parameters

| Parameter | Purpose |
|-----------|---------|
| model | Select the LLM |
| prompt | User instruction |
| stream | Enable incremental responses |
| think | Control thinking mode |
| num_predict | Maximum generated tokens |

## Response Metrics

| Property | Meaning |
|----------|---------|
| total_duration | Total processing time |
| load_duration | Model loading time |
| prompt_eval_count | Input token count |
| eval_count | Generated token count |
| eval_duration | Token generation time |
| done_reason | Generation termination reason |

Duration values are measured in nanoseconds.

## Performance Calculation

```typescript
const seconds = data.total_duration / 1e9;

const tokensPerSecond =
  data.eval_count / (data.eval_duration / 1e9);
```

## Experimental Results

| Metric | Run 1 | Run 2 |
|--------|-------|-------|
| Output Tokens | 845 | 100 |
| Duration | 102.21s | 11.86s |
| Tokens/sec | 8.28 | 8.79 |
| Finish Reason | stop | length |

Runs used different prompts and output limits.

## Key Learnings

- Running pretrained LLMs locally
- Understanding model inference
- Calling LLM REST APIs
- Understanding input and output tokens
- Controlling response length
- Measuring inference performance
- Handling truncated responses

## Interview Questions

### What is LLM inference?

The process of using a trained language model to generate
output from an input prompt.

### What is a token?

A unit of text processed by a language model.
It can represent a word, part of a word or punctuation.

### What is the difference between training and inference?

Training updates model parameters.
Inference uses trained parameters to generate predictions.

### What is token throughput?

The number of tokens generated per second.

### Why can an LLM response be incomplete?

Generation can stop when the configured output token
limit is reached.