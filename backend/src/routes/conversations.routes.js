import { Router } from "express";
import { conversationController } from "../controllers/conversation.controller.js";

export const conversationRoutes = Router();

conversationRoutes.get("/leads", conversationController.listLeads);
conversationRoutes.post("/leads", conversationController.createLead);
conversationRoutes.patch("/leads/:leadId", conversationController.updateLead);
conversationRoutes.get("/:leadId/messages", conversationController.listMessages);
conversationRoutes.post("/:leadId/messages", conversationController.sendManualMessage);
