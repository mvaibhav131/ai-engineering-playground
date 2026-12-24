import "dotenv/config";

interface LLMRequest {
  prompt: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
}

interface LLMResponse {
  model: string;
  response: string;
  done: boolean;
  done_reason: string;
  total_duration: number;
  eval_count: number;
}

export async function askAI({
  prompt,
  system,
  temperature = 0.7,
  maxTokens = 300,
}: LLMRequest): Promise<string> {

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
      system,
      stream: false, // ye actualy streaming ko disable karta hai, matlab response ek hi baar me aayega
      think: false, // ye actualy model ko sochne se rokta hai, matlab wo direct answer dega bina kisi reasoning ke
      options: {
        temperature,
        num_predict: maxTokens,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = (await response.json()) as LLMResponse;

  if (data.done_reason === "length") {
    console.warn("Response truncated due to token limit.");
  }

  return data.response.trim();
}