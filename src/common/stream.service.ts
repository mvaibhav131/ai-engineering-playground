import "dotenv/config";

interface StreamRequest {
  prompt: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
  topK?: number;
  topP?: number;
  seed?: number;
  repeatPenalty?: number;
  numCtx?: number;
  stop?: string[];
  signal?: AbortSignal;
}

interface StreamResponse {
  response?: string;
  done?: boolean;
  done_reason?: string;
  error?: string;
  eval_count?: number;
  eval_duration?: number;
  load_duration?: number;
  prompt_eval_count?: number;
}

// Text aur final metrics dono ko separately handle karne ke liye
type StreamEvent =
  | {
      type: "chunk";
      text: string;
    }
  | {
      type: "complete";
      finishReason: string;
      ttft: number | null;
      totalTime: number;
      inputTokens: number;
      outputTokens: number;
      tokensPerSecond: number;
      loadTime: number;
    };

export async function* streamAI({
  prompt,
  system,
  temperature = 0.7,
  maxTokens = 300,
  topK,
  topP,
  seed,
  repeatPenalty,
  numCtx,
  stop,
  signal,
}: StreamRequest): AsyncGenerator<StreamEvent> {

  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  const startTime = performance.now();
  let firstTokenTime: number | undefined;

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    signal: signal ?? null,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      system,
      stream: true,
      think: false,
      options: {
        temperature,
        num_predict: maxTokens,
        top_k: topK,
        top_p: topP,
        seed,
        repeat_penalty: repeatPenalty,
        num_ctx: numCtx,
        stop,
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
      signal?.throwIfAborted();

      const { done, value } = await reader.read();

      buffer += decoder.decode(value, {
        stream: !done,
      });

      const lines = buffer.split("\n");

      buffer = done ? "" : (lines.pop() ?? "");

      for (const line of lines) {
        if (!line.trim()) continue;

        signal?.throwIfAborted();

        const data = JSON.parse(line) as StreamResponse;

        if (data.error) {
          throw new Error(data.error);
        }

        if (data.response) {
          firstTokenTime ??= performance.now();

          // Ab simple string ki jagah typed event yield karenge
          yield {
            type: "chunk",
            text: data.response,
          };
        }

        if (data.done) {
          const endTime = performance.now();

          const generationTime =
            (data.eval_duration ?? 0) / 1e9;

          // Last event mein complete performance metrics bhejenge
          yield {
            type: "complete",
            finishReason: data.done_reason ?? "unknown",
            ttft: firstTokenTime !== undefined
              ? firstTokenTime - startTime
              : null,
            totalTime: endTime - startTime,
            inputTokens: data.prompt_eval_count ?? 0,
            outputTokens: data.eval_count ?? 0,
            tokensPerSecond: generationTime > 0
              ? (data.eval_count ?? 0) / generationTime
              : 0,
            loadTime: (data.load_duration ?? 0) / 1e6,
          };

          return;
        }
      }

      if (done) {
        throw new Error("Stream ended before completion");
      }
    }
  } finally {
    try {
      if (!signal?.aborted) {
        await reader.cancel();
      }
    } finally {
      reader.releaseLock();
    }
  }
}