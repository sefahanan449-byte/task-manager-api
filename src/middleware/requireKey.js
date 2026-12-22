import { HttpError } from "../errors.js";

export function requireKey(req, res, next) {
  const key = req.get("x-api-key");
  if (!key || key !== process.env.API_KEY) {
    throw new HttpError(401, "Unauthorized");
  }
  next();
}
