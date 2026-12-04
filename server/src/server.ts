import http from "http";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { env } from "./config/env";
import { connectDB } from "./config/db";
import { setupSockets } from "./sockets";
import meetingsRoutes from "./routes/meetings.routes";
import publicNotesRoutes from "./routes/publicNotes.routes";
import sttRoutes from "./routes/stt.routes";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const server = http.createServer(app);

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(requestLogger);

app.get("/api/health", (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStateMap: Record<number, string> = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  const dbStatus = dbStateMap[readyState] ?? "unknown";
  const isHealthy = readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "ok" : "degraded",
    service: "vinxa-server",
    database: dbStatus,
  });
});

app.use("/api/meetings", meetingsRoutes);
app.use("/api/public/notes", publicNotesRoutes);
app.use("/api/stt", sttRoutes);

app.use(errorHandler);

setupSockets(server);

async function start() {
  await connectDB();
  server.listen(Number(env.PORT), () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

start();
