import "dotenv/config";
import { Ollama, type Message } from "ollama";
import { z } from "zod";

// Common configurable model parameters
interface AIOptions {
  temperature?: number;
  maxTokens?: number;
  seed?: number;
}

class OllamaService {
  private readonly client: Ollama;
  private readonly model: string;
  private readonly embeddingModel: string;

  // Client configuration centrally initialize karenge
  constructor() {
    this.client = new Ollama({
      host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
    });

    this.model = process.env.OLLAMA_MODEL ?? "qwen3:8b";

    this.embeddingModel =
      process.env.OLLAMA_EMBEDDING_MODEL ?? "all-minilm";
  }

  // Common options ko SDK format mein convert karenge
  private getOptions(options: AIOptions = {}) {
    return {
      temperature: options.temperature ?? 0.3,
      num_predict: options.maxTokens ?? 300,
      ...(options.seed !== undefined && {
        seed: options.seed,
      }),
    };
  }

  async generate(
    prompt: string,
    options?: AIOptions
  ): Promise<string> {
    const response = await this.client.generate({
      model: this.model,
      prompt,
      stream: false,
      think: false,
      options: this.getOptions(options),
    });

    return response.response ?? "";
  }

  async chat(
    messages: Message[],
    options?: AIOptions
  ): Promise<Message> {
    const response = await this.client.chat({
      model: this.model,
      messages,
      stream: false,
      think: false,
      options: this.getOptions(options),
    });

    return response.message;
  }

  async *stream(
    messages: Message[],
    options?: AIOptions
  ): AsyncGenerator<string> {
    const response = await this.client.chat({
      model: this.model,
      messages,
      stream: true,
      think: false,
      options: this.getOptions(options),
    });

    for await (const chunk of response) {
      if (chunk.message.content) {
        yield chunk.message.content;
      }
    }
  }

  // Generic structured output with automatic type inference
  async structured<T extends z.ZodObject>(
    schema: T,
    prompt: string,
    options?: AIOptions
  ): Promise<z.infer<T>> {
    const response = await this.client.generate({
      model: this.model,
      prompt,
      format: z.toJSONSchema(schema, {
        target: "draft-7",
      }),
      stream: false,
      think: false,
      options: this.getOptions({
        temperature: 0,
        ...options,
      }),
    });

    if (response.done_reason === "length") {
      throw new Error("Structured response truncated");
    }

    const data: unknown = JSON.parse(response.response ?? "");

    return schema.parse(data);
  }

  // Single text ya multiple texts ke embeddings generate karenge
  async embed(input: string | string[]): Promise<number[][]> {
    const response = await this.client.embed({
      model: this.embeddingModel,
      input,
    });

    return response.embeddings;
  }

  async listModels() {
    const response = await this.client.list();

    return response.models;
  }

  // Is client ki running streams cancel karega
  abort(): void {
    this.client.abort();
  }
}

// Shared instance ko multiple files mein reuse karenge
export const ai = new OllamaService();


// Is service ko import karke hum Ollama ke saath interact kar sakte hain
// jaise ai.generate(), ai.chat(), ai.stream(), ai.structured(), ai.embed(), ai.listModels(), aur ai.abort().