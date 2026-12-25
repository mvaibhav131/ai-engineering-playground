import "dotenv/config";
import { z } from "zod";

// Independent reusable nested schemas
const personalInfoSchema = z.object({
  name: z.string(),
  location: z.string(),
  email: z.string().nullable(),
}).strict();

const skillsSchema = z.object({
  frontend: z.array(z.string()),
  backend: z.array(z.string()),
  database: z.array(z.string()),
  cloud: z.array(z.string()),
}).strict();

const experienceSchema = z.object({
  company: z.string(),
  designation: z.string(),
  years: z.number().min(0),
}).strict();

const educationSchema = z.object({
  degree: z.string(),
  university: z.string(),
  graduationYear: z.number().int(),
}).strict();

// Multiple schemas combine karke parent schema banayenge
const resumeSchema = z.object({
  personalInfo: personalInfoSchema,
  skills: skillsSchema,
  workExperience: z.array(experienceSchema),
  education: educationSchema,
  totalExperience: z.number().min(0),
}).strict();

type Resume = z.infer<typeof resumeSchema>;

async function extractResume(input: string): Promise<Resume> {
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
        You are an AI resume parser.

        Extract structured candidate information.

        Rules:
        - Categorize technical skills correctly.
        - Extract each company separately.
        - Calculate total experience in years.
        - Return null for missing email.
        - Return empty arrays for missing skill categories.
        - Do not invent information.

        Resume:
        ${input}
      `,
      stream: false,
      think: false,
      // ye draft-7 esliye use kar rahe hain kyunki Ollama API ko JSON schema ke format mein data chahiye hota hai.
      format: z.toJSONSchema(resumeSchema, {
        target: "draft-7",
      }),
      options: {
        temperature: 0,
        num_predict: 800,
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

  const result = resumeSchema.safeParse(parsedData);

  if (!result.success) {
    console.table(result.error.issues);
    throw new Error("Resume validation failed");
  }

  return result.data;
}

async function main() {
  const input = `
    My name is Rahul Sharma.
    I am based in Pune.

    I completed my Bachelor of Engineering in Computer Science
    from Pune University in 2018.

    I worked at ABC Technologies for 3 years
    as a Software Developer.

    After that I worked at XYZ Solutions for 5 years
    as a Senior Software Engineer.

    My technical skills include React, Angular,
    Node.js, Express.js, PostgreSQL, MongoDB,
    AWS and Azure.
  `;

  const resume = await extractResume(input);

  console.log("\nComplete Structured Resume:\n");

  console.log(JSON.stringify(resume, null, 2));

  // Nested properties directly access kar sakte hain
  console.log("\nName:", resume.personalInfo.name);
  console.log("Email:", resume.personalInfo.email);

  console.log("\nFrontend Skills:", resume.skills.frontend);
  console.log("Backend Skills:", resume.skills.backend);
  console.log("Cloud Skills:", resume.skills.cloud);

  console.log("\nWork Experience:");

  console.table(resume.workExperience);

  // AI ke calculated experience ko application logic se verify karenge
  const calculatedExperience = resume.workExperience.reduce(
    (total, job) => total + job.years,
    0
  );

  console.table({
    aiCalculatedExperience: resume.totalExperience,
    actualSumOfExperience: calculatedExperience,
    isMatching: resume.totalExperience === calculatedExperience,
  });
}

main().catch(console.error);

// Nested output ka use karke hum complex data structures ko represent kar sakte hain.Isko schema composition bhi kehte hain.
// Isse hame structured data ko easily access aur manipulate karne mein madad milti hai.
// Nested output ka use karke hum complex relationships ko bhi represent kar sakte hain.
// Isse hame data ke beech ke connections ko samajhne aur analyze karne mein madad milti hai.