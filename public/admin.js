const loginPanel = document.querySelector("#login-panel");
const dashboard = document.querySelector("#dashboard");
const loginMessage = document.querySelector("#login-message");
const publishMessage = document.querySelector("#publish-message");
let contentItems = [];

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Something went wrong");
  return result;
}

function renderContent() {
  const target = document.querySelector("#manage-list");
  target.replaceChildren();
  if (!contentItems.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Your published content will appear here.";
    target.append(empty);
    return;
  }
  contentItems.forEach((item) => {
    const row = document.createElement("div");
    row.className = "manage-row";
    const type = document.createElement("span");
    type.className = "manage-type";
    type.textContent = item.type;
    const title = document.createElement("span");
    title.className = "manage-title";
    title.textContent = item.title;
    const button = document.createElement("button");
    button.className = "delete-button";
    button.type = "button";
    button.textContent = "Remove";
    button.addEventListener("click", () => removeContent(item.id));
    row.append(type, title, button);
    target.append(row);
  });
}

async function loadContent() {
  const result = await request("/api/content");
  contentItems = result.content;
  renderContent();
}

function renderAnalytics(data) {
  document.querySelector("#total-views").textContent = data.totalViews.toLocaleString();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return { key, label: date.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }), count: data.byDay[key] || 0 };
  });
  document.querySelector("#week-views").textContent = days.reduce((sum, day) => sum + day.count, 0).toLocaleString();
  const topPath = Object.entries(data.byPath).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  document.querySelector("#top-page").textContent = topPath === "/" ? "Home" : topPath.replace("/", "");
  const maxViews = Math.max(1, ...days.map((day) => day.count));
  const chart = document.querySelector("#daily-views");
  chart.replaceChildren();
  days.forEach((day) => {
    const wrap = document.createElement("div");
    wrap.className = "daily-bar-wrap";
    const bar = document.createElement("span");
    bar.className = "daily-bar";
    bar.style.height = `${Math.max(3, Math.round((day.count / maxViews) * 88))}px`;
    bar.title = `${day.count} page views`;
    const label = document.createElement("span");
    label.className = "daily-label";
    label.textContent = day.label;
    wrap.append(bar, label);
    chart.append(wrap);
  });
}

async function showDashboard() {
  const analytics = await request("/api/analytics");
  await loadContent();
  renderAnalytics(analytics);
  loginPanel.hidden = true;
  dashboard.hidden = false;
}

async function removeContent(id) {
  try {
    await request(`/api/content/${encodeURIComponent(id)}`, { method: "DELETE" });
    contentItems = contentItems.filter((item) => item.id !== id);
    renderContent();
  } catch (error) {
    publishMessage.textContent = error.message;
  }
}

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  loginMessage.textContent = "";
  const password = new FormData(form).get("password");
  try {
    await request("/api/login", { method: "POST", body: JSON.stringify({ password }) });
    form.reset();
    await showDashboard();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  await request("/api/logout", { method: "POST", body: "{}" });
  dashboard.hidden = true;
  loginPanel.hidden = false;
});

document.querySelector("#content-type").addEventListener("change", (event) => {
  document.querySelector("#featured-label").hidden = event.target.value !== "project";
});

document.querySelector("#content-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const formElement = event.currentTarget;
  publishMessage.textContent = "";
  const form = new FormData(formElement);
  const payload = {
    type: form.get("type"),
    title: form.get("title"),
    body: form.get("body"),
    url: form.get("url"),
    featured: form.get("featured") === "on"
  };
  try {
    const result = await request("/api/content", { method: "POST", body: JSON.stringify(payload) });
    contentItems.unshift(result.content);
    renderContent();
    formElement.reset();
    publishMessage.textContent = "Published — it’s now live on your portfolio.";
  } catch (error) {
    publishMessage.textContent = error.message;
  }
});

request("/api/session").then(({ authenticated }) => authenticated ? showDashboard() : undefined).catch(() => {});
