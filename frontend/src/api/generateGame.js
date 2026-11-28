const USE_MOCK = false;
const API_URL = "http://localhost:8000/api/generate";

const defaults = {
  title: "Generated Game",
  instructions: "Use the left and right arrow keys to dodge the falling blocks.",
  backgroundColor: "#000022",
  playerColor: "#00ff00",
  obstacleColor: "#ff4444",
  playerSpeed: 5,
  obstacleSpeed: 3,
  spawnDelay: 900,
  playerEmoji: "🟩",
  obstacleEmoji: "🟥",
};

async function mockGenerate(prompt) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const text = prompt.toLowerCase();
  const isFast = text.includes("fast") || text.includes("hard");
  return {
    title: isFast ? "Speed Dodge" : "Calm Dodge",
    backgroundColor: text.includes("space") ? "#000022" : "#225522",
    playerSpeed: isFast ? 9 : 5,
    obstacleSpeed: isFast ? 8 : 3,
    spawnDelay: isFast ? 400 : 900,
  };
}

async function requestGame(prompt) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Could not generate the game");
  }
  return data;
}

export async function generateGame(prompt) {
  const data = USE_MOCK ? await mockGenerate(prompt) : await requestGame(prompt);
  return { ...defaults, ...data };
}

const CODE_API_URL = "http://localhost:8000/api/generate-code";

export async function generateCodeGame(prompt) {
  const response = await fetch(CODE_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Could not generate the game");
  }
  return data;
}