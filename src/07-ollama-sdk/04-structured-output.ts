import "dotenv/config";
import { Ollama } from "ollama";
import { z } from "zod";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

const ticketSchema = z.object({
  title: z.string(),
  category: z.enum([
    "Bug",
    "Feature",
    "Support",
    "Performance",
  ]),
  priority: z.enum([
    "Low",
    "Medium",
    "High",
    "Critical",
  ]),
  summary: z.string(),
  affectedServices: z.array(z.string()),
  actionItems: z.array(z.string()),
  requiresImmediateAttention: z.boolean(),
}).strict();

type Ticket = z.infer<typeof ticketSchema>;

async function analyzeTicket(input: string): Promise<Ticket> {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  const response = await ollama.chat({
    model,
    messages: [
      {
        role: "system",
        content: `
          You are a technical support ticket analyst.
          Extract structured information from the ticket.
          Classify priority based on severity and impact.
          Do not invent affected services.
        `,
      },
      {
        role: "user",
        content: input,
      },
    ],

    // SDK mein directly Zod-generated JSON Schema pass karenge
    format: z.toJSONSchema(ticketSchema, {
      target: "draft-7",
    }),

    stream: false,
    think: false,
    options: {
      temperature: 0,
      num_predict: 400,
    },
  });

  if (response.done_reason === "length") {
    throw new Error("Response truncated");
  }

  // SDK response ke content ko directly validate karenge
  const result = ticketSchema.safeParse(
    JSON.parse(response.message.content)
  );

  if (!result.success) {
    console.table(result.error.issues);
    throw new Error("Ticket validation failed");
  }

  return result.data;
}

async function main() {
  const ticket = `
    Since yesterday's deployment, customers are unable
    to log in to the application.

    The authentication service is returning HTTP 500 errors.
    Redis connections are frequently timing out.

    More than 500 customers are affected.

    Please investigate immediately and provide a fix.
  `;

  const analysis = await analyzeTicket(ticket);

  console.log("\nStructured Ticket Analysis:\n");

  console.log(JSON.stringify(analysis, null, 2));

  console.log("\nAction Items:");

  console.table(analysis.actionItems);

  if (analysis.requiresImmediateAttention) {
    console.log("\n🚨 Immediate attention required.");
  }
}

main().catch(console.error);

// zod se hum structured output ko validate karte hain, ensuring ki AI ka response expected format mein ho.
// isse hum type safety aur runtime validation dono achieve karte hain.
// agar AI ka response expected format se match nahi karta, to hum error throw karte hain.
// isse hum ensure karte hain ki downstream systems ko hamesha valid aur predictable data mile.