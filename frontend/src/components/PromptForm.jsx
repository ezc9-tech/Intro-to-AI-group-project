import { useState } from "react";

export default function PromptForm({ onGenerate, onRestart, canRestart }) {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState("quick");

  return (
    <div>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Describe a game..."
        rows={3}
        style={{ width: "100%" }}
      />
      <div>
        <label>
          <input
            type="radio"
            name="mode"
            value="quick"
            checked={mode === "quick"}
            onChange={(e) => setMode(e.target.value)}
          />
          Quick mode: faster, limited variety
        </label>
      </div>
      <div>
        <label>
          <input
            type="radio"
            name="mode"
            value="experimental"
            checked={mode === "experimental"}
            onChange={(e) => setMode(e.target.value)}
          />
          Experimental mode: any kind of game, but slower and might not work
        </label>
      </div>
      {mode === "experimental" && (
        <p>Warning: this can take up to a minute and sometimes makes a game that does not work.</p>
      )}
      <div>
        <button onClick={() => onGenerate(prompt, mode)}>Generate</button>
        <button onClick={onRestart} disabled={!canRestart}>
          Restart
        </button>
      </div>
    </div>
  );
}