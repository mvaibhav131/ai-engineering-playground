import "dotenv/config";

interface StreamResponse {
  response?: string;
  done?: boolean;
  done_reason?: string;
  error?: string;
}

async function main() {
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
      prompt: "Explain how Node.js event loop works.",
      stream: true, // ye new line stream ke liye hai ye jaise hi response ayega usko turant process karne ke liye
      think: false,
      options: {
        temperature: 0.3,
        num_predict: 300,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  if (!response.body) {
    throw new Error("Response body is empty");
  }

  const reader = response.body.getReader(); // ye ek line new add hua jo ki response body ko stream ke form me read karne ke liye use hota hai
  const decoder = new TextDecoder(); // ye ek line new add hua jo ki response body ko text me decode karne ke liye use hota hai

  let buffer = ""; // ye incomplete json line ko store karne ke liye use hota hai

  console.log("\nAI Response:\n");

  function processLine(line: string) {
    if (!line.trim()) return;

    const data = JSON.parse(line) as StreamResponse;

    if (data.error) {
      throw new Error(data.error);
    }

    if (data.response) {
      process.stdout.write(data.response); // ye line response ko turant console me print karne ke liye use hota hai
    }

    if (data.done) {
      console.log("\n\nFinish Reason:", data.done_reason);
    }
  }

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");

    buffer = lines.pop() ?? "";

    for (const line of lines) {
      processLine(line);
    }
  }

  buffer += decoder.decode();

  processLine(buffer);
}

main().catch(console.error);

// Basic streaming ka main purpose ye hota hai ki jab bhi koi naya chunk aata hai to usko turant handle kiya ja sake bina poore response ka wait kiye