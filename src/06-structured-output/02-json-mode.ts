import "dotenv/config";

interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
  done_reason: string;
}

async function main() {
  const baseUrl = process.env.OLLAMA_BASE_URL;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !model) {
    throw new Error("Missing Ollama configuration");
  }

  const input = `
    My name is Rahul Sharma.
    I have 8 years of experience.
    I work with Node.js, React, TypeScript and AWS.
    I live in Pune.
    I am looking for a remote job.
  `;

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt: `
        Extract candidate information from the following text.

        Extract:
        - name
        - experience
        - skills
        - location
        - preferredWorkMode

        Return only a JSON object.

        Text:
        ${input}
      `,
      stream: false,
      think: false,

      // Ollama ka JSON mode enable kar rahe hain
      format: "json",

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

  console.log("\nRaw AI Response:\n");
  console.log(data.response);

  console.log("\nBefore Parsing:", typeof data.response);

  try {
    // AI ki JSON string ko JavaScript object mein convert karo
    const candidate = JSON.parse(data.response);

    console.log("After Parsing:", typeof candidate);

    console.log("\nCandidate Details:\n");

    console.table(candidate);

    // Ab directly properties access kar sakte hain
    console.log("Name:", candidate.name);
    console.log("Experience:", candidate.experience);
    console.log("Skills:", candidate.skills);
    console.log("Location:", candidate.location);
    console.log("Work Mode:", candidate.preferredWorkMode);

    // Actual generated data types check karenge
    console.log("\nExperience Type:", typeof candidate.experience);
    console.log("Skills Array:", Array.isArray(candidate.skills));

  } catch (error) {
    console.error("Invalid JSON response:", error);
  }
}

main().catch(console.error);

// parameter format: "json" ka use karke hum AI ko force karte hain ki wo sirf valid JSON response de.
// Isse hame manually JSON parse karne ki zarurat nahi hoti, kyunki AI directly structured data return karta hai.

// Inbuilt format parameter mai two type hai: JSON mode, and JSON schema. Agar CSV, Excel mai chahiye to prompt mai specify karna padega ki output kis format mai chahiye.
// JSON mode: AI ko force karta hai ki wo sirf valid JSON response de.
// JSON schema: AI ko ek specific JSON structure follow karne ke liye guide karta hai.  