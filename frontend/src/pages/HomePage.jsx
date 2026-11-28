import { useState } from "react";
import PromptForm from "../components/PromptForm";
import GameCanvas from "../components/GameCanvas";
import { generateGame } from "../api/generateGame";

export default function HomePage() {
    const [status, setStatus] = useState("");
    const [config, setConfig] = useState(null);
    const [gameKey, setGameKey] = useState(0);

    const handleGenerate = async (prompt) => {
        if(!prompt.trim()) {
            setStatus("Please describe a game first.");
            return;
        }
        setStatus("Generating...");
        try {
            const newConfig = await generateGame(prompt);
            setConfig(newConfig);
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
        canRestart={config !== null}
      />
      {status && <p>{status}</p>}
      {config && (
        <div>
            <h2>{config.title}</h2>
            <p>{config.instructions}</p>
            <GameCanvas key={gameKey} config={config} />
        </div>
        )}
    </div>
    );
}