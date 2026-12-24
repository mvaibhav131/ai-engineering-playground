import { askAI } from "../common/llm.service.js";

const tokenLimits = [5, 20, 50, 150];

const prompt = `
Explain microservices architecture in detail
with a real-world example.
`;

async function main() {
  for (const maxTokens of tokenLimits) {
    console.log("\n------------------------------");
    console.log("Testing max tokens:", maxTokens);

    const response = await askAI({
      prompt,
      temperature: 0,
      seed: 42,
      maxTokens,
      showMetrics: true,
    });

    console.log("Response:", response);
  }
}

main().catch(console.error);

// Note: The maxTokens parameter controls the maximum number of tokens the model will generate in its response.