import { askAI } from "../common/llm.service.js";

const topKValues = [1, 5, 20, 50];

const prompt = `
Invent a funny superpower for a software developer.
Return only one short sentence.
`;

async function main() {
  const results = [];

  for (const topK of topKValues) {
    console.log(`Testing Top-K: ${topK}`);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await askAI({
        prompt,
        temperature: 1,
        topK,
        maxTokens: 40,
      });

      results.push({
        topK,
        attempt,
        response,
      });
    }
  }

  console.table(results);
}

main().catch(console.error);

// Note: Higher top-k values allow for more diverse outputs, while lower values make the output more focused.