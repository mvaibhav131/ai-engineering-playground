import { askAI } from "../common/llm.service.js";

const roles = [
  "You are a school teacher explaining concepts to a beginner.",

  "You are a senior software engineer explaining technical implementation.",

  "You are a software architect focusing on scalability and design decisions.",

  "You are a technical interviewer explaining what you expect from a candidate.",
];

async function main() {
  const prompt = "What is caching?";

  for (const role of roles) {
    const result = await askAI({
      system: `
        ${role}

        Rules:
        - Answer in maximum 80 words.
        - Adapt your explanation to your role.
        - Include one practical example.
      `,
      prompt,
      temperature: 0,
      maxTokens: 150,
    });

    console.log("\n--------------------------------");
    console.log("Role:", role);
    console.log("Question:", prompt);
    console.log("Answer:", result);
  }
}

main().catch(console.error);

// Note: Role prompting helps tailor the AI's responses to specific perspectives or expertise levels.