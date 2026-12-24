import { askAI } from "../common/llm.service.js";

async function main() {
  const result = await askAI({
    system: `
      You are a programming assistant.

      Follow these rules:
      1. Answer only programming-related questions.
      2. Always provide code in TypeScript.
      3. Keep explanations under 50 words.
      4. If the question is unrelated to programming,
         respond with "I can only help with programming."
    `,
    prompt: "Reverse string using TypeScript.",
    temperature: 0,
    maxTokens: 200,
  });

  console.log("User Prompt:", prompt);
  console.log("AI Response:", result);
}

main().catch(console.error);

// Note: System prompts set the overall behavior and constraints for the AI's responses.