# 06 - Structured Output and Runtime Validation

## Overview

This chapter explores how to transform unstructured natural
language into structured, validated and type-safe application
data using Large Language Models.

The implementation progresses from plain text generation
to a reusable generic structured output service using
TypeScript, Ollama, JSON Schema and Zod.

## Learning Objectives

- Understand structured and unstructured LLM responses
- Generate machine-readable JSON
- Define output constraints using JSON Schema
- Validate generated data at runtime using Zod
- Derive TypeScript types automatically
- Extract nested objects and arrays
- Implement business validation
- Implement feedback-based retries
- Build real-world information extraction applications
- Develop a reusable generic AI extraction service

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| TypeScript | Type-safe application development |
| Node.js | Runtime environment |
| Ollama | Local LLM inference |
| Qwen3 8B | Language model |
| JSON Schema | Output structure definition |
| Zod | Runtime validation and type inference |
| Fetch API | REST communication |
| dotenv | Environment configuration |
| pnpm | Package management |

---

## Project Structure

```text
src/
├── common/
│   ├── llm.service.ts
│   └── structured.service.ts
│
└── 06-structured-output/
    ├── 01-unstructured-output.ts
    ├── 02-json-mode.ts
    ├── 03-json-schema.ts
    ├── 04-zod-validation.ts
    ├── 05-type-inference.ts
    ├── 06-nested-output.ts
    ├── 07-retry-validation.ts
    ├── 08-information-extraction.ts
    ├── 09-structured-service.ts
    └── README.md
```

## Prerequisites

Install dependencies.

```bash
pnpm install
```

Additional library introduced in this chapter:

```bash
pnpm add zod
```

Download the required model.

```bash
ollama pull qwen3:8b
```

## Environment Variables

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

## Running the Examples

| Command | Description |
|---------|-------------|
| `pnpm unstructured` | Unstructured response experiment |
| `pnpm json-mode` | JSON mode |
| `pnpm json-schema` | JSON Schema generation |
| `pnpm zod-validation` | Runtime validation |
| `pnpm type-inference` | Automatic TypeScript inference |
| `pnpm nested-output` | Nested structured output |
| `pnpm retry-validation` | Feedback-based validation retries |
| `pnpm email-extractor` | Email information extraction |
| `pnpm structured-service` | Generic structured output service |

---

## Architecture

```mermaid
flowchart TD
    A[Unstructured Input] --> B[Extraction Instructions]
    B --> C[Structured Output Service]
    D[Zod Schema] --> E[JSON Schema Conversion]
    E --> C
    C --> F[Ollama API]
    F --> G[JSON Parsing]
    G --> H[Runtime Validation]
    H --> I{Valid Output?}
    I -->|Yes| J[Type-Safe Data]
    I -->|No| K{Attempts Remaining?}
    K -->|Yes| L[Validation Feedback]
    L --> C
    K -->|No| M[Error Handling]
    J --> N[Application Business Logic]
```

---

# 1. Unstructured Output

**File:** `01-unstructured-output.ts`

A standard LLM request can produce human-readable text,
Markdown, explanations or other unpredictable output formats.

### Example Input

```text
My name is Rahul Sharma.
I have 8 years of experience.
I work with Node.js, React, TypeScript and AWS.
I live in Pune.
```

### Observed Response

```text
Here is the extracted candidate information:

- Name: Rahul Sharma
- Experience: 8 years
- Skills: Node.js, React, TypeScript, AWS
- Location: Pune
```

### Problem

```typescript
const candidate = JSON.parse(response);
```

The operation failed because the generated response
contained Markdown instead of valid JSON.

### Key Learning

Successfully extracting information does not guarantee
a machine-readable response.

---

# 2. JSON Mode

**File:** `02-json-mode.ts`

JSON mode constrains the generated response to JSON.

```typescript
format: "json"
```

### Observed Output

```json
{
  "name": "Rahul Sharma",
  "experience": "8 years",
  "skills": ["Node.js", "React", "TypeScript", "AWS"],
  "location": "Pune",
  "preferredWorkMode": "remote"
}
```

### Parsing

```typescript
const candidate = JSON.parse(data.response);
```

### Limitation

The generated JSON was syntactically valid, but some fields
did not match the application's expected data types.

| Field | Expected | Actual |
|-------|----------|--------|
| experience | number | string |
| preferredWorkMode | Remote | remote |
| isAvailable | boolean | Missing |

### Key Learning

JSON mode controls output format. Explicit schema constraints
are needed to control individual fields.

---

# 3. JSON Schema

**File:** `03-json-schema.ts`

JSON Schema defines the expected structure of generated data.

### Example

```typescript
const candidateSchema = {
  type: "object",
  properties: {
    name: {
      type: "string"
    },
    experience: {
      type: "number",
      minimum: 0
    },
    skills: {
      type: "array",
      items: {
        type: "string"
      }
    },
    preferredWorkMode: {
      type: "string",
      enum: ["Remote", "Hybrid", "Office"]
    }
  },
  required: [
    "name",
    "experience",
    "skills",
    "preferredWorkMode"
  ],
  additionalProperties: false
};
```

### Ollama Integration

```typescript
format: candidateSchema
```

### Common JSON Schema Keywords

| Keyword | Purpose |
|---------|---------|
| type | Define data type |
| properties | Define object fields |
| required | Specify mandatory fields |
| items | Define array element structure |
| enum | Restrict allowed values |
| minimum | Minimum numeric value |
| maximum | Maximum numeric value |
| minLength | Minimum string length |
| minItems | Minimum array length |
| additionalProperties | Control additional fields |

### Experimental Observation

The generated output successfully represented experience
as a number, availability as a boolean and skills as an array.

---

# 4. Zod Runtime Validation

**File:** `04-zod-validation.ts`

Zod validates external data during application execution.

### Example

```typescript
import { z } from "zod";

const candidateSchema = z.object({
  name: z.string().min(1),
  experience: z.number().min(0),
  skills: z.array(z.string()).min(1),
  location: z.string().min(1),
  preferredWorkMode: z.enum([
    "Remote",
    "Hybrid",
    "Office"
  ]),
  isAvailable: z.boolean()
}).strict();
```

### Runtime Validation

```typescript
const result = candidateSchema.safeParse(data);

if (!result.success) {
  console.table(result.error.issues);
} else {
  console.log(result.data);
}
```

### Experimental Results

| Test Case | Result | Validation Errors |
|-----------|--------|------------------:|
| JSON Mode Response | Failed | 3 |
| JSON Schema Response | Passed | 0 |
| Intentionally Invalid Response | Failed | 5 |

### Key Learning

TypeScript provides compile-time type checking.
Zod validates actual incoming data at runtime.

---

# 5. Automatic Type Inference

**File:** `05-type-inference.ts`

A single Zod schema can serve multiple responsibilities.

```typescript
type Candidate = z.infer<typeof candidateSchema>;

const jsonSchema = z.toJSONSchema(candidateSchema, {
  target: "draft-7"
});

const result = candidateSchema.safeParse(data);
```

### Architecture

```mermaid
flowchart TD
    A[Zod Schema] --> B[TypeScript Type]
    A --> C[JSON Schema]
    A --> D[Runtime Validation]
    C --> E[LLM Generation]
    E --> D
    D --> F[Validated Application Data]
```

### Benefits

- Single source of truth
- Reduced schema duplication
- Automatic TypeScript inference
- Better maintainability
- IDE autocomplete
- Consistent validation rules

---

# 6. Nested Structured Output

**File:** `06-nested-output.ts`

Complex application data often contains nested objects
and arrays of objects.

This example implements an AI-powered resume parser.

### Schema Composition

```typescript
const resumeSchema = z.object({
  personalInfo: personalInfoSchema,
  skills: skillsSchema,
  workExperience: z.array(experienceSchema),
  education: educationSchema,
  totalExperience: z.number().min(0)
}).strict();
```

### Example Generated Output

```json
{
  "personalInfo": {
    "name": "Rahul Sharma",
    "location": "Pune",
    "email": null
  },
  "skills": {
    "frontend": ["React", "Angular"],
    "backend": ["Node.js", "Express.js"],
    "database": ["PostgreSQL", "MongoDB"],
    "cloud": ["AWS", "Azure"]
  },
  "workExperience": [
    {
      "company": "ABC Technologies",
      "designation": "Software Developer",
      "years": 3
    },
    {
      "company": "XYZ Solutions",
      "designation": "Senior Software Engineer",
      "years": 5
    }
  ],
  "education": {
    "degree": "Bachelor of Engineering in Computer Science",
    "university": "Pune University",
    "graduationYear": 2018
  },
  "totalExperience": 8
}
```

### Missing Information

```typescript
email: z.string().nullable()
```

Nullable fields provide an explicit representation of
unavailable information.

### Deterministic Verification

```typescript
const calculatedExperience = resume.workExperience.reduce(
  (total, job) => total + job.years,
  0
);
```

### Experimental Results

| Validation | Result |
|------------|--------|
| Nested personal information | Passed |
| Missing email represented as null | Passed |
| Skill categorization | Passed |
| Company information | Passed |
| Experience calculation | Passed |

The model returned eight years of experience, which matched
the sum of the supplied non-overlapping employment periods.

---

# 7. Validation and Retry Handling

**File:** `07-retry-validation.ts`

This example demonstrates how an application can detect
invalid generated data and request a corrected response.

### Business Validation

```typescript
const validationSchema = candidateSchema.refine(
  candidate => {
    const expectedLevel =
      candidate.experience === 0
        ? "Fresher"
        : candidate.experience < 3
          ? "Junior"
          : candidate.experience < 5
            ? "Mid-Level"
            : "Senior";

    return candidate.experienceLevel === expectedLevel;
  },
  {
    message: "Experience level does not match experience.",
    path: ["experienceLevel"]
  }
);
```

### Retry Flow

```mermaid
flowchart TD
    A[Generated Response] --> B[Validation]
    B --> C{Valid?}
    C -->|Yes| D[Return Data]
    C -->|No| E[Extract Validation Errors]
    E --> F{Retry Available?}
    F -->|Yes| G[Request Corrected Output]
    G --> B
    F -->|No| H[Throw Error]
```

### Experimental Results

| Attempt | Experience | Level | Result |
|---------|-----------:|-------|--------|
| 1 - Simulated | 8 | Fresher | Rejected |
| 2 - LLM | 8 | Senior | Accepted |
| 3 | — | — | Not required |

### Error Handling Strategies

| Error | Recommended Handling |
|-------|----------------------|
| Invalid JSON | Retry with correction instructions |
| Schema mismatch | Provide validation feedback |
| Missing source information | Return null or request clarification |
| Business rule violation | Validate or calculate deterministically |
| Truncated response | Review output token limit |
| Network timeout | Implement bounded retry with backoff |
| Rate limiting | Apply provider-specific retry policy |
| Invalid credentials | Correct configuration |

The implemented retry mechanism focuses on JSON parsing
and validation failures.

---

# 8. Real-World Information Extraction

**File:** `08-information-extraction.ts`

This example converts an unstructured email into structured
information suitable for backend processing.

### Extracted Information

- Sender details
- Subject
- Category
- Priority
- Sentiment
- Summary
- Action items
- Deadline
- Reply requirement
- Technologies

### Example Output

```json
{
  "sender": {
    "name": "Amit Sharma",
    "email": "amit@example.com"
  },
  "subject": "Urgent - Production API Performance Issue",
  "category": "Technical",
  "priority": "High",
  "sentiment": "Negative",
  "deadline": "2026-12-28T17:00:00+05:30",
  "replyRequired": true,
  "technologies": [
    "Node.js",
    "PostgreSQL",
    "Redis"
  ]
}
```

### Potential Application Architecture

```mermaid
flowchart TD
    A[Incoming Email] --> B[AI Extraction]
    B --> C[Schema Validation]
    C --> D[Business Validation]
    D --> E[Structured Data]
    E --> F[Task Management]
    E --> G[Notification Service]
    E --> H[Reply Draft]
    E --> I[Calendar Reminder]
```

### Important Observation

The original email contained four actionable requests.
The model extracted three action items and omitted the
request to send a detailed status update.

The generated data passed schema validation.

This demonstrates the importance of semantic validation
and extraction completeness checks.

---

# 9. Generic Structured Output Service

**Files:**

- `src/common/structured.service.ts`
- `src/06-structured-output/09-structured-service.ts`

A reusable generic service centralizes structured
LLM generation and validation.

## Features

- TypeScript generics
- Dynamic Zod schemas
- Automatic JSON Schema conversion
- Runtime validation
- Feedback-based retries
- Configurable model parameters
- Performance metrics
- Type-safe return values
- Error handling

## Service Interface

```typescript
interface StructuredRequest<T extends z.ZodObject> {
  schema: T;
  input: string;
  instructions: string;
  temperature?: number;
  maxTokens?: number;
  maxAttempts?: number;
  showMetrics?: boolean;
}
```

## Generic Function Signature

```typescript
declare function generateStructured<T extends z.ZodObject>(
  options: StructuredRequest<T>
): Promise<z.infer<T>>;
```

## Default Configuration

| Parameter | Default |
|-----------|---------|
| temperature | 0 |
| maxTokens | 500 |
| maxAttempts | 3 |
| showMetrics | false |

## Usage Examples

### Resume Extraction

```typescript
const candidate = await generateStructured({
  schema: candidateSchema,
  input: resumeText,
  instructions: "Extract candidate information."
});
```

### Email Analysis

```typescript
const email = await generateStructured({
  schema: emailSchema,
  input: emailText,
  instructions: "Analyze email and extract action items."
});
```

### Product Extraction

```typescript
const product = await generateStructured({
  schema: productSchema,
  input: productText,
  instructions: "Extract product specifications."
});
```

## Experimental Performance

The following measurements were observed during local
execution using Qwen3 8B.

| Use Case | Input Tokens | Output Tokens | Duration | Attempts |
|----------|-------------:|--------------:|---------:|---------:|
| Resume Extraction | 150 | 42 | 10.18s | 1 |
| Email Analysis | 158 | 73 | 10.22s | 1 |
| Product Extraction | 170 | 75 | 10.55s | 1 |
| Total | 478 | 190 | 30.95s | 3 |

All three examples passed structural validation on
their first attempt.

These measurements represent a small local experiment.
Performance depends on hardware, model configuration,
prompt length and generated output.

---

# Validation Layers

Reliable AI applications require multiple validation layers.

| Layer | Responsibility |
|-------|----------------|
| JSON Parsing | Verify valid JSON syntax |
| Schema Validation | Verify structure and field types |
| Business Validation | Verify application-specific rules |
| Semantic Validation | Verify accuracy against source information |
| Authorization | Verify whether an action is permitted |

## Example

```json
{
  "name": "Rahul",
  "experience": 8,
  "experienceLevel": "Fresher"
}
```

This response may pass structural validation while
failing application-specific business rules.

---

# Output Generation Comparison

| Feature | Plain Text | JSON Mode | JSON Schema | Zod |
|---------|------------|-----------|-------------|-----|
| Human-readable output | Yes | Yes | Yes | N/A |
| JSON syntax constraints | No | Yes | Yes | Validates parsed data |
| Property constraints | No | No | Yes | Yes |
| Runtime validation | No | No | Separate validator | Yes |
| TypeScript inference | No | No | Separate tooling | Yes |
| Custom business rules | Prompt only | Prompt only | Limited | Yes |
| Factual correctness guaranteed | No | No | No | No |

---

# Production Considerations

Before using structured AI output in production:

- Validate all externally generated data.
- Use nullable fields when source information may be missing.
- Avoid silently accepting invented values.
- Define maximum retry limits.
- Handle network failures and truncated responses.
- Measure token usage and inference latency.
- Protect sensitive input and extracted data.
- Treat input documents as untrusted data.
- Keep deterministic calculations in application code.
- Verify critical fields against the original source.
- Apply authorization before executing external actions.
- Maintain schema versions.
- Evaluate extraction accuracy with representative datasets.

---

# Real-World Use Cases

| Application | Extracted Information |
|-------------|-----------------------|
| Resume Parser | Skills, experience, education |
| Email Automation | Priority, deadline, action items |
| Invoice Processing | Invoice number, amount, taxes |
| Customer Support | Category, sentiment, urgency |
| Document Processing | Entities, dates, metadata |
| Meeting Assistant | Decisions, tasks, participants |
| Product Catalog | Price, brand, specifications |
| AI Agents | Tool names and structured arguments |
| Chat Memory | User preferences and profile information |

---

# TypeScript Concepts Covered

- Interfaces
- Generics
- Type inference
- Runtime validation
- Unknown data handling
- Type-safe return values
- Schema composition
- Nested objects
- Arrays of objects
- Nullable fields
- Enums
- Error handling
- Retry loops
- Array.reduce()
- Reusable service architecture

---

# Interview Questions and Answers

## 1. What is structured output in LLM applications?

Structured output is generated information that follows
a predefined machine-readable structure, enabling reliable
application-level processing.

## 2. Why is structured output important?

It allows AI-generated information to be integrated with
APIs, databases, business logic and automation workflows.

## 3. What is the difference between JSON mode and JSON Schema?

JSON mode constrains JSON syntax. JSON Schema additionally
defines expected properties, data types and supported constraints.

## 4. Why is runtime validation required?

Generated data may violate application requirements.
Runtime validation checks actual received values before use.

## 5. Why is TypeScript alone insufficient for API validation?

TypeScript types are erased during compilation and cannot
automatically validate external data at runtime.

## 6. What is Zod?

Zod is a TypeScript-first schema validation library supporting
runtime validation and static type inference.

## 7. What is z.infer?

It derives a TypeScript type from a Zod schema.

## 8. What is z.toJSONSchema?

It converts compatible Zod schemas into JSON Schema
representations that can be supplied to supported LLM APIs.

## 9. What is the difference between parse and safeParse?

parse throws a validation exception on failure.
safeParse returns a result object containing success
or validation error information.

## 10. What is schema composition?

Schema composition combines smaller reusable schemas
into a larger nested structure.

## 11. How should missing information be handled?

Use nullable or optional fields, explicit missing-value rules
and appropriate validation.

## 12. What is feedback-based retry?

It is a technique where validation errors are supplied
to the model during a subsequent generation attempt.

## 13. Why should retry attempts be limited?

To control latency, inference costs and repeated failures.

## 14. Does valid JSON guarantee accurate information?

No. JSON syntax and factual accuracy are separate concerns.

## 15. What is business validation?

Validation of application-specific rules beyond basic
data types and structural requirements.

## 16. What is semantic validation?

Verification that extracted information accurately represents
the original source and includes the required details.

## 17. Why use TypeScript generics in an AI service?

Generics allow one implementation to support different
schemas while preserving schema-specific return types.

## 18. Should LLMs perform deterministic calculations?

LLMs can extract numerical information, while application
code should generally perform critical calculations
and verify results.

## 19. How does structured output support AI agents?

It enables models to produce structured tool arguments,
decisions and intermediate results that applications can
validate before execution.

## 20. How would you design a production information extraction service?

I would combine schema-guided generation, runtime validation,
business rules, bounded retries, observability, extraction
evaluation and appropriate authorization controls.

---

# Key Takeaways

- Natural language can be converted into structured data.
- JSON mode controls response syntax.
- JSON Schema defines output structure.
- Zod provides runtime validation.
- Type inference reduces duplicated definitions.
- Nested schemas represent complex business objects.
- Validation feedback can improve generated output.
- Semantic accuracy requires independent verification.
- Generic services make AI integrations reusable.
- Structured output provides a foundation for tool calling
  and agentic applications.

---

## Next Chapter

[07 - Ollama SDK](../07-ollama-sdk/)

Learn how to replace repetitive low-level REST communication
with the official Ollama JavaScript SDK.