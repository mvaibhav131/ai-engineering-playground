import "dotenv/config";
import { createInterface } from "node:readline";

// Ollama se receive hone wale JSON ka structure
interface StreamResponse {
  response?: string;
  done?: boolean;
  done_reason?: string;
  error?: string;
}

// STEP 5
// Ye async generator function hai.
// Iska kaam API call karna aur ek-ek text chunk yield karna hai.
async function* streamAI(
  prompt: string,
  signal: AbortSignal
): AsyncGenerator<string> {

  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  // STEP 6
  // Ollama ko API request send hogi.
  // Signal fetch ko batayega ki request kab cancel karni hai.
  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      stream: true,
      think: false,
      options: {
        temperature: 0.3,
        num_predict: 1000,
      },
    }),
  });

  // API error handling
  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (!response.body) {
    throw new Error("Response body is empty");
  }

  // STEP 7
  // Reader incoming binary data ko read karega.
  const reader = response.body.getReader();

  // Binary data ko readable text mein convert karega.
  const decoder = new TextDecoder();

  // Incomplete JSON lines temporarily store karega.
  let buffer = "";

  try {
    while (true) {

      // STEP 8
      // Agar user ne cancel kiya hai toh error throw hoga.
      signal.throwIfAborted();

      // Next incoming data ka wait karega.
      const { done, value } = await reader.read();

      // Binary data ko text mein convert karo.
      buffer += decoder.decode(value, {
        stream: !done,
      });

      // Ollama multiple JSON lines send karta hai.
      const lines = buffer.split("\n");

      // Last incomplete line next chunk ke liye save karo.
      buffer = done ? "" : (lines.pop() ?? "");

      for (const line of lines) {
        if (!line.trim()) continue;

        signal.throwIfAborted();

        const data = JSON.parse(line) as StreamResponse;

        if (data.error) {
          throw new Error(data.error);
        }

        // STEP 9
        // Text main function ko bhejo.
        // Yaha generator temporarily pause hoga.
        if (data.response) {
          yield data.response;
        }

        // Ollama ne generation complete kar di.
        if (data.done) {
          console.log("\nFinish Reason:", data.done_reason);
          return;
        }
      }

      if (done) break;
    }
  } finally {

    // STEP 12
    // Normal completion ya cancellation dono mein cleanup.
    try {
      if (!signal.aborted) {
        await reader.cancel();
      }
    } finally {
      reader.releaseLock();
    }
  }
}

// STEP 2
// Main function application ko control karta hai.
async function main() {

  // Cancellation control karne wala object.
  const controller = new AbortController();

  let fullResponse = "";
  let chunkCount = 0;

  // STEP 3
  // Terminal se user input listen karne ke liye readline.
  const rl = createInterface({
    input: process.stdin,
    terminal: false,
  });

  console.log("Press ENTER to stop generation.\n");

  // STEP 4
  // Enter key ka event register kar rahe hain.
  // Ye callback abhi execute nahi hoga.
  // User jab Enter press karega tab execute hoga.
  rl.once("line", () => {

    // STEP 11
    // ENTER press hote hi ye code execute hoga.
    console.log("\n\nENTER KEY DETECTED");

    // Fetch request cancel karne ka signal bhejo.
    controller.abort();

    console.log("Aborted:", controller.signal.aborted);
  });

  try {
    const prompt =
      "Explain complete microservices architecture in detail.";

    // Generator ki values consume karna start karo.
    // Yaha se execution STEP 5 mein jayega.
    for await (const chunk of streamAI(
      prompt,
      controller.signal
    )) {

      // STEP 10
      // Generator ne jo text yield kiya woh yaha milega.

      controller.signal.throwIfAborted();

      // Live terminal mein print karo.
      process.stdout.write(chunk);

      // Pura response store karo.
      fullResponse += chunk;

      chunkCount++;

      // Next iteration mein generator resume hoga.
    }

    console.log("\n\nGeneration finished.");

  } catch (error) {

    // STEP 13
    // Abort hone par fetch ya reader error throw karega.
    if (controller.signal.aborted) {
      console.log("\nGeneration stopped by user.");
    } else {
      throw error;
    }

  } finally {

    // STEP 14
    // Terminal input listener cleanup karo.
    rl.close();
    process.stdin.pause();

    console.table({
      totalChunks: chunkCount,
      totalCharacters: fullResponse.length,
      cancelled: controller.signal.aborted,
    });
  }
}

// STEP 1
// Application execution yaha se start hota hai.
main().catch(console.error);

// Note: Esme actually jaise ai app mai bich mai stop krte hai to stop hota hai response waise yaha signal bhej kar streaming response ko cancel kiya ja sakta hai.