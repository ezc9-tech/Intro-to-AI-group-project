export const DEFAULT_GAME_CONFIG = {
  template: "runner",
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

export function normalizeGameConfig(rawConfig = {}) {
  const merged = { ...DEFAULT_GAME_CONFIG, ...(rawConfig || {}) };
  const playerSpeed = clampNum(merged.playerSpeed, 3, 12, 5);
  const obstacleSpeed = clampNum(merged.obstacleSpeed, 2, 12, 3);
  const spawnDelay = clampNum(merged.spawnDelay, 300, 1500, 900);

  const template =
    typeof merged.template === "string" && merged.template.toLowerCase() === "runner"
      ? "runner"
      : "dodge";

  // Higher obstacle speed + shorter spawn delay = higher difficulty & score value
  const difficultyScore =
    (obstacleSpeed / 12) * 0.6 + ((1500 - spawnDelay) / 1200) * 0.4;
  const difficulty =
    difficultyScore >= 0.65 ? "hard" : difficultyScore >= 0.35 ? "medium" : "easy";
  const pointsPerEvent = Math.max(
    1,
    Math.round(obstacleSpeed * (1000 / spawnDelay))
  );

  return {
    ...merged,
    template,
    playerSpeed,
    obstacleSpeed,
    spawnDelay,
    difficulty,
    pointsPerEvent,
  };
}

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}