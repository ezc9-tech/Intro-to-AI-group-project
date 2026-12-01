Welcome to our AI Game Generator!

Type a description of a game and the app builds it, using the Gemini API.

## Modes
- **Quick mode:** the AI returns a JSON config (title, colors, emoji, speeds) that
  configures a fixed Phaser dodge-game template. Fast and reliable, limited variety.
- **Experimental mode:** the AI writes a complete game, which runs in a sandboxed
  iframe. Any kind of game, but slower and sometimes broken.

## Setup
1. Install Node.js (LTS).
2. Get a free Gemini API key at https://aistudio.google.com ("Get API key").
3. In `backend/`, create a file named `.env` containing:
   `GEMINI_API_KEY=your-key-here`
   Never commit this file or share the key.
4. In `backend/`: `npm install`, then `node server.js` (runs on port 8000).
5. In `frontend/`: `npm install`, then `npm run dev`, and open the link it prints.

## Notes
- The free Gemini tier limits requests per day per model, so the backend falls back
  to other models in order if one fails or runs out of quota.
- Experimental games run in an iframe with `sandbox="allow-scripts"`.

## Team
Zane Chapman, Jacob Lowe, Jake Lockhart, Clamaurion Jenkins
