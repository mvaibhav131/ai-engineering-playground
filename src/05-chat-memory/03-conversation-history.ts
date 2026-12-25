import "dotenv/config";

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
): Promise<string> {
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

  const data = (await response.json()) as ChatResponse;

  // History badhne ke saath input tokens observe karenge
  console.log("Input Tokens:", data.prompt_eval_count);

  return data.message.content.trim();
}

async function main() {

  // Ye array hamari temporary conversation memory hai
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `
        You are a helpful assistant.
        Answer in one short sentence.
        Acknowledge information shared by the user.
        If information is unavailable, say "I don't know."
      `,
    },
  ];

  const questions = [
    "My name is Vaibhav.",
    "I am a software developer.",
    "I live in Pune.",
    "My project code is BLUE-7842.",
    "What is my name?",
    "What is my profession?",
    "Where do I live?",
    "What is my project code?",
    "Tell me everything you know about me.",
  ];

  for (const question of questions) {
    console.log("\n--------------------------------");
    console.log("You:", question);

    // Current user message history mein add karo
    messages.push({
      role: "user",
      content: question,
    });

    // Har request mein puri conversation history send karo
    const response = await chatAI(messages);

    console.log("AI:", response);

    // AI ka actual response bhi history mein store karo
    messages.push({
      role: "assistant",
      content: response,
    });

    console.log("Total Messages:", messages.length);
  }

  // Complete conversation memory inspect karo
  console.log("\nFinal Conversation History");

  console.table(messages);
}

main().catch(console.error);

// Esme hum har request ke saath puri conversation history bhejte hain, jisse AI ko pehle ki baatein yaad rehti hain. but token usage bhi badhta hai.