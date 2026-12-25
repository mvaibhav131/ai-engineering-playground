import { askAI } from "../common/llm.service.js";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_TURNS = 3;

const history: ChatMessage[] = [
  {
    role: "user",
    content: "My name is Vaibhav.",
  },
  {
    role: "assistant",
    content: "Nice to meet you, Vaibhav!",
  },
  {
    role: "user",
    content: "I am a senior software developer living in Pune.",
  },
  {
    role: "assistant",
    content: "That's great!",
  },
  {
    role: "user",
    content: "My project code is BLUE-7842.",
  },
  {
    role: "assistant",
    content: "Understood.",
  },
  {
    role: "user",
    content: "What is JavaScript?",
  },
  {
    role: "assistant",
    content: "JavaScript is a programming language.",
  },
  {
    role: "user",
    content: "What is TypeScript?",
  },
  {
    role: "assistant",
    content: "TypeScript is a typed superset of JavaScript.",
  },
  {
    role: "user",
    content: "What is Node.js?",
  },
  {
    role: "assistant",
    content: "Node.js is a JavaScript runtime.",
  },
];

// Older conversations ko AI se summarize karenge
async function summarizeHistory(
  messages: ChatMessage[]
): Promise<string> {
  if (messages.length === 0) return "";

  const conversation = messages
    .map(message => `${message.role}: ${message.content}`)
    .join("\n");

  return askAI({
    system: `
      You are a conversation summarization assistant.

      Preserve important information:
      - Names
      - Locations
      - Professions
      - Project codes
      - User preferences
      - Important decisions

      Preserve exact identifiers.
      Ignore greetings and unnecessary details.
      Do not invent information.
      Return a concise summary.
    `,
    prompt: conversation,
    temperature: 0,
    maxTokens: 150,
  });
}

async function main() {

  // Purane messages summary banane ke liye
  const olderMessages = history.slice(0, -MAX_TURNS * 2);

  // Latest 3 conversations original format mein rakhenge
  const recentMessages = history.slice(-MAX_TURNS * 2);

  console.log("\nOlder Messages");
  console.table(olderMessages);

  console.log("\nRecent Messages");
  console.table(recentMessages);

  const summary = await summarizeHistory(olderMessages);

  console.log("\nGenerated Summary:");
  console.log(summary);

  const question = "What is my project code?";

  const recentConversation = recentMessages
    .map(message => `${message.role}: ${message.content}`)
    .join("\n");

  // Experiment 1: Sirf sliding window
  const withoutSummary = await askAI({
    system: `
      Answer using only the provided conversation.
      If information is missing, say "I don't know."
    `,
    prompt: `
      Conversation:
      ${recentConversation}

      Question: ${question}
    `,
    temperature: 0,
    maxTokens: 50,
  });

  // Experiment 2: Summary aur sliding window combine karenge
  const withSummary = await askAI({
    system: `
      Answer using only the provided summary and conversation.
      If information is missing, say "I don't know."
    `,
    prompt: `
      Previous conversation summary:
      ${summary}

      Recent conversation:
      ${recentConversation}

      Question: ${question}
    `,
    temperature: 0,
    maxTokens: 50,
  });

  console.log("\nQuestion:", question);

  console.table({
    withoutSummary,
    withSummary,
  });

  console.table({
    totalMessages: history.length,
    olderMessages: olderMessages.length,
    recentMessages: recentMessages.length,
    summaryCharacters: summary.length,
  });
}

main().catch(console.error);

// Summerization me system ke promt ko old messages ke context ke hisaab se adjust karke data milta hai and naye messages ke saath combine karke accurate answers milte hain.