import "dotenv/config";
import { z } from "zod";

const candidateSchema = z.object({
  name: z.string().min(1),
  experience: z.number().min(0),
  experienceLevel: z.enum([
    "Fresher",
    "Junior",
    "Mid-Level",
    "Senior",
  ]),
}).strict();

// Business validation ke liye separate schema
const validationSchema = candidateSchema.refine(
  (candidate) => {
    const expectedLevel =
      candidate.experience === 0
        ? "Fresher"
        : candidate.experience < 3
          ? "Junior"
          : candidate.experience < 5
            ? "Mid-Level"
            : "Senior";

    return candidate.experienceLevel === expectedLevel;
  },
  {
    message: "Experience level does not match years of experience.",
    path: ["experienceLevel"],
  }
);

type Candidate = z.infer<typeof candidateSchema>;

const MAX_ATTEMPTS = 3;

async function generateCandidate(
  input: string,
  feedback: string
): Promise<string> {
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
        Extract candidate information.

        Experience classification rules:
        - 0 years: Fresher
        - More than 0 and below 3: Junior
        - 3 to below 5 years: Mid-Level
        - 5 years or more: Senior

        Original input:
        ${input}

        Previous validation feedback:
        ${feedback}

        Correct any mistakes without changing
        the original candidate information.
      `,
      stream: false,
      think: false,
      format: z.toJSONSchema(candidateSchema, {
        target: "draft-7",
      }),
      options: {
        temperature: 0,
        num_predict: 200,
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

  return data.response;
}

async function extractWithRetry(
  input: string
): Promise<Candidate> {
  let feedback = "No previous validation errors.";

  // Maximum 3 attempts, including first simulated attempt
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    console.log(`\nAttempt ${attempt}/${MAX_ATTEMPTS}`);

    // Retry demonstrate karne ke liye first response intentionally wrong
    const response =
      attempt === 1
        ? JSON.stringify({
            name: "Rahul",
            experience: 8,
            experienceLevel: "Fresher",
          })
        : await generateCandidate(input, feedback);

    console.log("Raw Response:", response);

    let parsedData: unknown;

    try {
      parsedData = JSON.parse(response);
    } catch {
      feedback = "Invalid JSON. Return a valid JSON object.";
      console.log(feedback);
      continue;
    }

    const result = validationSchema.safeParse(parsedData);

    if (result.success) {
      console.log("Validation successful!");

      return result.data;
    }

    // Validation errors ko next API request mein provide karenge
    feedback = result.error.issues
      .map(issue => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    console.log("Validation failed:", feedback);

    if (attempt < MAX_ATTEMPTS) {
      console.log("Retrying with validation feedback...");
    }
  }

  throw new Error(
    `Validation failed after ${MAX_ATTEMPTS} attempts. ${feedback}`
  );
}

async function main() {
  const input = `
    My name is Rahul.
    I have 8 years of software development experience.
  `;

  const candidate = await extractWithRetry(input);

  console.log("\nFinal Validated Candidate:");

  console.table(candidate);
}

main().catch(console.error);

// Esme production level ke liye retry mechanism implement kiya gaya hai.
// means fresher person ka experience 8 yr hai to galat hai na to retry mechanism usko correct karne ki koshish karega.