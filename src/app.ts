import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.ts";
import { openApiSpec } from "./config/openapi.ts";
import { healthCheck } from "./controllers/health-controller.ts";
import { asyncHandler } from "./lib/async-handler.ts";
import { errorHandler } from "./middlewares/error-handler.ts";
import { notFound } from "./middlewares/not-found.ts";
import agentRoutes from "./routes/agent-routes.ts";
import authRoutes from "./routes/auth-routes.ts";
import contactMessageRoutes from "./routes/contact-message-routes.ts";
import heroContentRoutes from "./routes/hero-content-routes.ts";
import imageRoutes from "./routes/image-routes.ts";
import inquiryRoutes from "./routes/inquiry-routes.ts";
import propertyRoutes from "./routes/property-routes.ts";
import projectRoutes from "./routes/project-routes.ts";
import wishlistRoutes from "./routes/wishlist-routes.ts";

const app = express();

app.disable("x-powered-by");
const securityHeaders = helmet();
const swaggerSecurityHeaders = helmet({ contentSecurityPolicy: false });
app.use((request, response, next) => {
  const isSwaggerUi =
    request.path === "/api-docs" || request.path.startsWith("/api-docs/");
  (isSwaggerUi ? swaggerSecurityHeaders : securityHeaders)(
    request,
    response,
    next,
  );
});
app.use(
  cors({
    origin: [env.CLIENT_URL, env.DASHBOARD_URL],
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(cookieParser());
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get("/health", asyncHandler(healthCheck));
app.get("/api/v1/health", asyncHandler(healthCheck));
app.get("/api-docs.json", (_request, response) => {
  response.json(openApiSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/contact-messages", contactMessageRoutes);
app.use("/api/v1/hero-content", heroContentRoutes);
app.use("/api/v1/properties", propertyRoutes);
app.use("/api/v1/properties", imageRoutes);
app.use("/api/v1/wishlist", wishlistRoutes);
app.use("/api/v1", inquiryRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
