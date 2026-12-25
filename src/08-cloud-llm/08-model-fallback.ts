import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL}/v1`,
  apiKey: "ollama",
  maxRetries: 0, // SDK ka automatic retry disable kiya
  timeout: 30000,
});

// Pehla model intentionally invalid rakha hai
const models = [
  "invalid-model:999b",
  "qwen3:8b",
  "qwen3:0.6b",
];

async function generateWithFallback(prompt: string) {
  const startTime = performance.now();

  // Priority order mein models try honge
  for (const model of models) {
    try {
      console.log(`\nTrying model: ${model}`);

      const response = await client.chat.completions.create({
        model,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
        max_tokens: 150,
        reasoning_effort: "none",
      });

      const answer = response.choices[0]?.message.content;

      if (!answer?.trim()) {
        throw new Error("Empty response received");
      }

      console.log(`✅ Model succeeded: ${model}`);

      // Success milte hi function return hoga
      // Remaining models call nahi honge
      return {
        model,
        answer,
        inputTokens: response.usage?.prompt_tokens,
        outputTokens: response.usage?.completion_tokens,
        duration: `${(
          (performance.now() - startTime) / 1000
        ).toFixed(2)} sec`,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      console.log(`❌ Model failed: ${model}`);
      console.log("Reason:", message);

      // Error throw nahi karenge taki next model try ho
    }
  }

  // Jab saare models fail ho jayenge
  throw new Error("All models failed.");
}

async function main() {
  const result = await generateWithFallback(
    "Explain Redis caching in 50 words."
  );

  console.log("\nAI Response:\n");
  console.log(result.answer);

  const { answer, ...metrics } = result;

  console.table(metrics);
}

main().catch(console.error);

// Maan lo production mein primary model unavailable ho gaya. Kya puri application fail honi chahiye? Hum automatically backup model call karenge.
// Is approach se hum ensure karte hain ki application resilient rahe aur user experience degrade na ho.