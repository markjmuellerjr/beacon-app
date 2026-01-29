import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { ZodError } from "zod";
import { incidentsRouter } from "./routes/incidents.js";
import { alertsRouter } from "./routes/alerts.js";
import { pressRouter } from "./routes/press.js";
import { rateLimiter } from "./lib/rateLimit.js";
import { sessionRouter } from "./routes/session.js";
import { enforceHttps } from "./lib/enforceHttps.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "same-site" },
    })
  );
  app.use(cors());
  app.use(enforceHttps);
  app.use(express.json({ limit: "512kb" }));
  app.use(morgan("tiny"));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(rateLimiter);
  app.use("/session", sessionRouter);
  app.use("/incidents", incidentsRouter);
  app.use("/alerts", alertsRouter);
  app.use("/press", pressRouter);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err instanceof ZodError) {
        res.status(400).json({ error: "Invalid request" });
        return;
      }
      if (process.env.NODE_ENV !== "production") {
        console.error(err);
      } else {
        console.error("Request failed");
      }
      res.status(500).json({ error: "Server error" });
    }
  );

  return app;
}
