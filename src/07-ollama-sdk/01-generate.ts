import "dotenv/config";
import { Ollama } from "ollama";

// Custom Ollama client with environment configuration
const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing Ollama model configuration");
  }

  // SDK internally HTTP request aur response parsing handle karega
  const response = await ollama.generate({
    model,
    system: "You are a senior software engineer.",
    prompt: "Explain REST API in simple words.",
    stream: false,
    think: false,
    options: {
      temperature: 0.3,
      num_predict: 200,
      seed: 42,
    },
  });

  console.log("\nAI Response:\n");
  console.log(response.response);

  // SDK already typed response provide karta hai
  console.table({
    model: response.model,
    inputTokens: response.prompt_eval_count,
    outputTokens: response.eval_count,
    totalTime: `${(response.total_duration / 1e9).toFixed(2)} sec`,
    loadTime: `${(response.load_duration / 1e6).toFixed(2)} ms`,
    finishReason: response.done_reason,
  });
}

main().catch(console.error);

// Esme direct SDK ke through Ollama API ko call kiya gaya hai, bina kisi extra HTTP handling ke.