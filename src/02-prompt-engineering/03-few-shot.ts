import { askAI } from "../common/llm.service.js";

const testCases = [
  {
    feedback: "Product mast hai but delivery bhut late hue.",
    expected: "Mixed",
  },
  {
    feedback: "Paise barbaad ho gaye.",
    expected: "Negative",
  },
  {
    feedback: "Kal mera order receive hua.",
    expected: "Neutral",
  },
  {
    feedback: "Bahut badhiya quality hai.",
    expected: "Positive",
  },
  {
    feedback: "Camera awesome hai lekin heating issue hai.",
    expected: "Mixed",
  },
];

async function main() {
  const results = [];

  for (const test of testCases) {
    const result = await askAI({
      prompt: `
        Classify customer feedback into:
        Positive, Negative, Neutral or Mixed.

        Return only the category name.

        Examples:

        Feedback: I love this phone.
        Sentiment: Positive

        Feedback: This product is completely useless.
        Sentiment: Negative

        Feedback: Package arrived yesterday.
        Sentiment: Neutral

        Feedback: Phone accha hai lekin battery kharab hai.
        Sentiment: Mixed

        Feedback: ${test.feedback}
        Sentiment:
      `,
      temperature: 0,
      maxTokens: 10,
    });

    results.push({
      feedback: test.feedback,
      expected: test.expected,
      actual: result,
      correct: result === test.expected,
    });
  }

  console.table(results);

  const correct = results.filter(item => item.correct).length;

  const accuracy = (correct / results.length) * 100;

  console.log(`Accuracy: ${accuracy.toFixed(2)}%`);
}

main().catch(console.error);

// Note: Few-shot prompting provides examples to guide the AI's responses, improving accuracy for specific tasks.