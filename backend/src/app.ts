import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { incidentsRouter } from "./routes/incidents.js";
import { alertsRouter } from "./routes/alerts.js";
import { rateLimiter } from "./lib/rateLimit.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("tiny"));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use(rateLimiter);
  app.use("/incidents", incidentsRouter);
  app.use("/alerts", alertsRouter);

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      console.error(err);
      res.status(400).json({ error: "Invalid request" });
    }
  );

  return app;
}
