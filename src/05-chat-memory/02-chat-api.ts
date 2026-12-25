import "dotenv/config";

// Chat API ke liye message structure
interface ChatMessage {
  role: "user" | "assistant" | "system";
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

async function chatAI(messages: ChatMessage[]): Promise<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  // Generate API ki jagah Chat API use kar rahe hain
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

  const data = (await response.json()) as ChatResponse;

  // Chat API mein actual answer message.content mein milta hai
  return data.message.content.trim();
}

async function main() {
  const systemMessage: ChatMessage = {
    role: "system",
    content: `
      You are a helpful assistant.
      Answer in one short sentence.
      If information is unavailable, say "I don't know."
    `,
  };

  const question: ChatMessage = {
    role: "user",
    content: "What is my name and profession?",
  };

  // Experiment 1: Without conversation history
  const withoutHistory: ChatMessage[] = [systemMessage, question];

  const answer1 = await chatAI(withoutHistory);

  console.log("\n--- Without History ---");
  console.log("You:", question.content);
  console.log("AI:", answer1);

  // Experiment 2: Previous conversation manually provide kar rahe hain
  const withHistory: ChatMessage[] = [
    systemMessage,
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
      content: "I am a software developer.",
    },
    {
      role: "assistant",
      content: "That's great!",
    },
    question,
  ];

  const answer2 = await chatAI(withHistory);

  console.log("\n--- With History ---");
  console.log("You:", question.content);
  console.log("AI:", answer2);
}

main().catch(console.error);

// esme chat api call krke hum ek mai history dete hai aur dusre mai nahi dete hai to without history wale case me AI ko user ka naam aur profession nahi pata hoga, jabki with history wale case me AI ko ye information pata hogi.
