 // token cost nikalne ka formula

// const inputCost = (inputTokens / 1_000_000) * inputPrice;
// const outputCost = (outputTokens / 1_000_000) * outputPrice;
// const totalCost = inputCost + outputCost;

import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL ?? "http://localhost:11434"}/v1`,
  apiKey: "ollama",
});

interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

interface ModelPricing {
  inputPrice: number;
  outputPrice: number;
}

// Hypothetical USD pricing per million tokens
const pricing: ModelPricing = {
  inputPrice: 0.5,
  outputPrice: 2,
};

// Example conversion rate for learning
const USD_TO_INR = 85;

function calculateCost(
  usage: TokenUsage,
  pricing: ModelPricing
) {
  const inputCost =
    (usage.inputTokens / 1_000_000) * pricing.inputPrice;

  const outputCost =
    (usage.outputTokens / 1_000_000) * pricing.outputPrice;

  const totalCost = inputCost + outputCost;

  return {
    inputCost,
    outputCost,
    totalCost,
    totalCostINR: totalCost * USD_TO_INR,
  };
}

// Different user traffic ke according monthly cost estimate
function estimateMonthlyCost(
  costPerRequest: number,
  dailyUsers: number,
  requestsPerUser: number
) {
  const dailyRequests = dailyUsers * requestsPerUser;

  const dailyCost = dailyRequests * costPerRequest;

  const monthlyCost = dailyCost * 30;

  return {
    dailyUsers,
    requestsPerUser,
    dailyRequests,
    dailyCostUSD: `$${dailyCost.toFixed(4)}`,
    monthlyCostUSD: `$${monthlyCost.toFixed(2)}`,
    monthlyCostINR: `₹${(monthlyCost * USD_TO_INR).toFixed(2)}`,
  };
}

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  const response = await client.chat.completions.create({
    model,
    messages: [
      {
        role: "user",
        content: "Explain microservices architecture in 100 words.",
      },
    ],
    temperature: 0.3,
    reasoning_effort: "none",
    max_tokens: 300,
  });

  console.log("\nAI Response:\n");
  console.log(response.choices[0]?.message.content);

  if (!response.usage) {
    throw new Error("Token usage unavailable");
  }

  // SDK se actual token consumption lenge
  const usage: TokenUsage = {
    inputTokens: response.usage.prompt_tokens,
    outputTokens: response.usage.completion_tokens,
  };

  const cost = calculateCost(usage, pricing);

  console.log("\nEstimated Cloud Cost Per Request:");

  console.table({
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    totalTokens: usage.inputTokens + usage.outputTokens,
    inputCost: `$${cost.inputCost.toFixed(8)}`,
    outputCost: `$${cost.outputCost.toFixed(8)}`,
    totalCostUSD: `$${cost.totalCost.toFixed(8)}`,
    totalCostINR: `₹${cost.totalCostINR.toFixed(6)}`,
  });

  const userScenarios = [100, 1000, 10000, 100000];

  // Assume each user sends 10 requests per day
  const estimates = userScenarios.map(users =>
    estimateMonthlyCost(cost.totalCost, users, 10)
  );

  console.log("\nMonthly Cost Estimation:");

  console.table(estimates);
}

main().catch(console.error);

// ye script token usage ke basis par cloud cost estimate karta hai aur monthly cost scenarios dikhata hai.

// AI API Pricing Models

// | AI Service        | Billing Unit          | Example             |
// | ----------------- | --------------------- | ------------------- |
// | Text Generation   | Per 1M tokens         | $2 / 1M tokens      |
// | Text-to-Speech    | Per 1M characters     | $4 / 1M characters  |
// | Speech-to-Text    | Per minute            | $0.006 / minute     |
// | Image Generation  | Per image             | $0.04 / image       |
// | Video Generation  | Per second            | $0.10 / second      |
// | Embeddings        | Per 1M tokens         | $0.02 / 1M tokens   |
// | GPU Hosting       | Per hour or second    | $1 / hour           |