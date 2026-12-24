import { askAI } from "../common/llm.service.js";

const contextSizes = [512, 1024, 4096]; //koi bhi custom value de skte ho, ye sirf example ke liye hai, generally developer power of 2 use krte hai like 512, 1024, 2048, ...

const fillerText = `
Software engineering involves designing,
developing, testing and maintaining applications.
`.repeat(120);

const prompt = `
Remember this project code: BLUE-7842.

${fillerText}

What was the project code mentioned earlier?

Return only the project code.
If it is unavailable, return UNKNOWN.
`;

async function main() {
  for (const numCtx of contextSizes) {
    console.log("\n------------------------------");
    console.log("Testing Context Window:", numCtx);

    try {
      const response = await askAI({
        prompt,
        temperature: 0,
        seed: 42,
        numCtx,
        maxTokens: 20,
        showMetrics: true,
      });

      console.log("Response:", response);
      console.log("Correct:", response === "BLUE-7842");
    } catch (error) {
      console.error("Context test failed:", error);
    }
  }
}

main().catch(console.error);

// Note: The numCtx parameter controls the context window size for the model. Larger values allow the model to consider more of the input text when generating a response.