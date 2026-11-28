import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(cors());
app.use(express.json());

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODELS = ["gemini-4-hydrogen", "gemini-3.1-flash-lite", "gemini-3.7-flash", "gemini-3.5-flash"];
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
  for (const model of MODELS) {
    try {
      const response = await withTimeout(
        client.models.generateContent({
          model,
          contents: instruction + prompt,
          config: { responseMimeType: "application/json" },
        }),
        20000,
      );
      return JSON.parse(response.text);
    } catch (error) {
      console.log(`${model} failed:`, String(error.message).slice(0, 200));
    }
  }
  throw new Error("No Gemini model responded");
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

const codeInstruction = `You write complete, self-contained browser games.
Return ONLY one HTML document: no explanation and no markdown.
It must contain all HTML, CSS and JavaScript inline.
Requirements: one <canvas> of 800x600; no external libraries, no network requests, no external images; keyboard controls (arrow keys and/or space); a visible score; a "Game Over" message and restart when the player presses R; keep it simple enough to work fully.
Call window.focus() when the page loads.
Game description: `;

function extractHtml(text) {
  const fenced = text.match(/```(?:html)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : text).trim();
}

async function askGeminiForCode(prompt) {
  for (const model of MODELS) {
    try {
      const response = await withTimeout(
        client.models.generateContent({
          model,
          contents: codeInstruction + prompt,
        }),
        45000,
      );
      const html = extractHtml(response.text);
      if (html.length > 100000 || !html.toLowerCase().includes("<canvas")) {
        throw new Error("Reply was not a usable game");
      }
      return html;
    } catch (error) {
      console.log(`${model} failed:`, String(error.message).slice(0, 200));
    }
  }
  throw new Error("No Gemini model produced a game");
}

app.post("/api/generate-code", async (req, res) => {
  try {
    const prompt = req.body?.prompt;
    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "A prompt is required" });
    }
    if (prompt.length > 300) {
      return res.status(400).json({ error: "Prompt must be 300 characters or fewer" });
    }
    console.log("Generating code game for:", prompt);
    const html = await askGeminiForCode(prompt.trim());
    return res.status(200).json({ title: "Experimental game", html });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Could not generate an experimental game. Try again, or use Quick mode." });
  }
});

app.listen(8000, () => {
  console.log("Backend running on http://localhost:8000");
});