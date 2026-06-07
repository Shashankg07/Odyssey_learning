import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { assertProductionConfig, env } from "./config/env.js";

assertProductionConfig();

await connectDb();

const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received, closing server...`);
  server.close(async (closeError) => {
    if (closeError) {
      console.error(closeError);
    }
    await disconnectDb().catch((disconnectError) => console.error(disconnectError));
    process.exit(closeError ? 1 : 0);
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
