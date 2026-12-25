import "dotenv/config";
import { createInterface } from "node:readline/promises";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatStreamResponse {
  message?: ChatMessage;
  done: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
  error?: string;
}

function getCurrentDateTime(): string {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "medium",
  });
};

async function* streamChat(
  messages: ChatMessage[]
): AsyncGenerator<ChatStreamResponse> {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  // Har API request par fresh date aur time provide karenge
const updatedMessages: ChatMessage[] = [
  {
    role: "system",
    content: `
      ${messages[0]!.content}

      Current date and time: ${getCurrentDateTime()}
      Timezone: Asia/Kolkata (IST).
      Use this timestamp for current date and time questions.
    `,
  },
  ...messages.slice(1),
];

  // Chat API ke saath streaming enable kar rahe hain
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: updatedMessages,
      stream: true,
      think: false,
      options: {
        temperature: 0.3,
        num_predict: 300,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (!response.body) {
    throw new Error("Response body is empty");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      buffer += decoder.decode(value, {
        stream: !done,
      });

      const lines = buffer.split("\n");

      buffer = done ? "" : (lines.pop() ?? "");

      for (const line of lines) {
        if (!line.trim()) continue;

        const data = JSON.parse(line) as ChatStreamResponse;

        if (data.error) {
          throw new Error(data.error);
        }

        // Complete event yield kar rahe hain taaki
        // text aur final token metrics dono mil sakein
        yield data;

        if (data.done) {
          return;
        }
      }

      if (done) {
        throw new Error("Stream ended unexpectedly");
      }
    }
  } finally {
    try {
      await reader.cancel();
    } finally {
      reader.releaseLock();
    }
  }
}

async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `
        You are a conversational AI assistant.

        Rules:
        - Review previous user messages before answering.
        - Use information explicitly shared by the user.
        - When asked about the user, summarize known facts.
        - Never invent personal information.
        - If a specific fact is missing, say you don't know.
        - Respond in the user's language.
        - Keep responses concise.
      `,
    },
  ];

  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  console.log("\nWelcome to AI Streaming Chatbot");
  console.log("Commands: /history | /clear | /stats | /exit\n");

  try {
    while (true) {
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
        // Streaming chunks ko combine karke full answer banayenge
        let fullResponse = "";

        const startTime = performance.now();
        let firstTokenTime: number | undefined;

        process.stdout.write("\nAI: ");

        for await (const event of streamChat(messages)) {

          // Chat API mein text event.message.content mein milta hai
          if (event.message?.content) {
            firstTokenTime ??= performance.now();

            process.stdout.write(event.message.content);

            fullResponse += event.message.content;
          }

          if (event.done) {
            totalInputTokens += event.prompt_eval_count ?? 0;
            totalOutputTokens += event.eval_count ?? 0;

            console.log("\n");

            console.table({
              inputTokens: event.prompt_eval_count,
              outputTokens: event.eval_count,
              finishReason: event.done_reason,
              ttft: firstTokenTime !== undefined
                ? `${(firstTokenTime - startTime).toFixed(2)} ms`
                : "N/A",
            });
          }
        }

        // Streaming complete hone ke baad hi
        // assistant ka full answer history mein add karo
        messages.push({
          role: "assistant",
          content: fullResponse,
        });

      } catch (error) {
        messages.pop();
        console.error("Chat error:", error);
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(console.error);

// Esme hum streaming ke saath interactive chatbot banate hain (stream:true), jisme har request ke saath puri conversation history bhejte hain, jisse AI ko pehle ki baatein yaad rehti hain. Token usage aur TTFT (Time To First Token) bhi track karte hain.