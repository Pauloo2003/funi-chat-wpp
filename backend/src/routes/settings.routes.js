import { Router } from "express";
import { settingsController } from "../controllers/settings.controller.js";

export const settingsRoutes = Router();

settingsRoutes.get("/automation", settingsController.getAutomation);
settingsRoutes.patch("/automation", settingsController.setAutomation);
