import "dotenv/config";
import { Ollama } from "ollama";

const ollama = new Ollama({
  host: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
});

// Bytes ko GB mein convert karenge
function formatSize(bytes: number): string {
  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
}

async function main() {
  const model = process.env.OLLAMA_MODEL;

  if (!model) {
    throw new Error("Missing model configuration");
  }

  // Laptop par downloaded models ki list
  const installedModels = await ollama.list();

  console.log("\nInstalled Models:");

  console.table(
    installedModels.models.map(item => ({
      name: item.name,
      size: formatSize(item.size),
      family: item.details.family,
      parameters: item.details.parameter_size,
      quantization: item.details.quantization_level,
    }))
  );

  // Configured model installed hai ya nahi
  const isInstalled = installedModels.models.some(
    item => item.name === model
  );

  console.log("\nConfigured Model:", model);
  console.log("Model Installed:", isInstalled);

  if (!isInstalled) {
    console.log("Please download the configured model.");
    return;
  }

  // Specific model ki detailed information
  const modelInfo = await ollama.show({
    model,
  });

  console.log("\nModel Details:");

  console.table({
    family: modelInfo.details.family,
    format: modelInfo.details.format,
    parameters: modelInfo.details.parameter_size,
    quantization: modelInfo.details.quantization_level,
  });

  console.log("\nModel Metadata:");

  console.dir(modelInfo.model_info, {
    depth: 1,
    maxArrayLength: 5,
  });

  // Currently memory mein loaded models
  const runningModels = await ollama.ps();

  console.log("\nRunning Models:");

  if (runningModels.models.length === 0) {
    console.log("No models currently loaded.");
  } else {
    console.table(
      runningModels.models.map(item => ({
        name: item.name,
        size: formatSize(item.size),
        vram: formatSize(item.size_vram),
        expiresAt: item.expires_at,
      }))
    );
  }
}

main().catch(console.error);

// jaise hum terminal pe `ollama list`, `ollama show`, aur `ollama ps` commands use karte hain,
// waise hi yahan hum Ollama SDK ke through programmatically models ko manage kar rahe hain.    
// ollama.show(),ollama.list(), aur ollama.ps() methods ke through hum models ki information aur status ko programmatically access kar sakte hain.
// isse hum apne applications mein models ko dynamically manage kar sakte hain, jaise ki unhe load karna, unload karna, ya unki details retrieve karna.