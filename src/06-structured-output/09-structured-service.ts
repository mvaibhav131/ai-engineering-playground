import { z } from "zod";

import {
  generateStructured,
} from "../common/structured.service.js";

const candidateSchema = z.object({
  name: z.string(),
  experience: z.number().min(0),
  skills: z.array(z.string()),
  location: z.string(),
}).strict();

const emailSchema = z.object({
  subject: z.string(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  summary: z.string(),
  replyRequired: z.boolean(),
  actionItems: z.array(z.string()),
}).strict();

const productSchema = z.object({
  name: z.string(),
  brand: z.string(),
  price: z.number().min(0),
  currency: z.string(),
  specifications: z.object({
    ram: z.string(),
    storage: z.string(),
    processor: z.string(),
  }).strict(),
}).strict();

async function main() {

  // Use Case 1: Resume Extraction
  const candidate = await generateStructured({
    schema: candidateSchema,
    instructions: `
      Extract candidate information.
      Experience should be expressed in years.
    `,
    input: `
      My name is Rahul Sharma.
      I have 8 years of experience.
      I work with Node.js, React and AWS.
      I live in Pune.
    `,
    showMetrics: true,
  });

  console.log("\nCandidate Information:");
  console.log(candidate);

  // TypeScript automatically candidate properties identify karega
  console.log("Skills:", candidate.skills.join(", "));

  // Use Case 2: Email Analysis
  const email = await generateStructured({
    schema: emailSchema,
    instructions: "Analyze the email and extract action items.",
    input: `
      Subject: Urgent production issue

      Hi Team,

      The production server is down.
      Please investigate the issue immediately,
      restart the affected service if appropriate
      and send a status update.

      Thanks,
      Amit
    `,
    showMetrics: true,
  });

  console.log("\nEmail Analysis:");
  console.log(email);

  console.log("Priority:", email.priority);

  // Use Case 3: Product Information Extraction
  const product = await generateStructured({
    schema: productSchema,
    instructions: `
      Extract product specifications and price.
      Return currency as a three-letter currency code.
    `,
    input: `
      The fictional NovaBook Pro laptop from NovaTech
      comes with 32GB RAM, 1TB SSD storage and
      an AMD Ryzen 7 processor.

      The price is 85000 Indian Rupees.
    `,
    showMetrics: true,
  });

  console.log("\nProduct Information:");
  console.log(JSON.stringify(product, null, 2));

  console.log("RAM:", product.specifications.ram);
}

main().catch(console.error);

// Ye example dikhata hai ki kaise hum generateStructured service ka use karke
// alag-alag use cases ke liye structured data extract kar sakte hain.
// Isme resume extraction, email analysis, aur product information extraction shamil hain.
// Har use case ke liye alag Zod schema define kiya gaya hai, jisse hum ensure kar sakte hain
// ki extracted data expected format mein ho.
// Isse hum data ko reliably process kar sakte hain aur downstream applications mein use kar sakte hain.