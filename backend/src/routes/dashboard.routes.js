import { Router } from "express";
import { dashboardController } from "../controllers/dashboard.controller.js";

export const dashboardRoutes = Router();

dashboardRoutes.get("/stats", dashboardController.stats);
