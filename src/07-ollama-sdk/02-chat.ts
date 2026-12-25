import "dotenv/config";
import { Ollama, type Message } from "ollama";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  // SDK ka built-in Message type use kar rahe hain
  const messages: Message[] = [
    {
      role: "system",
      content: "You are a helpful assistant. Answer briefly.",
    },
  ];

  const questions = [
    "My name is Vaibhav.",
    "I am learning AI Engineering.",
    "What is my name?",
    "What am I learning?",
  ];

  for (const question of questions) {
    messages.push({
      role: "user",
      content: question,
    });

    // Native fetch ki jagah SDK chat method
    const response = await ollama.chat({
      model,
      messages,
      stream: false,
      think: false,
      options: {
        temperature: 0.3,
        num_predict: 100,
      },
    });

    // SDK ka response message directly history mein add kar sakte hain
    messages.push(response.message);

    console.log("\nYou:", question);
    console.log("AI:", response.message.content);
    console.log("Input Tokens:", response.prompt_eval_count);
  }

  console.table(messages);
}

main().catch(console.error);

// esme hum prompt ki jagah messages ka use kar rahe hain, jo conversation history ko maintain karta hai.
// generate ke jagah chat method ka use kiya gaya hai, jo conversation history ko maintain karta hai.