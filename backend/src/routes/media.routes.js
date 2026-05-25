import { Router } from "express";
import { mediaController } from "../controllers/media.controller.js";

export const mediaRoutes = Router();

mediaRoutes.get("/", mediaController.list);
mediaRoutes.post("/migrate-from-funnels", mediaController.migrateFromFunnels);
mediaRoutes.get("/:id/file", mediaController.getFile);
mediaRoutes.delete("/:id", mediaController.remove);
