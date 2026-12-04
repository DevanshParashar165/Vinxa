import { Router } from "express";
import { createEphemeralSttToken } from "../controllers/stt.controller";

const router = Router();

router.post("/token", createEphemeralSttToken);

export default router;
