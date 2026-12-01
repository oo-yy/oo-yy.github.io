"use strict";

const themeButton = document.querySelector("[data-theme-toggle]");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let preferredTheme;
try {
  preferredTheme = localStorage.getItem("oo-blog-theme");
} catch {
  // The page can still use a theme when local storage is unavailable.
}

function applyTheme() {
  const dark = preferredTheme ? preferredTheme === "dark" : systemTheme.matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeButton.textContent = dark ? "日" : "月";
  themeButton.setAttribute("aria-label", dark ? "切换至浅色模式" : "切换至深色模式");
}

if (themeButton) {
  applyTheme();
  themeButton.hidden = false;
  systemTheme.addEventListener("change", applyTheme);
  themeButton.addEventListener("click", () => {
    preferredTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("oo-blog-theme", preferredTheme);
    } catch {
      // Keep the current page's choice.
    }
    applyTheme();
  });
}

const postList = document.querySelector("[data-post-list]");
if (postList) {
  const search = document.querySelector("[data-search]");
  const category = document.querySelector("[data-category]");
  const empty = document.querySelector("[data-empty]");
  const status = document.querySelector("[data-results]");
  const archive = document.querySelector("[data-archive]");
  const posts = [...postList.children].map(item => ({
    item,
    category: item.dataset.category,
    title: item.querySelector("h3").textContent,
    link: item.querySelector("a").getAttribute("href"),
    time: item.querySelector("time"),
    searchText: [item.textContent, item.dataset.category, item.dataset.keywords].join(" ").toLowerCase()
  }));
  const topics = [...document.querySelectorAll("[data-topic]")];
  const totals = new Map();
  for (const post of posts) {
    totals.set(post.category, (totals.get(post.category) || 0) + 1);
  }
  for (const label of new Set([...topics.map(topic => topic.dataset.topic), ...totals.keys()])) {
    category.add(new Option(label, label));
  }
  for (const topic of topics) {
    const label = topic.dataset.topic;
    const badge = topic.querySelector("[data-topic-count]");
    badge.textContent = `${totals.get(label) || 0} 篇`;
    badge.hidden = false;
    topic.addEventListener("click", () => {
      search.value = "";
      category.value = label;
      filterPosts();
    });
  }

  function filterPosts() {
    const query = search.value.toLowerCase().trim();
    const words = query ? query.split(/\s+/) : [];
    let count = 0;
    for (const post of posts) {
      const matchesCategory = !category.value || category.value === post.category;
      const visible = matchesCategory && words.every(word => post.searchText.includes(word));
      post.item.hidden = !visible;
      if (visible) count += 1;
    }
    empty.hidden = count > 0;
    if (!count) {
      empty.textContent = category.value && !totals.has(category.value)
        ? "这个分类暂时还没有文章。"
        : "没有找到符合条件的文章。试试其他关键词或分类。";
    }
    for (const topic of topics) {
      if (topic.dataset.topic === category.value) topic.setAttribute("aria-current", "true");
      else topic.removeAttribute("aria-current");
    }
    status.textContent = `${count} 篇文章符合条件`;
  }

  search.addEventListener("input", filterPosts);
  category.addEventListener("change", filterPosts);
  document.querySelector("[data-filters]").hidden = false;
  filterPosts();

  const years = new Map();
  const sorted = [...posts].sort((a, b) => b.time.dateTime.localeCompare(a.time.dateTime));
  for (const post of sorted) {
    const year = post.time.dateTime.slice(0, 4);
    if (!years.has(year)) {
      const group = document.createElement("details");
      const summary = document.createElement("summary");
      const list = document.createElement("ul");
      summary.textContent = `${year} 年`;
      group.open = years.size === 0;
      group.append(summary, list);
      archive.append(group);
      years.set(year, list);
    }
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = post.title;
    link.href = post.link;
    row.append(post.time.cloneNode(true), link);
    years.get(year).append(row);
  }
}
