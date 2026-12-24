import "dotenv/config";

interface StreamResponse {
  response?: string;
  done?: boolean;
  done_reason?: string;
  error?: string;
}

async function* streamAI(
  prompt: string
): AsyncGenerator<string> {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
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
        num_predict: 200,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (!response.body) {
    throw new Error("Response body is empty");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      buffer += decoder.decode(value, {
        stream: !done,
      });

      const lines = buffer.split("\n");

      buffer = done ? "" : (lines.pop() ?? "");

      for (const line of lines) {
        if (!line.trim()) continue;

        const data = JSON.parse(line) as StreamResponse;

        if (data.error) {
          throw new Error(data.error);
        }

        if (data.response) {
          yield data.response;
        }

        if (data.done) {
          console.log("\n\nFinish Reason:", data.done_reason);
          return;
        }
      }

      if (done) break;
    }
  } finally {
    try {
      await reader.cancel();
    } finally {
      reader.releaseLock();
    }
  }
}

async function main() {
  const prompt = "Explain JavaScript promises in simple words.";

  // First chunk ka timestamp store karne ke liye
  let firstTokenTime: number | undefined;

  let fullResponse = "";
  let chunkCount = 0;

  console.log("\nAI Response:\n");

  // Request start hone ka time milliseconds mein
  const startTime = performance.now();

  for await (const chunk of streamAI(prompt)) {

    // Sirf first chunk receive hone par timestamp record hoga
    if (firstTokenTime === undefined) {
      firstTokenTime = performance.now();
    }

    process.stdout.write(chunk);

    fullResponse += chunk;
    chunkCount++;
  }

  // Complete response receive hone ka time
  const endTime = performance.now();

  if (firstTokenTime === undefined) {
    console.log("No text response received");
    return;
  }

  // Request se first visible text milne tak ka time
  const ttft = firstTokenTime - startTime;

  // Request se complete response tak ka time
  const totalTime = endTime - startTime;

  // First chunk se streaming complete hone tak ka time
  const streamingTime = endTime - firstTokenTime;

  console.log("\nPerformance Metrics");

  console.table({
    "TTFT (ms)": `${ttft.toFixed(2)} ms`,
    "TTFT (sec)": `${(ttft / 1000).toFixed(2)} sec`,
    "Total Time": `${(totalTime / 1000).toFixed(2)} sec`,
    "Streaming Time": `${(streamingTime / 1000).toFixed(2)} sec`,
    "Total Chunks": chunkCount,
    "Total Characters": fullResponse.length,
    "Total Words": fullResponse.trim().split(/\s+/).filter(Boolean).length,
  });
}

main().catch(console.error);

// TTFT (Time To First Token) ka matlab hota hai ki request bhejne ke baad pehla visible text milne tak ka time.

// kabhi kabhi first responce time jyada hota hai second se may bhi cold start and second mai warm start ya promt caching ( niche bataya hai kya hai wo)
// - Cold Start: First request mein model loading aur initialization ka overhead ho sakta hai.
// - Warm Start: Second request mein model already memory mein available ho sakta hai.
// - Prompt Caching: Same input hone ki wajah se previously processed prompt ka benefit mil sakta hai.