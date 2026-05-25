import cors from "cors";
import express from "express";
import morgan from "morgan";
import { env } from "./config/env.js";
import { router } from "./routes/index.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

export const app = express();

// Support multiple origins configured via CORS_ORIGIN env (comma-separated).
const allowedOrigins = (env.corsOrigin || "").split(",").map((s) => s.trim()).filter(Boolean);
app.use(
	cors({
		origin: (origin, callback) => {
			// allow non-browser requests like curl/postman
			if (!origin) return callback(null, true);
			if (allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
				return callback(null, true);
			}
			return callback(new Error("Not allowed by CORS"), false);
		}
	})
);
app.use(express.json({ limit: "15mb" }));
app.use(morgan("dev"));

app.use("/api", router);

app.use(errorMiddleware);
