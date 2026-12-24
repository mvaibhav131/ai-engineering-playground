import "dotenv/config";

interface LLMRequest {
  prompt: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  topK?: number;
  topP?: number;
  seed?: number;
  repeatPenalty?: number;
  showMetrics?: boolean;
  numCtx?: number;
  stop?: string[];
}

interface LLMResponse {
  model: string;
  response: string;
  done: boolean;
  done_reason: string;
  total_duration: number;
  eval_count: number;
  prompt_eval_count: number;
  load_duration: number;
}

export async function askAI({
  prompt,
  system,
  temperature = 0.7,
  maxTokens = 300,
  topK,
  topP,
  seed,
  repeatPenalty,
  showMetrics = false,
  numCtx,
  stop,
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
        num_predict: maxTokens, // maximum number of tokens to generate
        top_k: topK, // ye actually top-k sampling ko control karta hai, matlab model sirf top-k probable tokens me se hi choose karega like agar topK = 5 hai to model sirf top 5 probable tokens me se hi choose karega.
        top_p: topP, // ye actually nucleus sampling ko control karta hai, matlab model sirf top-p probable tokens me se hi choose karega like agar topP = 0.9 hai to model sirf top 90% probable tokens me se hi choose karega.
        seed, // ye actually random seed ko control karta hai, matlab agar seed same hai to model ka output bhi same hoga.
        repeat_penalty: repeatPenalty, // ye actually repeat penalty ko control karta hai, matlab agar repeatPenalty zyada hai to model repeated tokens ko kam prefer karega.
        num_ctx: numCtx, // ye actually context window size ko control karta hai, matlab model kitne tokens ko ek baar me consider karega.
        stop, // ye actually stop sequences ko control karta hai, matlab model in sequences ko generate karne ke baad ruk jayega.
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

  if (showMetrics) {
    console.table({
      "Context Window": numCtx ?? "Default",
      "Input Tokens": data.prompt_eval_count,
      "Max Output Tokens": maxTokens,
      "Generated Tokens": data.eval_count,
      "Load Time (sec)": (data.load_duration / 1e9).toFixed(2),
      "Duration (sec)": (data.total_duration / 1e9).toFixed(2),
      "Finish Reason": data.done_reason,
    });
  }

  return data.response.trim();
}
