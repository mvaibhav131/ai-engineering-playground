import "dotenv/config";

interface OllamaResponse {
  model: string;
  response: string;
  thinking?: string;
  done: boolean;
  done_reason: string;
  total_duration: number;
  load_duration: number;
  prompt_eval_count: number;
  prompt_eval_duration: number;
  eval_count: number;
  eval_duration: number;
}

async function askAI(prompt: string) {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }
  console.time("LLM Response Time");

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      think: false,
      // options: {
      //   num_predict: 100,// it used only 100 token max means the response upto only first 100 tokens
      // },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = (await response.json()) as OllamaResponse;

  if (data.done_reason === "length") {
  console.warn("Response truncated due to token limit.");
}

  console.timeEnd("LLM Response Time");

  console.log("Model:", data.model);
  console.log("AI Response:", data.response);

  const totalTime = data.total_duration / 1e9;
  const generationTime = data.eval_duration / 1e9;
  const tokensPerSecond = data.eval_count / generationTime;

  console.table({
    Model: data.model,
    "Input Tokens": data.prompt_eval_count,
    "Output Tokens": data.eval_count,
    "Total Time": `${totalTime.toFixed(2)} sec`,
    "Model Load Time": `${(data.load_duration / 1e6).toFixed(2)} ms`,
    "Tokens Per Second": tokensPerSecond.toFixed(2),
    "Finish Reason": data.done_reason,
  });
}

askAI("What is Node.js? Explain in simple words.")
.catch(console.error);

// Note: This script demonstrates how to interact with the Ollama API to generate responses from a language model.