import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";

export function requireDatabase(_req: Request, res: Response, next: NextFunction) {
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  res.setHeader("Retry-After", "30");
  return res.status(503).json({
    status: "error",
    message: "Database service is unavailable. Try again later.",
  });
}
