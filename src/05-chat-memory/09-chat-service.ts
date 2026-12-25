import { createInterface } from "node:readline/promises";

import {
  loadMemory,
  saveMemory,
  manageMemory,
} from "../common/memory.service.js";

import { streamChat } from "../common/chat.service.js";

async function main() {
  const memory = await loadMemory();

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("\nAI Engineering Chatbot");

  console.log(`
Commands:
  /history
  /summary
  /facts
  /remember <information>
  /stats
  /clear
  /exit
  `);

  try {
    while (true) {
      const input = (await rl.question("You: ")).trim();

      if (!input) continue;

      if (input === "/exit") break;

      if (input === "/history") {
        console.table(memory.history);
        continue;
      }

      if (input === "/summary") {
        console.log(memory.summary || "No summary available.");
        continue;
      }

      if (input === "/facts") {
        console.table(memory.facts);
        continue;
      }

      if (input.startsWith("/remember ")) {
        const fact = input.slice("/remember ".length).trim();

        if (fact && !memory.facts.includes(fact)) {
          memory.facts.push(fact);

          await saveMemory(memory);

          console.log("Fact saved.");
        }

        continue;
      }

      if (input === "/stats") {
        console.table({
          historyMessages: memory.history.length,
          facts: memory.facts.length,
          summaryCharacters: memory.summary.length,
        });

        continue;
      }

      if (input === "/clear") {
        memory.history = [];
        memory.summary = "";

        await saveMemory(memory);

        console.log("History and summary cleared.");
        continue;
      }

      try {
        // Request se pehle automatically memory optimize hogi
        await manageMemory(memory);

        let fullResponse = "";
        let firstTokenTime: number | undefined;

        const startTime = performance.now();

        process.stdout.write("\nAI: ");

        for await (const event of streamChat(input, memory)) {
          if (event.message?.content) {
            firstTokenTime ??= performance.now();

            process.stdout.write(event.message.content);

            fullResponse += event.message.content;
          }

          if (event.done) {
            console.log("\n");

            console.table({
              inputTokens: event.prompt_eval_count,
              outputTokens: event.eval_count,
              finishReason: event.done_reason,
              ttft: firstTokenTime !== undefined
                ? `${(firstTokenTime - startTime).toFixed(2)} ms`
                : "N/A",
            });
          }
        }

        memory.history.push(
          {
            role: "user",
            content: input,
          },
          {
            role: "assistant",
            content: fullResponse,
          }
        );

        await saveMemory(memory);

      } catch (error) {
        console.error("Error:", error);
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(console.error);

// Es file ki responsibility interactive chat session handle karna hai, jisme user input, memory management, aur streaming responses shamil hain.