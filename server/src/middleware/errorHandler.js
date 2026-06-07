import { isProduction } from "../config/env.js";

export function notFound(req, res) {
  res.status(404).json({ message: "Route not found." });
}

export function errorHandler(error, req, res, next) {
  const statusCode = error.statusCode ?? 500;

  if (statusCode >= 500) {
    console.error(error);
  }

  const exposeDetails =
    !isProduction || statusCode < 500 || error.exposeMessage === true;
  const message = exposeDetails
    ? (error.message ?? "Something went wrong.")
    : "Something went wrong. Please try again later.";

  res.status(statusCode).json({ message });
}
