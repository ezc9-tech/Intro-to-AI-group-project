import {useState} from "react";

export default function promptForm({onGenerate, onRestart, canRestart}) {
    const [prompt, setPrompt] = useState("");

    return (
        <div>
            <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe a game..."
                rows={3}
                style={{width: "100%"}}
            />
            <div>
                <button onClick={() => onGenerate(prompt)}>Generate</button>
                <button onClick={onRestart} disabled={!canRestart}>
                    Restart
                </button>
            </div>
        </div>
    );
}