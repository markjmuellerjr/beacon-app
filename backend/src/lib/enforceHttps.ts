import type { Request, Response, NextFunction } from "express";

export function enforceHttps(req: Request, res: Response, next: NextFunction) {
  if (process.env.NODE_ENV !== "production") {
    next();
    return;
  }

  const proto = req.header("x-forwarded-proto");
  if (req.secure || proto === "https") {
    next();
    return;
  }

  res.status(403).json({ error: "HTTPS required" });
}
