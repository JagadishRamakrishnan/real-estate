import type { Server } from "node:http";
import app from "./app.ts";
import { env } from "./config/env.ts";
import { prisma } from "./lib/prisma.ts";

async function startServer() {
  await prisma.$connect();
  const server: Server = app.listen(env.PORT, () => {
    console.info(`Real Estate API listening on port ${env.PORT}.`);
  });

  const shutdown = (signal: NodeJS.Signals) => {
    console.info(`${signal} received; closing the API server.`);
    server.close((error) => {
      if (error) {
        console.error("Failed to close the HTTP server cleanly.", error);
        process.exitCode = 1;
      }

      void prisma
        .$disconnect()
        .then(() => {
          if (!error) {
            console.info("Database connection closed.");
          }
        })
        .catch((disconnectError: unknown) => {
          console.error("Failed to close the database connection cleanly.", disconnectError);
          process.exitCode = 1;
        });
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

startServer().catch((error: unknown) => {
  console.error("The API server could not start.", error);
  process.exitCode = 1;
  void prisma.$disconnect().catch((disconnectError: unknown) => {
    console.error("Failed to close the database connection after startup failure.", disconnectError);
  });
});
