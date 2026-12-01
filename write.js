"use strict";

const form = document.querySelector("#post-form");
const preview = document.querySelector("#post-preview");
const message = document.querySelector("#writing-status");
const save = document.querySelector("#save-post");
const sourceList = document.querySelector("#source-list");
const connect = document.querySelector("#connect-blog");
const newPostButton = document.querySelector("#new-post");
const workspaceStatus = document.querySelector("#workspace-status");
const postSelect = document.querySelector("#post-select");
const mediaList = document.querySelector("#attached-media");
const draftKey = "oo-blog-writing-draft";
const fields = ["title", "category", "date", "summary", "keywords", "body", "slug"];
const listMarker = '<ul class="post-list" data-post-list>';
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const mediaPattern = /^([a-f\d]{24})\.(png|jpe?g|gif|webp|avif|pdf|docx|txt|zip)$/i;
const imagePattern = /\.(png|jpe?g|gif|webp|avif)$/i;
let folder;
let editing;
let attachments = [];
let draft;
let savedState;

const today = new Date();
const localDate = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
  .map(value => String(value).padStart(2, "0")).join("-");
try {
  draft = JSON.parse(localStorage.getItem(draftKey));
  if (draft?.editing) {
    message.textContent = "发现一份编辑草稿。连接博客文件夹后，选择原文章继续编辑。";
  }
} catch {
  // Writing and file export still work without access to browser storage.
}

function setFields(post) {
  form.reset();
  form.elements.slug.readOnly = Boolean(editing);
  form.elements.date.value = localDate;
  form.elements.slug.value = "post-" + localDate + "-" + Date.now().toString(36);
  for (const field of fields) {
    if (typeof post[field] === "string") form.elements[field].value = post[field];
  }
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function getPost() {
  const post = Object.fromEntries(fields.map(field => [field, form.elements[field].value.trim()]));
  post.summary ||= [...post.body.replace(/^##\s+/gm, "").replace(/\s+/g, " ")].slice(0, 90).join("");
  post.attachments = attachments.map(({ name, fileName }) => ({ name, fileName }));
  return post;
}

function getValidPost() {
  if (!form.reportValidity()) return null;
  const post = getPost();
  if (!post.title || (!post.body && !attachments.length)) {
    message.textContent = "请填写标题，并填写正文或添加附件。";
    return null;
  }
  if (!slugPattern.test(post.slug) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(post.slug)) {
    message.textContent = "请换一个文件名，例如 git-notes。";
    return null;
  }
  return post;
}

function renderInline(text) {
  const token = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
  let result = "";
  let offset = 0;
  for (const match of text.matchAll(token)) {
    const [original, code, bold, label, url] = match;
    result += escapeHtml(text.slice(offset, match.index));
    if (code) result += `<code>${escapeHtml(code)}</code>`;
    else if (bold) result += `<strong>${escapeHtml(bold)}</strong>`;
    else if (/^(https?:\/\/|\.\.?\/|#)/i.test(url) && !/[\\"<>]/.test(url)) {
      result += `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
    } else result += escapeHtml(original);
    offset = match.index + original.length;
  }
  return result + escapeHtml(text.slice(offset));
}

function renderBody(text) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const pieces = [];
  const fence = /^\s*```[\w-]*\s*$/;
  const heading = /^(#{1,4})\s+(\S.*)$/;
  const unordered = /^[-*+]\s+(\S.*)$/;
  const ordered = /^\d+\.\s+(\S.*)$/;
  const startsBlock = line => !line.trim() || [fence, heading, unordered, ordered].some(pattern => pattern.test(line));
  let index = 0;
  while (index < lines.length) {
    const line = lines[index++];
    if (!line.trim()) continue;
    if (fence.test(line)) {
      const code = [];
      while (index < lines.length && !fence.test(lines[index])) code.push(lines[index++]);
      if (index < lines.length) index++;
      pieces.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }
    const title = line.match(heading);
    if (title) {
      const level = Math.max(2, title[1].length);
      pieces.push(`<h${level}>${renderInline(title[2])}</h${level}>`);
      continue;
    }
    const listPattern = unordered.test(line) ? unordered : ordered.test(line) ? ordered : null;
    if (listPattern) {
      const tag = listPattern === ordered ? "ol" : "ul";
      const items = [line.match(listPattern)[1]];
      while (index < lines.length && listPattern.test(lines[index])) items.push(lines[index++].match(listPattern)[1]);
      pieces.push(`<${tag}>${items.map(item => `<li>${renderInline(item)}</li>`).join("")}</${tag}>`);
      continue;
    }
    const paragraph = [line];
    while (index < lines.length && !startsBlock(lines[index])) paragraph.push(lines[index++]);
    pieces.push(`<p>${renderInline(paragraph.join("\n"))}</p>`);
  }
  return pieces.join("\n");
}

function postMeta(post) {
  const date = escapeHtml(post.date);
  return `<div class="post-meta"><span>${escapeHtml(post.category)}</span><time datetime="${date}">${date.replaceAll("-", ".")}</time></div>`;
}

function articleContent(post, isPreview = false) {
  const media = post.attachments.map(({ name, fileName }) => {
    const source = isPreview ? attachments.find(item => item.fileName === fileName)?.previewUrl : undefined;
    const href = escapeHtml(source || (isPreview ? "media/" : "../media/") + fileName);
    const label = escapeHtml(name);
    return imagePattern.test(fileName)
      ? `<figure><img src="${href}" alt="${label}"><figcaption>${label}</figcaption></figure>`
      : `<p><a href="${href}"${isPreview ? "" : " download"}>${label}</a></p>`;
  });
  const section = media.length ? `\n<section class="post-attachments"><h2>图片和附件</h2>${media.join("\n")}</section>` : "";
  return `${postMeta(post)}
<h1>${escapeHtml(post.title || "文章标题")}</h1>
<div class="post-body">${renderBody(post.body)}</div>${section}`;
}

function renderPreview() {
  preview.innerHTML = articleContent(getPost(), true);
}

function articleFile(post) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(post.summary)}">
  <title>${escapeHtml(post.title)} · Oo 的博客</title>
  <link rel="stylesheet" href="../style.css">
  <script src="../blog.js" defer></script>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="brand" href="../index.html"><span class="mark" aria-hidden="true">Oo</span> Oo 的博客</a>
      <nav aria-label="主导航"><a href="../topics.html">分类</a><a href="../posts.html">文章</a><a href="../write.html">写作</a></nav>
      <button class="theme" type="button" data-theme-toggle hidden aria-label="切换至深色模式">月</button>
    </div>
  </header>
  <main class="wrap article">
    <a class="back" href="../posts.html">返回文章列表</a>
    <article>
${articleContent(post)}
      <template data-editor-source>${escapeHtml(JSON.stringify(post))}</template>
    </article>
  </main>
  <footer><div class="wrap">Oo 的博客</div></footer>
</body>
</html>
`;
}

function readPostList(source) {
  if (source.split(listMarker).length !== 2) throw new Error("请使用 Oo 博客当前的 posts.html。");
  const page = new DOMParser().parseFromString(source, "text/html");
  const list = page.querySelector("[data-post-list]");
  if (!list) throw new Error("找不到可更新的文章条目列表。");
  return { page, list };
}

function updatePostList(source, post, replaceExisting = false) {
  const { list } = readPostList(source);
  const href = `posts/${post.slug}.html`;
  const exists = [...list.querySelectorAll("a")].some(link => link.getAttribute("href") === href);
  const card = `<li data-category="${escapeHtml(post.category)}" data-keywords="${escapeHtml(post.keywords || "")}"><a href="${href}">
            ${postMeta(post)}
            <h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.summary)}</p>
          </a></li>`;
  if (exists && replaceExisting) {
    const start = source.indexOf(listMarker) + listMarker.length;
    const end = source.indexOf("</ul>", start);
    const entries = source.slice(start, end);
    const original = [...entries.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/gi)].find(([item]) => item.includes(`href="${href}"`));
    if (!original) throw new Error("定位不到文章列表的原文章条目。");
    return source.slice(0, start + original.index) + card + source.slice(start + original.index + original[0].length);
  }
  if (exists) return source;
  if (replaceExisting) throw new Error("文章列表已移除这篇文章，请重新连接博客文件夹。");
  return source.replace(listMarker, () => `${listMarker}\n          ${card}`);
}

async function postListFile(directory) {
  try {
    return await directory.getFileHandle("posts.html");
  } catch (error) {
    if (error.name !== "NotFoundError") throw error;
    return directory.getFileHandle("index.html");
  }
}

async function readFile(handle) {
  return (await handle.getFile()).text();
}

async function writeFile(handle, content) {
  const stream = await handle.createWritable();
  try {
    await stream.write(content);
    await stream.close();
  } catch (error) {
    await stream.abort().catch(() => {});
    throw error;
  }
}

async function findFile(directory, name) {
  try { return await directory.getFileHandle(name); }
  catch (error) {
    if (error.name !== "NotFoundError") throw error;
    return null;
  }
}

async function saveMedia(directory, pending) {
  if (!pending.length) return;
  const media = await directory.getDirectoryHandle("media", { create: true });
  for (const { fileName, file } of pending) {
    const target = await findFile(media, fileName);
    if (target) {
      const existing = new Uint8Array(await (await target.getFile()).arrayBuffer());
      const incoming = new Uint8Array(await file.arrayBuffer());
      if (existing.length !== incoming.length || !existing.every((byte, index) => byte === incoming[index])) {
        throw new Error("附件文件名发生冲突，请移除这份附件后重新添加。");
      }
    } else {
      await writeFile(await media.getFileHandle(fileName, { create: true }), file);
    }
  }
}

async function saveToFolder(folder, post, original, pending = []) {
  const listFile = await postListFile(folder);
  const posts = await folder.getDirectoryHandle("posts");
  const source = await readFile(listFile);
  const updated = updatePostList(source, post, Boolean(original));
  const content = articleFile(post);
  const filename = post.slug + ".html";
  const target = await findFile(posts, filename);
  const current = target ? await readFile(target) : null;
  if (original && !target) throw new Error("找不到正在编辑的原文章，请重新连接博客文件夹。");
  if (target) {
    if (current !== content && current !== original?.source) {
      throw new Error(original ? "磁盘上的文章已被修改，请重新打开后再编辑。" : "已有同名文章，请换一个文件名。");
    }
  } else if (updated === source) {
    throw new Error("文章列表已使用这个文件名，请改名后重试。");
  }

  await saveMedia(folder, pending);
  if (target && await readFile(target) !== current) throw new Error("磁盘上的文章刚被修改，请重新打开后再编辑。");
  if (!target && await findFile(posts, filename)) throw new Error("已有同名文章，请换一个文件名。");
  if (current !== content) await writeFile(target || await posts.getFileHandle(filename, { create: true }), content);
  if (original) original.source = content;
  if (updated !== source) {
    if (await readFile(listFile) !== source) throw new Error("文章列表刚被修改。文章文件已保存，使用同一文件名重试即可补上文章列表。");
    await writeFile(listFile, updated);
  }
  return filename;
}

function download(name, content, type = "text/html;charset=utf-8") {
  const url = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


function validAttachments(items) {
  return Array.isArray(items) ? items.filter(item =>
    typeof item?.name === "string" && typeof item.fileName === "string" && mediaPattern.test(item.fileName)
  ) : [];
}

function updateMedia() {
  mediaList.replaceChildren();
  mediaList.hidden = !attachments.length;
  for (const item of attachments) {
    const row = document.createElement("li");
    row.className = "writing-actions";
    const label = document.createElement("span");
    label.textContent = item.name;
    row.append(label);
    if (item.file) {
      const exportButton = document.createElement("button");
      exportButton.type = "button";
      exportButton.textContent = "下载附件";
      exportButton.addEventListener("click", () => download(item.fileName, item.file));
      row.append(exportButton);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "移出文章";
    remove.setAttribute("aria-label", "移出文章：" + item.name);
    remove.addEventListener("click", () => {
      attachments = attachments.filter(entry => entry !== item);
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      updateMedia();
    });
    row.append(remove);
    mediaList.append(row);
  }
  renderPreview();
}

function clearMedia() {
  for (const item of attachments) {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  }
  attachments = [];
}

function readLegacyBody(article) {
  const body = article.querySelector(".post-body") || article;
  if (body !== article && [...article.children].some(element => element !== body && !element.matches(".post-meta, h1"))) {
    throw new Error("这篇文章含有额外的 HTML，请在原文件中编辑以保留内容。");
  }
  function inline(element) {
    return [...element.childNodes].map(child => {
      if (child.nodeType === 3) return child.textContent;
      if (child.tagName === "CODE") return String.fromCharCode(96) + child.textContent + String.fromCharCode(96);
      if (child.tagName === "STRONG" || child.tagName === "B") return "**" + inline(child) + "**";
      if (child.tagName === "A") return "[" + inline(child) + "](" + child.getAttribute("href") + ")";
      if (child.tagName === "BR") return "\n";
      throw new Error("正文包含写作台不能转换的 HTML，请在原文件中编辑以保留排版。");
    }).join("");
  }
  return [...body.children].flatMap(element => {
    if (element.matches(".post-meta, h1")) return [];
    if (element.matches("h2, h3, h4")) return ["#".repeat(Number(element.tagName[1])) + " " + inline(element)];
    if (element.tagName === "P") return [inline(element)];
    if (element.tagName === "PRE") {
      const fence = String.fromCharCode(96).repeat(3);
      return [fence + "\n" + element.textContent.trimEnd() + "\n" + fence];
    }
    if (element.matches("UL, OL")) {
      return [[...element.children].map((item, index) =>
        (element.tagName === "OL" ? (index + 1) + ". " : "- ") + inline(item)).join("\n")];
    }
    throw new Error("正文包含写作台不能转换的 HTML，请在原文件中编辑以保留排版。");
  }).join("\n\n");
}

function parseArticle(source, tab) {
  const page = new DOMParser().parseFromString(source, "text/html");
  const article = page.querySelector("main article");
  if (!article) throw new Error("找不到文章正文。");
  const editorSource = article.querySelector("template[data-editor-source]");
  if (editorSource) {
    const post = JSON.parse(editorSource.content.textContent);
    return { ...post, slug: tab.slug, attachments: validAttachments(post.attachments) };
  }
  return {
    slug: tab.slug,
    title: article.querySelector("h1")?.textContent.trim() || tab.title,
    category: tab.category,
    date: article.querySelector("time")?.dateTime || localDate,
    summary: page.querySelector('meta[name="description"]')?.content || "",
    keywords: tab.keywords,
    body: readLegacyBody(article),
    attachments: []
  };
}

async function loadWorkspace(candidate) {
  const source = await readFile(await postListFile(candidate));
  const posts = await candidate.getDirectoryHandle("posts");
  const { page, list } = readPostList(source);
  const tabs = new Map();
  for (const item of list.children) {
    const link = item.querySelector("a");
    const slug = link?.getAttribute("href")?.match(/^posts\/([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/)?.[1];
    if (!slug) continue;
    tabs.set(slug, {
      slug,
      title: item.querySelector("h3")?.textContent || slug,
      category: item.dataset.category || "",
      keywords: item.dataset.keywords || ""
    });
  }
  const categories = [...new Set([
    ...[...page.querySelectorAll("[data-category] option, [data-topic]")].map(element => element.dataset.topic || element.value).filter(Boolean),
    ...[...tabs.values()].map(tab => tab.category).filter(Boolean)
  ])];
  const select = form.elements.category;
  const currentCategory = select.value;
  if (categories.length) {
    select.replaceChildren(...categories.map(category => new Option(category, category)));
    if (categories.includes(currentCategory)) select.value = currentCategory;
  }
  folder = { handle: candidate, posts, tabs };
  const currentPost = editing?.slug || "";
  postSelect.replaceChildren(new Option("选择文章", ""), ...[...tabs.values()].map(tab => new Option(tab.title, tab.slug)));
  postSelect.value = currentPost;
  document.querySelector("#existing-posts").hidden = false;
  connect.hidden = true;
  workspaceStatus.textContent = "已连接 " + candidate.name + "，可从列表打开已有文章。";
}

function formState() {
  return JSON.stringify(getPost());
}

function allowSwitch() {
  return savedState === formState() || window.confirm("当前有未保存的改动。要切换文章吗？");
}

setFields(!draft?.editing && draft ? draft.post || draft : {});
if (!draft?.editing) attachments = validAttachments(draft?.post?.attachments);
updateMedia();
savedState = draft && !draft.editing && (getPost().title || getPost().body) ? "" : formState();

form.addEventListener("submit", event => event.preventDefault());
form.addEventListener("input", renderPreview);

newPostButton.addEventListener("click", () => {
  if (!allowSwitch()) return;
  editing = null;
  postSelect.value = "";
  clearMedia();
  setFields({});
  updateMedia();
  savedState = formState();
  message.textContent = "开始新建文章。";
  form.elements.title.focus();
});

postSelect.addEventListener("change", async () => {
  const slug = postSelect.value;
  if (!slug || !allowSwitch()) {
    postSelect.value = editing?.slug || "";
    return;
  }
  postSelect.disabled = true;
  try {
    const source = await readFile(await folder.posts.getFileHandle(slug + ".html"));
    const post = parseArticle(source, folder.tabs.get(slug));
    clearMedia();
    editing = { slug, source };
    setFields(post);
    attachments = post.attachments;
    savedState = formState();
    if (draft?.editing?.slug === slug && draft.editing.source === source) {
      setFields(draft.post);
      attachments = validAttachments(draft.post.attachments);
      message.textContent = "已恢复这篇文章的草稿。";
    } else {
      message.textContent = draft?.editing?.slug === slug
        ? "磁盘文章已修改，保留了原编辑草稿。当前打开的是磁盘版本。"
        : "正在编辑已有文章。保存会更新同一篇文章。";
    }
    updateMedia();
  } catch (error) {
    postSelect.value = editing?.slug || "";
    message.textContent = error.message;
  } finally {
    postSelect.disabled = false;
  }
});

document.querySelector("#import-text").addEventListener("change", async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  if (form.elements.body.value.trim() && !window.confirm("导入会替换当前正文。继续吗？")) return;
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()).replace(/\r\n?/g, "\n");
    const markdown = /\.(md|markdown)$/i.test(file.name);
    const firstHeading = markdown && text.match(/^\s*#\s+([^\n]+)\n*/);
    if (!form.elements.title.value.trim()) {
      form.elements.title.value = (firstHeading?.[1] || file.name.replace(/\.[^.]+$/, "")).trim().slice(0, 100);
    }
    form.elements.body.value = firstHeading ? text.slice(firstHeading[0].length) : text;
    renderPreview();
    message.textContent = "已导入正文。检查预览后可保存。";
  } catch {
    message.textContent = "读取失败。请把文件另存为 UTF-8 编码的 TXT 或 Markdown 后重试。";
  }
});

document.querySelector("#add-media").addEventListener("change", event => {
  const input = event.currentTarget;
  const rejected = [];
  for (const file of input.files) {
    const extension = file.name.split(".").at(-1).toLowerCase();
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, "0")).join("");
    const fileName = id + "." + extension;
    if (!mediaPattern.test(fileName)) {
      rejected.push(file.name);
      continue;
    }
    attachments.push({ name: file.name, fileName, file, previewUrl: URL.createObjectURL(file) });
  }
  input.value = "";
  updateMedia();
  message.textContent = rejected.length ? "跳过了不支持的文件：" + rejected.join("、") : "附件已加入预览，保存文章时会一并写入。";
});

document.querySelector("#save-draft").addEventListener("click", () => {
  try {
    const post = Object.fromEntries(fields.map(field => [field, form.elements[field].value]));
    post.attachments = attachments.filter(item => !item.file).map(({ name, fileName }) => ({ name, fileName }));
    draft = { post, editing };
    localStorage.setItem(draftKey, JSON.stringify(draft));
    if (!attachments.some(item => item.file)) savedState = formState();
    message.textContent = attachments.some(item => item.file)
      ? "正文草稿已保存。新选择的附件需一起保存到博客，或下次重新选择。"
      : "草稿已保存在这个浏览器里。";
  } catch {
    message.textContent = "浏览器未允许保存草稿。可用 Markdown 导出正文。";
  }
});

document.querySelector("#download-markdown").addEventListener("click", () => {
  const post = getValidPost();
  if (!post) return;
  download(post.slug + ".md", "# " + post.title + "\n\n" + post.body + "\n", "text/markdown;charset=utf-8");
  message.textContent = "已导出标题和正文。附件可从附件列表单独下载。";
});

async function chooseBlog() {
  const candidate = await window.showDirectoryPicker({ id: "oo-blog", mode: "readwrite" });
  await loadWorkspace(candidate);
}

function explainFileError(error) {
  if (error.name === "AbortError") return "已取消选择文件夹。";
  if (error.name === "NotFoundError") return "请选择包含 posts.html 和 posts 文件夹的 personal-blog。";
  if (error.name === "SecurityError" || error.name === "NotAllowedError") return "浏览器未授予写入权限。可以改用手动导出。";
  return error.message || "操作失败。可以重试或手动导出。";
}

if (typeof window.showDirectoryPicker === "function") {
  connect.hidden = false;
  save.hidden = false;
  connect.addEventListener("click", async () => {
    connect.disabled = true;
    try { await chooseBlog(); }
    catch (error) { workspaceStatus.textContent = explainFileError(error); }
    finally { connect.disabled = false; }
  });

  save.addEventListener("click", async () => {
    const post = getValidPost();
    if (!post) return;
    const pending = attachments.filter(item => item.file);
    const original = editing;
    save.disabled = true;
    connect.disabled = true;
    postSelect.disabled = true;
    newPostButton.disabled = true;
    form.inert = true;
    try {
      if (!folder) await chooseBlog();
      if (![...form.elements.category.options].some(option => option.value === post.category)) {
        throw new Error("请选择博客当前使用的分类。");
      }
      const action = () => saveToFolder(folder.handle, post, original, pending);
      const filename = navigator.locks
        ? await navigator.locks.request("oo-blog-write", action)
        : await action();
      for (const item of pending) {
        URL.revokeObjectURL(item.previewUrl);
        delete item.previewUrl;
        delete item.file;
      }
      editing = { slug: post.slug, source: articleFile(post) };
      form.elements.slug.readOnly = true;
      savedState = formState();
      if (!draft?.editing || draft.editing.slug === post.slug) {
        draft = null;
        try { localStorage.removeItem(draftKey); } catch {}
      }
      updateMedia();
      message.textContent = "已保存 posts/" + filename + " 并更新文章列表。点击上方「文章」查看。";
      try { await loadWorkspace(folder.handle); } catch {
        workspaceStatus.textContent = "文件已保存。刷新写作台后可重新连接并加载文章列表。";
      }
    } catch (error) {
      message.textContent = explainFileError(error);
    } finally {
      save.disabled = false;
      connect.disabled = false;
      postSelect.disabled = false;
      newPostButton.disabled = false;
      form.inert = false;
    }
  });
} else {
  workspaceStatus.textContent = "此浏览器可写作、导入和导出。直接编辑博客文件可换用支持文件夹授权的 Edge 或 Chrome。";
}

document.querySelector("#download-post").addEventListener("click", () => {
  const post = getValidPost();
  if (!post) return;
  download(post.slug + ".html", articleFile(post));
  message.textContent = "请把下载的文章 HTML 放到博客的 posts 文件夹。";
});

document.querySelector("#download-list").addEventListener("click", async () => {
  const post = getValidPost();
  if (!post) return;
  const file = sourceList.files[0];
  if (!file) {
    message.textContent = "请先选择当前博客的 posts.html。";
    return;
  }
  try {
    const source = await file.text();
    const updated = updatePostList(source, post, Boolean(editing));
    if (updated === source && !editing) {
      message.textContent = "文章列表已使用这个文件名。新文章请换一个文件名。";
      return;
    }
    download(sourceList.files[0].name === "index.html" ? "index.html" : "posts.html", updated);
    message.textContent = "请用下载的列表文件替换博客根目录里的同名文件。";
  } catch (error) {
    message.textContent = error.message;
  }
});
