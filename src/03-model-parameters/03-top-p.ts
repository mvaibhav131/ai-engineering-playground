import { askAI } from "../common/llm.service.js";

const topPValues = [0.1, 0.5, 0.9, 1.0];

const prompt = `
Invent a funny superpower for a software developer.
Return only one short sentence.
`;

async function main() {
  const results = [];

  for (const topP of topPValues) {
    console.log(`Testing Top-P: ${topP}`);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await askAI({
        prompt,
        temperature: 1,
        topK: 50,
        topP,
        maxTokens: 40,
      });

      results.push({
        topP,
        attempt,
        response,
      });
    }
  }

  console.table(results);
}

main().catch(console.error);

// Note: Higher top-p values allow for more diverse outputs, while lower values make the output more focused.
