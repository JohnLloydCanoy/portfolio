const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");

const SESSION_DURATION = 8 * 60 * 60 * 1000;
const CONTENT_TYPES = new Set(["bio", "project", "video", "article"]);
const PUBLIC_PATHS = new Set(["/", "/projects", "/videos", "/articles"]);
const STATIC_FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/admin": ["admin.html", "text/html; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/admin.js": ["admin.js", "text/javascript; charset=utf-8"]
};

const initialContent = [
  {
    id: "bio",
    type: "bio",
    title: "A little about me",
    body: "I’m John Lloyd Canoy, a curious builder who turns thoughtful ideas into useful digital experiences. This is where I share what I’m making, watching, and learning.",
    url: "",
    featured: false,
    createdAt: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "project-field-notes",
    type: "project",
    title: "Field Notes",
    body: "A calm, searchable home for the small observations that often lead to bigger ideas.",
    url: "",
    featured: true,
    createdAt: "2026-01-02T00:00:00.000Z"
  },
  {
    id: "video-making-space",
    type: "video",
    title: "Making space for good ideas",
    body: "A short reflection on creative routines, focus, and making room for the work that matters.",
    url: "",
    featured: false,
    createdAt: "2026-01-03T00:00:00.000Z"
  },
  {
    id: "article-small-details",
    type: "article",
    title: "The small details are the experience",
    body: "A few notes on why the little moments in a product can make the biggest difference.",
    url: "",
    featured: false,
    createdAt: "2026-01-04T00:00:00.000Z"
  }
];

function jsonResponse(response, status, value, extraHeaders = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  response.end(JSON.stringify(value));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let data = "";
    let tooLarge = false;
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      if (tooLarge) return;
      data += chunk;
      if (Buffer.byteLength(data) > 16_384) {
        tooLarge = true;
        data = "";
      }
    });
    request.on("end", () => {
      if (tooLarge) {
        reject(Object.assign(new Error("Request body is too large"), { status: 413 }));
        return;
      }
      try {
        const value = JSON.parse(data || "{}");
        if (!value || typeof value !== "object" || Array.isArray(value)) {
          throw new Error("Expected a JSON object");
        }
        resolve(value);
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { status: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function sessionFrom(request, sessions) {
  const cookie = request.headers.cookie || "";
  const match = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("admin_session="));
  const token = match?.slice("admin_session=".length);
  const expiresAt = token && sessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return token;
}

function normalizeContent(input) {
  const type = typeof input.type === "string" ? input.type : "";
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const body = typeof input.body === "string" ? input.body.trim() : "";
  const url = typeof input.url === "string" ? input.url.trim() : "";
  if (!CONTENT_TYPES.has(type) || !title || title.length > 120 || !body || body.length > 2_000) {
    return null;
  }
  if (url) {
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) return null;
    } catch {
      return null;
    }
  }
  return {
    id: crypto.randomUUID(),
    type,
    title,
    body,
    url,
    featured: type === "project" && input.featured === true,
    createdAt: new Date().toISOString()
  };
}

function createServer({ dataDir = process.env.DATA_DIR || path.join(__dirname, "data"), adminPassword = process.env.ADMIN_PASSWORD } = {}) {
  return fs.mkdir(dataDir, { recursive: true }).then(async () => {
    const storePath = path.join(dataDir, "store.json");
    let state;
    try {
      state = JSON.parse(await fs.readFile(storePath, "utf8"));
      if (!Array.isArray(state.content) || !state.analytics) throw new Error("Invalid data store");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      state = { content: initialContent, analytics: { totalViews: 0, byDay: {}, byPath: {} } };
      await fs.writeFile(storePath, JSON.stringify(state, null, 2), { mode: 0o600 });
    }

    const sessions = new Map();
    const passwordSalt = crypto.randomBytes(16);
    const expectedPasswordHash = adminPassword ? crypto.scryptSync(adminPassword, passwordSalt, 64) : null;
    let writeQueue = Promise.resolve();
    const persist = () => {
      writeQueue = writeQueue.catch(() => {}).then(async () => {
        const tempPath = `${storePath}.${crypto.randomUUID()}.tmp`;
        await fs.writeFile(tempPath, JSON.stringify(state, null, 2), { mode: 0o600 });
        await fs.rename(tempPath, storePath);
      });
      return writeQueue;
    };

    const server = http.createServer(async (request, response) => {
      response.setHeader("X-Content-Type-Options", "nosniff");
      response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
      response.setHeader("X-Frame-Options", "DENY");
      response.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");

      try {
        const requestUrl = new URL(request.url, "http://localhost");
        const pathname = requestUrl.pathname;

        if (request.method === "GET" && pathname === "/api/content") {
          return jsonResponse(response, 200, { content: state.content });
        }

        if (request.method === "POST" && pathname === "/api/analytics") {
          const input = await readJson(request);
          const route = PUBLIC_PATHS.has(input.path) ? input.path : "/";
          const day = new Date().toISOString().slice(0, 10);
          state.analytics.totalViews += 1;
          state.analytics.byDay[day] = (state.analytics.byDay[day] || 0) + 1;
          state.analytics.byPath[route] = (state.analytics.byPath[route] || 0) + 1;
          await persist();
          return jsonResponse(response, 202, { recorded: true });
        }

        if (request.method === "POST" && pathname === "/api/login") {
          const input = await readJson(request);
          if (!expectedPasswordHash) return jsonResponse(response, 503, { error: "Admin access is not configured" });
          const submittedPassword = typeof input.password === "string" ? input.password : "";
          const submittedHash = crypto.scryptSync(submittedPassword, passwordSalt, 64);
          if (!crypto.timingSafeEqual(submittedHash, expectedPasswordHash)) {
            return jsonResponse(response, 401, { error: "Incorrect password" });
          }
          const token = crypto.randomBytes(32).toString("base64url");
          sessions.set(token, Date.now() + SESSION_DURATION);
          const secure = request.socket.encrypted || process.env.SECURE_COOKIE === "true" ? "; Secure" : "";
          return jsonResponse(response, 200, { authenticated: true }, {
            "Set-Cookie": `admin_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_DURATION / 1000}${secure}`
          });
        }

        if (request.method === "POST" && pathname === "/api/logout") {
          const token = sessionFrom(request, sessions);
          if (token) sessions.delete(token);
          return jsonResponse(response, 200, { authenticated: false }, {
            "Set-Cookie": "admin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
          });
        }

        const token = sessionFrom(request, sessions);
        if (request.method === "GET" && pathname === "/api/session") {
          return jsonResponse(response, 200, { authenticated: Boolean(token) });
        }
        if (pathname === "/api/analytics" && request.method === "GET") {
          if (!token) return jsonResponse(response, 401, { error: "Authentication required" });
          return jsonResponse(response, 200, state.analytics);
        }

        if (pathname === "/api/content" && request.method === "POST") {
          if (!token) return jsonResponse(response, 401, { error: "Authentication required" });
          const content = normalizeContent(await readJson(request));
          if (!content) return jsonResponse(response, 400, { error: "Add a title, description, valid type, and an optional http(s) link" });
          state.content.unshift(content);
          await persist();
          return jsonResponse(response, 201, { content });
        }

        const contentId = pathname.match(/^\/api\/content\/([a-f0-9-]+)$/i)?.[1];
        if (contentId && request.method === "DELETE") {
          if (!token) return jsonResponse(response, 401, { error: "Authentication required" });
          const originalLength = state.content.length;
          state.content = state.content.filter((item) => item.id !== contentId);
          if (state.content.length === originalLength) return jsonResponse(response, 404, { error: "Content not found" });
          await persist();
          return jsonResponse(response, 200, { deleted: true });
        }

        const staticFile = request.method === "GET" && STATIC_FILES[pathname];
        if (staticFile) {
          const [filename, contentType] = staticFile;
          response.writeHead(200, {
            "Content-Type": contentType,
            "Cache-Control": "no-cache"
          });
          return response.end(await fs.readFile(path.join(__dirname, "public", filename)));
        }

        return jsonResponse(response, 404, { error: "Not found" });
      } catch (error) {
        if (response.headersSent || response.destroyed) return;
        return jsonResponse(response, error.status || 500, { error: error.status ? error.message : "Internal server error" });
      }
    });

    return server;
  });
}

if (require.main === module) {
  createServer().then((server) => {
    const port = Number(process.env.PORT) || 3000;
    server.listen(port, () => console.log(`Portfolio running at http://localhost:${port}`));
  }).catch((error) => {
    console.error("Could not start portfolio:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { createServer };
