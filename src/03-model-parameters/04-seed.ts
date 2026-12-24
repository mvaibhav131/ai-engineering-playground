import { askAI } from "../common/llm.service.js";

const seeds = [42, 100, 999];

const prompt = `
Invent a strange planet and describe it
in one short sentence.
`;

async function main() {
  const results = [];

  for (const seed of seeds) {
    console.log(`Testing Seed: ${seed}`);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await askAI({
        prompt,
        temperature: 1.2,
        topK: 50,
        topP: 0.95,
        seed,
        maxTokens: 50,
      });

      results.push({
        seed,
        attempt,
        response,
      });
    }
  }

  console.table(results);
}

main().catch(console.error);

// Note: Using the same seed with the same parameters should produce the same output.