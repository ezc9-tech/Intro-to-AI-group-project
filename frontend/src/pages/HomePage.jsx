import { useState } from "react";
import PromptForm from "../components/PromptForm";
import GameCanvas from "../components/GameCanvas";
import { generateGame, generateCodeGame } from "../api/generateGame";

export default function HomePage() {
  const [status, setStatus] = useState("");
  const [config, setConfig] = useState(null);
  const [codeGame, setCodeGame] = useState(null);
  const [gameKey, setGameKey] = useState(0);

  const handleGenerate = async (prompt, mode) => {
    if (!prompt.trim()) {
      setStatus("Please describe a game first.");
      return;
    }
    setStatus(
      mode === "experimental"
        ? "Generating an experimental game. This can take up to a minute..."
        : "Generating...",
    );
    try {
      if (mode === "experimental") {
        const result = await generateCodeGame(prompt);
        setConfig(null);
        setCodeGame(result);
      } else {
        const newConfig = await generateGame(prompt);
        setCodeGame(null);
        setConfig(newConfig);
      }
      setGameKey((prev) => prev + 1);
      setStatus("");
    } catch (error) {
      setStatus(error.message);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>AI Game Generator</h1>
      <PromptForm
        onGenerate={handleGenerate}
        onRestart={() => setGameKey((prev) => prev + 1)}
        canRestart={config !== null || codeGame !== null}
      />
      {status && <p>{status}</p>}
      {config && (
        <div>
          <h2>{config.title}</h2>
          <p>{config.instructions}</p>
          <GameCanvas key={gameKey} config={config} />
        </div>
      )}
      {codeGame && (
        <div>
          <h2>{codeGame.title}</h2>
          <p>Click the game once so the keyboard works. If it is broken, try again or use Quick mode.</p>
          <iframe
            key={gameKey}
            title="Generated game"
            srcDoc={codeGame.html}
            sandbox="allow-scripts"
            width="800"
            height="600"
            style={{ border: "1px solid #888" }}
          />
        </div>
      )}
    </div>
  );
}