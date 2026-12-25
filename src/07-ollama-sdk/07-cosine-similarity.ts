import "dotenv/config";
import { Ollama } from "ollama";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

// Do vectors ke beech similarity calculate karenge
function cosineSimilarity(
  vectorA: number[],
  vectorB: number[]
): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error("Vector dimensions must match");
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    const a = vectorA[i]!;
    const b = vectorB[i]!;

    // Same index ki values multiply karke sum karenge
    dotProduct += a * b;

    // Vector ki squared length calculate karenge
    magnitudeA += a * a;
    magnitudeB += b * b;
  }

  const denominator =
    Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (denominator === 0) {
    throw new Error("Cannot compare zero vectors");
  }

  return dotProduct / denominator;
}

async function main() {
  const model = process.env.OLLAMA_EMBEDDING_MODEL;

  if (!model) {
    throw new Error("Missing embedding model configuration");
  }

  const sentences = [
    "I love programming",
    "I enjoy writing code",
    "I love eating pizza",
    "Software development is my passion",
    "The weather is beautiful today",
    "I love programming",
  ];

  const response = await ollama.embed({
    model,
    input: sentences,
  });

  // First sentence ko reference maan kar sabse compare karenge
  const referenceVector = response.embeddings[0]!;

  const results = sentences.map((sentence, index) => {
    const vector = response.embeddings[index]!;

    const similarity = cosineSimilarity(
      referenceVector,
      vector
    );

    return {
      sentence,
      dimensions: vector.length,
      similarity: Number(similarity.toFixed(4)),
    };
  });

  // Highest similarity wale results pehle dikhayenge
  results.sort((a, b) => b.similarity - a.similarity);

  console.log("\nReference Text:", sentences[0]);

  console.table(results);
}

main().catch(console.error);

// Cosine similarity ka use hum do vectors ke beech ki similarity measure karne ke liye karte hain.
// Iska value -1 se 1 ke beech hota hai, jahan 1 ka matlab hai ki vectors bilkul similar hain,
// 0 ka matlab hai ki vectors orthogonal hain (koi similarity nahi), aur -1 ka matlab hai ki vectors bilkul opposite hain.

