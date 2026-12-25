import "dotenv/config";
import { Ollama } from "ollama";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

async function main() {
  const model = process.env.OLLAMA_EMBEDDING_MODEL; // this model will be used to generate embeddings

  if (!model) {
    throw new Error("Missing embedding model configuration");
  }

  const sentences = [
    "I love programming",
    "I enjoy writing code",
    "I love eating pizza",
  ];

  // Multiple sentences ko ek hi API call mein vectors mein convert karenge
  const response = await ollama.embed({ // direct embed method call to convert sentences into vectors
    model,
    input: sentences,
  });

  console.log("\nEmbedding Model:", response.model);

  console.log("Total Embeddings:", response.embeddings.length);

  for (const [index, vector] of response.embeddings.entries()) {
    console.log("\n--------------------------------");

    console.log("Text:", sentences[index]);

    // Vector mein total kitne numerical values hain
    console.log("Dimensions:", vector.length);

    // Readability ke liye sirf first 10 values print karenge
    console.log("First 10 values:", vector.slice(0, 10));
  }
}

main().catch(console.error);

// Embeddings ka use hum text ko numerical vectors mein convert karne ke liye karte hain,
// jisse hum text ke semantic meaning ko capture kar sakte hain.
// Isse hum similarity search, clustering, aur recommendation systems jaise tasks mein use kar sakte hain.
// Embeddings ka dimension jitna zyada hoga, utna hi zyada detailed semantic information capture hoga.

// esme example mai humne teen sentences ko embeddings mein convert kiya hai,
// jisse hum unke semantic meaning ko numerical vectors ke roop mein represent kar sakte hain.
// Isse hum unke beech ki similarity ko measure kar sakte hain, jaise ki "I love programming" aur "I enjoy writing code" ke embeddings ek dusre ke kareeb honge, jabki "I love eating pizza" ka embedding unse door hoga.

// - Tokenization → Text ko tokens mein divide karna.
// - Embedding → Text ko numerical representation mein convert karna.
// - Similarity Search → Similar vectors identify karna.
// - Generation → LLM se answer generate karwana.