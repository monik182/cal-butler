import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env } from "./lib/types";
import auth from "./routes/auth";
import chat from "./routes/chat";

const app = new Hono<{ Bindings: Env }>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      const allowed = c.env.ALLOWED_ORIGIN.split(",");
      return allowed.includes(origin) ? origin : allowed[0];
    },
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/api/health", (c) => c.json({ status: "ok" }));
app.route("/api/auth", auth);
app.route("/api/chat", chat);

export default app;
