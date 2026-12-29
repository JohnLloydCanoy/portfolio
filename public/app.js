const createElement = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};

function addLink(parent, href, label, className = "card-link") {
  if (!href) return;
  const link = createElement("a", className, label);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  parent.append(link);
}

function renderProjects(items) {
  const target = document.querySelector("#projects");
  target.replaceChildren();
  const projects = items.filter((item) => item.type === "project").sort((a, b) => Number(b.featured) - Number(a.featured));
  if (!projects.length) {
    target.append(createElement("p", "empty-state", "New projects are on the way."));
    return;
  }
  projects.forEach((item, index) => {
    const card = createElement("article", "project-card");
    const meta = createElement("div", "project-meta");
    meta.append(createElement("span", "", item.featured ? "FEATURED PROJECT" : "SELECTED WORK"));
    meta.append(createElement("span", "project-number", String(index + 1).padStart(2, "0")));
    card.append(meta, createElement("span", "project-symbol", ["✳", "↗", "◒", "✦"][index % 4]));
    const copy = createElement("div", "project-copy");
    copy.append(createElement("h3", "", item.title), createElement("p", "", item.body));
    addLink(copy, item.url, "Explore project ↗");
    card.append(copy);
    target.append(card);
  });
}

function renderVideos(items) {
  const target = document.querySelector("#videos-list");
  target.replaceChildren();
  const videos = items.filter((item) => item.type === "video");
  if (!videos.length) {
    target.append(createElement("p", "empty-state", "A new video is coming soon."));
    return;
  }
  videos.forEach((item, index) => {
    const card = createElement("article", "media-card");
    const header = createElement("div", "media-card-header");
    header.append(createElement("span", "", `VIDEO / ${String(index + 1).padStart(2, "0")}`), createElement("span", "play-mark", "▶"));
    const copy = createElement("div");
    copy.append(createElement("h3", "", item.title), createElement("p", "", item.body));
    addLink(copy, item.url, "Watch video ↗");
    card.append(header, copy);
    target.append(card);
  });
}

function renderArticles(items) {
  const target = document.querySelector("#articles");
  target.replaceChildren();
  const articles = items.filter((item) => item.type === "article");
  if (!articles.length) {
    target.append(createElement("p", "empty-state", "New writing is on the way."));
    return;
  }
  articles.forEach((item) => {
    const row = createElement("article", "article-row");
    row.append(createElement("span", "article-type", "NOTE"));
    const copy = createElement("div");
    copy.append(createElement("h3", "", item.title), createElement("p", "", item.body));
    row.append(copy);
    if (item.url) {
      const link = createElement("a", "article-arrow", "↗");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `Read ${item.title}`);
      row.append(link);
    } else {
      row.append(createElement("span", "article-arrow", "✳"));
    }
    target.append(row);
  });
}

async function loadPortfolio() {
  document.querySelector("#year").textContent = new Date().getFullYear();
  try {
    const response = await fetch("/api/content");
    if (!response.ok) throw new Error("Could not load portfolio content");
    const { content } = await response.json();
    const bio = content.find((item) => item.type === "bio");
    if (bio) {
      document.querySelector("#bio-title").textContent = bio.title;
      document.querySelector("#bio-copy").textContent = bio.body;
    }
    renderProjects(content);
    renderVideos(content);
    renderArticles(content);
  } catch {
    document.querySelector("#projects").append(createElement("p", "empty-state", "Portfolio content is temporarily unavailable."));
  }
  fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: window.location.pathname })
  }).catch(() => {});
}

loadPortfolio();
