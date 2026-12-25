import "dotenv/config";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: `${process.env.OLLAMA_BASE_URL}/v1`,
  apiKey: "ollama",
});

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  // OpenAI SDK ka built-in message type
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: "You are a helpful assistant. Answer briefly.",
    },
  ];

  const questions = [
    "My name is Vaibhav.",
    "I am learning AI Engineering using TypeScript.",
    "What is my name?",
    "What technology am I using to learn AI?",
  ];

  for (const question of questions) {
    messages.push({
      role: "user",
      content: question,
    });

    const response = await client.chat.completions.create({
      model,
      messages,
      temperature: 0,
      max_tokens: 150,
      reasoning_effort: "none",
    });

    const answer = response.choices[0]?.message.content;

    if (!answer) {
      throw new Error("Empty AI response");
    }

    messages.push({
      role: "assistant",
      content: answer,
    });

    console.log("\nYou:", question);
    console.log("AI:", answer);
    console.log("Input Tokens:", response.usage?.prompt_tokens);
  }

  console.log("\nConversation History:");

  console.table(messages);
}

main().catch(console.error);

// Is example mein hum OpenAI SDK ke through local Ollama server se chat completion request bhej rahe hain.

// Ollama SDK vs OpenAI SDK

// | Feature          | Ollama SDK              | OpenAI SDK                                      |
// | ---------------- | ----------------------- | ----------------------------------------------- |
// | Chat             | `ollama.chat()`         | `client.chat.completions.create()`              |
// | Response         | `message.content`       | `choices[0].message.content`                    |
// | Streaming        | `chunk.message.content` | `chunk.choices[0].delta.content`                |
// | Cancellation     | `ollama.abort()`        | `controller.abort()`                            |
// | Token limit      | `num_predict`           | `max_tokens`                                    |
// | Thinking control | `think: false`          | `reasoning_effort: "none"` for our Ollama-compatible endpoint |