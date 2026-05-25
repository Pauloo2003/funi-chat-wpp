import { Router } from "express";
import { whatsappController } from "../controllers/whatsapp.controller.js";

export const whatsappRoutes = Router();

whatsappRoutes.get("/status", whatsappController.status);
whatsappRoutes.get("/qr", whatsappController.qr);
whatsappRoutes.post("/reset", whatsappController.reset);
whatsappRoutes.post("/send/text", whatsappController.sendText);
whatsappRoutes.post("/send/audio", whatsappController.sendAudio);
whatsappRoutes.post("/send/image", whatsappController.sendImage);
