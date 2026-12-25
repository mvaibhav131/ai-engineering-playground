import "dotenv/config";
import { Ollama } from "ollama";
import { createInterface } from "node:readline";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  const rl = createInterface({
    input: process.stdin,
    terminal: false,
  });

  let fullResponse = "";
  let firstTokenTime: number | undefined;
  let cancelled = false;

  const startTime = performance.now();

  try {
    // SDK directly async iterable stream return karega
    const stream = await ollama.chat({
      model,
      messages: [
        {
          role: "user",
          content: "Explain microservices architecture in detail.",
        },
      ],
      stream: true,
      think: false,
      options: {
        temperature: 0.3,
        num_predict: 500,
      },
    });

    console.log("Press ENTER to stop generation.\n");

    // SDK ka built-in cancellation method
    rl.once("line", () => {
      cancelled = true;
      ollama.abort();
    });

    for await (const chunk of stream) {
      if (chunk.message.content) {
        firstTokenTime ??= performance.now();

        process.stdout.write(chunk.message.content);

        fullResponse += chunk.message.content;
      }

      if (chunk.done) {
        console.log("\n\nGeneration Completed");

        console.table({
          inputTokens: chunk.prompt_eval_count,
          outputTokens: chunk.eval_count,
          finishReason: chunk.done_reason,
          totalTime: `${(chunk.total_duration / 1e9).toFixed(2)} sec`,
        });
      }
    }
  } catch (error) {
    if (cancelled) {
      console.log("\n\nGeneration cancelled by user.");
    } else {
      throw error;
    }
  } finally {
    rl.close();
    process.stdin.pause();

    console.table({
      cancelled,
      totalCharacters: fullResponse.length,
      ttft: firstTokenTime !== undefined
        ? `${(firstTokenTime - startTime).toFixed(2)} ms`
        : "N/A",
    });
  }
}

main().catch(console.error);

// body param bas stream: true kiya hai taki output real-time mein receive ho sake.
// isse hum user ko turant response dikhane mein sakte hain, bina poore response ka wait kiye.
// streaming mode mein hum har token ko real-time mein process kar sakte hain, jo user experience ko improve karta hai.