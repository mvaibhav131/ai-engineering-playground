import "dotenv/config";

interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
  done_reason: string;
}

// AI response ka expected structure define kar rahe hain
const candidateSchema = {
  type: "object",

  properties: {
    name: {
      type: "string",
    },

    experience: {
      type: "number",
      minimum: 0,
    },

    skills: {
      type: "array",
      items: {
        type: "string",
      },
    },

    location: {
      type: "string",
    },

    preferredWorkMode: {
      type: "string",

      // Sirf in values mein se ek allowed hai
      enum: ["Remote", "Hybrid", "Office"],
    },

    isAvailable: {
      type: "boolean",
    },
  },

  // Mandatory properties
  required: [
    "name",
    "experience",
    "skills",
    "location",
    "preferredWorkMode",
    "isAvailable",
  ],

  // Extra properties allow nahi karni hain
  additionalProperties: false,
};

async function main() {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  const input = `
    My name is Rahul Sharma.
    I have 8.5 years of experience.
    I work with Node.js, React, TypeScript and AWS.
    I live in Pune.
    I prefer working from home.
    I am available to join immediately.
  `;

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt: `
        Extract candidate information from the given text.

        Experience should be expressed in years.
        Working from home means Remote.
        Return the result according to this JSON schema:

        ${JSON.stringify(candidateSchema)}

        Candidate information:
        ${input}
      `,
      stream: false,
      think: false,

      // JSON mode ki jagah actual schema pass kar rahe hain
      format: candidateSchema,

      options: {
        temperature: 0,
        num_predict: 300,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = (await response.json()) as OllamaResponse;

  if (data.done_reason === "length") {
    throw new Error("Response truncated due to token limit");
  }

  const candidate = JSON.parse(data.response);

  console.log("\nCandidate Information:\n");

  console.log(JSON.stringify(candidate, null, 2));

  // Generated properties ke actual runtime types check karenge
  console.log("\nData Type Verification:\n");

  console.table({
    name: typeof candidate.name,
    experience: typeof candidate.experience,
    skills: Array.isArray(candidate.skills) ? "array" : "invalid",
    location: typeof candidate.location,
    preferredWorkMode: typeof candidate.preferredWorkMode,
    isAvailable: typeof candidate.isAvailable,
  });

  // Structured data ko application logic mein use karenge
  if (
    candidate.experience >= 5 &&
    candidate.isAvailable &&
    candidate.skills.includes("TypeScript")
  ) {
    console.log("\nCandidate matches the required criteria.");
  }
}

main().catch(console.error);

// JSON schema ka use karke hum AI ko ek specific structure follow karne ke liye guide karte hain.
// Isse hame manually JSON parse karne ki zarurat nahi hoti, kyunki AI directly structured data return karta hai.