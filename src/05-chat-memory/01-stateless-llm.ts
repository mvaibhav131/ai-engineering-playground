import { askAI } from "../common/llm.service.js";

async function main() {
  const questions = [
    "My name is Vaibhav. Remember my name.",
    "I am a software developer.",
    "I live in Pune.",
    "My project code is BLUE-7842.",
    "What is my name?",
    "What is my profession?",
    "Where do I live?",
    "What is my project code?",
  ];

  for (const question of questions) {
    console.log("\n--------------------------------");
    console.log("You:", question);

    // Har API request mein sirf current question send hoga.
    // Previous conversation send nahi kar rahe hain.

    const response = await askAI({
      prompt: question,
      system: `
        You are a helpful assistant.
        Answer in one short sentence.
        If you do not have the requested information,
        respond with "I don't know."
      `,
      temperature: 0,
      maxTokens: 40,
    });
    console.log("AI:", response);
  }
}

main().catch(console.error);

// esme wo yad hi nahi rakhta ki pehle kya bola gaya tha because har question ke liye naya context create hota hai.