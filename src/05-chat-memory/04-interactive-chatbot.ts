import "dotenv/config";
import { createInterface } from "node:readline/promises";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatResponse {
  model: string;
  message: ChatMessage;
  done: boolean;
  done_reason: string;
  prompt_eval_count: number;
  eval_count: number;
}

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
        temperature: 0.3,
        num_predict: 200,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as ChatResponse;
}

async function main() {

  // Terminal se dynamically user input lene ke liye
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `
        You are a helpful AI assistant.
        Respond in the user's language.
        Keep responses concise.
        Use previous conversation when relevant.
        If information is unavailable, say you don't know.
      `,
    },
  ];

  // Current session ka cumulative token usage
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  console.log("\nWelcome to AI Playground Chatbot");
  console.log("Commands: /history | /clear | /stats | /exit\n");

  try {
    // Jab tak user exit nahi karta conversation continue hogi
    while (true) {

      // User ke input aur Enter press karne ka wait karega
      const input = (await rl.question("You: ")).trim();

      if (!input) continue;

      if (input === "/exit") {
        console.log("Goodbye!");
        break;
      }

      if (input === "/history") {
        console.table(messages);
        continue;
      }

      if (input === "/clear") {
        // System message preserve karke baaki history remove karo
        messages.splice(1);

        console.log("Conversation memory cleared.\n");
        continue;
      }

      if (input === "/stats") {
        console.table({
          totalMessages: messages.length,
          totalInputTokens,
          totalOutputTokens,
          totalTokens: totalInputTokens + totalOutputTokens,
        });

        continue;
      }

      messages.push({
        role: "user",
        content: input,
      });

      try {
        const response = await chatAI(messages);

        messages.push({
          role: "assistant",
          content: response.message.content,
        });

        totalInputTokens += response.prompt_eval_count;
        totalOutputTokens += response.eval_count;

        console.log("\nAI:", response.message.content);
        console.log("Input Tokens:", response.prompt_eval_count);
        console.log("Output Tokens:", response.eval_count);
        console.log();

      } catch (error) {
        // Failed request ka user message history se remove karo
        messages.pop();
        console.error("Chat error:", error);
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(console.error);

// Esme hum direct terminal se user input lete hain aur har request ke saath puri conversation history bhejte hain, jisse AI ko pehle ki baatein yaad rehti hain. Token usage bhi track karte hain.