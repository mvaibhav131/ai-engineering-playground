# 02 - Prompt Engineering

## Objective

Learn how to control LLM responses using different prompting
techniques without retraining the model.

## Technology Stack

- TypeScript
- Node.js
- Ollama
- Qwen3 8B

## Folder Structure

```text
02-prompt-engineering/
├── 01-zero-shot.ts
├── 02-one-shot.ts
├── 03-few-shot.ts
├── 04-system-prompt.ts
├── 05-role-prompting.ts
└── README.md
```

## Architecture

```mermaid
flowchart TD
    A[Prompt Engineering Examples] --> B[Common LLM Service]
    B --> C[Ollama REST API]
    C --> D[Qwen3 8B]
    D --> E[Generated Response]
```

## 1. Zero-Shot Prompting

Providing instructions without any solved examples.

Use cases:
- Sentiment analysis
- Text classification
- Translation

```bash
pnpm zero-shot
```

## 2. One-Shot Prompting

Providing one solved example along with instructions.

Use cases:
- Output formatting
- Classification guidance
- Pattern demonstration

```bash
pnpm one-shot
```

## 3. Few-Shot Prompting

Providing multiple solved examples to demonstrate patterns.

Use cases:
- Domain-specific classification
- Multilingual sentiment analysis
- Consistent response formatting

```bash
pnpm few-shot
```

## 4. System Prompting

Defining the assistant's behaviour, instructions and constraints.

Use cases:
- Domain-specific assistants
- Response language control
- Output restrictions

```bash
pnpm system-prompt
```

## 5. Role Prompting

Assigning a specific perspective or professional role
to influence response style and technical depth.

Use cases:
- Code review
- Technical explanations
- Interview preparation
- Architecture discussions

```bash
pnpm role-prompt
```

## Experimental Results

| Technique | Observed Result |
|-----------|-----------------|
| Zero-Shot | 4/5 correct |
| One-Shot | 1/1 correct |
| Few-Shot | 5/5 correct |

Different test inputs were used across experiments.
These results are illustrative and do not establish
which technique performs best overall.

## Key Concepts

### In-Context Learning

The model uses examples provided within the current
context without updating its trained weights.

### Prompt Injection

An input that attempts to override existing instructions.

System prompts alone cannot guarantee security.

### Prompt Evaluation

Measuring model responses against expected outputs.

Accuracy = Correct Predictions / Total Predictions × 100

## Interview Questions

### What is prompt engineering?

The practice of designing and refining instructions
to obtain desired responses from language models.

### What is the difference between zero-shot and few-shot?

Zero-shot provides no solved examples.
Few-shot provides multiple solved examples.

### Does few-shot prompting retrain the model?

No. Examples are provided within the inference context.

### What is the difference between system and user prompts?

System prompts define overarching behaviour.
User prompts provide the current task or question.

### Does role prompting increase model knowledge?

No. It influences how existing knowledge is presented.

### Is few-shot always better than zero-shot?

No. Performance depends on the task, model,
example quality and evaluation dataset.