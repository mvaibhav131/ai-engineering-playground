import "dotenv/config";

interface ChatCompletionResponse {
  id: string;
  model: string;
  choices: {
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

async function main() {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing configuration");
  }

  // OpenAI-compatible endpoint (ye ollama ke developer ne banaya hai ye open ai jaise hi param accept krta hai aur response bhi open ai ke format mein deta hai)
  const response = await fetch(
    `${baseUrl}/v1/chat/completions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "You are a helpful software engineer.",
          },
          {
            role: "user",
            content: "Explain REST API in simple words.",
          },
        ],
        temperature: 0.3,
        max_tokens: 500,
        stream: false,
        reasoning_effort: "none",
      }),
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data =
    (await response.json()) as ChatCompletionResponse;

  console.log("\nComplete Response:\n");

  console.log(JSON.stringify(data, null, 2));

  // OpenAI-compatible response structure
  console.log("\nAI Response:\n");

  console.log(data.choices[0]?.message.content);

  // Token usage information
  console.table({
    model: data.model,
    inputTokens: data.usage.prompt_tokens,
    outputTokens: data.usage.completion_tokens,
    totalTokens: data.usage.total_tokens,
    finishReason: data.choices[0]?.finish_reason,
  });
}

main().catch(console.error);

// Is example mein hum OpenAI-compatible API endpoint ka use karke Ollama ke saath interact kar rahe hain.
// Humne ek chat completion request bheji hai aur response ko parse karke console par print kiya hai.
// Is tarah se hum cloud-based LLMs ke saath bhi interact kar sakte hain jo OpenAI-compatible APIs provide karte hain.


// Native Ollama                         | OpenAI-Compatible
// -------------------------------------|------------------------------------------------
// options.num_predict                   | max_tokens
// options.temperature                   | temperature
// options.top_p                         | top_p
// think: false                          | reasoning_effort: "none" (supported models)
// message.content                       | choices[0].message.content
// prompt_eval_count                     | usage.prompt_tokens
// eval_count                            | usage.completion_tokens

// Ollama officially in compatible parameters ko support karta hai.