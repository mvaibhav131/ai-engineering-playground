import { streamAI } from "../common/stream.service.js";

async function main() {
  let fullResponse = "";

  console.log("\nAI Response:\n");

  const stream = streamAI({
    prompt: "Explain REST API with a simple example.",
    system: "You are a senior software engineer.",
    temperature: 0.3,
    maxTokens: 300,
    seed: 42,
  });

  for await (const event of stream) {

    // Live text event handle karo
    if (event.type === "chunk") {
      process.stdout.write(event.text);
      fullResponse += event.text;
    }

    // Generation complete hone par metrics handle karo
    if (event.type === "complete") {
      console.log("\n\nPerformance Metrics");

      console.table({
        "Finish Reason": event.finishReason,
        "TTFT": event.ttft !== null
          ? `${event.ttft.toFixed(2)} ms`
          : "N/A",
        "Total Time": `${(event.totalTime / 1000).toFixed(2)} sec`,
        "Model Load Time": `${event.loadTime.toFixed(2)} ms`,
        "Input Tokens": event.inputTokens,
        "Output Tokens": event.outputTokens,
        "Tokens Per Second": event.tokensPerSecond.toFixed(2),
        "Total Characters": fullResponse.length,
      });
    }
  }
}

main().catch(console.error);