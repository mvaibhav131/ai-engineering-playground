import { z } from "zod";

// Runtime validation schema
const candidateSchema = z.object({
  name: z.string().min(1),
  experience: z.number().min(0),
  skills: z.array(z.string()).min(1),
  location: z.string().min(1),
  preferredWorkMode: z.enum(["Remote", "Hybrid", "Office"]),
  isAvailable: z.boolean(),
}).strict();

const jsonModeResponse = {
  name: "Rahul Sharma",
  experience: "8 years",
  skills: ["Node.js", "React", "TypeScript", "AWS"],
  location: "Pune",
  preferredWorkMode: "remote",
};

const jsonSchemaResponse = {
  name: "Rahul Sharma",
  experience: 8.5,
  skills: ["Node.js", "React", "TypeScript", "AWS"],
  location: "Pune",
  preferredWorkMode: "Remote",
  isAvailable: true,
};

const invalidResponse = {
  name: "",
  experience: -5,
  skills: [],
  location: "Pune",
  preferredWorkMode: "Work From Beach",
  isAvailable: "yes",
};

function validateCandidate(data: unknown) {

  // safeParse runtime par data validate karega
  const result = candidateSchema.safeParse(data);

  if (!result.success) {
    console.log("\n❌ Validation Failed");

    // Har invalid property ka error separately dekhenge
    const errors = result.error.issues.map(issue => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    console.table(errors);

    return;
  }

  console.log("\n✅ Validation Successful");

  // Validation ke baad type-safe data available hai
  const candidate = result.data;

  console.log(candidate);

  console.log("Name:", candidate.name);
  console.log("Experience:", candidate.experience);
  console.log("Skills count:", candidate.skills.length);
}

function main() {
  console.log("\n--- JSON Mode Response ---");
  validateCandidate(jsonModeResponse);

  console.log("\n--- JSON Schema Response ---");
  validateCandidate(jsonSchemaResponse);

  console.log("\n--- Invalid Response ---");
  validateCandidate(invalidResponse);
}

main();

// Zod application mein verify karta hai ki received data hamare rules satisfy karta hai ya nahi.
// Isse hum runtime par data ko validate kar sakte hain aur type-safe data ke saath kaam kar sakte hain.