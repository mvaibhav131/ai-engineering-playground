import "dotenv/config";
import { createInterface } from "node:readline/promises";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatResponse {
  message: ChatMessage;
  prompt_eval_count: number;
  eval_count: number;
}

// Last 3 complete conversations retain karenge
const MAX_TURNS = 3;

async function chatAI(
  messages: ChatMessage[]
): Promise<ChatResponse> {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      think: false,
      options: {
        temperature: 0,
        num_predict: 100,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as ChatResponse;
}

async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  // System message ko conversation history se separate rakhenge
  const systemMessage: ChatMessage = {
    role: "system",
    content: `
      You are a helpful assistant.
      Answer in one short sentence.
      Use only available conversation for personal details.
      If you don't know something, say "I don't know."
    `,
  };

  const history: ChatMessage[] = [];

  console.log("\nSliding Window Chatbot");
  console.log("Commands: /history | /window | /clear | /exit\n");

  try {
    while (true) {
      const input = (await rl.question("You: ")).trim();

      if (!input) continue;

      if (input === "/exit") break;

      if (input === "/history") {
        console.table(history);
        continue;
      }

      if (input === "/clear") {
        history.length = 0;
        console.log("Memory cleared.");
        continue;
      }

      // Sirf last 3 user-assistant pairs select karenge
      const recentMessages = history.slice(-MAX_TURNS * 2);

      if (input === "/window") {
        console.table(recentMessages);
        continue;
      }

      const userMessage: ChatMessage = {
        role: "user",
        content: input,
      };

      // Full history ki jagah selected messages send karenge
      const requestMessages: ChatMessage[] = [
        systemMessage,
        ...recentMessages,
        userMessage,
      ];

      try {
        const response = await chatAI(requestMessages);

        console.log("\nAI:", response.message.content);

        // Local application mein complete history maintain rahegi
        history.push(userMessage, response.message);

        console.table({
          fullHistoryMessages: history.length,
          previousMessagesSent: recentMessages.length,
          totalMessagesSent: requestMessages.length,
          inputTokens: response.prompt_eval_count,
          outputTokens: response.eval_count,
        });

      } catch (error) {
        console.error("Chat error:", error);
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(console.error);

// Ye technique sliding window approach kehlati hai, jisme sirf recent conversations ko model ke saath share kiya jata hai. because token limit hoti hai, isliye purani conversations ko ignore karna padta hai.