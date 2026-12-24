import { askAI } from "../common/llm.service.js";

const penalties = [0.8, 1.0, 1.2, 1.5, 2.0];

const prompt = `
Write a short paragraph about artificial intelligence
and how artificial intelligence helps people.
Use approximately 40 words.
`;

async function main() {
  for (const repeatPenalty of penalties) {
    const response = await askAI({
      prompt,
      temperature: 0.7,
      seed: 42,
      repeatPenalty,
      maxTokens: 80,
    });

    const words = response
      .toLowerCase()
      .match(/[a-z]+/g) ?? [];

    const uniqueWords = new Set(words).size;

    console.log("\n------------------------------");
    console.log("Repeat Penalty:", repeatPenalty);
    console.log("Response:", response);
    console.log("Total Words:", words.length);
    console.log("Unique Words:", uniqueWords);
    console.log("Repeated Occurrences:", words.length - uniqueWords);
  }
}

main().catch(console.error);

// Note: Repeat penalty helps reduce the likelihood of the model generating repeated tokens, which can improve the diversity of the output.