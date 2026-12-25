import { askAI } from "../common/llm.service.js";

async function main() {
  const input = `
    My name is Rahul Sharma.
    I have 8 years of experience.
    I work with Node.js, React, TypeScript and AWS.
    I live in Pune.
    I am looking for a remote job.
  `;

  const response = await askAI({
    prompt: `
      Extract candidate information from the following text.

      Extract:
      - Name
      - Experience
      - Skills
      - Location
      - Preferred work mode

      Text:
      ${input}
    `,
    temperature: 0.3,
    maxTokens: 300,
  });

  console.log("\nRaw AI Response:\n");
  console.log(response);

  // Check karenge ki response directly JSON mein parse hota hai ya nahi
  try {
    const parsedData = JSON.parse(response);

    console.log("\nParsed Data:", parsedData);
  } catch (error) {
    console.log("\nResponse is not valid JSON.");
    console.error(error);
  }
}

main().catch(console.error);

// Ye example dikhata hai ki kaise unstructured text se structured data extract kiya ja sakta hai.
// esme hame raw AI response ko parse karke structured data mein convert karna hota hai.esme nahi hota because format:json parameter use nahi kiya gaya hai.
// Agar format:json parameter use kiya jata, to AI directly valid JSON response deta aur hame manually parse karne ki zarurat nahi hoti.