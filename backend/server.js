import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(cors());
app.use(express.json());

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = "gemini-3.8-flash";
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// The shape we ask the AI to return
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

const instruction = `You configure a simple 2D dodge game. The player is a square that moves left and right and must dodge falling blocks.
Based on the user's description, return a JSON object with:
title (short game name), instructions (one sentence telling the player how to play),
backgroundColor, playerColor and obstacleColor (hex colors like #1a2b3c),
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
    const interaction = await withTimeout(
        client.interactions.create({
            model: MODEL,
            input: instruction + prompt.trim(),
            response_format: {
                type: "text",
                mime_type: "application/json",
                schema: configSchema,
            },
        }),
        25000,
    );
    console.log("Gemini Replied");

    const text = interaction.output_text ?? interaction.steps.at(-1).content[0].text;
    const raw = JSON.parse(text);
    return res.status(200).json(cleanConfig(raw));
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Could not generate the game. Please try again." });
  }
});

app.listen(8000, () => {
  console.log("Backend running on http://localhost:8000");
});