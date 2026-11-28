import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(cors());
app.use(express.json());

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-4-hydrogen";
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const configSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    instructions: { type: "string" },
    backgroundColor: { type: "string" },
    playerColor: { type: "string" },
    obstacleColor: { type: "string" },
    playerSpeed: { type: "number" },
    obstacleSpeed: { type: "number" },
    spawnDelay: { type: "number" },
  },
  required: [
    "title",
    "instructions",
    "backgroundColor",
    "playerColor",
    "obstacleColor",
    "playerSpeed",
    "obstacleSpeed",
    "spawnDelay",
  ],
};

const instruction = `You configure a simple 2D dodge game. The player is a character that moves left and right and must dodge falling objects.
Always return a valid configuration, even if the description is not about a dodging game. Reinterpret any description as a dodge game with a fitting theme.
Return a JSON object with:
title (short game name), instructions (one sentence telling the player how to play),
backgroundColor (a hex color like #1a2b3c that fits the theme),
playerEmoji (one emoji for the player) and obstacleEmoji (one emoji for the falling objects), both fitting the theme,
playerSpeed (3 to 12), obstacleSpeed (2 to 12), and spawnDelay in milliseconds (300 to 1500).
Harder or faster games use faster obstacles and a shorter spawnDelay.
User description: `;

// Validation: never trust the AI's output
function cleanText(value, maxLength, fallback) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

function cleanColor(value, fallback) {
  return typeof value === "string" && HEX_COLOR.test(value) ? value : fallback;
}

function cleanEmoji(value, fallback) {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }
  return Array.from(value.trim()).slice(0, 8).join("");
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, number));
}

function cleanConfig(raw) {
  return {
    title: cleanText(raw.title, 60, "Generated Game"),
    instructions: cleanText(raw.instructions, 200, "Use the left and right arrow keys to dodge the falling blocks."),
    backgroundColor: cleanColor(raw.backgroundColor, "#000022"),
    playerEmoji: cleanEmoji(raw.playerEmoji, "🟩"),
    obstacleEmoji: cleanEmoji(raw.obstacleEmoji, "🟥"),
    playerColor: cleanColor(raw.playerColor, "#00ff00"),
    obstacleColor: cleanColor(raw.obstacleColor, "#ff4444"),
    playerSpeed: clampNumber(raw.playerSpeed, 3, 12, 5),
    obstacleSpeed: clampNumber(raw.obstacleSpeed, 2, 12, 3),
    spawnDelay: clampNumber(raw.spawnDelay, 300, 1500, 900),
  };
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Gemini request timed out")), ms),
    ),
  ]);
}
async function askGemini(prompt) {
  for (const attempt of [1, 2, 3]) {
    try {
      const response = await withTimeout(
        client.models.generateContent({
          model: MODEL,
          contents: instruction + prompt,
          config: { responseMimeType: "application/json" },
        }),
        20000,
      );
      return JSON.parse(response.text);
    } catch (error) {
      console.log(`Attempt ${attempt} failed:`, error.message);
    }
  }
  throw new Error("Gemini did not respond after 3 attempts");
}


app.post("/api/generate", async (req, res) => {
  try {
    const prompt = req.body?.prompt;
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "A prompt is required" });
    }
    if (prompt.length > 300) {
      return res.status(400).json({ error: "Prompt must be 300 characters or fewer" });
    }
    console.log("Calling Gemini with:", prompt);
    const raw = await askGemini(prompt.trim());
    console.log("Gemini returned:", raw);
    return res.status(200).json(cleanConfig(raw));
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Could not generate the game. Please try again." });
  }
});

app.listen(8000, () => {
  console.log("Backend running on http://localhost:8000");
});