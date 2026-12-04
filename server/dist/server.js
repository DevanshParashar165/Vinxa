"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./config/env");
const db_1 = require("./config/db");
const sockets_1 = require("./sockets");
const meetings_routes_1 = __importDefault(require("./routes/meetings.routes"));
const publicNotes_routes_1 = __importDefault(require("./routes/publicNotes.routes"));
const stt_routes_1 = __importDefault(require("./routes/stt.routes"));
const requestLogger_1 = require("./middleware/requestLogger");
const errorHandler_1 = require("./middleware/errorHandler");
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
app.use((0, cors_1.default)({
    origin: env_1.env.CLIENT_URL,
    credentials: true,
}));
app.use(express_1.default.json());
app.use(requestLogger_1.requestLogger);
app.get("/api/health", (_req, res) => {
    const readyState = mongoose_1.default.connection.readyState;
    const dbStateMap = {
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
app.use("/api/meetings", meetings_routes_1.default);
app.use("/api/public/notes", publicNotes_routes_1.default);
app.use("/api/stt", stt_routes_1.default);
app.use(errorHandler_1.errorHandler);
(0, sockets_1.setupSockets)(server);
async function start() {
    await (0, db_1.connectDB)();
    server.listen(Number(env_1.env.PORT), () => {
        console.log(`Server listening on http://localhost:${env_1.env.PORT}`);
    });
}
start();
