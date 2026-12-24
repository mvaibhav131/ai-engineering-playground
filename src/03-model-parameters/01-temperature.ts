import { askAI } from "../common/llm.service.js";

const temperatures = [0, 0.5, 1.0, 1.5];

const prompt = `
Complete the following sentence creatively
in maximum 15 words.

"Yesterday, I opened my laptop and suddenly..."

Return only the completed sentence.
`;

async function main() {
  const results = [];

  for (const temperature of temperatures) {
    console.log(`Testing temperature: ${temperature}`);

    for (let attempt = 1; attempt <= 3; attempt++) {
      const response = await askAI({
        prompt,
        temperature, // high temperature matlb achha result milega aise nahi but more randomness hoga due to increased sampling variability.
        maxTokens: 40,
      });

      results.push({
        temperature,
        attempt,
        response,
      });
    }
  }

  console.table(results);
}

main().catch(console.error);

// Note: Higher temperature values allow for more diverse outputs, while lower values make the output more focused.