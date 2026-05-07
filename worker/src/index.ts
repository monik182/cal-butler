import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./lib/types";
import auth from "./routes/auth";
import chat from "./routes/chat";

const app = new Hono<{ Bindings: Env }>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => c.env.ALLOWED_ORIGIN,
    credentials: true,
  })
);

app.get("/api/health", (c) => c.json({ status: "ok" }));
app.route("/api/auth", auth);
app.route("/api/chat", chat);

export default app;
