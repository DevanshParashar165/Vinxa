import { Router } from "express";
import {
  createEphemeralSttToken,
  transcribeAudioChunk,
} from "../controllers/stt.controller";

const router = Router();

router.post("/token", createEphemeralSttToken);
router.post("/transcribe", transcribeAudioChunk);

export default router;
