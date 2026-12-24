# 03 - Model Parameters

## Objective

Understand and experiment with LLM inference parameters
using TypeScript and Ollama.

## Model

- Qwen3 8B
- Ollama REST API

## Parameters

| Parameter | Purpose | Example |
|-----------|---------|---------|
| temperature | Controls randomness | 0.7 |
| top_k | Limits candidate tokens | 40 |
| top_p | Cumulative probability threshold | 0.9 |
| seed | Controls random sampling seed | 42 |
| repeat_penalty | Controls token repetition | 1.2 |
| num_predict | Maximum generated tokens | 300 |
| num_ctx | Context window capacity | 4096 |
| stop | Custom stopping sequences | ["END"] |

## Run Experiments

```bash
pnpm temperature
pnpm top-k
pnpm top-p
pnpm seed
pnpm repeat-penalty
pnpm num-predict
pnpm num-context
pnpm stop-sequences
```

## Example Configuration

```typescript
const response = await askAI({
  prompt: "Explain microservices",
  temperature: 0.7,
  topK: 40,
  topP: 0.9,
  seed: 42,
  repeatPenalty: 1.2,
  maxTokens: 300,
  numCtx: 4096,
  stop: ["END"],
  showMetrics: true,
});
```

## Experimental Observations

- Lower temperature produced more consistent responses.
- Top-K of 1 produced identical responses in our experiment.
- Higher Top-P allowed more variation.
- Fixed seeds improved reproducibility.
- Excessive repetition penalties reduced readability.
- Output token limits caused incomplete responses.
- Smaller context windows resulted in missing information.
- Stop sequences successfully controlled generation.

## Context Window Experiment

| Context Size | Input Tokens | Result |
|--------------|--------------|--------|
| 512 | 258 | UNKNOWN |
| 1024 | 514 | UNKNOWN |
| 4096 | 1610 | BLUE-7842 |

## Interview Questions

### Does lower temperature guarantee accuracy?

No. It primarily controls randomness.

### What is the difference between Top-K and Top-P?

Top-K limits candidate count.
Top-P selects candidates using cumulative probability.

### What is the purpose of a seed?

To improve reproducibility during generation.

### What is the difference between num_ctx and num_predict?

num_ctx controls context capacity.
num_predict controls maximum generated tokens.

### Is a context window permanent memory?

No. Previous conversation history must be supplied
or managed separately.

### Why use stop sequences?

To terminate generation when specific text is encountered.

## Key Takeaway

Model parameters influence generation behaviour,
output quality, consistency and resource consumption.