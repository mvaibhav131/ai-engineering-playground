import "dotenv/config";
import OpenAI from "openai";
import { createInterface } from "node:readline";

const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL}/v1`,
  apiKey: "ollama",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  const controller = new AbortController();

  const rl = createInterface({
    input: process.stdin,
    terminal: false,
  });

  let fullResponse = "";
  let firstTokenTime: number | undefined;
  let chunkCount = 0;

  const startTime = performance.now();

  console.log("Press ENTER to cancel generation.\n");

  rl.once("line", () => {
    controller.abort();
  });

  try {
    const stream = await client.chat.completions.create(
      {
        model,
        messages: [
          {
            role: "user",
            content: "Explain how microservices communicate.",
          },
        ],
        temperature: 0.3,
        reasoning_effort: "none",
        max_tokens: 500,
        stream: true,
      },

      // OpenAI SDK mein request options second argument mein jate hain
      {
        signal: controller.signal,
      }
    );

    for await (const chunk of stream) {

      // Streaming mein message.content ki jagah delta.content milta hai
      const text = chunk.choices[0]?.delta.content;

      if (text) {
        firstTokenTime ??= performance.now();

        process.stdout.write(text);

        fullResponse += text;
        chunkCount++;
      }

      const finishReason = chunk.choices[0]?.finish_reason;

      if (finishReason) {
        console.log("\n\nFinish Reason:", finishReason);
      }
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      throw error;
    }
  } finally {
    rl.close();
    process.stdin.pause();

    if (controller.signal.aborted) {
      console.log("\nGeneration cancelled.");
    }

    const endTime = performance.now();

    console.table({
      cancelled: controller.signal.aborted,
      totalChunks: chunkCount,
      totalCharacters: fullResponse.length,
      ttft: firstTokenTime !== undefined
        ? `${(firstTokenTime - startTime).toFixed(2)} ms`
        : "N/A",
      totalTime: `${((endTime - startTime) / 1000).toFixed(2)} sec`,
    });
  }
}

main().catch(console.error);

// Is example mein hum OpenAI SDK ke through local Ollama server se streaming chat completion request bhej rahe hain.

// Ollama SDK vs OpenAI SDK

// | Feature          | Ollama SDK              | OpenAI SDK                                      |
// | ---------------- | ----------------------- | ----------------------------------------------- |
// | Chat             | `ollama.chat()`         | `client.chat.completions.create()`              |
// | Response         | `message.content`       | `choices[0].message.content`                    |
// | Streaming        | `chunk.message.content` | `chunk.choices[0].delta.content`                |
// | Cancellation     | `ollama.abort()`        | `controller.abort()`                            |
// | Token limit      | `num_predict`           | `max_tokens`                                    |
// | Thinking control | `think: false`          | `reasoning_effort: "none"` for our Ollama-compatible endpoint |