import { askAI } from "../common/llm.service.js";

async function main() {
  const feedback = "product mast hai but deliveriy bhut late hue.";

  const result = await askAI({
    prompt: `
      Classify the following customer feedback
      into one of these categories:

      - Positive
      - Negative
      - Neutral
      - Mixed

      Return only the category name.

      Example:
      Feedback: Phone accha hai lekin battery kharab hai.
      Sentiment: Mixed

      Feedback: ${feedback}
      Sentiment:
    `,
    temperature: 0,
  });

  console.log("Feedback:", feedback);
  console.log("Sentiment:", result);
}

main().catch(console.error);

// Note: One-shot prompting provides a single example to guide the AI's responses, which can improve accuracy for specific tasks.