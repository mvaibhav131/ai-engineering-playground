import { askAI } from "../common/llm.service.js";

const prompt = `
List exactly five programming languages
in the following format:

1. JavaScript
2. TypeScript
3. Python
4. Java
5. Rust

Return only the list without explanation.
`;

async function main() {
  const testCases = [
    {
      name: "Without Stop Sequence",
      stop: [],
    },
    {
      name: "Stop Before Third Item",
      stop: ["3."],
    },
    {
      name: "Stop At TypeScript",
      stop: ["TypeScript"],
    },
    {
      name: "Stop At First New Line",
      stop: ["\n"],
    },
  ];

  for (const test of testCases) {
    console.log("\n------------------------------");
    console.log("Test:", test.name);

    const response = await askAI({
      prompt,
      temperature: 0,
      seed: 42,
      maxTokens: 100,
      stop: test.stop,
    //   showMetrics: true,
    });

    console.log("Response:", response);
  }
}

main().catch(console.error);

// Note: The stop parameter allows you to specify sequences that will cause the model to stop generating further tokens once encountered.