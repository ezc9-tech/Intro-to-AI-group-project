export async function generateGame(prompt) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const text = prompt.toLowerCase();
  const isFast = text.includes("fast") || text.includes("hard");
  return {
    theme: "custom",
    backgroundColor: text.includes("space") ? "#000022" : "#225522",
    playerSpeed: isFast ? 9 : 5,
    obstacleSpeed: isFast ? 8 : 3,
    spawnDelay: isFast ? 400 : 900,
  };
}