"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const stt_controller_1 = require("../controllers/stt.controller");
const router = (0, express_1.Router)();
router.post("/token", stt_controller_1.createEphemeralSttToken);
router.post("/transcribe", stt_controller_1.transcribeAudioChunk);
exports.default = router;
