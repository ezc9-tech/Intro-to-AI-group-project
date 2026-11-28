import express from "express";
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/generate", (req, res) => {
    const prompt = req.body?.prompt;
    if(!prompt || !prompt.trim()) {
        return res.status(400).json({error: "A prompt is required"});
    }
    return res.status(200).json({
        title: "Backend Test Game",
        backgroundColor: "#220022",
        playerSpeed: 6,
        obstacleSpeed: 4,
        spawnDelay: 800,
    });
});

app.listen(8000, () => {
    console.log("backend running on http://localhost:8000");
});