// async function* generateWords() {
//   // * esliye lagate hai because ye ek generator function hai jo ki ek ek karke values ko yield karta hai means next() se jo normal function me return hota hai uske bajaye ye ek ek karke values ko return karta hai
//   yield "Hello";
//   yield "Vaibhav";
//   yield "Welcome";
//   yield "to";
//   yield "AI Engineering";
// }

// async function main() {
//   for await (const word of generateWords()) {
//     console.log(word);

//     await new Promise((resolve) => setTimeout(resolve, 1000));
//   }
//   // const gen = generateWords(); // एक ही इंस्टेंस बनाया
//   // console.log((await gen.next()).value); // Hello
//   // console.log((await gen.next()).value); // Vaibhav
// }

// main().catch(console.error);


/////////////////////////////////////////////////////////////////////

import "dotenv/config";

interface StreamResponse {
  response?: string;
  done?: boolean;
  done_reason?: string;
  error?: string;
}

async function* streamAI( // ye async generator function hai jo ki ek ek karke values ko yield karta hai (* Asterisk ka matlab hai generator function means return karta hai without waiting for the entire result)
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
          yield data.response; // ye yield function naya hai esme jo bhi response aata hai usko ek ek karke return karta hai
        }

        if (data.done) {
          return;
        }
      }

      if (done) break;
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

async function main() {
  let fullResponse = "";
  let chunkCount = 0;

  console.log("\nAI Response:\n");

  for await (const chunk of streamAI(
    "Explain dependency injection with a simple example."
  )) {
    process.stdout.write(chunk);

    fullResponse += chunk;
    chunkCount++;
  }

  console.log("\n\nStreaming Completed");

  console.table({
    totalChunks: chunkCount,
    totalCharacters: fullResponse.length,
  });
}

main().catch(console.error);

// Async generator ka main purpose ye hota hai ki jab bhi koi naya chunk aata hai to usko turant handle kiya ja sake bina poore response ka wait kiye