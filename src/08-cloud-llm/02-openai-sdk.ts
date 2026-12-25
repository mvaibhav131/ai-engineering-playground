import "dotenv/config";
import OpenAI from "openai";

// OpenAI SDK ko local Ollama server se connect karenge
const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"}/v1`,
  apiKey: "ollama",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  const startTime = performance.now();

  // Native fetch ki jagah OpenAI SDK method
  const response = await client.chat.completions.create({
    model,
    messages: [
      {
        role: "system",
        content: "You are a senior software engineer.",
      },
      {
        role: "user",
        content: "Explain dependency injection in 100 words.",
      },
    ],
    temperature: 0.3,
    max_tokens: 500,
    reasoning_effort: "none",
    stream: false,
  });

  const endTime = performance.now();

  console.log("\nAI Response:\n");

  console.log(response.choices[0]?.message.content);

  // SDK automatically typed response provide karta hai
  console.table({
    model: response.model,
    inputTokens: response.usage?.prompt_tokens,
    outputTokens: response.usage?.completion_tokens,
    totalTokens: response.usage?.total_tokens,
    finishReason: response.choices[0]?.finish_reason,
    duration: `${((endTime - startTime) / 1000).toFixed(2)} sec`,
  });
}

main().catch(console.error);

// Is example mein hum OpenAI SDK ke through local Ollama server se chat completion request bhej rahe hain.