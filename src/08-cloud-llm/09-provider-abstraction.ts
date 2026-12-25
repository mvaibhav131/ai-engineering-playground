import "dotenv/config";
import { Ollama } from "ollama";
import OpenAI from "openai";

// Har provider same response structure return karega
interface AIResponse {
  provider: string;
  model: string;
  content: string;
  inputTokens: number;
  outputTokens: number;
  duration: string;
}

// Har provider ko ye contract implement karna padega
interface AIProvider {
  generate(prompt: string): Promise<AIResponse>;
}

const ollamaBaseURL = process.env.OLLAMA_BASE_URL;

if (!ollamaBaseURL) {
  throw new Error("Missing OLLAMA_BASE_URL");
}

const baseURL: string = ollamaBaseURL;

const model = "qwen3:8b";

class OllamaProvider implements AIProvider {
  private client = new Ollama({
    host: baseURL,
  });

  async generate(prompt: string): Promise<AIResponse> {
    const start = performance.now();

    const response = await this.client.chat({
      model,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      think: false,
      stream: false,
      options: {
        temperature: 0.2,
        num_predict: 150,
      },
    });

    // Ollama response ko common format mein convert kiya
    return {
      provider: "Ollama SDK",
      model: response.model,
      content: response.message.content,
      inputTokens: response.prompt_eval_count,
      outputTokens: response.eval_count,
      duration: `${((performance.now() - start) / 1000).toFixed(2)} sec`,
    };
  }
}

class OpenAICompatibleProvider implements AIProvider {
  private client = new OpenAI({
    baseURL: `${baseURL}/v1`,
    apiKey: "ollama",
  });

  async generate(prompt: string): Promise<AIResponse> {
    const start = performance.now();

    const response = await this.client.chat.completions.create({
      model,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.2,
      max_tokens: 150,
      reasoning_effort: "none",
    });

    // OpenAI compatible response ko common format mein convert kiya
    return {
      provider: "OpenAI Compatible SDK",
      model: response.model,
      content: response.choices[0]?.message.content ?? "",
      inputTokens: response.usage?.prompt_tokens ?? 0,
      outputTokens: response.usage?.completion_tokens ?? 0,
      duration: `${((performance.now() - start) / 1000).toFixed(2)} sec`,
    };
  }
}

// Business logic ko actual SDK ki knowledge nahi chahiye
class AIService {
  constructor(private readonly provider: AIProvider) {}

  async generate(prompt: string): Promise<AIResponse> {
    return this.provider.generate(prompt);
  }
}

async function main() {
  const prompt = "Explain dependency injection in 50 words.";

  const providers: AIProvider[] = [
    new OllamaProvider(),
    new OpenAICompatibleProvider(),
  ];

  for (const provider of providers) {
    // Dependency injection se provider change ho raha hai
    const aiService = new AIService(provider); // agar future mai gemini chahiye to just provider ke jagah new GeminiProvider() use karna hoga , simple no whole ai service change

    const result = await aiService.generate(prompt);

    console.log("\n--------------------------------");
    console.log("Provider:", result.provider);
    console.log("\nAI Response:\n");
    console.log(result.content);

    const { content, ...metrics } = result;

    console.table(metrics);
  }
}

main().catch(console.error);

// esme actually provider badlne ka process bhut simple ho jata hai , like abhi ollama or openai use kr rhe hai 
// Agar future mein koi naya provider add karna ho like gemini, to bas uska implementation AIProvider interface ke according likhna hoga.
// Business logic (AIService) ko koi change nahi karna padega, kyunki wo sirf AIProvider interface ke through interact karta hai.