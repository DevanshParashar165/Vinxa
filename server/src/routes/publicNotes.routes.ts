import { Router } from "express";
import * as publicNotesController from "../controllers/publicNotes.controller";

const router = Router();

router.get("/:token", publicNotesController.getPublicNotes);

export default router;
