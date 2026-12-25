import { createInterface } from "node:readline/promises";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import {
  extractMemory,
  type UserProfile,
} from "../common/memory-extraction.service.js";

import { streamChat } from "../common/chat.service.js";

import type { ChatMemory } from "../common/memory.service.js";

// Previous practical ki memory file separate rakhenge
const DATA_DIR = join(process.cwd(), "data");
const PROFILE_FILE = join(DATA_DIR, "user-profile.json");

async function loadProfile(): Promise<UserProfile> {
  try {
    const data = await readFile(PROFILE_FILE, "utf-8");
    return JSON.parse(data) as UserProfile;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return {};
    }

    throw error;
  }
}

async function saveProfile(
  profile: UserProfile
): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });

  await writeFile(
    PROFILE_FILE,
    JSON.stringify(profile, null, 2),
    "utf-8"
  );
}

async function main() {
  let profile = await loadProfile();

  const memory: ChatMemory = {
    history: [],
    summary: "",
    facts: [],
  };

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("\nAutomatic Memory Chatbot");
  console.log("Commands: /facts | /history | /forget | /exit");

  console.log("\nRestored Profile:");
  console.log(profile);

  try {
    while (true) {
      const input = (await rl.question("\nYou: ")).trim();

      if (!input) continue;

      if (input === "/exit") break;

      if (input === "/facts") {
        console.log(JSON.stringify(profile, null, 2));
        continue;
      }

      if (input === "/history") {
        console.table(memory.history);
        continue;
      }

      if (input === "/forget") {
        await saveProfile({});

        profile = {};
        memory.history = [];
        memory.facts = [];

        console.log("Profile and conversation cleared.");
        continue;
      }

      try {
        // First API call: Automatically personal facts extract karo
        const extracted = await extractMemory(input);

        console.log("\nExtracted Memory:", extracted);

        if (Object.keys(extracted).length > 0) {

          // Existing profile ke saath new information merge karo
          const updatedProfile: UserProfile = {
            ...profile,
            ...extracted,
          };

          // Existing interests preserve karke duplicates remove karo
          if (extracted.interests) {
            updatedProfile.interests = [
              ...new Set([
                ...(profile.interests ?? []),
                ...extracted.interests,
              ]),
            ];
          }

          await saveProfile(updatedProfile);

          profile = updatedProfile;

          console.log("Profile updated successfully.");
        }

        // Structured profile ko existing chat service mein pass karo
        memory.facts = Object.entries(profile).map(
          ([key, value]) => `${key}: ${JSON.stringify(value)}`
        );

        memory.history = memory.history.slice(-6);

        let fullResponse = "";

        process.stdout.write("\nAI: ");

        // Second API call: Actual conversational response
        for await (const event of streamChat(input, memory)) {
          if (event.message?.content) {
            process.stdout.write(event.message.content);

            fullResponse += event.message.content;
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

        console.log();
      } catch (error) {
        console.error("Error:", error);
      }
    }
  } finally {
    rl.close();
  }
}

main().catch(console.error);

// ye direct user ke input se personal information extract karne ke liye hai.hme har bare /remember likhne ka jarurat nahi because memory extraction automatically hota hai.