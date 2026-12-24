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

      Feedback: ${feedback}
    `,
    temperature: 0,
  });

  console.log("Feedback:", feedback);
  console.log("Sentiment:", result);
}

main().catch(console.error);

// Note: Zero-shot prompting relies solely on the model's pre-existing knowledge without providing any examples.