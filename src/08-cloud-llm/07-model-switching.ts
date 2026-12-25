import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL}/v1`,
  apiKey: "ollama",
});

// Multiple models ko ek hi configuration se manage karenge
const models = ["qwen3:0.6b", "qwen3:8b"];

const prompt = `
Explain dependency injection in TypeScript
with a small practical example.

Keep your answer under 100 words.
`;

// Model ab dynamically parameter se aayega
async function generateResponse(model: string) {
  const startTime = performance.now();

  const response = await client.chat.completions.create({
    model,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.2,
    max_tokens: 300,
    reasoning_effort: "none",
  });

  const duration = performance.now() - startTime;

  return {
    model,
    answer: response.choices[0]?.message.content ?? "",
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
    totalTokens: response.usage?.total_tokens ?? 0,
    finishReason: response.choices[0]?.finish_reason,
    duration: `${(duration / 1000).toFixed(2)} sec`,
  };
}

async function main() {
  const results = [];

  // Same prompt har model ko sequentially bhejenge
  for (const model of models) {
    console.log("\n--------------------------------");
    console.log("Testing Model:", model);

    const result = await generateResponse(model);

    console.log("\nAI Response:\n");
    console.log(result.answer);

    // Comparison table ke liye answer ko exclude karenge
    const { answer, ...metrics } = result;

    results.push(metrics);
  }

  console.log("\nModel Comparison:\n");
  console.table(results);
}

main().catch(console.error);

// model switching esliye kam ata hai jab hame aise task hai jo simple hai to usko alag modal agar comple task to alag modal use karte hain.
// Isse hum cost aur performance dono optimize kar sakte hain.
// Is approach se hum har task ke liye sabse suitable model choose kar sakte hain.