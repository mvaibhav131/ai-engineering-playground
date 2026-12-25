# 05 - Chat Memory and Context Engineering

## Overview

This chapter explores how conversational AI applications manage
conversation history, retain user information, optimize context
windows and provide personalized responses across sessions.

The implementation progresses from stateless LLM requests to
a reusable conversational AI architecture with persistent memory,
automatic summarization and structured memory extraction.

## Learning Objectives

- Understand stateless and stateful LLM applications
- Implement multi-turn conversations
- Understand system, user and assistant message roles
- Build an interactive terminal chatbot
- Implement real-time streaming with conversation memory
- Optimize context usage using sliding windows
- Persist conversation memory across application restarts
- Summarize older conversations automatically
- Extract structured user information using an LLM
- Design reusable chat and memory services
- Understand practical context engineering

---

## Technology Stack

| Technology | Purpose |
|------------|---------|
| TypeScript | Application development |
| Node.js | Runtime environment |
| Ollama | Local LLM inference |
| Qwen3 8B | Language model |
| Fetch API | REST communication |
| Async Generators | Streaming responses |
| Node.js Readline | Interactive terminal input |
| Node.js File System | Persistent storage |
| JSON Schema | Structured memory extraction |
| dotenv | Environment configuration |
| pnpm | Package management |

---

## Project Structure

```text
ai-engineering-playground/
├── src/
│   ├── common/
│   │   ├── llm.service.ts
│   │   ├── stream.service.ts
│   │   ├── memory.service.ts
│   │   ├── chat.service.ts
│   │   └── memory-extraction.service.ts
│   │
│   └── 05-chat-memory/
│       ├── 01-stateless-llm.ts
│       ├── 02-chat-api.ts
│       ├── 03-conversation-history.ts
│       ├── 04-interactive-chatbot.ts
│       ├── 05-streaming-chatbot.ts
│       ├── 06-sliding-window.ts
│       ├── 07-persistent-memory.ts
│       ├── 08-summarization.ts
│       ├── 09-chat-service.ts
│       ├── 10-automatic-memory-extraction.ts
│       └── README.md
│
├── data/
│   ├── chat-memory.json
│   ├── conversation.json
│   └── user-profile.json
│
├── .env
├── .gitignore
├── package.json
└── tsconfig.json
```

The files under `data/` are generated locally during execution.

---

## Prerequisites

Install project dependencies.

```bash
pnpm install
```

Download the required model.

```bash
ollama pull qwen3:8b
```

Verify the installed model.

```bash
ollama list
```

## Environment Configuration

Create a `.env` file in the repository root.

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
```

Add the following entries to `.gitignore`.

```gitignore
.env
data/
```

Personal conversation history and extracted user profiles
should remain outside version control.

---

## Running the Examples

Run commands from the repository root.

| Command | Description |
|---------|-------------|
| `pnpm stateless` | Stateless LLM experiment |
| `pnpm chat-api` | Chat API and message roles |
| `pnpm chat-history` | Dynamic conversation history |
| `pnpm chat:gitbash` | Interactive chatbot |
| `pnpm chat-stream:gitbash` | Streaming chatbot |
| `pnpm chat-window:gitbash` | Sliding window memory |
| `pnpm chat-memory:gitbash` | Persistent JSON memory |
| `pnpm chat-summary` | Conversation summarization |
| `pnpm chat-service:gitbash` | Reusable chat service |
| `pnpm auto-memory:gitbash` | Automatic memory extraction |

For interactive scripts in other terminals, run the TypeScript
file directly using tsx.

```bash
pnpm exec tsx src/05-chat-memory/04-interactive-chatbot.ts
```

---

# 1. Stateless LLM

**File:** `01-stateless-llm.ts`

An LLM request is stateless when previous conversation
information is not supplied to the model.

Each request is processed independently.

## Example

```typescript
await askAI({
  prompt: "My name is Vaibhav.",
});

await askAI({
  prompt: "What is my name?",
});
```

The second request does not automatically contain the
information supplied in the first request.

## Architecture

```mermaid
flowchart TD
    A[Request 1] --> B[LLM]
    B --> C[Response 1]
    D[Request 2] --> E[LLM]
    E --> F[Response 2]
```

## Experimental Observation

```text
User: My name is Vaibhav.
AI: I remember your name is Vaibhav.

User: What is my name?
AI: I don't know.
```

## Key Learning

A model acknowledging information does not mean the
application has stored that information for future requests.

Conversation state must be managed explicitly.

---

# 2. Chat API and Message Roles

**File:** `02-chat-api.ts`

The Ollama Chat API supports conversations through
an ordered array of messages.

## API Comparison

| Feature | Generate API | Chat API |
|---------|--------------|----------|
| Endpoint | `/api/generate` | `/api/chat` |
| Input | Prompt | Messages array |
| Output | `response` | `message.content` |
| Message roles | Prompt configuration | Structured roles |
| Streaming | Supported | Supported |
| Automatic persistent memory | No | No |

## Message Interface

```typescript
interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
```

## Message Roles

| Role | Responsibility |
|------|----------------|
| system | Defines behaviour and instructions |
| user | Represents user input |
| assistant | Represents previous AI responses |

## Example Request

```typescript
const messages: ChatMessage[] = [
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
    content: "Nice to meet you, Vaibhav.",
  },
  {
    role: "user",
    content: "What is my name?",
  },
];
```

## Experimental Results

| Experiment | Response |
|------------|----------|
| Without history | I don't know |
| With history | Your name is Vaibhav |

## Key Learning

A messages array provides the conversation context required
to answer follow-up questions.

---

# 3. Dynamic Conversation History

**File:** `03-conversation-history.ts`

Conversation history is maintained dynamically by storing
user messages and assistant responses in an array.

## Implementation

```typescript
messages.push({
  role: "user",
  content: question,
});

const response = await chatAI(messages);

messages.push({
  role: "assistant",
  content: response,
});
```

## Conversation Flow

```mermaid
flowchart TD
    A[User Input] --> B[Append User Message]
    B --> C[Send Message History]
    C --> D[LLM Response]
    D --> E[Append Assistant Message]
    E --> F[Wait for Next Input]
    F --> A
```

## Experimental Results

| Request | Messages After Response | Input Tokens |
|---------|-------------------------|--------------|
| 1 | 3 | 66 |
| 2 | 5 | 89 |
| 3 | 7 | 114 |
| 4 | 9 | 145 |
| 5 | 11 | 165 |
| 6 | 13 | 188 |
| 7 | 15 | 210 |
| 8 | 17 | 231 |
| 9 | 19 | 260 |

Cumulative input tokens across nine requests: **1,468**

## Limitations

- Conversation history grows continuously.
- Input token consumption increases.
- Long conversations may exceed context capacity.
- Cloud API costs may increase.
- In-memory history disappears when the application exits.

---

# 4. Interactive Terminal Chatbot

**File:** `04-interactive-chatbot.ts`

This implementation accepts dynamic user input through
the Node.js Readline API.

## Example

```typescript
import { createInterface } from "node:readline/promises";

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

const input = await rl.question("You: ");
```

## Supported Commands

| Command | Purpose |
|---------|---------|
| `/history` | Display conversation history |
| `/clear` | Clear conversation history |
| `/stats` | Display token usage |
| `/exit` | Exit the chatbot |

## Application-Level Commands

Commands such as `/exit` and `/clear` are handled locally.

```typescript
if (input === "/exit") {
  break;
}
```

This avoids unnecessary LLM requests.

## Experimental Results

| Metric | Observed Value |
|--------|----------------|
| Total Messages | 21 |
| Cumulative Input Tokens | 2,511 |
| Cumulative Output Tokens | 244 |
| Total Tokens | 2,755 |

## Key Learning

Chatbot interaction involves both application logic and
language model inference.

The application manages commands, state and user input.

---

# 5. Streaming Chatbot

**File:** `05-streaming-chatbot.ts`

This implementation combines conversation memory with
real-time response streaming.

## Implementation

```typescript
let fullResponse = "";

for await (const event of streamChat(messages)) {
  if (event.message?.content) {
    process.stdout.write(event.message.content);

    fullResponse += event.message.content;
  }
}

messages.push({
  role: "assistant",
  content: fullResponse,
});
```

## Architecture

```mermaid
flowchart TD
    A[User Input] --> B[Conversation History]
    B --> C[Ollama Chat API]
    C --> D[Streaming Response]
    D --> E[Live Terminal Output]
    D --> F[Accumulate Text]
    F --> G[Complete Assistant Message]
    G --> B
```

## Key Learning

Individual streaming chunks are accumulated into one
assistant message before being added to conversation history.

## Performance Metrics

- Time to First Token (TTFT)
- Input token count
- Output token count
- Finish reason
- Cumulative token usage

## Experimental Results

| Request | Input Tokens | Output Tokens | TTFT |
|---------|--------------|---------------|------|
| 1 | 103 | 10 | 5679.22 ms |
| 2 | 125 | 14 | 566.81 ms |
| 3 | 152 | 32 | 623.55 ms |
| 4 | 209 | 140 | 968.98 ms |

---

# 6. Sliding Window Memory

**File:** `06-sliding-window.ts`

Sliding window memory limits the number of previous
conversation turns included in each LLM request.

## Implementation

```typescript
const MAX_TURNS = 3;

const recentMessages = history.slice(-MAX_TURNS * 2);
```

Each completed conversation turn contains two messages.

- One user message
- One assistant message

Three turns therefore contain six messages.

## Sliding Window Behaviour

| Current Turn | Previous Turns Included |
|--------------|-------------------------|
| 1 | None |
| 2 | 1 |
| 3 | 1, 2 |
| 4 | 1, 2, 3 |
| 5 | 2, 3, 4 |
| 6 | 3, 4, 5 |
| 7 | 4, 5, 6 |

## Experimental Observation

The user provided a project code.

```text
My project code is BLUE-7842.
```

After three additional conversations, the original
project code was outside the sliding window.

```text
User: What is my project code?
AI: I don't know.
```

| Storage | Project Code Available |
|---------|------------------------|
| Full application history | Yes |
| Recent sliding window | No |
| LLM request context | No |

## Benefits

- Reduces unnecessary context
- Controls conversation growth within requests
- Can reduce inference latency
- Can reduce cloud API costs
- Preserves recent conversational continuity

## Limitations

- Important older information may become unavailable.
- Message count does not guarantee a fixed token count.
- Long individual messages can still exceed context capacity.

---

# 7. Persistent Memory

**File:** `07-persistent-memory.ts`

Persistent memory allows conversations and selected facts
to survive application restarts.

## Storage

```text
data/chat-memory.json
```

## Memory Interface

```typescript
interface ChatMemory {
  history: ChatMessage[];
  facts: string[];
}
```

## Example Stored Memory

```json
{
  "history": [
    {
      "role": "user",
      "content": "What is JavaScript?"
    },
    {
      "role": "assistant",
      "content": "JavaScript is a programming language."
    }
  ],
  "facts": [
    "My name is Vaibhav",
    "I am a Senior Software Developer",
    "My project code is BLUE-7842"
  ]
}
```

## Supported Commands

| Command | Purpose |
|---------|---------|
| `/remember` | Save an important fact |
| `/facts` | Display stored facts |
| `/history` | Display conversation history |
| `/window` | Display recent messages |
| `/clear` | Clear conversation history |
| `/forget` | Clear history and saved facts |
| `/exit` | Exit the application |

## Persistence Flow

```mermaid
flowchart TD
    A[Application Start] --> B[Read JSON File]
    B --> C[Restore Memory]
    C --> D[User Conversation]
    D --> E[Update Memory]
    E --> F[Save JSON File]
    F --> G[Application Restart]
    G --> B
```

## Experimental Results

| Metric | Initial Session | Restarted Session |
|--------|-----------------|-------------------|
| Restored Messages | 0 | 8 |
| Saved Facts | 0 | 4 |
| Name Recall | Unavailable | Successful |
| Project Code Recall | Unavailable | Successful |

## Key Learning

Persistent storage preserves information across sessions.
The application must still select and supply relevant
information to the language model.

---

# 8. Conversation Summarization

**File:** `08-summarization.ts`

Conversation summarization compresses older messages
into a shorter representation while preserving important
information.

## Implementation

```typescript
const olderMessages = history.slice(0, -6);

const recentMessages = history.slice(-6);

const summary = await summarizeHistory(olderMessages);
```

## Architecture

```mermaid
flowchart TD
    A[Conversation History] --> B[Older Messages]
    A --> C[Recent Messages]
    B --> D[Summarization LLM]
    D --> E[Compressed Summary]
    E --> F[Context Builder]
    C --> F
    F --> G[Final LLM Request]
```

## Experimental Results

Original conversation contained 12 messages.

| Metric | Value |
|--------|-------|
| Total Messages | 12 |
| Older Messages | 6 |
| Recent Messages | 6 |
| Summary Characters | 81 |

### Generated Summary

```text
Vaibhav is a senior software developer based in Pune
with project code BLUE-7842.
```

### Comparison

| Approach | Response |
|----------|----------|
| Without Summary | I don't know |
| With Summary | Your project code is BLUE-7842 |

## Benefits

- Preserves important older information
- Reduces repeated transmission of long histories
- Extends useful conversational continuity
- Can improve context efficiency

## Limitations

- Generating summaries requires additional inference.
- Summaries may omit important information.
- Repeated summarization may introduce inaccuracies.
- Summaries must be updated when user information changes.

---

# 9. Reusable Chat Service

**File:** `09-chat-service.ts`

This implementation combines multiple memory and streaming
techniques into a modular conversational AI architecture.

## Service Responsibilities

| Service | Responsibility |
|---------|----------------|
| llm.service.ts | Non-streaming LLM requests |
| stream.service.ts | General streaming generation |
| memory.service.ts | Persistence and summarization |
| chat.service.ts | Context construction and chat streaming |
| memory-extraction.service.ts | Structured information extraction |

## Memory Structure

```typescript
interface ChatMemory {
  summary: string;
  history: ChatMessage[];
  facts: string[];
}
```

## Architecture

```mermaid
flowchart TD
    A[Terminal Chatbot] --> B[Load Memory]
    B --> C{History Limit Exceeded?}
    C -->|Yes| D[Update Summary]
    C -->|No| E[Build Context]
    D --> E
    E --> F[Chat Service]
    F --> G[Ollama Chat API]
    G --> H[Stream Response]
    H --> I[Update History]
    I --> J[Persist Memory]
```

## Context Components

- System instructions
- Previous conversation summary
- Important user facts
- Recent conversation messages
- Current user question

## Storage

```text
data/conversation.json
```

## Supported Commands

| Command | Purpose |
|---------|---------|
| `/history` | Display retained conversation messages |
| `/summary` | Display generated summary |
| `/remember` | Store important information manually |
| `/facts` | Display saved facts |
| `/stats` | Display memory statistics |
| `/clear` | Clear history and summary |
| `/exit` | Exit chatbot |

## Context Engineering Experiment

During testing, the application successfully generated
a summary containing fictional user information.

```json
{
  "name": "Tom",
  "age": 44,
  "fav_color": "green",
  "interests": ["travelling"]
}
```

The model initially failed to answer questions using
the available summary.

The context structure and system instructions were updated
to place relevant stored information closer to the current
question.

Recall improved in subsequent testing.

## Key Learning

Information storage, retrieval and effective context
construction are separate engineering responsibilities.

---

# 10. Automatic Memory Extraction

**File:** `10-automatic-memory-extraction.ts`

Automatic memory extraction uses an LLM to identify
useful personal information from normal conversations.

Users can share information without explicitly issuing
a `/remember` command.

## Example

```text
User: My name is Tom and I live in Pune.
```

Expected extracted information:

```json
{
  "name": "Tom",
  "location": "Pune"
}
```

## User Profile Interface

```typescript
interface UserProfile {
  name?: string;
  age?: number;
  location?: string;
  profession?: string;
  favoriteColor?: string;
  interests?: string[];
  dietaryPreference?: string;
}
```

## Structured Output

A JSON Schema is supplied to the model using the
Ollama format parameter.

```typescript
{
  format: profileSchema,
  stream: false,
  think: false
}
```

The generated JSON is parsed and validated before
being merged into the stored profile.

## Memory Extraction Flow

```mermaid
flowchart TD
    A[User Input] --> B[Memory Extraction]
    B --> C[Validate JSON]
    C --> D{Useful Facts Found?}
    D -->|Yes| E[Merge Profile]
    E --> F[Save Profile]
    F --> G[Build Chat Context]
    D -->|No| G
    G --> H[Generate Streaming Response]
```

## Profile Merging

```typescript
const updatedProfile = {
  ...profile,
  ...extracted,
};
```

Newly extracted fields update corresponding existing fields
while preserving unrelated profile information.

## Example Profile

```json
{
  "name": "Tom",
  "age": 44,
  "location": "Pune",
  "favoriteColor": "green",
  "interests": [
    "travelling"
  ],
  "dietaryPreference": "vegetarian"
}
```

## Storage

```text
data/user-profile.json
```

## Limitations

- The current implementation makes two LLM calls per normal message.
- Structured JSON does not guarantee factual correctness.
- Corrections require reliable extraction and conflict handling.
- The user profile persists across restarts.
- Recent conversational messages remain session-scoped.
- Individual interest removal requires additional update logic.

---

# Memory Techniques Comparison

| Technique | Purpose | Main Limitation |
|-----------|---------|-----------------|
| Stateless | Independent requests | No conversation continuity |
| Full History | Complete conversational context | Growing token usage |
| Sliding Window | Recent conversation context | Older details excluded |
| Persistent Memory | Cross-session storage | Requires retrieval logic |
| Summary Memory | Compress older conversations | Possible information loss |
| Entity Memory | Preserve specific facts | Requires reliable extraction |
| Vector Memory | Retrieve semantically relevant information | Retrieval quality |
| Hybrid Memory | Combine multiple strategies | Additional complexity |

Vector memory and semantic retrieval are covered in
later chapters.

---

# Context Engineering

Context engineering is the process of selecting, organizing
and providing relevant information to a language model
within its available context capacity.

## Example Context Composition

| Component | Illustrative Tokens |
|-----------|--------------------:|
| System Instructions | 200 |
| User Profile | 100 |
| Conversation Summary | 300 |
| Recent Messages | 1,000 |
| Current Question | 50 |
| Total Input | 1,650 |

A well-designed context should preserve relevant information,
control token consumption and leave sufficient generation
capacity for the response.

---

# Additional Concepts Discovered

## LLM Hallucination

An LLM may generate unsupported or incorrect information
when the required information is unavailable.

During testing, the model produced an incorrect current
time without having access to a system clock.

## Dynamic Context Injection

Applications can supply current information dynamically.

```typescript
const currentTime = new Date().toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata",
});
```

Examples include:

- Current date and time
- Application state
- User preferences
- Retrieved documents
- External API responses

## Context Window vs Persistent Memory

| Context Window | Persistent Memory |
|----------------|-------------------|
| Processing capacity | Storage mechanism |
| Measured in tokens | Measured in stored data |
| Limited per inference context | Can survive application restarts |
| Contains supplied information | Requires retrieval and context construction |

## Model Knowledge vs Application Memory

| Model Knowledge | Application Memory |
|-----------------|-------------------|
| Learned during training | Managed during application execution |
| Encoded in model parameters | Stored in files, databases or memory |
| Provides learned capabilities | Provides user-specific information |
| Updated through model training | Updated through application logic |

---

# JavaScript and TypeScript Concepts Covered

- Async/Await
- Async Generators
- ReadableStream
- Node.js Readline
- File System Promises
- Array.push()
- Array.slice()
- Array.splice()
- Array.map()
- Object.entries()
- Spread Operator
- Set for duplicate removal
- Optional Properties
- TypeScript Interfaces
- JSON.parse()
- JSON.stringify()
- Runtime Validation
- Error Handling
- Modular Service Architecture
- Separation of Concerns

---

# Troubleshooting

## Git Bash Input Detection

The Windows Git Bash terminal may require winpty
for interactive Node.js applications.

```bash
winpty node.exe --import tsx src/05-chat-memory/04-interactive-chatbot.ts
```

## Incorrect Memory Recall

Check the following:

- Whether memory was successfully loaded
- Whether the information exists in the saved file
- Whether the relevant messages are inside the sliding window
- Whether the summary preserved the required facts
- Whether the stored information was included in the API request
- Whether previous incorrect responses are influencing the model
- Whether the system instructions are sufficiently clear

## Increasing Token Usage

Possible improvements include:

- Sliding window memory
- Conversation summarization
- Structured user profiles
- Token-aware context management
- Semantic retrieval
- Removing irrelevant conversation information

---

# Production Considerations

These examples are designed for local learning and experimentation.

A production implementation should additionally consider:

- User authentication and authorization
- Per-user memory isolation
- Database-backed persistence
- Sensitive information protection
- User consent and memory controls
- Data retention and deletion
- Schema validation
- Memory correction and conflict resolution
- Prompt injection protection
- Concurrent write handling
- Token budgeting
- Retrieval quality evaluation
- Monitoring and observability
- Cost optimization

---

# Interview Questions and Answers

## 1. Are LLMs stateless?

An individual inference request generally relies on the
context supplied to it. Conversational state can be maintained
by the application or an API provider.

## 2. How do chatbots remember previous conversations?

They store earlier messages or extracted information and
supply relevant context during future inference requests.

## 3. What are the main roles in a chat API?

System defines instructions, user represents user input,
and assistant represents generated responses.

## 4. What is the difference between context and memory?

Context is information currently available to the model.
Memory is information stored for future use.

## 5. What is sliding window memory?

A technique that retains a limited number of recent
conversation turns within each model request.

## 6. What is the disadvantage of sliding window memory?

Important information outside the selected window may
be unavailable to the model.

## 7. What is persistent memory?

Information stored in durable storage so that it can
survive application restarts.

## 8. What is conversation summarization?

The process of compressing previous conversations into
a shorter representation of relevant information.

## 9. Does summarization require an additional API call?

LLM-based summarization generally requires additional
inference. Stored summaries can be reused in future requests.

## 10. What is automatic memory extraction?

The process of identifying useful information from user
messages and converting it into structured memory.

## 11. What is entity memory?

A memory strategy that stores information about specific
entities, preferences, relationships or attributes.

## 12. What is context engineering?

The process of selecting and organizing relevant information
to improve model responses within context and token limits.

## 13. Why does input token consumption increase in chatbots?

Previous conversation messages are often included in
subsequent requests, increasing the total input size.

## 14. Does a larger context window provide permanent memory?

No. A larger context window increases processing capacity.
Persistent memory requires a storage and retrieval mechanism.

## 15. What is the difference between memory and RAG?

Memory manages conversational or user-specific information.
RAG retrieves relevant external information before generation.
The techniques can be combined.

## 16. How can chatbot memory be optimized?

By combining recent messages, summaries, structured facts,
token budgeting and relevant semantic retrieval.

## 17. Does saving information guarantee correct recall?

No. Information must be retrieved, included in the context
and correctly interpreted by the model.

## 18. How can an application handle outdated user facts?

By detecting corrections, updating stored records and
resolving conflicting information using appropriate rules.

## 19. What is the difference between short-term and long-term memory?

Short-term memory represents recent conversational context.
Long-term memory preserves information across sessions.

## 20. How would you design a production chatbot memory system?

I would combine recent conversation history, structured user
profiles, conversation summaries and semantic retrieval,
supported by secure persistent storage, user controls
and evaluation mechanisms.

---

# Real-World Applications

- Personalized AI assistants
- Customer support chatbots
- AI tutoring applications
- Enterprise knowledge assistants
- AI coding assistants
- Conversational search
- Multi-session workflow assistants
- Recommendation systems
- Agentic AI applications

---

# Key Takeaways

- Conversation memory is managed by the application or platform.
- Full history increases context and token consumption.
- Sliding windows preserve recent conversational continuity.
- Persistent storage enables cross-session memory.
- Summarization compresses older conversation context.
- Structured extraction enables automatic profile updates.
- Context construction directly affects recall quality.
- Multiple memory strategies can be combined.
- Stored information requires validation and appropriate protection.
- Effective AI applications balance relevance, accuracy,
  latency and cost.

---

## Next Chapter

[06 - Structured Output](../06-structured-output/)

Topics include JSON Schema, Zod, runtime validation,
structured data extraction and reliable AI API responses.