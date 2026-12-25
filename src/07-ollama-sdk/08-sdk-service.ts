import { ai } from "../common/ollama.service.js";
import { z } from "zod";

async function main() {
  console.log("\n--- Text Generation ---");

  const answer = await ai.generate(
    "Explain API in one sentence."
  );

  console.log(answer);

  console.log("\n--- Chat ---");

  const chatResponse = await ai.chat([
    {
      role: "system",
      content: "You are a helpful assistant.",
    },
    {
      role: "user",
      content: "My name is Vaibhav.",
    },
    {
      role: "user",
      content: "What is my name?",
    },
  ]);

  console.log(chatResponse.content);

  console.log("\n--- Streaming ---\n");

  for await (const chunk of ai.stream([
    {
      role: "user",
      content: "Explain TypeScript in 50 words.",
    },
  ])) {
    process.stdout.write(chunk);
  }

  console.log("\n\n--- Structured Output ---");

  const developerSchema = z.object({
    name: z.string(),
    profession: z.string(),
    skills: z.array(z.string()),
  }).strict();

  const developer = await ai.structured(
    developerSchema,
    `
      Extract developer information.

      My name is Vaibhav.
      I am a software developer.
      I work with TypeScript, Node.js and React.
    `
  );

  console.log(developer);

  console.log("\n--- Embeddings ---");

  const embeddings = await ai.embed([
    "I love programming.",
    "I enjoy writing code.",
  ]);

  console.log("Total Vectors:", embeddings.length);
  console.log("Dimensions:", embeddings[0]?.length);

  console.log("\n--- Installed Models ---");

  const models = await ai.listModels();

  console.table(
    models.map(model => ({
      name: model.name,
      family: model.details.family,
      parameters: model.details.parameter_size,
    }))
  );
}

main().catch(console.error);

// Edhar direct ai service ko use karke hum Ollama ke saath interact kar sakte hain
// jaise ai.generate(), ai.chat(), ai.stream(), ai.structured(), ai.embed(), ai.listModels(), aur ai.abort().