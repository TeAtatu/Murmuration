import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { router } from "./routes.js";
import { loadSettings } from "./settings.js";
import { repoRoot } from "./paths.js";
import { startScheduler } from "./scheduler.js";

const PORT = Number(process.env.PORT || 8788);
const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/api", router);

const uiDir =
  process.env.UI_DIST_DIR || path.join(repoRoot(), "dist-ui");
if (fs.existsSync(path.join(uiDir, "index.html"))) {
  app.use(express.static(uiDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(uiDir, "index.html"));
  });
}

loadSettings();
startScheduler();

app.listen(PORT, () => {
  console.log(`Murmuration http://localhost:${PORT}`);
});
