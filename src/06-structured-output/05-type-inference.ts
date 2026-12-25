import "dotenv/config";
import { z } from "zod";

const candidateSchema = z.object({
  name: z.string().min(1),
  experience: z.number().min(0),
  skills: z.array(z.string()).min(1),
  location: z.string().min(1),
  preferredWorkMode: z.enum(["Remote", "Hybrid", "Office"]),
  isAvailable: z.boolean(),
}).strict();

// Zod schema se automatically TypeScript type generate hoga
type Candidate = z.infer<typeof candidateSchema>;

// Same Zod schema se LLM ke liye JSON Schema generate hoga
const jsonSchema = z.toJSONSchema(candidateSchema, {
  target: "draft-7",
});

async function extractCandidate(
  input: string
): Promise<Candidate> {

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
      prompt: `
        Extract candidate information from the following text.

        Experience should be expressed in years.
        Return JSON matching the provided schema.

        Text:
        ${input}
      `,
      stream: false,
      think: false,

      // Automatically generated JSON Schema
      format: jsonSchema,

      options: {
        temperature: 0,
        num_predict: 300,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = (await response.json()) as {
    response: string;
    done_reason: string;
  };

  if (data.done_reason === "length") {
    throw new Error("Response truncated");
  }

  const parsedData: unknown = JSON.parse(data.response);

  // Same schema se runtime validation
  const result = candidateSchema.safeParse(parsedData);

  if (!result.success) {
    console.table(result.error.issues);
    throw new Error("Candidate validation failed");
  }

  return result.data;
}

// Automatically generated Candidate type use kar rahe hain
function displayCandidate(candidate: Candidate) {
  console.log("\nCandidate Details:\n");

  console.log("Name:", candidate.name);
  console.log("Experience:", candidate.experience);
  console.log("Skills:", candidate.skills.join(", "));
  console.log("Location:", candidate.location);
  console.log("Work Mode:", candidate.preferredWorkMode);
  console.log("Available:", candidate.isAvailable);
}

async function main() {
  const input = `
    My name is Amit Patil.
    I have 6 years of experience.
    My technical skills are React, Node.js and PostgreSQL.
    I live in Mumbai.
    I prefer hybrid working.
    I am currently available to join.
  `;

  console.log("Automatically Generated JSON Schema:\n");

  console.log(JSON.stringify(jsonSchema, null, 2));

  const candidate = await extractCandidate(input);

  displayCandidate(candidate);
}

main().catch(console.error);

// zod directly TypeScript type generate karta hai, jisse hame manually type define karne ki zarurat nahi hoti.
// Isse type safety maintain hoti hai aur runtime validation bhi possible hoti hai.