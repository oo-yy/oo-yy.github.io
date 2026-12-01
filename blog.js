"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- 主题切换 ---------- */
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

/* ---------- 滚动进度条 + 头部阴影 ---------- */
const progressBar = document.querySelector("[data-progress]");
const siteHeader = document.querySelector("[data-header]");
if (progressBar || siteHeader) {
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
      if (siteHeader) siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- 滚动淡入 ---------- */
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const targets = [
    ...document.querySelectorAll(".article > *")
  ];
  targets.forEach((el, index) => {
    el.classList.add("reveal");
    // 同组元素做级联延迟，超过一定数量后不再递增，避免下方内容等待太久
    el.style.setProperty("--reveal-delay", `${Math.min(index % 6, 5) * 70}ms`);
  });
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  targets.forEach(el => observer.observe(el));
}

/* ---------- 打字机效果 ---------- */
const typingEl = document.querySelector("[data-typing]");
if (typingEl && !reducedMotion.matches) {
  const phrases = [
    "记录报错、排查过程和解决办法。",
    "整理做完一件事后的流程和经验。",
    "从一次提交、一张网页、一个小问题写起。",
    "把容易忘掉的命令，写成以后找得回来的笔记。"
  ];
  let phraseIndex = 0, charIndex = 0, deleting = false;
  const tick = () => {
    const phrase = phrases[phraseIndex];
    charIndex += deleting ? -1 : 1;
    typingEl.textContent = phrase.slice(0, charIndex);
    let delay = deleting ? 35 : 90;
    if (!deleting && charIndex === phrase.length) { delay = 2200; deleting = true; }
    else if (deleting && charIndex === 0) { deleting = false; phraseIndex = (phraseIndex + 1) % phrases.length; delay = 500; }
    setTimeout(tick, delay);
  };
  tick();
} else if (typingEl) {
  typingEl.textContent = "这里收集 Oo 的技术学习笔记和实践记录。";
}

/* ---------- 封面标题：字母逐个浮现 ---------- */
const heroTitle = document.querySelector(".hero-title");
if (heroTitle && !reducedMotion.matches) {
  let delay = 0.15;
  const wrapText = text => {
    const frag = document.createDocumentFragment();
    for (const char of text) {
      const span = document.createElement("span");
      span.className = "letter";
      span.textContent = char;
      span.style.setProperty("--letter-delay", `${delay}s`);
      delay += 0.09;
      frag.append(span);
    }
    return frag;
  };
  for (const node of [...heroTitle.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE) {
      heroTitle.replaceChild(wrapText(node.textContent), node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const text = node.textContent;
      node.textContent = "";
      node.append(wrapText(text));
    }
  }
}

/* ---------- 封面：鼠标视差 ---------- */
const parallaxEl = document.querySelector("[data-parallax]");
if (parallaxEl && !reducedMotion.matches && window.matchMedia("(pointer: fine)").matches) {
  let px = 0, py = 0, cx = 0, cy = 0, parallaxRaf = null;
  const render = () => {
    cx += (px - cx) * 0.08;
    cy += (py - cy) * 0.08;
    parallaxEl.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px)`;
    if (Math.abs(px - cx) > 0.05 || Math.abs(py - cy) > 0.05) {
      parallaxRaf = requestAnimationFrame(render);
    } else {
      parallaxRaf = null;
    }
  };
  window.addEventListener("pointermove", event => {
    px = (event.clientX / window.innerWidth - 0.5) * 16;
    py = (event.clientY / window.innerHeight - 0.5) * 12;
    if (!parallaxRaf) parallaxRaf = requestAnimationFrame(render);
  }, { passive: true });
}

/* ---------- Hero 粒子 ---------- */
const canvas = document.getElementById("hero-particles");
if (canvas && !reducedMotion.matches) {
  const ctx = canvas.getContext("2d");
  let width, height, particles = [], raf;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width; height = rect.height;
    canvas.width = width * DPR; canvas.height = height * DPR;
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const count = Math.min(48, Math.floor(width / 26));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      o: Math.random() * 0.5 + 0.2
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const dark = document.documentElement.dataset.theme === "dark";
    const dot = dark ? "221, 196, 225" : "99, 81, 106";
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < -10) p.x = width + 10; if (p.x > width + 10) p.x = -10;
      if (p.y < -10) p.y = height + 10; if (p.y > height + 10) p.y = -10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${dot}, ${p.o})`;
      ctx.fill();
    }
    // 距离近的粒子之间连线
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(${dot}, ${(1 - dist / 110) * 0.16})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(draw);
  }

  resize();
  draw();
  window.addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); draw(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else draw();
  });
}

/* ---------- 分类卡片鼠标光斑 ---------- */
document.querySelectorAll(".topic").forEach(card => {
  card.addEventListener("pointermove", event => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    card.style.setProperty("--my", `${event.clientY - rect.top}px`);
  });
});

/* ---------- 文章目录 ---------- */
const postList = document.querySelector("[data-post-list]");
const overview = document.querySelector("[data-post-overview]");

function readPosts(list) {
  return [...list.children].map(item => ({
    item,
    category: item.dataset.category,
    title: item.querySelector("h3").textContent,
    link: item.querySelector("a").getAttribute("href"),
    time: item.querySelector("time"),
    searchText: [item.textContent, item.dataset.category, item.dataset.keywords].join(" ").toLowerCase()
  }));
}

function categoryTotals(posts) {
  const totals = new Map();
  for (const post of posts) totals.set(post.category, (totals.get(post.category) || 0) + 1);
  return totals;
}

if (postList) {
  const posts = readPosts(postList);
  const totals = categoryTotals(posts);
  const search = document.querySelector("[data-search]");
  const category = document.querySelector("select[data-category]");
  const empty = document.querySelector("[data-empty]");
  const status = document.querySelector("[data-results]");
  const knownCategories = new Set([...category.options].map(option => option.value));
  for (const label of totals.keys()) {
    if (!knownCategories.has(label)) category.add(new Option(label, label));
  }
  const url = new URL(location.href);
  const initialCategory = url.searchParams.get("category");
  if ([...category.options].some(option => option.value === initialCategory)) category.value = initialCategory;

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
    status.textContent = `${count} 篇文章符合条件`;
  }

  search.addEventListener("input", filterPosts);
  category.addEventListener("change", () => {
    if (category.value) url.searchParams.set("category", category.value);
    else url.searchParams.delete("category");
    if (location.protocol !== "file:") history.replaceState(null, "", url);
    filterPosts();
  });
  document.querySelector("[data-filters]").hidden = false;
  filterPosts();
}

function renderArchive(archive, posts) {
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

async function loadPostOverview() {
  const response = await fetch("posts.html", { cache: "no-cache" });
  if (!response.ok) throw new Error("文章目录加载失败");
  const page = new DOMParser().parseFromString(await response.text(), "text/html");
  const posts = readPosts(page.querySelector("[data-post-list]"));
  const totals = categoryTotals(posts);
  const recent = overview.querySelector("[data-recent-posts]");
  if (recent && posts.length) {
    const latest = [...posts].sort((a, b) => b.time.dateTime.localeCompare(a.time.dateTime)).slice(0, 3);
    for (const post of latest) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      const label = document.createElement("span");
      const title = document.createElement("h3");
      label.textContent = post.category;
      title.textContent = post.title;
      link.href = post.link;
      link.append(label, post.time.cloneNode(true), title);
      item.append(link);
      recent.append(item);
    }
    recent.hidden = false;
    overview.querySelector(".overview-fallback").hidden = true;
  }

  for (const topic of overview.querySelectorAll("[data-topic]")) {
    const badge = topic.querySelector("[data-topic-count]");
    badge.textContent = `${totals.get(topic.dataset.topic) || 0} 篇`;
    badge.hidden = false;
  }

  const stats = overview.querySelector("[data-stats]");
  if (stats) {
    const categories = new Set([...page.querySelectorAll("select[data-category] option")]
      .map(option => option.value).filter(Boolean));
    for (const category of totals.keys()) categories.add(category);
    const values = [posts.length, categories.size, new Set(posts.map(post => post.time.dateTime)).size];
    stats.querySelectorAll("[data-count]").forEach((counter, index) => counter.textContent = values[index]);
    stats.hidden = false;
  }

  if (overview.matches("[data-archive]") && posts.length) {
    renderArchive(overview, posts);
    document.querySelector(".archive-fallback").hidden = true;
  }
}

if (overview && location.protocol !== "file:") loadPostOverview().catch(error => console.warn(error));

const legacyPages = new Set(["#topics", "#posts", "#archive", "#about"]);
if (
  (document.querySelector(".cover-page") || document.querySelector(".overview"))
  && legacyPages.has(location.hash)
) {
  location.replace(location.hash.slice(1) + ".html");
}
