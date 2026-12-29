const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { createServer } = require("../server");

async function startServer(t) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-test-"));
  const server = await createServer({ dataDir, adminPassword: "test-password" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await fs.rm(dataDir, { recursive: true, force: true });
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function login(baseUrl) {
  const response = await fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "test-password" })
  });
  return { response, cookie: response.headers.get("set-cookie").split(";")[0] };
}

test("serves the portfolio and its initial public content", async (t) => {
  const baseUrl = await startServer(t);
  const [page, content] = await Promise.all([
    fetch(baseUrl),
    fetch(`${baseUrl}/api/content`).then((response) => response.json())
  ]);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Making things/);
  assert.ok(content.content.some((item) => item.type === "project"));
  assert.ok(content.content.some((item) => item.type === "article"));
});

test("protects dashboard data, authenticates, and publishes content", async (t) => {
  const baseUrl = await startServer(t);
  assert.deepEqual(await fetch(`${baseUrl}/api/session`).then((response) => response.json()), { authenticated: false });
  assert.equal((await fetch(`${baseUrl}/api/analytics`)).status, 401);
  const wrongPassword = await fetch(`${baseUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "wrong" })
  });
  assert.equal(wrongPassword.status, 401);

  const { response, cookie } = await login(baseUrl);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(response.headers.get("set-cookie"), /SameSite=Strict/);
  assert.deepEqual(await fetch(`${baseUrl}/api/session`, { headers: { Cookie: cookie } }).then((response) => response.json()), { authenticated: true });
  const analytics = await fetch(`${baseUrl}/api/analytics`, { headers: { Cookie: cookie } });
  assert.equal(analytics.status, 200);

  const published = await fetch(`${baseUrl}/api/content`, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "project", title: "Fresh work", body: "A newly published project.", featured: true })
  });
  assert.equal(published.status, 201);
  const { content: newContent } = await published.json();
  assert.equal(newContent.title, "Fresh work");

  const publicContent = await fetch(`${baseUrl}/api/content`).then((response) => response.json());
  assert.ok(publicContent.content.some((item) => item.title === "Fresh work"));
  const removed = await fetch(`${baseUrl}/api/content/${newContent.id}`, {
    method: "DELETE",
    headers: { Cookie: cookie }
  });
  assert.equal(removed.status, 200);
});

test("records anonymous page views without exposing analytics publicly", async (t) => {
  const baseUrl = await startServer(t);
  const view = await fetch(`${baseUrl}/api/analytics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "/videos" })
  });
  assert.equal(view.status, 202);
  assert.equal((await fetch(`${baseUrl}/api/analytics`)).status, 401);

  const { cookie } = await login(baseUrl);
  const analytics = await fetch(`${baseUrl}/api/analytics`, { headers: { Cookie: cookie } }).then((response) => response.json());
  assert.equal(analytics.totalViews, 1);
  assert.equal(analytics.byPath["/videos"], 1);
});

test("keeps published content and analytics across server restarts", async (t) => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-persist-"));
  let server = await createServer({ dataDir, adminPassword: "test-password" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let baseUrl = `http://127.0.0.1:${server.address().port}`;
  const { cookie } = await login(baseUrl);
  await fetch(`${baseUrl}/api/content`, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "article", title: "Saved note", body: "This should survive a restart." })
  });
  await fetch(`${baseUrl}/api/analytics`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: "/" })
  });
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));

  server = await createServer({ dataDir, adminPassword: "test-password" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await fs.rm(dataDir, { recursive: true, force: true });
  });
  const content = await fetch(`${baseUrl}/api/content`).then((response) => response.json());
  assert.ok(content.content.some((item) => item.title === "Saved note"));
  const { cookie: newCookie } = await login(baseUrl);
  const analytics = await fetch(`${baseUrl}/api/analytics`, { headers: { Cookie: newCookie } }).then((response) => response.json());
  assert.equal(analytics.totalViews, 1);
});

test("rejects invalid content and links without authentication", async (t) => {
  const baseUrl = await startServer(t);
  const unauthorized = await fetch(`${baseUrl}/api/content`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "project", title: "Nope", body: "No auth" })
  });
  assert.equal(unauthorized.status, 401);

  const { cookie } = await login(baseUrl);
  const invalid = await fetch(`${baseUrl}/api/content`, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "project", title: "Bad link", body: "Description", url: "javascript:alert(1)" })
  });
  assert.equal(invalid.status, 400);
});
