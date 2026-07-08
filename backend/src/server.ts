import path from "path";
import dotenv from "dotenv";

// dotenv's default `import "dotenv/config"` loads ".env" relative to
// process.cwd() - the folder the command was *launched from*, not
// necessarily this backend folder. That mismatch (e.g. running from the
// repo root, or via a process manager with a different working directory)
// silently loads nothing and process.env.AI_PROVIDER stays undefined,
// which is why the app then falls back to "anthropic" even when your
// backend/.env says AI_PROVIDER=gemini. Resolving relative to this file's
// own location makes it work no matter where the process is started from.
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import cors from "cors";
import importRouter from "./routes/import";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
const AI_PROVIDER = process.env.AI_PROVIDER || "anthropic";

app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", provider: AI_PROVIDER });
});

app.use("/api", importRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`GrowEasy CSV Importer backend running on http://localhost:${PORT}`);
  console.log(`AI provider: ${AI_PROVIDER}`);
  if (AI_PROVIDER === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    console.warn(
      "⚠️  AI_PROVIDER resolved to the default \"anthropic\" and no ANTHROPIC_API_KEY is set.\n" +
        "   If you meant to use Gemini/OpenAI, this almost always means backend/.env either\n" +
        "   doesn't exist, isn't named exactly \".env\", or (if you're running via Docker) the\n" +
        "   AI_PROVIDER value isn't reaching the container. See README/TESTING notes on env setup."
    );
  }
});