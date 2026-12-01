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
    ...document.querySelectorAll(".topics h1, .topic-grid li, .section-head, .post-list li, .sidebar .section, .article > *, footer")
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

/* ---------- Hero 数字滚动 ---------- */
const stats = document.querySelector("[data-stats]");
if (stats) {
  const animateCount = el => {
    const target = Number(el.dataset.count) || 0;
    if (reducedMotion.matches) { el.textContent = target; return; }
    const start = performance.now(), duration = 1400;
    const step = now => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const statObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll("[data-count]").forEach(animateCount);
        statObserver.disconnect();
      }
    }
  }, { threshold: 0.4 });
  statObserver.observe(stats);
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

/* ---------- 文章列表：搜索 / 筛选 / 归档 ---------- */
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

  // Hero 统计数据根据真实文章数更新
  if (stats) {
    const counters = stats.querySelectorAll("[data-count]");
    if (counters[0]) counters[0].dataset.count = posts.length;
    if (counters[1]) counters[1].dataset.count = topics.length || new Set(posts.map(p => p.category)).size;
    if (counters[2]) counters[2].dataset.count = new Set(posts.map(p => p.time.dateTime)).size;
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
